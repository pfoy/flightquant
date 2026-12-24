import {AIRLINES,months} from './ontime';
import data from '../data/carrierChecks.json';
import reports from '../data/operatorReports.json';
import {reconcileCarriers} from './carrierChecks';

// DOT uses the full reporting name. Earlier months also contain HA and NK.
const issues=data.months.map(issue=>{
  const carriers:Record<string,typeof issue.total>={};
  for(const [name,row] of Object.entries(issue.carriers)){
    if(!row)throw Error('Missing carrier observation '+name);
    carriers[name]=row;
  }
  return {...issue,carriers};
});
export const carrierBoard=reconcileCarriers(issues,reports.months,months,{...AIRLINES,B6:'JetBlue Airways'});
