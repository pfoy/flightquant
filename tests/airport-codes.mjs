import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => readFileSync(file, 'utf8');
const records = JSON.parse(read('src/data/airportCodes.json'));
const page = read('dist/airport-codes/index.html');
const [, ...rows] = read('dist/airport-codes.csv').trimEnd().split(/\r?\n/);
assert.equal(records.length, 435);
assert.equal(new Set(records.map(a => a.faa)).size, records.length);
assert.deepEqual(records.filter(a => !a.icao).map(a => a.faa), ['1G4']);
assert.deepEqual(rows, records.map(a =>
  [a.faa,a.icao,a.name,a.city,a.state,a.region,'2026-12-24']
    .map(field => '"' + field.replaceAll('"','""') + '"').join(',')));
for (const a of records) assert.ok(page.includes('id="code-' + a.faa + '"'));
assert.equal(page.match(/href="\/airports\/[a-z]{3}\/"/g).length,15);
assert.equal(page.match(/href="\/on-time\/\?clock=/g).length,30);
for (const file of ['sitemap-index.xml','search-index.json']) {
  const index = read('dist/' + file);
  assert.ok(index.includes('/airport-codes/'));
  assert.ok(!index.includes('/watchlist/'));
}
