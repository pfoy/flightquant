type Amounts = { revenue:number; expense:number; income:number };
type Filing = { accession:string; url:string; filed:string; end:string; form:string; note?:string };
type Observation = {accession:string; quarterASM:number|null; cumulativeASM:number|null};
type December = Amounts & {
  end:string; asm:number; source:string; accession:string; filed:string;
  checked:string; ticker:string; cik:number;
};
type Issuer = {
  december:Record<string,December>;
  ticker:string; cik:number; name:string;
  filings:Record<string,Filing>; observations:Record<string,Observation>;
  versions:Record<string,Record<string,Amounts>>;
};
const keys = ['revenue','expense','income'] as const;
const ciks:Record<string,number>={AAL:6201,DAL:27904,UAL:100517,LUV:92380};
function check(value:unknown, reason:string):asserts value {
  if(!value) throw new Error('Issuer quarters: '+reason);
}
const difference=(a:number|null,b:number|null)=>a===null||b===null?null:a-b;
export function issuerQuarters(data:{reviewed:string;issuers:Issuer[]}) {
  check(data.issuers.map(i=>i.ticker).sort().join()===Object.keys(ciks).sort().join(),'coverage');
  return data.issuers.map(company=>{
    const {ticker,cik,observations,versions,filings}=company;
    check(ciks[ticker]===cik,'issuer');
    for(const [id,f] of Object.entries(filings)){
      check(id===f.accession && /^\d{10}-\d{2}-\d{6}$/.test(id) && f.filed>f.end && f.filed<=data.reviewed &&
        f.url==='https://www.sec.gov/Archives/edgar/data/'+cik+'/'+id.replaceAll('-','')+'/'+ticker.toLowerCase()+'-'+f.end.replaceAll('-','')+'.htm','filing');
      if(f.form.endsWith('/A')) check(id==='0000092380-26-000006' && f.note,'review amendment');
    }
    const ends=Object.keys(observations).sort();
    check(ends.length===9 && ends[0]==='2024-09-30','baseline');
    function amounts(start:string,end:string){
      const editions=versions[start+'/'+end];
      const original=editions?.[observations[end].accession];
      check(original && keys.every(k=>Number.isSafeInteger(original[k])) && original.revenue>0 &&
        original.expense>0 && Math.abs(original.revenue-original.expense-original.income)<=1,'statement '+end);
      for(const [id,values] of Object.entries(editions)){
        check(filings[id]?.end>=end && keys.every(k=>values[k]===original[k]),'comparative revision '+end);
      }
      return original;
    }
    function ytd(end:string){return amounts(end.slice(0,4)+'-01-01',end)}
    const rows=ends.slice(1).map((end,i)=>{
      const quarter=(i+3)%4+1,year=2024+Math.floor((i+3)/4);
      check(end===year+['','-03-31','-06-30','-09-30','-12-31'][quarter],'calendar');
      const current=observations[end],previous=observations[ends[i]];
      const filing=filings[current.accession], prior=filings[previous.accession];
      check(filing?.end===end && filing.form===(quarter===4?'10-K':'10-Q') && prior?.end===ends[i],'report');
      const cumulative=ytd(end), base=quarter===1?{revenue:0,expense:0,income:0}:ytd(ends[i]);
      const bridge={revenue:cumulative.revenue-base.revenue,expense:cumulative.expense-base.expense,income:cumulative.income-base.income};
      const release=quarter===4?company.december?.[end]:undefined;
      if(quarter===4){
        check(release && release.cik===cik && release.ticker===ticker && release.end===end &&
          release.filed>end && release.filed<=release.checked && release.checked<=data.reviewed &&
          /^\d{10}-\d{2}-\d{6}$/.test(release.accession),'December release '+end);
        // American files a joint release under the airline's CIK. Its statements cover the parent.
        const root='https://www.sec.gov/Archives/edgar/data/'+(ticker==='AAL'?4515:cik)+'/';
        const folder=root+release.accession.replaceAll('-','')+'/';
        const delta='https://ir.delta.com/news/news-details/'+(year+1)+
          '/Delta-Air-Lines-Announces-December-Quarter-and-Full-Year-'+year+'-Financial-Results/default.aspx';
        check(ticker==='DAL' ? release.source===delta :
          release.source.startsWith(folder) && /^[a-z0-9_-]+\.htm$/.test(release.source.slice(folder.length)),
          'December source '+end);
        check(keys.every(k=>Number.isSafeInteger(release[k])) && Number.isSafeInteger(release.asm) &&
          release.asm>0,'December amounts '+end);
      }
      const actual=release?{revenue:release.revenue,expense:release.expense,income:release.income}:amounts(year+['','-01-01','-04-01','-07-01'][quarter],end);
      const deltaASM=difference(current.cumulativeASM,quarter===1?0:previous.cumulativeASM);
      const asm=release?release.asm:current.quarterASM;
      check([asm,deltaASM].every(n=>n===null||Number.isSafeInteger(n)&&n>0),'capacity');
      const residuals=[...keys.map(k=>bridge[k]-actual[k]),difference(deltaASM,asm),actual.revenue-actual.expense-actual.income];
      check(residuals.every(n=>n===null||Math.abs(n)<=1) && actual.revenue>0 && actual.expense>0,'reconciliation '+end);
      return {ticker,year,quarter,end,filing,prior,cumulative,base,bridge,deltaASM,release,asm,...actual,residuals,
        margin:100*actual.income/actual.revenue,
        rasm:asm===null?null:100*actual.revenue/asm,casm:asm===null?null:100*actual.expense/asm};
    });
    return {ticker,name:company.name,rows,amendments:Object.values(filings).filter(f=>f.note)};
  });
}
