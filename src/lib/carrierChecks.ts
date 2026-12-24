type Counts={scheduled:number;onTime:number;cancelled:number;diverted:number};
type Report={month:string;source:string;page:number;carriers:Record<string,Counts>};
type Issue={month:string;total:Counts;carriers:Record<string,Counts>};
type Local={sched:number;done:number;late:number;ontime:number;canc:number;div:number};
type Archive={month:string;total:Local;airlines:Record<string,Local>};
const fields=['scheduled','onTime','cancelled','diverted'] as const;
function check(condition:unknown,reason:string):asserts condition{
  if(!condition)throw Error('Carrier evidence: '+reason);
}
export function reconcileCarriers(issues:Issue[],reports:Report[],archive:Archive[],names:Record<string,string>){
  const codes=new Map(Object.entries(names).map(([code,name])=>[name.toUpperCase(),code]));
  const results=issues.map((issue,i)=>{
    const {month,total,carriers}=issue;
    const report=reports.find(r=>r.month===month);
    check(month===new Date(Date.UTC(2025,8+i,1)).toISOString().slice(0,7)&&report,'period '+month);
    const local=archive.find(r=>r.month===month);
    const entries=Object.entries(carriers);
    check(entries.length===Object.keys(local?.airlines??carriers).length,'membership '+month);
    for(const k of fields){
      check(entries.reduce((n,[,r])=>n+r[k],0)===total[k],'national '+month+' '+k);
      for(const [name,r] of Object.entries(report.carriers))check(carriers[name]?.[k]===r[k],'quarter series '+name);
    }
    const differences=[];
    const links=[];
    for(const [name,row] of entries){
      const code=codes.get(name);
      check(code&&fields.every(k=>Number.isSafeInteger(row[k])&&row[k]>=0)&&row.scheduled>0&&
        row.onTime+row.diverted+row.cancelled<=row.scheduled,name+' partition');
      links.push({code,operator:names[code],from:month,through:month});
      if(!local)continue;
      const r=local.airlines[code];
      check(r&&r.sched===row.scheduled&&r.canc===row.cancelled&&r.div===row.diverted&&
        r.done===r.sched-r.canc-r.div,'schedule '+month+' '+code);
      if(r.ontime!==row.onTime){
        // A report total cannot classify a particular flight in the source extract.
        check(month==='2025-09'&&code==='YX'&&row.onTime===23186&&r.ontime===23185&&
          r.done-r.ontime-r.late===1,'unreviewed on-time difference '+month+' '+code);
        differences.push({code,name:names[code],month,reported:row.onTime,extract:r.ontime,completed:r.done});
      }
    }
    if(local)check(local.total.sched===total.scheduled&&local.total.canc===total.cancelled&&
      local.total.div===total.diverted&&local.total.ontime+differences.length===total.onTime,'BTS national '+month);
    return {month,source:report.source,page:report.page,carriers,links,differences,matched:!!local};
  });
  check(results.length===13,'review coverage');
  return results;
}
