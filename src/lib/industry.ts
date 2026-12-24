import type {quarterComparison} from './operatorQuarters';

type Periods=ReturnType<typeof quarterComparison>;
export function industryTrends(periods:Periods){
  const groups=periods.filter(p=>p.previousId).map(p=>{
    const matched=p.rows.filter(r=>r.change);
    const names=(sign:number)=>matched.filter(({change:d})=>d &&
      // Use the same precision as the cards. A displayed zero has no direction.
      sign*Number(d.margin.toFixed(2))>0 && sign*Number(d.onTime.toFixed(2))<0
    ).map(r=>r.operator.replace(/ Air(lines| Lines)$/,''));
    const up=names(1),down=names(-1);
    return {id:p.id,label:'Q'+p.quarter+' '+p.year,up,down,
      compared:matched.length,total:p.rows.length,opposite:up.length+down.length};
  });
  const sum=(key:'opposite'|'compared'|'total')=>groups.reduce((n,g)=>n+g[key],0);
  return {groups,compared:sum('compared'),opposite:sum('opposite'),total:sum('total')};
}
