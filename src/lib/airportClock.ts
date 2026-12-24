export const clockCodes='ATL AUS BNA BOS BWI CLT DCA DEN DFW DTW EWR FLL IAD IAH JFK LAS LAX LGA MCO MDW MIA MSP ORD PHL PHX SAN SEA SFO SLC TPA'.split(' ');
type Issue={month:string;source:string;page:number};
type Extra={month:string;airport:string;page:number;departure:number};
type Totals={month:string;airports:Record<string,{departure:number}>};
export const hours=Array.from({length:17},(_,i)=>String(i+6).padStart(2,'0')).concat('23-05');
export function airportClock(csv:string,reports:Issue[],totals:Totals[],extra:Extra[]){
  const [header,...lines]=csv.trim().split(/\r?\n/);
  if(header!==['month','page','airport',...hours,'total'].join(','))throw Error('Table 4 header');
  const codes=clockCodes;
  if(extra.length!==totals.length*2)throw Error('Table 5 supplemental coverage');
  const editions=totals.map(({month,airports},i)=>{
    const issues=reports.filter(r=>r.month===month);
    const issue=issues[0];
    if(issues.length!==1||![29,33].includes(issue.page)||month!==new Date(Date.UTC(2025,8+i,1)).toISOString().slice(0,7)||
      !/^https:\/\/www\.transportation\.gov\/sites\/dot\.gov\/files\/[^?#]+\.pdf$/.test(issue.source))
      throw Error('Table 4 issue '+month);
    const rows=codes.map((code,j)=>{
      const [date,page,id,...rates]=(lines[i*codes.length+j]??'').split(',');
      const panel=(issue.page===33?21:19)+(j<16?0:1);
      if(date!==month||id!==code||page!==String(panel)||rates.length!==19||
        !rates.every(s=>/^(?:\d{1,2}\.\d|100\.0)$/.test(s)))throw Error('Table 4 row '+month+' '+code);
      const values=rates.map(Number);
      // DOT includes Dulles and Tampa in place of Love Field and Portland.
      const supplemental=extra.filter(r=>r.month===month&&r.airport===code);
      const outside=code==='IAD'||code==='TPA';
      const total=outside?supplemental[0]:airports[code];
      if(supplemental.length!==Number(outside)||total?.departure!==values[18]||
         (outside&&(!Number.isInteger(supplemental[0].page)||supplemental[0].page<=panel||supplemental[0].page>=issue.page)))
        throw Error('Table 5 mismatch '+month+' '+code);
      return {page:panel,values};
    });
    return {month,source:issue.source,rows};
  });
  if(editions.length!==13||lines.length!==390)throw Error('Incomplete Table 4 coverage');
  return {codes,editions};
}

export const bandLabel=(hour:string)=>hour==='23-05'?'23:00–05:59':hour+':00–'+hour+':59';
export const printedRate=(rate:number)=>rate.toFixed(1)+'%'+(rate===0?'*':'');

export function clockHistory(clock:ReturnType<typeof airportClock>,code:string,band:string){
  const column=clock.codes.indexOf(code),index=hours.indexOf(band);
  if(column<0||index<0)throw Error('Invalid airport or time band');
  return [...clock.editions].reverse().map(({month,source,rows})=>{
    const row=rows[column];
    return {month,source:source+'#page='+row.page,rate:printedRate(row.values[index]),
      total:row.values[hours.length].toFixed(1)+'%'};
  });
}
