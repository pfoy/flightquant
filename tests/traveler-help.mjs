import {readFileSync,readdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const root='dist/airports';
const pages=['',...readdirSync(root).filter(name=>/^[a-z]{3}$/.test(name))];
assert.equal(pages.length,16);
const tool='/calculators/flight-delay-compensation/';
const calculator=readFileSync('dist'+tool+'index.html','utf8');
const destinations=[
  'https://www.aa.com/travelInformation/flights/status',
  'https://www.delta.com/flightstatus/search',
  'https://www.flyfrontier.com/travel/my-trips/flight-status',
  'https://www.jetblue.com/help/flight-status',
  'https://www.southwest.com/air/flight-status/',
  'https://www.united.com/en/us/flightstatus',
  'https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard',
  'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds'
];
let rows=0;
for(const page of pages){
  const html=readFileSync(root+'/'+page+'/index.html','utf8');
  const sections=html.split('id="flight-help"');
  assert.equal(sections.length,2);
  const help=sections[1].split('</section>')[0];
  const links=[...help.matchAll(/<a href="([^"]+)"([^>]*)>/g)];
  assert.deepEqual(links.map(m=>m[1]),[...destinations,tool+'#airline-care',tool+'#rights-sources',tool+'#check-rights',tool+'#trip-record']);
  for(const [,url,attrs] of links){
    if(url.startsWith('https:'))assert.match(attrs,/rel="noreferrer"/);
    else assert.ok(calculator.includes('id="'+url.split('#')[1]+'"'));
  }
  assert.ok(sections[0].includes('href="#flight-help"'));
  for(const [row] of html.matchAll(/<tr id="faa-[^]*?<\/tr>/g)){
    assert.ok(row.includes('href="#flight-help"'));
    rows++;
  }
}
console.log(pages.length+' pages and '+rows+' listing links verified');
