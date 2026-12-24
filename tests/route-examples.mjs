import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const page=readFileSync('dist/methodology/index.html','utf8').replace(/<script\b[^]*?<\/script>/g,'');
const examples=page.split('id="route-examples"')[1].split('</section>')[0];
assert.ok(page.includes('id="route-comparisons"'));
assert.equal((examples.match(/<summary\b/g)||[]).length,4);
assert.equal((examples.match(/<caption\b/g)||[]).length,4);
for(const value of ['invented schedules','1 shared month','40 schedules each','77.5% to 82.5%',
                    '+17.5 percentage points','-8.3 when every month counts equally'])
  assert.ok(examples.includes(value),value);
console.log('Verified four script-free route examples, coverage, bounds and monthly weighting');
