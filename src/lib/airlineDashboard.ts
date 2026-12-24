import {issuerQuarters} from './issuerQuarters.ts';
import {operatorQuarters,quarterComparison} from './operatorQuarters.ts';

type Source=Parameters<typeof issuerQuarters>[0];
type Reports=Parameters<typeof operatorQuarters>[0];
const metrics=['asm','revenue','expense','income'] as const;
const ends=['2024-12-31','2025-03-31','2025-06-30','2025-09-30',
  '2025-12-31','2026-03-31','2026-06-30','2026-09-30'];

export function airlineDashboard(source:Source,reports:Reports){
  const companies=issuerQuarters(source);
  const operations=operatorQuarters(reports,companies);
  const periods=quarterComparison(companies,operations);
  return companies.map(company=>{
    const {ticker,amendments}=company;
    const raw=source.issuers.find(c=>c.ticker===ticker)!;
    const filing=company.rows[4].filing;
    const amendment=amendments[0];
    if(Object.keys(raw.filings).length!==9+amendments.length || amendments.length!==(ticker==='LUV'?1:0) ||
       (amendment && (amendment.form!=='10-K/A'||amendment.end!==filing.end||
         amendment.accession!=='0000092380-26-000006'||amendment.filed!=='2026-02-06'||amendment.filed<filing.filed||amendment.note!=='Exhibit 3.2 link correction only')))
      throw Error('Review filing history for '+ticker);
    const quarters=company.rows.map((r,i)=>{
      const period=periods.find(p=>p.end===r.end);
      const matched=period?.rows.find(m=>m.ticker===ticker);
      const flight=operations.find(p=>p.end===r.end)?.rows.find(m=>m.ticker===ticker);
      if(r.end!==ends[i]||!matched?.values||!flight)throw Error('Incomplete period '+ticker+' '+r.end);
      return {...r,flight,id:period!.id};
    });
    const annual={...quarters[4].cumulative,asm:raw.observations[filing.end].cumulativeASM};
    const bridge=metrics.map(key=>{
      const year=quarters.filter(q=>q.year===2025);
      const total=annual[key];
      const sum=year.some(q=>q[key]===null)?null:year.reduce((s,q)=>s+q[key]!,0);
      const gap=sum===null||total===null?null:sum-total;
      if(gap!==null&&(!Number.isSafeInteger(gap)||Math.abs(gap)>1))throw Error('Annual reconciliation '+ticker+' '+key);
      return {key,total,sum,gap};
    });
    function cumulative(end:string){
      const o=raw.observations[end];
      const filing=raw.filings[o.accession];
      if(filing.end!==end||filing.form!==(end.endsWith('12-31')?'10-K':'10-Q'))
        throw Error('Review cumulative source '+end);
      const asm=o.cumulativeASM;
      if(asm!==null&&(!Number.isSafeInteger(asm)||asm<=0))throw Error('Review capacity '+end);
      return {filing,asm,...raw.versions[end.slice(0,4)+'-01-01/'+end][o.accession]};
    }
    function window(start:number){
      const rows=quarters.slice(start,start+4);
      const asm=rows.some(q=>q.asm===null)?null:rows.reduce((s,q)=>s+q.asm!,0);
      const expense=rows.reduce((s,q)=>s+q.expense,0);
      const scheduled=rows.reduce((s,q)=>s+q.flight.scheduled,0);
      const onTime=rows.reduce((s,q)=>s+q.flight.onTime,0);
      const cancelled=rows.reduce((s,q)=>s+q.flight.cancelled,0);
      const year=rows[3].year;
      const fy=cumulative((year-1)+'-12-31'),before=cumulative((year-1)+'-09-30'),after=cumulative(year+'-09-30');
      const months=operations.filter(p=>rows.some(q=>q.end===p.end)).flatMap(p=>p.reports);
      if(months.length!==12)throw Error('Incomplete annual window');
      // Match the source order used by issuerQuarters for its quarterly residuals.
      const fields=['revenue','expense','income','asm'] as const;
      const reconciled=fields.map((key,i)=>{
        const value=fy[key]===null||before[key]===null||after[key]===null?null:fy[key]!-before[key]!+after[key]!;
        const sum=rows.some(q=>q[key]===null)?null:rows.reduce((n,q)=>n+q[key]!,0);
        const gap=sum===null||value===null?null:sum-value;
        if(gap!==null&&(rows.some(q=>q.residuals[i]===null)||gap!==-rows.reduce((n,q)=>n+q.residuals[i]!,0)))
          throw Error('Unexplained rolling difference '+ticker+' '+key);
        return {key,value,sum,gap};
      });
      const revenue=rows.reduce((n,q)=>n+q.revenue,0),income=rows.reduce((n,q)=>n+q.income,0);
      return {year,fy,before,after,months,reconciled,margin:100*income/revenue,rasm:asm===null?null:100*revenue/asm,
        asm,expense,casm:asm===null?null:100*expense/asm,scheduled,onTime,cancelled,
        punctuality:100*onTime/scheduled,cancellation:100*cancelled/scheduled};
    }
    return {ticker,filing,amendment,bridge,quarters,operator:quarters[0].flight.operator,
      code:quarters[0].flight.code,before:window(0),after:window(4)};
  });
}
