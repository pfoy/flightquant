import {faaStatus, windows, type Event} from './status.ts';

type Sample = {gapBefore?:string; parseOk?:boolean; coverage?:string[]; observedAt?:string};
const signature=(e:Event)=>JSON.stringify([e.airport,e.kind,e.type,e.reason,e.minDelay,e.maxDelay,e.trend]);

// Match complete rows as a multiset. The XML has no stable program identifier.
function difference(left:Event[],right:Event[]){
  const remaining=right.map(signature);
  return left.filter(e=>{
    const i=remaining.indexOf(signature(e));
    if(i===-1) return true;
    remaining.splice(i,1);
    return false;
  });
}

const lifetime=windows.faa*60000;
type Report={time:number; fetched:number; rows:Event[]; scope:string};
type Seen={row:Event; first:Report; count:number; copies:number};

export function archive(samples:Sample[],now:number,airport?:string){
  const pairs=[];
  const timeline:{time:number; fetched:number; count:number; boundary:string; first:Event[]}[]=[];
  let boundary='First archived sample';
  let previous:Report|undefined, latest:Report|undefined;
  let seen=new Map<string,Seen>();
  let interrupted=false, reports=0;
  for(const s of samples){
    const r=faaStatus(s,now,airport);
    const {observed:time,fetched}=r.stamp;
    if(s?.parseOk!==true || !Array.isArray(s.coverage) || !s.coverage.length ||
      !r.available || r.stamp.failed || s.observedAt!==new Date(time).toISOString().replace('.000Z','Z')){
      boundary='Invalid or unavailable sample';
      previous=undefined;
      interrupted=true;
      continue;
    }
    const rows=[...r.disruptions,...r.notices];
    const scope=airport??[...s.coverage].sort().join(',');
    const report={time,fetched,rows,scope};
    if(latest && (time<=latest.time || fetched<latest.fetched)){
      if(!s.gapBefore && time===latest.time && fetched>=latest.fetched && scope===latest.scope &&
        rows.length===latest.rows.length && !difference(rows,latest.rows).length) continue;
      boundary='Conflicting or out-of-order sample';
      previous=undefined;
      interrupted=true;
      continue;
    }
    // A report's display lifetime bounds comparisons, never the program duration.
    if(s.gapBefore || (previous && (previous.scope!==scope || fetched>=previous.time+lifetime))){
      boundary=s.gapBefore?'Missed collection':previous?.scope!==scope?'Coverage changed':'Earlier report expired before collection';
      previous=undefined;
      interrupted=true;
    }
    if(previous){
      pairs.push({from:previous.time,to:time,added:difference(rows,previous.rows),removed:difference(previous.rows,rows),
        before:previous.rows.length,after:rows.length,listings:rows});
    }else{
      seen.clear();
      reports=0;
    }
    const current=new Map<string,Seen>();
    for(const row of rows){
      const key=signature(row),entry=current.get(key),prior=seen.get(key);
      if(entry) entry.copies++;
      else current.set(key,{row,first:prior?.first??report,count:(prior?.count??0)+1,copies:1});
    }
    timeline.push({time,fetched,count:rows.length,boundary:previous?'':boundary,
      first:previous?[...current.values()].filter(item=>item.first===report).map(item=>item.row):[]});
    seen=current;
    reports++;
    latest=report;
    previous=report;
  }
  return {timeline:timeline.reverse(),latest,expires:latest && latest.time+lifetime,reports,interrupted,
    listings:[...seen.values()].sort((a,b)=>b.first.time-a.first.time),pairs:pairs.reverse()};
}

export function changes(samples:Sample[],now:number,airport?:string){
  return archive(samples,now,airport).pairs;
}
