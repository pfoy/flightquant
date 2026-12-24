import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const page = readFileSync('dist/tsa/index.html','utf8');
assert.equal(page.split('id="local-screening"').length,2);
assert.ok(page.includes('href="#local-screening"'));
const section = page.split('id="local-screening"')[1].split('</section>')[0];
const destinations = [...section.matchAll(/href="([^"]+)"[^>]*>[^<]*?\(([A-Z]{3})\)/g)];
assert.equal(destinations.length,7);
assert.deepEqual(Object.fromEntries(destinations.map(([,url,code])=>[code,url])),{
  DFW:'https://www.dfwairport.com/security/',
  PHL:'https://www.phl.org/flights/security-information/checkpoint-hours',
  ORD:'https://www.flychicago.com/ohare/myflight/security/Pages/TSA.aspx',
  MDW:'https://www.flychicago.com/midway/myflight/security/Pages/tsa.aspx',
  SEA:'https://www.portseattle.org/Security',
  DEN:'https://www.flydenver.com/security/',
  SFO:'https://www.flysfo.com/passengers/flight-info/check-in-security'
});
assert.doesNotMatch(page,/plan for longer lines|far fewer people at the checkpoint/);
console.log('Seven official security links rendered without script dependencies');
