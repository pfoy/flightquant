type Highlight={customer:string|null; family:string; units:number};
type Entry={period:string; published:string|null; source:string; gross:number; deliveries:number};
type Month=Entry & {checked:string; customers:number|null; order?:Highlight; delivery?:Highlight; rolling?:boolean; post?:string; embed?:string; revision?:string};
type Report=Entry & {published:string; net:number; backlog:number; adjustment:number; families:Record<string,number>};
type Series={year:number; manufacturer:string; reviewed:string; through:string; months:Month[]; reports:Report[];
  opening:{period:string;published:string;source:string;backlog:number}};

function check(ok:unknown,reason:string):asserts ok {
  if(!ok) throw new Error('Aircraft activity: '+reason);
}
const count=(n:number)=>Number.isSafeInteger(n)&&n>=0;
const date=(s:string)=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const source=(url:string)=>/^https:\/\//.test(url)&&new URL(url).pathname.length>1;
export const families=['A220','A320','A330','A350'] as const;

export function activity(data:Series) {
  const {year,through,months,reports,opening,reviewed}=data;
  const period=(i:number)=>year+'-'+String(i).padStart(2,'0');
  check(data.manufacturer==='Airbus'&&date(reviewed)&&through>=period(1)&&through<=period(12)&&date(through+'-01')&&through<reviewed.slice(0,7),'scope');
  check(opening.period===(year-1)+'-12'&&count(opening.backlog)&&source(opening.source)&&date(opening.published)
    &&opening.published>opening.period+'-31'&&opening.published<=reviewed,'opening release');
  const vintages=new Map<string,Month[]>();
  for(const row of months){
    check(date(row.period+'-01')&&row.period>=period(1)&&row.period<=through&&source(row.source),'monthly source');
    check(date(row.checked)&&row.checked.slice(0,7)>row.period&&row.checked<=reviewed,'review date');
    check(row.published===null||(date(row.published)&&row.published.slice(0,7)>row.period&&row.published<=row.checked),'monthly release date');
    if(row.post || row.embed){
      check(row.published && /^https:\/\/x\.com\/Airbus\/status\/[0-9]{19}$/.test(row.post??row.source),
        'dated Airbus post');
      if(row.embed)check(!row.post && source(row.embed),'embedded post');
    }
    check(count(row.gross)&&count(row.deliveries)&&(row.customers===null||count(row.customers)&&row.customers<=row.deliveries),'monthly counts');
    for(const key of ['order','delivery'] as const){
      const h=row[key];
      if(h) check((h.customer===null||h.customer.trim())&&h.family.trim()&&count(h.units)&&h.units>0&&
        h.units<=(key==='order'?row.gross:row.deliveries),'customer highlight');
    }
    const history=vintages.get(row.period)??[];
    if(history.length)check(row.checked>history[history.length-1].checked&&row.revision?.trim(),'revision date and explanation');
    history.push(row);
    vintages.set(row.period,history);
  }
  const calendar=Array.from({length:Number(through.slice(5))},(_,i)=>{
    const history=vintages.get(period(i+1))??[];
    return {period:period(i+1),current:history.at(-1),earlier:history.slice(0,-1)};
  });
  const quarters=reports.map((r,i)=>{
    const prev=reports[i-1];
    check(r.period===period(3*(i+1))&&r.period<=through&&date(r.published)&&r.published.slice(0,7)>r.period&&
      r.published<=reviewed&&source(r.source),'quarter sequence');
    check([r.gross,r.deliveries,r.backlog].every(count)&&Number.isSafeInteger(r.net)&&r.net<=r.gross&&
      Number.isSafeInteger(r.adjustment)&&opening.backlog+r.net-r.deliveries+r.adjustment===r.backlog,'backlog reconciliation');
    const gross=r.gross-(prev?.gross??0),net=r.net-(prev?.net??0),deliveries=r.deliveries-(prev?.deliveries??0);
    check(count(gross)&&count(deliveries)&&gross>=net,'quarter totals');
    const units=families.map(f=>r.families[f]-(prev?.families[f]??0));
    check(Object.keys(r.families).length===families.length&&units.every(count)&&units.reduce((a,b)=>a+b,0)===deliveries,'family reconciliation');
    const covered=calendar.slice(3*i,3*i+3).flatMap(m=>m.current?[m.current]:[]);
    const partialGross=covered.reduce((n,m)=>n+m.gross,0);
    const partialDeliveries=covered.reduce((n,m)=>n+m.deliveries,0);
    check(covered.length===3 ? partialGross===gross && partialDeliveries===deliveries :
      partialGross<=gross && partialDeliveries<=deliveries,'monthly reconciliation');
    const missing=calendar.slice(3*i,3*i+3).filter(m=>!m.current).map(m=>m.period);
    const unallocated=missing.length ? {missing,gross:gross-partialGross,deliveries:deliveries-partialDeliveries} : null;
    return {report:r,unallocated,gross,net,cancellations:gross-net,deliveries,units,coverage:covered.length,
      adjustment:r.adjustment-(prev?.adjustment??0),opening:prev?.backlog??opening.backlog};
  });
  // A report restores a known total even when the intervening months are missing.
  let running:{gross:number;deliveries:number}|null={gross:0,deliveries:0};
  const cumulative=calendar.map(({period,current})=>{
    const report=reports.find(r=>r.period===period);
    running=running && current ? {
      gross:running.gross+current.gross,
      deliveries:running.deliveries+current.deliveries
    } : null;
    const matched=!!report && !!running;
    if(report){
      if(running) check(running.gross===report.gross&&running.deliveries===report.deliveries,'cumulative reconciliation');
      running={gross:report.gross,deliveries:report.deliveries};
    }
    return {period,report,matched,total:running};
  });
  return {calendar,quarters,cumulative};
}

// Customer disclosures cross-check selected orders. They never enter the monthly sums.
export function customerOrders(calendar:ReturnType<typeof activity>['calendar']){
  const cases=[
    {period:'2026-03',customer:'Atlas Air Worldwide',units:20,family:'A350F'},
    {period:'2026-06',customer:'SAS',units:18,family:'A330neo'},
    {period:'2026-07',customer:'SMBC Aviation Capital',units:65+35,family:'A320neo Family'}
  ];
  return cases.map(({period,customer,units,family})=>{
    const row=calendar.find(m=>m.period===period)?.current;
    check(row?.order?.customer===customer && row.order.units===units && row.order.family===family,
      'review customer evidence for '+period);
    return {period,customer,units,family,source:row.source,gross:row.gross,
      share:(units*100/row.gross).toFixed(1),remaining:row.gross-units};
  });
}

// Both releases already include the same reversal in their adjusted totals.
export function adjustmentExample(data:typeof import('../data/airbusAdjustment.json')){
  const {november:n,annual:y}=data;
  const r=n.reversal;
  check(n.period==='2022-11' && y.period==='2022-12' && r.period==='2021-12' &&
    date(data.checked) && date(n.published) && date(y.published) &&
    n.published>n.period+'-30' && n.published<y.published &&
    y.published>y.period+'-31' && y.published<=data.checked,'adjustment dates');
  check(source(n.source) && source(y.source) && n.source!==y.source &&
    r.family==='A350-900' && r.customer==='Aeroflot','adjustment evidence');
  check([n.orders,n.cancellations,n.deliveries,n.backlog,n.ytdBefore,n.ytdAdjusted,r.units,
    y.gross,y.net,y.opening,y.backlog,y.adjustedDeliveries,...families.map(f=>y.families[f])].every(count)
    && n.deliveries<=n.ytdBefore && r.units>0 && n.orders>=n.cancellations && y.gross>=y.net,
    'adjustment counts');
  check(n.ytdBefore-r.units===n.ytdAdjusted && y.adjustedDeliveries>=n.ytdAdjusted &&
    families.reduce((sum,f)=>sum+y.families[f],0)===y.adjustedDeliveries,'adjusted deliveries');
  const before=y.adjustedDeliveries+r.units;
  check(y.opening+y.net-before===y.backlog,'adjusted backlog');
  return {december:y.adjustedDeliveries-n.ytdAdjusted, before, novemberNet:n.orders-n.cancellations};
}
