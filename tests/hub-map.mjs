import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const read=file=>readFileSync(file,'utf8');
const geometry=read('src/data/hubMap.json');
assert.equal(createHash('sha256').update(geometry).digest('hex'),'40fb4ff8b49cabf1018654fbc9a802fc248ca0bb7cdee3706afcbb02390249ca');
const {points,states}=JSON.parse(geometry);
assert.equal(Object.keys(states).length,49);
const stations=JSON.parse(read('docs/flagships/map-stations.json'));
assert.deepEqual(Object.keys(points).sort(),stations.map(s=>s.iataId).sort());
const html=read('dist/airports/index.html');
const map=html.split('id="hub-map"')[1].split('</section>')[0];
const order=(regex)=>[...html.matchAll(regex)].map(m=>m[1]);
assert.deepEqual(order(/data-hub="(\w+)"/g),order(/id="station-([A-Z]{3})"/g));
assert.equal(order(/data-hub="(\w+)"/g).length,15);
const stamps=s=>[...s.matchAll(/data-report="([^"]+)"/g)].map(m=>m[1]);
const faa=stamps(html.split('FAA report for the map and table')[1])[0];
for(const [code,[x,y]] of Object.entries(points)){
  const pin=map.split('data-hub="'+code+'"')[1].split('</a>')[0];
  assert.ok(pin.includes('aria-describedby="station-'+code+'"'));
  const point=map.split('data-point="'+code+'"')[1].split('</g>')[0];
  assert.ok(point.includes('cx="'+x+'" cy="'+y+'"'));
  const detail=map.split('data-detail="'+code+'"')[1].split('</article>')[0];
  const row=html.split('id="station-'+code+'"')[1].split('</tr>')[0];
  assert.deepEqual(stamps(detail),[...stamps(row),faa]);
  const notices=s=>[...s.matchAll(/href="#(faa-[^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(notices(detail),notices(row));
}
console.log('Verified all map coordinates, marker order, timestamp pairs and FAA notice links');
