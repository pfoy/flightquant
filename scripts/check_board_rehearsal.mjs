// Exercise the actual board's expiry rules against an isolated rehearsal.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {faaStatus,weather,utc,freshness,windows} from '../src/lib/status.ts';
const directory=process.argv[2];
if(!directory)throw Error('Supply the run directory printed by rehearse_board.py');
const read=name=>JSON.parse(readFileSync(join(directory,name+'.json'),'utf8'));
const receipts=read('receipts');
assert.equal(receipts.length,4);
for(const [i,r] of receipts.entries()){
  assert.equal(r.file,'response-'+(i+1)+'.txt');
  assert.equal(new URL(r.url).origin,i%2?'https://aviationweather.gov':'https://nasstatus.faa.gov');
  assert.equal(createHash('sha256').update(readFileSync(join(directory,r.file))).digest('hex'),r.decodedSHA256);
}
const initial=read('initial'),failed=read('interrupted'),recovered=read('recovered');
for(const key of ['faa_status','metars']){
  assert.ok(Number.isFinite(utc(failed[key].failedAt)));
  assert.deepEqual(failed[key],{...initial[key],failedAt:failed[key].failedAt});
  assert.ok(!recovered[key].failedAt);
}
function states(snapshot){
  const {faa_status:f,metars:m}=snapshot;
  const now=Math.max(utc(f.fetchedAt),utc(m.fetchedAt));
  assert.equal(m.hubs.length,15);
  return new Map([['FAA',faaStatus(f,now).stamp],...m.hubs.map(h=>[h.icao,weather(m,h,now).stamp])]);
}
const first=states(initial),outage=states(failed),last=states(recovered);
assert.equal(last.size,16);
let repeated=0;
for(const [key,stamp] of last){
  const original=first.get(key);
  assert.equal(freshness(outage.get(key),outage.get(key).fetched),'failed');
  assert.ok(stamp.observed>=original.observed&&stamp.fetched>=original.fetched);
  assert.equal(stamp.failed,false);
  const cutoff=stamp.observed+windows[stamp.feed]*60000;
  assert.equal(freshness(stamp,stamp.fetched),stamp.fetched<cutoff?'recent':'expired');
  assert.equal(freshness(stamp,Math.max(stamp.fetched,cutoff)),'expired');
  if(stamp.observed===original.observed)repeated++;
}
console.log('Verified FAA and 15 station timestamps through failure and recovery.',repeated,'unchanged source times.');
