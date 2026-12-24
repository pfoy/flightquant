type Counts = {scheduled:number;onTime:number;cancelled:number;diverted:number};
type Report = {month:string;source:string;page:number;carriers:Record<string,Counts & {
  onTimePct:number;cancelPct:number;divertPct:number
}>};
type Company = {ticker:string;name:string;rows:{end:string;filing:{end:string;url:string}}[]};

// Validity is the interval reviewed in this edition, not the date ownership began.
export const operatorMap = [
  {ticker:'AAL',cik:6201,code:'AA',operator:'American Airlines',legal:'American Airlines, Inc.',subsidiary:true},
  {ticker:'DAL',cik:27904,code:'DL',operator:'Delta Air Lines',legal:'Delta Air Lines, Inc.',subsidiary:false},
  {ticker:'UAL',cik:100517,code:'UA',operator:'United Airlines',legal:'United Airlines, Inc.',subsidiary:true},
  {ticker:'LUV',cik:92380,code:'WN',operator:'Southwest Airlines',legal:'Southwest Airlines Co.',subsidiary:false},
].map(row=>({...row,from:'2024-10',through:'2026-09'}));

function check(condition:unknown,reason:string):asserts condition {
  if(!condition) throw new Error('Operator results: '+reason);
}
const fields=['scheduled','onTime','cancelled','diverted'] as const;
function rates(counts:Counts){
  const {scheduled,onTime,cancelled,diverted}=counts;
  const completed=scheduled-cancelled-diverted;
  check(fields.every(k=>Number.isSafeInteger(counts[k])&&counts[k]>=0) &&
    scheduled>0 && completed>=onTime,'flight partition');
  return {...counts,completed,allRate:100*onTime/scheduled,
    completedRate:completed?100*onTime/completed:null,cancelRate:100*cancelled/scheduled};
}
export function operatorQuarters(data:{months:Report[];reviewed:string},companies:Company[]){
  check(data.months.length===24 && new Set(data.months.map(m=>m.source)).size===24,'report coverage');
  check(companies.length===4 && new Set(companies.map(c=>c.ticker)).size===4,'issuers');
  const months=data.months.map((report,i)=>{
    const date=new Date(Date.UTC(2024,9+i,1));
    const month=date.toISOString().slice(0,7);
    const issue=new Date(Date.UTC(2024,11+i,1));
    const prefix=issue.toLocaleString('en-US',{month:'long',timeZone:'UTC'})+'%20'+issue.getUTCFullYear();
    const url=new URL(report.source);
    check(report.month===month && month<data.reviewed.slice(0,7) &&
      url.origin==='https://www.transportation.gov' && url.pathname.startsWith('/sites/dot.gov/files/') &&
      url.pathname.split('/').at(-1)?.replaceAll('%20%20','%20').startsWith(prefix) && url.pathname.endsWith('.pdf') &&
      report.page===(i%3===2?33:29),'DOT issue '+month);
    check(Object.keys(report.carriers).length===4,'operator coverage');
    const rows=operatorMap.map(link=>{
      const r=report.carriers[link.operator.toUpperCase()];
      check(r && month>=link.from && month<=link.through,'operator identity '+month);
      const values=rates(r);
      for(const [actual,printed] of [[values.allRate,r.onTimePct],[values.cancelRate,r.cancelPct],[100*r.diverted/r.scheduled,r.divertPct]]){
        check(Number.isFinite(printed)&&Math.abs(actual-printed)<=0.005001,'DOT rate '+month);
      }
      return {...link,...values};
    });
    return {month,source:report.source+'#page='+report.page,rows};
  });
  return Array.from({length:8},(_,i)=>{
    const reports=months.slice(i*3,i*3+3);
    const end=new Date(Date.UTC(2025,3*i,0)).toISOString().slice(0,10);
    const rows=operatorMap.map((link,index)=>{
      const issuer=companies.find(c=>c.ticker===link.ticker);
      const financial=issuer?.rows[i];
      check(issuer && financial?.end===end && financial.filing.end===end &&
        financial.filing.url.startsWith('https://www.sec.gov/Archives/edgar/data/'+link.cik+'/'),'issuer period '+end);
      const sums={scheduled:0,onTime:0,cancelled:0,diverted:0};
      for(const report of reports) for(const key of fields) sums[key]+=report.rows[index][key];
      return {...link,...rates(sums),issuer:issuer.name,source:financial.filing.url};
    });
    return {end,reports,rows};
  });
}

type FinancialSeries = ReturnType<typeof import('./issuerQuarters').issuerQuarters>;
type Operations = ReturnType<typeof operatorQuarters>;

// Inputs have already passed filing and report validation. Join by identity and end date,
// never by row position. Missing comparison bases stay empty.
export function quarterComparison(companies:FinancialSeries, operations:Operations) {
  function one<T>(rows:T[]) { return rows.length===1 ? rows[0] : undefined; }
  const ends=[...new Set(companies.flatMap(c=>c.rows.map(r=>r.end)))].sort();
  const periods=ends.map(end=>{
    const year=Number(end.slice(0,4)),quarter=Number(end.slice(5,7))/3;
    const period=one(operations.filter(p=>p.end===end));
    const id=year+'-q'+quarter;
    const rows=operatorMap.map(link=>{
      const issuer=one(companies.filter(c=>c.ticker===link.ticker));
      const filing=one(issuer?.rows.filter(f=>f.end===end)??[]);
      const flight=one(period?.rows.filter(f=>f.ticker===link.ticker||f.code===link.code)??[]);
      const months=Array.from({length:3},(_,i)=>new Date(Date.UTC(year,quarter*3-3+i,1)).toISOString().slice(0,7));
      const identity=(r:typeof operatorMap[number])=>r.ticker===link.ticker && r.code===link.code &&
        r.cik===link.cik && r.operator===link.operator;
      const base={ticker:link.ticker,code:link.code,operator:link.operator};
      if(!issuer||!filing||!period||!flight||!identity(flight)||flight.issuer!==issuer.name||
        filing.ticker!==link.ticker||filing.year!==year||filing.quarter!==quarter||
        filing.filing.end!==end||filing.filing.url!==flight.source||
        months[0]<link.from||months[2]>link.through||period.reports.length!==3)
        return {...base,values:null};
      const observations=months.map(month=>{
        const report=one(period.reports.filter(r=>r.month===month));
        return one(report?.rows.filter(identity)??[]);
      });
      if(fields.some(k=>observations.reduce((n,r)=>n+(r?.[k]??NaN),0)!==flight[k]))
        return {...base,values:null};
      return {...base,values:{margin:filing.margin,onTime:flight.allRate,cancel:flight.cancelRate,
        scheduled:flight.scheduled}};
    });
    return {end,id,year,quarter,rows};
  });
  return periods.map(period=>{
    const previous=periods.find(p=>p.year===period.year-1 && p.quarter===period.quarter);
    const rows=period.rows.map(row=>{
      const prior=previous?.rows.find(r=>r.ticker===row.ticker&&r.code===row.code)?.values;
      const v=row.values;
      const change=v&&prior?{margin:v.margin-prior.margin,onTime:v.onTime-prior.onTime,
        cancel:v.cancel-prior.cancel}:null;
      return {...row,change};
    });
    return {...period,previousId:previous?.id,rows};
  }).reverse();
}
