type Reference={month:string;airports:Record<string,number[]>};
type Counts={month:string;airports:Record<string,{sched:number;ontime:number}>};
type Report={month:string;source:string};
export function checkDepartures(reference:Reference[],counts:Counts[],reports:Report[]){
  const seen=new Set<string>();
  const matched=reference.map((issue,i)=>{
    const month=issue.month;
    const source=reports.find(r=>r.month===month)?.source;
    const bts=counts.find(r=>r.month===month);
    if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||seen.has(month)||i>0&&month<=reference[i-1].month||
      !source?.startsWith('https://www.transportation.gov/sites/dot.gov/files/')||!source.endsWith('.pdf'))
      throw Error('Review DOT reference '+month);
    seen.add(month);
    if(!bts)return null;
    const codes=Object.keys(issue.airports);
    const pages=new Set<number>();
    const links:Record<string,string>={};
    let scheduled=0;
    for(const code of codes){
      const [page,total,share]=issue.airports[code];
      const row=bts.airports[code];
      if(!row||!Number.isSafeInteger(page)||page<1||!Number.isSafeInteger(total)||total<=0||
        total!==row.sched||!Number.isSafeInteger(row.ontime)||row.ontime<0||row.ontime>total||
        !Number.isFinite(share)||share<0||share>100||Math.abs(100*row.ontime/total-share)>0.050001)
        throw Error('Review DOT departure difference '+month+' '+code);
      links[code]=source+'#page='+page;
      pages.add(page);
      scheduled+=total;
    }
    if(!codes.length||Object.keys(bts.airports).length!==codes.length)throw Error('Airport coverage '+month);
    return {month,scheduled,links,count:codes.length,url:source+'#page='+Math.min(...pages)};
  });
  return matched.filter(r=>r!==null);
}
