// Stage only the shipped game client. Never include a Worker, source tree or device profile.
import {readdirSync,copyFileSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {join,dirname} from 'node:path';
import assert from 'node:assert/strict';
const output=process.argv[2];
assert(output,'Provide a new Android assets directory');
const target=join(output,'game');
mkdirSync(target,{recursive:true});
assert.equal(readdirSync(target).length,0,'Clean the staging directory before packaging');
const files=[];
function collect(dir=''){
 for(const entry of readdirSync(join('dist',dir),{withFileTypes:true})){
  const path=join(dir,entry.name);
  if(entry.isDirectory()&&['fonts','maps','vendor','models'].includes(path))collect(path);
  if(entry.isFile()&&/^[a-zA-Z0-9._/-]+\.(js|css|woff|txt|webp|json|png|svg|webmanifest|mp3|glb)$/.test(path))files.push(path);
 }
}
collect();
const index=readFileSync('dist/index.html','utf8');
const meta='<meta name="match-service" content="https"><meta name="deshlok-native" content="android">';
for(const [,ref] of index.matchAll(/(?:src|href)="([^"?]+)(?:\?[^"]*)?"/g)){
 if(!/^(#|https:)/.test(ref))assert(files.includes(ref),ref);
}
for(const path of files){
 mkdirSync(dirname(join(target,path)),{recursive:true});
 copyFileSync(join('dist',path),join(target,path));
}
writeFileSync(join(target,'index.html'),index.replace('<head>','<head>'+meta));
console.log('Bundled',files.length+1,'assets including',files.filter(f=>f.startsWith('maps/')).length,'map resources');
