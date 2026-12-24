import {board, checked, airportLabel} from '../../lib/departureBoard';
import evidence from '../../data/departureChecks.json';

// Only export the two measures printed in DOT Table 5, at its own precision.
export function GET(){
  const rows=[['flight_month','airport_code','airport_name','scheduled_departures','on_time_departure_pct','dot_table_5_pdf']];
  for(const period of checked){
    const ref=evidence.months.find(r=>r.month===period.month)!;
    for(const code of Object.keys(period.links).sort()){
      const [,count,share]=ref.airports[code as keyof typeof ref.airports];
      if(!board?.codes.includes(code))throw Error('Unmatched airport '+code);
      rows.push([period.month,code,airportLabel(code),String(count),share.toFixed(1),period.links[code]]);
    }
  }
  const csv=rows.map(row=>row.map(v=>/[",\r\n]/.test(v)?'"'+v.replaceAll('"','""')+'"':v).join(',')).join('\r\n');
  return new Response(csv+'\r\n',{headers:{'Content-Type':'text/csv; charset=utf-8'}});
}
