import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {issuerQuarters} from '../src/lib/issuerQuarters.ts';
import {operatorQuarters,quarterComparison} from '../src/lib/operatorQuarters.ts';
import {industryTrends} from '../src/lib/industry.ts';

const read=name=>JSON.parse(readFileSync('src/data/'+name+'.json'));
const companies=issuerQuarters(read('issuerQuarters'));
const operations=operatorQuarters(read('operatorReports'),companies);
const periods=quarterComparison(companies,operations);
const trends=industryTrends(periods);
assert.deepEqual([trends.opposite,trends.compared,trends.total],[10,16,16]);
assert.deepEqual(trends.groups.map(r=>[r.up,r.down]),[
  [['Southwest'],['American']],
  [['Southwest'],['American','Delta','United']],
  [['American','United','Southwest'],[]],
  [['Southwest'],[]]
]);
const page=readFileSync('dist/airline-quarters/index.html','utf8');
assert.ok(page.includes('10 of 16 comparisons moved in opposite directions'));
for(const group of trends.groups){
  assert.ok(page.includes('href="#match-'+group.id+'"'));
  assert.equal(page.split('id="match-'+group.id+'"').length,2);
}
const partial=structuredClone(operations);
partial[3].reports.pop();
const cut=industryTrends(quarterComparison(companies,partial));
assert.deepEqual([cut.opposite,cut.compared,cut.total],[8,12,16]);
assert.equal(cut.groups[0].compared,0);
const flat=structuredClone(periods);
flat[0].rows[0].change.margin=-0.004;
flat[0].rows[3].change.onTime=-0.004;
assert.equal(industryTrends(flat).groups[0].opposite,0);
assert.equal(industryTrends(periods.slice(4)).compared,0);
console.log('16 year-over-year comparisons, both directions, incomplete and rounded-flat cases passed');
