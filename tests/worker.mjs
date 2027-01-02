import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {memoryDB} from '../server/local.mjs';
import worker from '../dist/server/index.js';
const DB=memoryDB(),origin='https://local.invalid';
const call=(path='/',options)=>worker.fetch(new Request(origin+path,options),{DB});
const page=await (await call()).text();assert(page.includes('name="match-service"'));
for(const [,file]of page.matchAll(/(?:src|href)="([^"]+\.(?:css|js|svg|webmanifest))(?:\?v=\d+)?"/g)){
 const r=await call('/'+file);
 assert(r.ok&&Buffer.from(await r.arrayBuffer()).equals(readFileSync('dist/'+file)),file);
}
const rig=await call('/models/runner.glb');
assert.equal(rig.headers.get('Content-Type'),'model/gltf-binary');
assert(Buffer.from(await rig.arrayBuffer()).equals(readFileSync('dist/models/runner.glb')));
const facade=await call('/facades.webp');
assert.equal(facade.headers.get('Content-Type'),'image/webp');
assert(Buffer.from(await facade.arrayBuffer()).equals(readFileSync('dist/facades.webp')));
assert.equal((await call('/server/index.js')).status,404);
assert.equal((await call('/.openai/hosting.json')).status,404);
assert.equal((await call('/api/room')).status,405);
const media=await call('/radio.mp3',{headers:{Range:'bytes=0-9'}});
assert.equal(media.status,206);assert.equal((await media.arrayBuffer()).byteLength,10);
for(const s of Battlefields){
 const d=await (await call('/maps/'+s.id+'.json?v='+s.stamp)).json();
 assert.equal(d.id,s.id);assert.equal(d.roads.length,s.roads);
}
const open=async(i,body)=>{
 const res=await call('/api/room',{method:'POST',headers:{'Content-Type':'application/json','X-Deshlok-Seat':String(i).repeat(32),'Origin':origin},body:JSON.stringify(body)});
 assert.equal(res.status,200);return res.json();
};
const arena='ahmedabad-atal-bridge';
const a=await open(1,{op:'create',arena,team:1}),code=a.code;
const b=await open(2,{op:'join',code});
assert.equal(b.id,1);const sync={op:'sync',code,arena};
await open(1,sync);await open(2,sync);
assert((await open(1,{op:'launch',code})).active);
assert.equal((await open(2,{...sync,seq:1,actions:[['exit']]})).frame.actors.length,2);
console.log('Worker assets, 79 JSON responses, byte ranges, request routing and match launch passed');
