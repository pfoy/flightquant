import rows from '../data/airportCodes.json';

export function GET(){
  const quote=(v:string)=>'"'+v.replaceAll('"','""')+'"';
  const lines=rows.map(r=>[r.faa,r.icao,r.name,r.city,r.state,r.region,'2026-12-24'].map(quote).join(','));
  return new Response(['FAA,ICAO,Airport,Associated city,State code,State or territory,Effective date',...lines,''].join('\r\n'),{
    headers:{'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="us-airport-codes-2026-12-24.csv"'}
  });
}
