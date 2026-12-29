// Exercise the real HTTP handler against the SQL schema with a local sqlite adapter.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {memoryDB} from '../server/local.mjs';
import '../dist/locations.js';
import '../dist/island.js';
import '../dist/india.js';
import '../dist/match.js';
import '../dist/wardrobe.js';
import '../dist/network.js';
import {arena} from '../server/arena.mjs';
const db=memoryDB();
let time=10000000;
const geo=id=>JSON.parse(readFileSync('dist/maps/'+id+'.json','utf8'));
const sector='ahmedabad-kankaria-lake',url='https://test.invalid/api/room';
const req=async(i,p,status=200)=>{
 const request=new Request(url,{method:'POST',headers:{'Origin':new URL(url).origin,'Content-Type':'application/json','X-Deshlok-Seat':(i+1).toString(16).padStart(32,'0')},body:JSON.stringify(p)});
 const r=await arena(request,db,geo,()=>time),answer=await r.json();
 assert.equal(r.status,status,JSON.stringify([p,answer.error]));
 assert(!JSON.stringify(answer).includes('identity'));
 return answer;
};
assert.equal((await arena(new Request(url,{method:'POST'}),db,geo)).status,401);
const enter={op:'create',arena:sector,team:1,lighting:'day',appearance:{gender:1}};
const room=await req(0,enter),code=room.code;
const join={op:'join',code},sync={op:'sync',code,arena:sector};
await req(1,join);
await req(2,sync,403);
await req(1,{op:'launch',code},403);
await req(0,{op:'launch',code},409);
await req(1,sync);await req(0,sync);
const start=await req(0,{op:'launch',code});assert(start.active);assert.equal(start.opts.looks[0].gender,1);
await req(8,join,409);
const g=new Drop.Match(start.seed,false,{...start.opts,geometry:geo(sector)});
function restore(a){
 Drop.restore(g,JSON.parse(JSON.stringify(a.frame)));assert(g.actors.every(a=>a.human));
}
restore(start);assert.equal(g.me.wep,-1);
const sent={...sync,keys:{x:0,z:0,hp:999,ammo:999},actions:[['mark',[-20,-10]],['exit']],seq:1};
let a=await req(0,sent);restore(a);
assert.equal(g.me.air,2);assert.equal(g.me.hp,100);
time+=220;
restore(await req(0,sent));assert.equal(g.me.air,2,'resend cannot reopen chute');
await req(1,{...sync,seq:1,actions:[['mark',[450,360]],['exit']]});
for(let i=0;i<16;i++){
 time+=1550;await req(1,{...sync,seq:i+2});a=await req(0,{...sync,seq:i+2});restore(a);
}
assert.equal(g.me.air,0);assert.equal(g.me.wep,-1);assert.equal(g.me.bag,0);
const near=g.nearby()[0];assert(near);
const index=g.map.pickups.indexOf(near);
restore(await req(0,{...sync,seq:18,actions:[['take',[index,'all']],['call',0]]}));
assert(g.me.wep>=0&&g.me.bag>0);
const loot=g.me.wep;
time+=1300;
restore(await req(0,{...sync,seq:19,actions:[['light','night'],['shoot']]}));assert(g.map.night&&g.me.wep===loot);
assert.equal(g.me.loaded[loot],Drop.weapons[loot].cap-1);
const after=await req(1,{...sync,seq:23,actions:[['light','day']]});
assert.equal(after.frame.lighting,'night');
time+=2000;
restore(await req(0,{...sync,seq:23,actions:[['take',[9999,'all']]]}));assert.equal(g.me.wep,loot);
await req(1,{op:'leave',code});restore(await req(0,sync));assert.equal(g.state,'over');assert.equal(g.me.place,1);
console.log('SQL authority: readiness, two identities, shared flight, reconnect, loot, damage rules, leave and victory passed');
for(const team of [1,2,4]){
 const find={...enter,op:'find',team};
 const players=[];
 for(let i=0;i<team*2;i++)players.push(await req(101+i,find));
 const queue=players[0].code;
 assert(players.every((p,i)=>p.id===i&&p.code===queue&&!p.active));
 const outsider=await req(999,find);assert.notEqual(outsider.code,queue);
 for(let i=0;i<team*2;i++){
  const state=await req(101+i,{...sync,code:queue});
  assert.equal(state.active,i===team*2-1);
 }
 let frame=await req(101,{...sync,code:queue});
 assert.equal(frame.frame.actors.length,team*2);
 const client=new Drop.Match(frame.seed,false,{...frame.opts,geometry:geo(sector)});Drop.restore(client,frame.frame);assert(client.actors.every(a=>a.human&&a.wep===-1));
 time+=25000;
 await req(101,{...sync,code:queue},403);
 console.log('SQL matchmaking',team+'v'+team,'protocol clients and seat expiration passed');
}
const lobby=await req(301,enter);
const [b,c]=await Promise.all([req(302,{op:'join',code:lobby.code}),req(303,{op:'join',code:lobby.code})]);
assert.notEqual(b.id,c.id);
const handover=await req(301,{op:'leave',code:lobby.code});
assert(handover.left);
assert.equal((await req(b.id<c.id?302:303,{...sync,code:lobby.code})).id,0);
assert.equal((await req(b.id<c.id?303:302,{...sync,code:lobby.code})).id,1);
console.log('Concurrent join collision and lobby handover passed');
