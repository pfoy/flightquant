import {strict as assert} from 'node:assert';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {compareNewsroom} from '../scripts/check_newsroom.mjs';

const tmp=mkdtempSync(join(tmpdir(),'fq-news-test-'));
const before=join(tmp,'before'),after=join(tmp,'after');
function build(root,{text='Copy',date='2026-12-14',image='pixels',name='story',nav='Home'}={}){
  const folder=join(root,'news',name);
  mkdirSync(folder,{recursive:true});
  mkdirSync(join(root,'images'),{recursive:true});
  writeFileSync(join(root,'images/photo.jpg'),image);
  writeFileSync(join(folder,'index.html'),`<script type="application/ld+json">{"@type":"NewsArticle","datePublished":"${date}"}</script>
    <nav>${nav}</nav><article class="article-wrap"><img src="/images/photo.jpg"><p>${text}</p></article>
    <article class="news-card">Related</article>`);
}
try{
  build(before);
  build(after,{nav:'New navigation'});
  assert.deepEqual(compareNewsroom(before,after),{articles:1,images:1});
  assert.throws(()=>compareNewsroom(before,before),/distinct/);
  for(const [changes,reason] of [[{text:'Edit'},/story\/ article/],[{date:'2025-01-01'},/story\/ schema/],
    [{image:'replaced'},/story\/ images/],[{name:'added'},/membership/]]){
    build(after,changes);
    assert.throws(()=>compareNewsroom(before,after),reason);
  }
  console.log('Newsroom body, schema, image and membership checks passed');
}finally{rmSync(tmp,{recursive:true,force:true})}
