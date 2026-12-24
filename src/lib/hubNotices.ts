import type {faaStatus,Event} from './status';
type Report=ReturnType<typeof faaStatus>;

export function noticeId(report:Report,event:Event){
  const general=event.kind==='delay'||event.kind==='closure';
  const index=(general?report.disruptions:report.notices).indexOf(event);
  if(index<0)throw Error('FAA listing missing from report');
  return 'faa-'+event.airport+'-'+(general?'d':'n')+index;
}

export function hubNotices(report:Report,code:string,covered:boolean){
  if(!covered||!report.available)return {tags:'unavailable',message:'Coverage unavailable',links:[]};
  const tags=new Set<string>();
  const links=[...report.disruptions,...report.notices].filter(e=>e.airport===code).map(e=>{
    const stop=e.kind==='closure'||e.type==='Ground Stop';
    tags.add(stop?'stop':e.kind==='delay'?'delay':'limited');
    const label=e.kind==='closure'?'Airport closure':e.kind==='restriction'?'Restricted access':
      e.kind==='scheduled'?'Recurring closure':e.type;
    return {id:noticeId(report,e),label};
  });
  const message=links.length?'':report.stamp.failed?'Prior report':'None in dated report';
  if(report.stamp.failed)tags.add('unavailable');
  return {tags:[...tags].join(' '),message,links};
}
