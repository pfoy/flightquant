import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {parse} from 'parse5';
import assert from 'node:assert/strict';
const read=p=>readFileSync('dist/'+p,'utf8');
const scopes=['airports','airlines','airline-quarters','aircraft','on-time','tsa','weekly','airport-codes','calculators/flight-delay-compensation'];
for(const folder of ['airlines','airports'])for(const item of readdirSync('dist/'+folder,{withFileTypes:true}))if(item.isDirectory())scopes.push(folder+'/'+item.name);
const issues=[],targets=new Map(),evidence=new Set(),sizes=[];
let regions=0,controls=0,fragments=0;
for(const scope of scopes){
  const html=read(scope+'/index.html');
  const ids=new Set(),labels=new Set(),needed=[],assets=new Set();
  const fail=msg=>issues.push(scope+' '+msg);
  let headings=0;
  function walk(node,insideLabel=false){
    const tag=node.tagName;
    const a=Object.fromEntries((node.attrs??[]).map(r=>[r.name,r.value]));
    if(a.id){if(ids.has(a.id))fail('duplicate '+a.id);ids.add(a.id)}
    if(tag==='html'&&a.lang!=='en')fail('language');
    if(tag==='h1')headings++;
    if(tag==='label'&&a.for)labels.add(a.for);
    if(['select','input','textarea'].includes(tag)&&a.type!=='hidden'){
      controls++;
      if(!insideLabel&&!a['aria-label']&&!a['aria-labelledby'])needed.push(a.id);
    }
    if(tag==='img'&&a.alt===undefined)fail('missing alt '+a.src);
    if(a.class?.split(' ').includes('table-wrap')){
      regions++;
      if(a.tabindex!=='0'||a.role!=='region'||!(a['aria-label']||a['aria-labelledby']))fail('unlabelled table region');
    }
    if(a['aria-labelledby'])for(const id of a['aria-labelledby'].split(/\s+/))needed.push('#'+id);
    if(tag==='a'&&a.href?.startsWith('https://'))evidence.add(a.href.split('#')[0]);
    if(tag==='a'&&a.href?.includes('#')&&!a.href.includes('://')){
      const url=new URL(a.href,'https://flightquant.com/'+scope+'/');
      if(/^#[\w-]+$/.test(url.hash)){
        const path=url.pathname.slice(1)+'index.html';
        if(!targets.has(path)&&existsSync('dist/'+path))targets.set(path,new Set([...read(path).matchAll(/\sid="([^"]+)"/g)].map(m=>m[1])));
        fragments++;
        if(!targets.get(path)?.has(url.hash.slice(1)))fail('missing '+a.href);
      }
    }
    if(tag==='script'&&a.src?.startsWith('/_astro/'))assets.add(a.src.slice(1));
    if(tag==='link'&&a.rel==='stylesheet'&&a.href?.startsWith('/_astro/'))assets.add(a.href.slice(1));
    for(const child of node.childNodes??[])walk(child,insideLabel||tag==='label');
  }
  walk(parse(html));
  if(headings!==1||!ids.has('main-content')||!html.includes('href="#main-content"'))fail('heading or skip target');
  if(!html.includes('name="viewport"'))fail('viewport');
  for(const id of needed)if(!id||!(id.startsWith('#')?ids.has(id.slice(1)):labels.has(id)))fail('label '+id);
  sizes.push([scope,Buffer.byteLength(html),gzipSync(html).length+[...assets].reduce((n,p)=>n+gzipSync(read(p)).length,0)]);
}
console.log({pages:scopes.length,regions,controls,fragments,externalURLs:evidence.size});
console.table(sizes.sort((a,b)=>b[2]-a[2]).slice(0,6));
if(process.argv.includes('--sources'))console.log([...evidence].sort().join('\n'));
assert.deepEqual(issues,[]);
