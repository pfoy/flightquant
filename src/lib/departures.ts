type Counts = {sched:number; done:number; canc:number; ontime:number; late:number; lateMin:number};
type Month = {month:string; airports:Record<string,Counts>};
const fields = ['sched','done','canc','ontime','late','lateMin'] as const;

export function pool(rows: (Counts | undefined)[]) {
  const sums = {sched:0,done:0,canc:0,ontime:0,late:0,lateMin:0};
  for (const r of rows) {
    if (!r || fields.some(k => !Number.isSafeInteger(r[k]) || r[k]<0)
      || !r.sched || r.done+r.canc>r.sched || r.ontime+r.late!==r.done
      || r.lateMin<15*r.late || (!r.late && r.lateMin)) return null;
    for (const k of fields) sums[k]+=r[k];
  }
  if (!sums.sched || fields.some(k=>!Number.isSafeInteger(sums[k]))) return null;
  const {sched,done,ontime,canc,late,lateMin}=sums;
  return {...sums, unknown:sched-done-canc, scheduledShare:100*ontime/sched,
    departedShare:done ? 100*ontime/done : null, cancelShare:100*canc/sched,
    severity:late ? lateMin/late : null};
}
export function departures(months:Month[]) {
  const keys=months.map(m=>m.month).filter(s=>/^\d{4}-(0[1-9]|1[0-2])$/.test(s)).sort();
  const end=keys.at(-1);
  if (!end) return null;
  const [y,m]=end.split('-').map(Number);
  const labels=Array.from({length:12},(_,i)=>new Date(Date.UTC(y,m-12+i,1)).toISOString().slice(0,7));
  const year=labels.map(label=>{
    const matches=months.filter(row=>row.month===label);
    return matches.length===1 ? matches[0].airports : undefined;
  });
  const codes=Object.keys(year.at(-1) ?? {}).filter(c=>/^[A-Z]{3}$/.test(c)).sort();
  if (codes.length<2) return null;
  const airports=Object.fromEntries(codes.map(code=>{
    const rows=year.map(month=>month?.[code]);
    return [code,[pool(rows),...rows.map(r=>pool([r]))]];
  }));
  return {labels,codes,airports};
}
export type Board=NonNullable<ReturnType<typeof departures>>;
export function selection(board:Board, params:URLSearchParams) {
  const {codes,labels}=board;
  const a=params.get('from') || 'ORD', b=params.get('vs') || 'MDW';
  const period=params.get('month') || 'year';
  const ending=params.get('ending');
  if ((ending===null||period==='year'&&ending===labels.at(-1)) && codes.includes(a) && codes.includes(b) && a!==b && (period==='year'||labels.includes(period)))
    return {pair:[a,b],index:labels.indexOf(period)+1,invalid:false};
  const pair=['ORD','MDW'].every(c=>codes.includes(c)) ? ['ORD','MDW'] : codes.slice(0,2);
  return {pair,index:0,invalid:true};
}

export const metrics = [
  ['scheduledShare','On time / scheduled'], ['cancelShare','Cancelled / scheduled'],
  ['severity','Mean delay when late'], ['departedShare','On time / measured'],
  ['sched','Scheduled'], ['done','Measured departures'], ['ontime','On time'],
  ['late','15+ min late'], ['canc','Cancelled'], ['unknown','Unclassified'], ['lateMin','Total late minutes']
] as const;
type Cell=ReturnType<typeof pool>;
export function value(cell:Cell,key:typeof metrics[number][0]) {
  const v=cell?.[key];
  if (v==null) return 'N/A';
  if (key.endsWith('Share')) return v.toFixed(2)+'%';
  return key==='severity' ? v.toFixed(1)+' min' : v.toLocaleString('en-US');
}
export function takeaway(board:Board,pair:string[],index:number) {
  const [a,b]=pair.map(c=>board.airports[c][index]);
  if (!a || !b) return 'Incomplete coverage. Choose a month with counts for both airports.';
  if (a.unknown || b.unknown) return 'Some departures lack a classification. Check the counts before comparing rates.';
  const gap=(x:number,y:number,unit:string,phrase:string,higher=false)=>{
    const delta=Math.abs(x-y).toFixed(unit==='min'?1:2);
    return Number(delta) ? pair[Number((x>y)!==higher)]+' '+phrase+' by '+delta+' '+unit+'.' : '';
  };
  return [gap(a.scheduledShare,b.scheduledShare,'percentage points','led in on-time share of scheduled flights',true),
    gap(a.cancelShare,b.cancelShare,'percentage points','had a lower cancellation rate'),
    a.severity!=null && b.severity!=null && gap(a.severity,b.severity,'min','had shorter delays on average when late')
  ].filter(Boolean).join(' ') || 'No measurable difference at the displayed precision.';
}

// Compare like calendar months in the same latest-month cohort, using scheduled flights.
export const movementFloor = 5000;
export function movements(board: Board, index = board.labels.length) {
  if (!Number.isInteger(index) || index < 2 || index > board.labels.length) return [];
  return board.codes.flatMap(code => {
    const before = board.airports[code][index - 1];
    const after = board.airports[code][index];
    if (!before || !after || before.unknown || after.unknown ||
        Math.min(before.sched, after.sched) < movementFloor) return [];
    return [{code, before, after, change: after.scheduledShare - before.scheduledShare,
      cancelChange: after.cancelShare - before.cancelShare}];
  }).sort((a,b) => b.change - a.change || a.code.localeCompare(b.code));
}

// Compare displayed shares so identical table values never produce a leader.
export function monthlyLeads(board:Board, pair:string[], verified:string[]) {
  const [a,b]=pair;
  let left=0, right=0, tied=0;
  const leaders=board.labels.map((month,i)=>{
    const x=board.airports[a]?.[i+1], y=board.airports[b]?.[i+1];
    if(a===b || !verified.includes(month) || !x || !y || x.unknown || y.unknown) return 'N/A';
    const delta=Number(x.scheduledShare.toFixed(2))-Number(y.scheduledShare.toFixed(2));
    if(delta>0){left++;return a}
    if(delta<0){right++;return b}
    tied++;
    return 'Tie';
  });
  const count=left+right+tied;
  const summary=count
    ? [a+' led in '+left, b+' in '+right, tied+' tied'].join(' · ')+' · '+count+' of '+leaders.length+' months compared'
    : 'No verified months available for both airports.';
  return {leaders,summary,left,right,tied,count};
}

// Use integer hundredths of a percentage point so gaps agree with the visible table.
export function seasonalView(board:Board,pair:string[],verified:string[]) {
  const result=monthlyLeads(board,pair,verified);
  const points=(r:Cell)=>Number(r!.scheduledShare.toFixed(2).replace('.',''));
  const [a,b]=pair;
  const gaps=result.leaders.map((leader,i)=>leader==='N/A'?null:
    points(board.airports[a][i+1])-points(board.airports[b][i+1]));
  const peak=Math.max(...gaps.map(g=>Math.abs(g??0)));
  const scale=Math.max(5,Math.ceil(peak/500)*5);
  const rows=gaps.map((gap,i)=>{
    const amount=Math.abs(gap??0)/100;
    return {
      label:gap===null?'N/A':gap===0?'Tie · 0.00':result.leaders[i]+' +'+amount.toFixed(2),
      bar:'left:'+(50-Math.max(0,gap??0)/(2*scale))+'%;width:'+amount*50/scale+'%',
      counts:pair.map(code=>{
        const cell=board.airports[code][i+1];
        return cell?value(cell,'ontime')+' / '+value(cell,'sched'):'N/A';
      })
    };
  });
  const [x,y]=pair.map(c=>board.airports[c][0]);
  let context='';
  if(result.count===board.labels.length&&x&&y&&!x.unknown&&!y.unknown){
    const annual=points(x)-points(y);
    const wins=result.left-result.right;
    const pooled=annual>0?a:b;
    const monthly=wins>0?a:b;
    const margin=(n:number)=>(Math.abs(n)/100).toFixed(2)+' percentage point'+(Math.abs(n)===100?'':'s');
    const lead=' by '+margin(annual);
    if(annual&&wins)context=pooled===monthly?
      pooled+' led both across the full period'+lead+' and in more individual months.':
      pooled+' led across the full period'+lead+', but '+monthly+' led in more individual months.';
    else context=annual?pooled+' led across the full period'+lead+'. Each airport led in the same number of months.':'The full-period shares tied at the displayed precision.';
    // Show one example per direction. The earliest month breaks a tie for the widest gap.
    const examples=pair.flatMap((code,i)=>{
      const signed=gaps.map(g=>(g??0)*(i===0?1:-1));
      const largest=Math.max(...signed);
      if(largest<=0)return [];
      const date=new Date(board.labels[signed.indexOf(largest)]+'-01T00:00:00Z');
      const month=date.toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
      return [code+"’s widest lead was "+margin(largest)+' in '+month+'.'];
    });
    if(examples.length)context+=' '+examples.join(' ');
  }
  return {...result,rows,context,scale};
}
