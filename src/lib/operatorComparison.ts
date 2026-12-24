type Counts = {sched:number; done:number; canc:number; div:number; ontime:number; late:number};
type Issue = {month:string; links:{code:string;operator:string}[]; matched:boolean;
  carriers:Record<string,{scheduled:number;onTime:number;cancelled:number;diverted:number}>};
const keys=['sched','done','canc','div','ontime','late'] as const;
type Row=Counts & {reported:number;unknown:number};
export function operatorWindow(months:{month:string;airlines:Record<string,Counts>}[], issues:Issue[]) {
  const names:Record<string,string>={};
  if(months.length!==12)return null;
  const rows:Record<string,Row>[]=[];
  for(const [i,m] of months.entries()){
    const [y,n]=m.month.split('-').map(Number);
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(m.month)||
      i && months[i-1].month!==new Date(Date.UTC(y,n-2,1)).toISOString().slice(0,7))return null;
    const matches=issues.filter(r=>r.month===m.month && r.matched);
    if(matches.length!==1)return null;
    const {links,carriers}=matches[0];
    const current:Record<string,Row>={};
    if(!links.length||links.length!==Object.keys(m.airlines).length||links.length!==Object.keys(carriers).length)return null;
    for(const {code,operator} of links){
      const r=m.airlines[code], dot=carriers[operator.toUpperCase()];
      if(!/^[A-Z0-9]{2}$/.test(code)||!operator||!r||!dot||current[code]||
        (names[code] && names[code]!==operator)||
        Object.keys(names).some(c=>c!==code && names[c].toUpperCase()===operator.toUpperCase()))return null;
      names[code]=operator;
      if(keys.some(k=>!Number.isSafeInteger(r[k])||r[k]<0)||!r.sched||
        r.sched!==r.done+r.canc+r.div||r.sched!==dot.scheduled||r.canc!==dot.cancelled||
        r.div!==dot.diverted||!Number.isSafeInteger(dot.onTime)||
        dot.onTime<r.ontime||dot.onTime>r.done-r.late)return null;
      const {sched,done,div,canc,ontime,late}=r;
      current[code]={sched,done,div,canc,ontime,late,reported:dot.onTime,unknown:done-ontime-late};
    }
    rows.push(current);
  }
  return {names,rows,labels:months.map(m=>m.month)};
}
export type OperatorWindow=NonNullable<ReturnType<typeof operatorWindow>>;
const number=(n:number)=>n.toLocaleString('en-US');
const rate=(n:number,d:number)=>d?(100*n/d).toFixed(2)+'%':'N/A';
export const measures=['On time / completed','Cancelled / scheduled','Scheduled','Completed','On time in extract',
  'Late by 15+ minutes','Unclassified arrivals','Cancelled','Diverted','On time in DOT Table 7A','DOT on time / scheduled','Completed with timing data'];
export function operatorResult(data:OperatorWindow,a:string,b:string,period='all'){
  if(a===b||![a,b].every(c=>Object.hasOwn(data.names,c)))return null;
  const indexes=data.rows.flatMap((row,i)=>row[a]&&row[b]&&(period==='all'||period===data.labels[i])?[i]:[]);
  if(!indexes.length)return null;
  const totals=[a,b].map(code=>{
    const total:Row={sched:0,done:0,canc:0,div:0,ontime:0,late:0,reported:0,unknown:0};
    for(const i of indexes)for(const k of [...keys,'reported','unknown'] as const)total[k]+=data.rows[i][code][k];
    return total;
  });
  const columns=totals.map(r=>[rate(r.ontime,r.done),rate(r.canc,r.sched),
    ...[r.sched,r.done,r.ontime,r.late,r.unknown,r.canc,r.div,r.reported].map(number),rate(r.reported,r.sched),
    r.unknown && r.done ? number(r.done-r.unknown)+' of '+number(r.done) : rate(r.done-r.unknown,r.done)]);
  const [x,y]=totals;
  // A lead must survive assigning every unknown to the trailing operator and rounding for display.
  const leads=(p:Row,q:Row,key:'done'|'sched')=>p[key]>0&&q[key]>0&&
    Number((100*p.ontime/p[key]).toFixed(2))>Number((100*(q.ontime+q.unknown)/q[key]).toFixed(2));
  function leader(key:'done'|'sched'){
    return leads(x,y,key)?a:leads(y,x,key)?b:null;
  }
  const completed=leader('done'),scheduled=leader('sched');
  const lead=!x.done||!y.done?'Too few completed flights to compare.':
    completed?completed+' had the higher on-time share of completed flights.':
    'No clear lead at the displayed precision.';
  const reversal=!!(completed&&scheduled&&completed!==scheduled);
  const context=!scheduled?'No clear lead across all scheduled flights.':
    reversal?'The result changes when cancellations and diversions count. '+scheduled+' had the higher on-time share across all schedules.':
    completed?scheduled+' also led across all scheduled flights.':
    scheduled+' had the higher on-time share across all schedules.';
  const uncertainty=totals.flatMap((r,i)=>{
    if(!r.unknown)return [];
    // Show bounds to enough places to distinguish even a single unresolved arrival.
    const dp=[2,3,4,5].find(d=>(100*r.ontime/r.done).toFixed(d)!==(100*(r.ontime+r.unknown)/r.done).toFixed(d))??6;
    const bound=(n:number)=>(100*n/r.done).toFixed(dp)+'%';
    return [[a,b][i]+' has '+number(r.unknown)+' unclassified '+(r.unknown===1?'arrival':'arrivals')+
      '. The completed-flight share ranges from '+bound(r.ontime)+' to '+bound(r.ontime+r.unknown)+
      ' if every unknown was late or on time, respectively.'];
  }).join(' ');
  return {columns,totals,indexes,lead,uncertainty,context,reversal,completed,scheduled};
}
