// Exercise the real HTTP handler against the SQL schema with a local sqlite adapter.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {memoryDB} from '../server/local.mjs';
import '../dist/locations.js';
import '../dist/island.js';
import '../dist/india.js';
import '../dist/vehicles.js';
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

// Simultaneous joining, readiness, launch, duplicate drop actions, team messages,
// unauthorized controls and graceful exit from one room packed into the same tick.
const clients=Array.from({length:8},(_,i)=>400+i);
const eight=await req(clients[0],{...enter,team:4});
const batch=(ids,opts)=>Promise.all(ids.map(i=>req(i,{code:eight.code,...opts})));
const friends=await batch(clients.slice(1),{op:'join'});
assert.equal(new Set([eight,...friends].map(x=>x.id)).size,8);
const allReady=await batch(clients,{op:'sync',arena:sector});
assert.equal(Math.max(...allReady.map(x=>x.opts.ready)),8);
const mission=await req(400,{op:'launch',code:eight.code});
assert.equal(mission.frame.actors.length,8);
await req(9999,{op:'sync',active:true,code:eight.code,actions:[['exit']],seq:1},403);
time+=150;
const packet={op:'sync',active:true,seq:1,actions:[['exit'],['call',2]]};
const drop=await batch(clients,packet);
assert(drop.every(s=>s.active&&s.seed===mission.seed&&s.seq===1));
time+=50;
const replay=await batch(clients,packet);
for(const view of replay){
 assert(view.frame.actors.every(a=>a[18]===2&&a[12]===-1));
 assert.equal(view.frame.events.filter(e=>e.detail==='Enemy spotted').length,4)
}
const afterDrop=JSON.parse((await db.prepare('SELECT body FROM match_rooms WHERE code=?').bind(eight.code).first()).body);
assert.equal(afterDrop.processed,16);assert.deepEqual(afterDrop.inbox,[]);
assert(afterDrop.seats.every(s=>s.actions===1));
await batch(clients.filter((_,i)=>replay[i].id>=4),{op:'leave'});
const win=await req(400,{op:'sync',active:true,code:eight.code,seq:2});
assert.equal(win.frame.state,'over');assert.equal(win.frame.actors[0][14],1);
console.log('Concurrent 4v4 protocol seats, synchronized drops, squad-only messages, duplicate rejection and victory passed');

// Start a fresh room, jump next to a car and move via input only. Every request
// rebuilds the match from SQL. The other player's frame must see the same car.
{
 const home=await req(401,enter),code=home.code;
 const poll={op:'sync',code,arena:sector};
 await req(402,{op:'join',code});await req(402,poll);await req(401,poll);
 const launched=await req(401,{op:'launch',code});
 const session=new Drop.Match(launched.seed,false,{...launched.opts,geometry:geo(sector)});
 const target=session.map.rides.reduce((a,b)=>Drop.dist(a,session.flight)<Drop.dist(b,session.flight)?a:b);
 const jump=await req(401,{...poll,seq:1,actions:[['mark',[target.x,target.z]],['exit'],['ride']]});
 assert.equal(jump.frame.actors[0][24],-1);
 for(let n=0;n<15;n++){
  time+=1400;
  await req(402,poll);await req(401,poll);
 }
 const boarded=await req(401,{...poll,seq:2,actions:[['ride']],keys:{z:1}});
 assert.equal(boarded.frame.actors[0][24],target.id);assert.equal(boarded.frame.cars[0][7],0);
 time+=400;
 const advanced=await req(401,{...poll,seq:3,keys:{z:1,yaw:1.7,speed:900,ride:44,x:0,fuel:500}});
 assert(advanced.frame.cars[0][4]>1&&advanced.frame.cars[0][4]<5);
 assert.equal(advanced.frame.cars[0][3],target.a);
 assert(advanced.frame.cars[0][6]<100);
 const remote=await req(402,poll);
 assert.deepEqual(remote.frame.cars,advanced.frame.cars);
 Drop.restore(session,remote.frame);assert.equal(session.map.rides[target.id].driver,0);
 time+=4300;
 const delayed=await req(402,poll);
 assert(delayed.frame.cars[0][6]<advanced.frame.cars[0][6],'slow sync discarded valid throttle');
 assert.equal(delayed.frame.cars[0][4],0,'stale input must brake');
 await req(401,{...poll,seq:4,keys:{z:1}});
 time+=300;
 const slow=await req(401,{...poll,seq:5,keys:{z:1,brake:true,yaw:1.23,pitch:-.045}});
 assert(slow.frame.cars[0][4]>0);
 time+=170;
 const stopped=await req(402,poll);
 assert.equal(stopped.frame.cars[0][4],0);
 assert.equal(stopped.frame.cars[0][7],0);
 assert.equal(stopped.frame.actors[0][3],1.23);
 assert.equal(stopped.frame.cars[0][3],target.a);
 await req(401,{...poll,seq:6,actions:[['ride']]});
 time+=500;
 const left=await req(402,poll);assert.equal(left.frame.cars[0][7],-1);assert.equal(left.frame.actors[0][24],-1);
 console.log('SQL flight to parked car, server-controlled throttle, checkpoint, second view and braking passed');
}
