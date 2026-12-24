import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
import sharp from 'sharp';
import {join} from 'node:path';
const read=p=>readFileSync(p,'utf8');
const paths=dir=>readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile()).map(f=>join(f.parentPath,f.name));
for(const dir of ['src','content'])if(existsSync(dir))for(const p of paths(dir))assert.ok(!read(p).includes('\u2014'),p);
const files=paths('dist');
const pages=files.filter(p=>p.endsWith('.html'));
for(const p of pages){
 const body=read(p);
 assert.doesNotMatch(body,/\u2014|&mdash;|&#(?:8212|x2014);|some feeds did not refresh|refresh failed|refresh failure|failed to refresh|\/watchlist\/|saved-pairs|localStorage/i,p);
 const robots=body.match(/<meta name="robots" content="([^"]+)"/)?.[1];
 assert.ok(robots&&(/noindex/.test(robots)||robots.includes('max-image-preview:large')),p);
}
const images=files.filter(p=>/\.(jpe?g|png|gif|webp|avif|svg)$/i.test(p));
sharp.concurrency(1);
for(const p of images)await sharp(p,{failOn:'error'}).resize(2,2).raw().toBuffer();
console.log(pages.length,'pages and',images.length,'decoded images passed');
