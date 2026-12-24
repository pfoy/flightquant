export const programs = ['737','767','777','787'] as const;
type Units = Record<typeof programs[number], number>;
export const orderPrograms = ['737','767','777','777X','787'] as const;
type OrderCounts = Record<typeof orderPrograms[number],number>;
type Balance = {end:string; cumulativeFirm:OrderCounts; undelivered:OrderCounts};
interface Quarter extends Balance {
  released:string; netOrders:number; deliveries:number; ytd:number;
  byProgram:Units; ytdByProgram:Units; intercompany:Pick<Units,'737'|'767'>;
  backlogUsdMillions:number; cancellationsYtdUsdMillions:number; results:string; filing:string;
}

function check(condition:boolean, detail:string) {
  if (!condition) throw new Error('Boeing quarterly review required for '+detail);
}
function date(value:string) {
  return /^\d{4}-\d\d-\d\d$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0,10)===value;
}

export function boeingSeries(data:{checked:string; opening:Balance; quarters:Quarter[]}) {
  check(date(data.checked) && data.quarters.length===3,'edition');
  check(data.opening.end==='2025-12-31','opening period');
  for(const balance of [data.opening,...data.quarters]){
    for(const field of [balance.cumulativeFirm,balance.undelivered]){
      check(!!field && Object.keys(field).length===orderPrograms.length &&
        orderPrograms.every(p=>Number.isSafeInteger(field[p]) && field[p]>=0),'order coverage');
    }
    check(orderPrograms.every(p=>balance.cumulativeFirm[p]>=balance.undelivered[p]),'firm balance');
  }
  let delivered=0, orders=0, internal=0;
  const seen=new Set<string>();
  const totals:Units={'737':0,'767':0,'777':0,'787':0};
  const rows=data.quarters.map((q,i)=>{
    check(q.end===['2026-03-31','2026-06-30','2026-09-30'][i] && date(q.released)
      && q.end<q.released && q.released<=data.checked,'period');
    for(const url of [q.results,q.filing]){
      check(/^https:\/\/www\.sec\.gov\/Archives\/edgar\/data\/12927\/\d{18}\/[a-z\d]+(?:-\d+)?\.htm$/.test(url)
        && !seen.has(url), 'SEC source');
      seen.add(url);
    }
    check(q.filing.endsWith('/ba-'+q.end.replaceAll('-','')+'.htm'),'filing period');
    check(Number.isSafeInteger(q.netOrders),'net orders');
    for(const value of [q.backlogUsdMillions,q.cancellationsYtdUsdMillions,q.deliveries,q.ytd,
      q.intercompany['737'],q.intercompany['767'],...Object.values(q.byProgram)])
      check(Number.isSafeInteger(value)&&value>=0,'units');
    check(Object.keys(q.byProgram).length===4 && Object.keys(q.ytdByProgram).length===4 &&
      Object.keys(q.intercompany).length===2,'program coverage');
    for(const p of programs){
      totals[p]+=q.byProgram[p];
      check(totals[p]===q.ytdByProgram[p],'cumulative '+p);
      if(p==='737'||p==='767') check(q.intercompany[p]<=q.byProgram[p],'intercompany');
    }
    check(programs.reduce((sum,p)=>sum+q.byProgram[p],0)===q.deliveries,'program total');
    delivered+=q.deliveries;
    check(q.ytd===delivered,'reported YTD deliveries');
    orders+=q.netOrders;
    const transfers=q.intercompany['737']+q.intercompany['767'];
    internal+=transfers;
    const opening=i===0?data.opening:data.quarters[i-1];
    const movements=orderPrograms.map(program=>{
      const start=opening.undelivered[program];
      const net=q.cumulativeFirm[program]-opening.cumulativeFirm[program];
      const end=q.undelivered[program];
      const units=start+net-end;
      check(units===(program==='777X'?0:q.byProgram[program]),'order reconciliation '+program);
      return {program,start,net,units,end};
    });
    const sum=(field:'start'|'net'|'units'|'end')=>movements.reduce((n,r)=>n+r[field],0);
    check(sum('net')===q.netOrders && sum('units')===q.deliveries,'order totals');
    return {...q,movements,openingUnits:sum('start'),closingUnits:sum('end'),quarter:'Q'+(i+1),transfers};
  });
  const changes=programs.map(program=>({program,delta:rows[2].byProgram[program]-rows[1].byProgram[program]}));
  return {rows,orders,delivered,internal,totals,changes};
}
