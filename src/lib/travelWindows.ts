type Day = {date:string; count?:number; status:string};
export type Holiday = {id:string; name:string; years:{year:number; days:Day[]}[]};
const fmt = (n:number) => n.toLocaleString('en-US');
const date = (d:string,weekday=false) => new Date(d+'T00:00:00Z').toLocaleDateString('en-US',
  {month:'short',day:'numeric',weekday:weekday?'short':undefined,timeZone:'UTC'});

export function labels(h:Holiday) {
  return h.years[0].days.map(d => h.id==='year-end' ? date(d.date) :
    new Date(d.date+'T00:00:00Z').toLocaleDateString('en-US',{weekday:'long',timeZone:'UTC'}));
}

export function selection(holidays:Holiday[], raw:string|null) {
  const match = raw?.match(/^([a-z-]+)\.(0|[1-9]\d?)\.([1-9]\d?)$/);
  const holiday = match && holidays.find(h=>h.id===match[1]);
  if (match && holiday && +match[2]+ +match[3]<=holiday.years[0].days.length)
    return {holiday,start:Number(match[2]),length:Number(match[3]),invalid:false};
  return {holiday:holidays.find(h=>h.id==='thanksgiving')!,start:4,length:3,invalid:raw!==null};
}

export function compare(h:Holiday,start:number,length:number) {
  if(!Number.isInteger(start)||!Number.isInteger(length)||length<1||start<0||
    h.years.some(y=>start+length>y.days.length)) throw new RangeError('Outside the holiday period');
  const windows=h.years.map(({year,days})=>{
    const span=days.slice(start,start+length);
    const missing=span.filter(d=>d.status==='Missing').length;
    const pending=span.filter(d=>d.status==='Beyond snapshot').length;
    const measured=span.filter(d=>d.count!==undefined);
    const complete=measured.length===length;
    const total=complete ? measured.reduce((n,d)=>n+d.count!,0) : undefined;
    const max=complete ? Math.max(...measured.map(d=>d.count!)) : undefined;
    const peaks=max===undefined ? [] : measured.filter(d=>d.count===max);
    const range=date(span[0].date)+(length===1?'':' to '+date(span[length-1].date));
    const coverage=[measured.length+'/'+length+' days',missing && missing+' missing',
      pending && pending+' beyond snapshot'].filter(Boolean).join(' · ');
    const peak=max===undefined?'Withheld':peaks.map(d=>date(d.date,true)).join(' and ')+' · '+fmt(max);
    return {year,span,total,max,range,coverage,peak};
  });
  const rows=windows.map(w=>{
    const earlier=windows.filter(v=>v.year<w.year && v.total!==undefined);
    const high=earlier.length ? Math.max(...earlier.map(v=>v.total!)) : undefined;
    const years=earlier.filter(v=>v.total===high).map(v=>v.year);
    const change=high && w.total!==undefined ? (w.total-high)*100/high : undefined;
    const delta=change===undefined?'':change===0?'Same total':Math.abs(change)<0.05?
      'Under 0.1% '+(change>0?'above':'below'):Math.abs(change).toFixed(1)+'% '+(change>0?'above':'below');
    const benchmark=high===undefined?'No earlier complete window':fmt(high)+' ('+years.join(', ')+')';
    return {...w,high,change,delta,benchmark,screenings:w.total===undefined?'Incomplete':fmt(w.total)};
  });
  const names=labels(h);
  const title=h.name+' · '+names[start]+(length>1?' through '+names[start+length-1]:'');
  return {rows,title,key:h.id+'.'+start+'.'+length};
}
