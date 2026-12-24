// Compare two built sites. Navigation, current data and related tools may change outside an article.
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,realpathSync} from 'node:fs';
import {join,relative,sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parse} from 'parse5';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
function local(root,path){
  const file=realpathSync(join(root,path));
  if(relative(root,file).split(sep)[0]==='..')throw Error('Asset outside bundle');
  return readFileSync(file);
}

function collect(root){
  const result={};
  const stories=readdirSync(join(root,'news'),{withFileTypes:true}).filter(d=>d.isDirectory());
  if(!stories.length)throw Error('Empty newsroom');
  for(const {name} of stories){
    const html=local(root,join('news',name,'index.html')).toString('utf8');
    const articles=[],schema=[],images={};
    function visit(node,inside=false){
      const attrs=Object.fromEntries((node.attrs??[]).map(a=>[a.name,a.value]));
      if(node.tagName==='article'&&attrs.class?.split(/\s+/).includes('article-wrap')){
        const {startTag,endTag}=node.sourceCodeLocation;
        if(!endTag)throw Error('Unclosed article '+name);
        articles.push(digest(html.slice(startTag.startOffset,endTag.endOffset)));
        inside=true;
      }
      if(node.tagName==='script'&&attrs.type==='application/ld+json'){
        const raw=node.childNodes.map(n=>n.value).join('');
        if(JSON.parse(raw)['@type']==='NewsArticle')schema.push(digest(raw));
      }
      if(inside&&node.tagName==='img'){
        if(!attrs.src?.startsWith('/images/'))throw Error('Review image source '+name);
        images[attrs.src]=digest(local(root,attrs.src));
      }
      for(const child of node.childNodes??[])visit(child,inside);
    }
    visit(parse(html,{sourceCodeLocationInfo:true}));
    if(articles.length!==1||schema.length!==1||!Object.keys(images).length)
      throw Error('Incomplete article, schema or images for '+name);
    result['/news/'+name+'/']={article:articles[0],schema:schema[0],images};
  }
  return result;
}

export function compareNewsroom(reference,candidate){
  const before=realpathSync(reference),after=realpathSync(candidate);
  if(before===after)throw Error('Provide distinct bundles');
  const a=collect(before),b=collect(after);
  const changed=[];
  for(const path of new Set([...Object.keys(a),...Object.keys(b)])){
    if(!a[path]||!b[path])changed.push(path+' membership');
    else for(const field of ['article','schema','images'])
      if(JSON.stringify(a[path][field])!==JSON.stringify(b[path][field]))changed.push(path+' '+field);
  }
  if(changed.length)throw Error('Review newsroom differences\n'+changed.join('\n'));
  return {articles:Object.keys(a).length,images:new Set(Object.values(a).flatMap(r=>Object.keys(r.images))).size};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  if(process.argv.length!==4)throw Error('Usage: node scripts/check_newsroom.mjs REFERENCE_DIST CANDIDATE_DIST');
  console.log(compareNewsroom(process.argv[2],process.argv[3]));
}
