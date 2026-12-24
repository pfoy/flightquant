import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {archive,changes} from '../src/lib/faaChanges.ts';

const {samples}=JSON.parse(readFileSync('src/data/faa_history.json'));
const [a,b]=samples;
const now=Date.parse(b.fetchedAt);
const events=[...a.events].reverse();
const pair=diff=>changes([a,{...b,events,...diff}],now);
assert.equal(pair({})[0].removed.length,0);
assert.equal(pair({})[0].added.length,0);
for(const diff of [{parseOk:false},{activeCount:999},{failedAt:b.fetchedAt},{coverage:[]},{observedAt:a.observedAt}])
  assert.deepEqual(pair(diff),[]);
assert.equal(changes([a,b],now-1).length,0);
assert.equal(changes([a,b],now,'ZZZ').length,0);
const stop=events.find(e=>e.type==='Ground Stop');
const revised={...stop,maxDelay:'Later'};
const extra=pair({events:[...events,stop],activeCount:events.length+1})[0];
assert.deepEqual(extra.added,[stop]);
const updated=pair({events:events.map(e=>e===stop?revised:e)})[0];
assert.deepEqual(updated.removed,[stop]);
assert.deepEqual(updated.added,[revised]);
assert.equal(changes([a,{...b,parseOk:false},samples[2]],Date.parse(samples[2].fetchedAt)).length,0);
const board=readFileSync('dist/airports/index.html','utf8');
assert.ok(board.includes('FAA report history'));
assert.ok(board.includes('No differences between these two samples.'));
console.log('FAA history validation, coverage, reordering, duplicates, revisions and rendered archive passed');
const mia=changes(samples,Date.parse(samples[6].fetchedAt),'MIA')[0];
assert.equal(mia.added.length,1);
assert.equal(mia.added[0].type,'Ground Stop');
assert.equal(mia.removed.length,0);
assert.deepEqual(changes(samples,Date.parse(samples[6].fetchedAt),'MCO')[0].added,[]);
const profile=readFileSync('dist/airports/mia/index.html','utf8');
if(samples.length===7) assert.ok(profile.includes('MIA · Ground Stop · thunderstorms · Listed end 11:45 am EST'));

const review=rows=>archive(rows,Date.parse('2026-12-15T00:00:00Z'));
const history=review(samples.slice(0,7));
assert.equal(history.reports,7);
assert.equal(history.pairs.length,6);
assert.equal(history.listings.length,12);
assert.equal(history.listings[0].row.airport,'MIA');
assert.equal(history.listings[0].count,1);
assert.equal(history.listings[0].first.fetched,Date.parse('2026-12-14T15:46:22Z'));
assert.equal(history.expires,Date.parse('2026-12-14T15:51:08Z'));
assert.ok(history.listings.slice(1).every(l=>l.count===7));
assert.equal(review([a,{...a,events},b]).reports,2);
assert.equal(review([a,{...b,events:[...events,stop],activeCount:events.length+1}]).listings.find(l=>l.row.type==='Ground Stop').copies,2);
for(const rows of [[a,samples[6]],[a,{...b,gapBefore:a.fetchedAt}],
  [a,{...b,coverage:['MIA']}],[a,{...b,parseOk:false},samples[2]],
  [a,{...b,fetchedAt:a.fetchedAt},samples[2]],[b,a,samples[2]],
  [a,{...b,fetchedAt:'2026-12-14T15:45:10Z'}]]){
  const gap=review(rows);
  assert.ok(gap.interrupted);
  assert.equal(gap.pairs.length,0);
  assert.equal(gap.reports,1);
  assert.ok(gap.listings.every(l=>l.count===1));
}
const restriction=events.find(e=>e.kind==='restriction');
const revision={...restriction,maxDelay:'Revised end'};
const changed=review([a,{...b,events:events.map(e=>e===restriction?revision:e)}]);
assert.equal(changed.listings[0].count,1);
assert.deepEqual(changed.pairs[0].removed,[restriction]);
assert.deepEqual(changed.pairs[0].added,[revision]);
if(samples.length===7){
  assert.ok(profile.includes('First seen 2026-12-14 15:46:22 UTC'));
  assert.ok(profile.includes('2026-12-14 15:51:08 UTC'));
  assert.ok(profile.includes('Already present in the first sample'));
}

const archiveNow=archive(samples,Date.parse(samples.at(-1).fetchedAt));
assert.equal(archiveNow.timeline.length,samples.length);
const dec17=archiveNow.timeline.find(r=>r.time===Date.parse('2026-12-17T09:41:41Z'));
assert.match(dec17.boundary,/expired/);
assert.deepEqual(dec17.first,[]);
assert.equal(dec17.fetched-Date.parse('2026-12-17T09:41:41Z'),25000);
assert.ok(!archiveNow.pairs.some(p=>p.from<dec17.time&&p.to>=dec17.time));
assert.equal(history.timeline[0].first[0].airport,'MIA');
assert.match(review([a,{...b,gapBefore:a.fetchedAt}]).timeline[0].boundary,/Missed/);
assert.equal(review([a,{...a,events},b]).timeline.length,2);
assert.match(review([a,{...b,parseOk:false},samples[2]]).timeline[0].boundary,/Invalid/);
assert.equal(changed.timeline[0].first[0].maxDelay,'Revised end');
assert.match(profile,/Earlier report expired before collection/);
assert.match(profile,/New since preceding sample · MIA · Ground Stop/);
assert.ok(!profile.includes('MCO · Ground Stop'));
