type Source={url:string;htmlSHA256:string};
type Edition={start:string;reviewed:string;sources:Record<string,Source>;counts:Record<string,number>};
export function week(data:Edition){
  const first=Date.parse(data.start+'T00:00:00Z');
  const day=(i:number)=>new Date(first+i*86400000).toISOString().slice(0,10);
  if(!Number.isFinite(first)||day(0)!==data.start||new Date(first).getUTCDay()!==1||
    !/^\d{4}-\d\d-\d\d$/.test(data.reviewed)||day(6)>=data.reviewed)throw Error('Weekly period');
  const observe=(i:number)=>{
    const date=day(i),count=data.counts[date],source=data.sources[date.slice(0,4)];
    if(!Number.isSafeInteger(count)||count<=0||!source||! /^[a-f0-9]{64}$/.test(source.htmlSHA256)||
      !['https://www.tsa.gov/travel/passenger-volumes','https://www.tsa.gov/travel/passenger-volumes/'+date.slice(0,4)].includes(source.url))
      throw Error('Weekly evidence '+date);
    return {date,count,url:source.url};
  };
  const days=Array.from({length:7},(_,i)=>{
    const now=observe(i),previous=observe(i-7),year=observe(i-364);
    return {now,previous,year,change:now.count-previous.count,annual:now.count-year.count};
  });
  const sum=(field:'now'|'previous'|'year')=>days.reduce((a,d)=>a+d[field].count,0);
  const total=sum('now'),previous=sum('previous'),year=sum('year');
  return {days,total,previous,year,change:total-previous,annual:total-year,
    withoutMonday:total-previous-days[0].change,largest:Math.max(...days.map(d=>Math.abs(d.annual)),1)};
}
