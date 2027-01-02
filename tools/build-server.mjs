import {readFileSync,writeFileSync,mkdirSync,readdirSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {extname} from 'node:path';
import assert from 'node:assert/strict';
const types={'.glb':'model/gltf-binary','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.woff':'font/woff','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg'};
const text=file=>readFileSync(file,'utf8');
const assets={};
function visit(path=''){
 for(const name of readdirSync('dist/'+path).sort()){
  if(name.startsWith('.')||name==='server')continue;
  const item=path+name;
  if(statSync('dist/'+item).isDirectory()){visit(item+'/');continue}
  const ext=extname(name),mime=types[ext];assert(mime,item);
  let raw=readFileSync('dist/'+item);
  if(item==='index.html')raw=Buffer.from(raw.toString().replace('<head>','<head><meta name="match-service" content="https">'));
  const zipped=!['.woff','.webp','.mp3','.png'].includes(ext);
  assets[item]=[mime,zipped,(zipped?gzipSync(raw,{level:9}):raw).toString('base64'),'"'+createHash('sha256').update(raw).digest('hex').slice(0,22)+'"'];
 }
}
visit();
const libs=['locations','island','india','vehicles','match','wardrobe','network'].map(f=>text('dist/'+f+'.js')).join('\n');
const packed=[libs,text('server/arena.mjs'),'const files='+JSON.stringify(assets)+';',text('server/entry.mjs')].join('\n');
mkdirSync('dist/server',{recursive:true});
writeFileSync('dist/server/index.js',packed);
console.log(Object.keys(assets).length,'client assets, worker gzip bytes',gzipSync(packed).length);
