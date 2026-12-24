import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {faaStatus,utc} from '../src/lib/status.ts';
import {hubNotices} from '../src/lib/hubNotices.ts';
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const records=read('src/data/faa_history.json').samples;
const sample=records[6],now=utc(sample.fetchedAt);
const r=faaStatus(sample,now);
const mco=hubNotices(r,'MCO',true);
assert.equal(mco.tags,'stop delay');
assert.deepEqual(mco.links.map(l=>l.label),['Ground Stop','Ground Delay','Departure Delay']);
assert.equal(hubNotices(r,'ATL',false).tags,'unavailable');
assert.equal(hubNotices(r,'LAX',true).tags,'limited');
const failed=faaStatus({...sample,failedAt:sample.fetchedAt},now);
assert.equal(hubNotices(failed,'ATL',true).message,'Prior report');
assert.equal(hubNotices(failed,'MCO',true).tags,'stop delay unavailable');
const html=readFileSync('dist/airports/index.html','utf8');
const board=read('src/data/faa_status.json');
const report=faaStatus(board,Date.now());
const table=html.split('id="metar-table"')[1].split('</table>')[0];
for(const row of table.split('<tr data-text="').slice(1)){
  const code=row.slice(0,3).toUpperCase();
  const result=hubNotices(report,code,faaStatus(board,Date.now(),code).available);
  assert.ok(row.includes(result.message));
  for(const link of result.links)assert.ok(row.includes('href="#'+link.id+'"'));
}
console.log('Hub links, overlapping programs, failed refresh and limited coverage passed');
