import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {memoryDB} from '../server/local.mjs';
import '../dist/locations.js';
import '../dist/island.js';
import '../dist/india.js';
import '../dist/match.js';
import '../dist/wardrobe.js';
import '../dist/network.js';
import '../dist/online.js';
import {arena} from '../server/arena.mjs';
const db=memoryDB(),site='https://test.invalid',id='ahmedabad-kankaria-lake';
const readMap=k=>JSON.parse(readFileSync('dist/maps/'+k+'.json','utf8'));
Drop.India.loaded.set(id,readMap(id));
const names=[];
let now=950000;
globalThis.document={hidden:false};
globalThis.fetch=async(url,args)=>arena(new Request(site+url,args),db,readMap,()=>now);
function client(owner,code){
 let link;
 const cb={
  status(s){names.push(s)},roster(opts,i){link.ready=opts.ready},
  lost(err){throw Error(err)},
  begin(opts,i,seed){link.game=new Drop.Match(seed,false,{...opts,me:i})}
 };
 link=new Drop.Online(owner,{arena:id,code,teamSize:1,appearance:{hair:2},lighting:'day'},cb);
 return link;
}
async function send(link,op){clearTimeout(link.timer);await link.exchange(op);clearTimeout(link.timer);assert(!link.reconnecting);assert(!link.dead)}
const one=client(true),two=client(false);
await send(one,'create');assert(one.code);two.code=one.code;
await send(two,'join');await send(one);await send(two);await send(one);
assert(one.owner&&!two.owner);assert.equal(one.ready,2);
one.launch();await send(one);await send(two);
assert(one.started&&two.started&&one.game.me.i===0&&two.game.me.i===1);
assert(one.game.actors.every(a=>a.human&&a.wep===-1&&a.look.hair===2));
one.action('mark',[-20,-10]);one.action('exit');await send(one);
two.action('mark',[210,520]);two.action('exit');await send(two);
for(let j=0;j<23;j++){now+=2300;await send(one);await send(two)}
assert(one.game.actors.every(a=>!a.air));assert.equal(two.game.me.wep,-1);
const crate=one.game.nearby()[0];assert(crate);one.action('take',[one.game.map.pickups.indexOf(crate),'all']);await send(one);await send(two);
assert(one.game.me.wep>=0&&one.game.me.wep===two.game.actors[0].wep);
const before=one.game.me.x;one.sendInput({x:1});await send(one);now+=300;await send(two);await send(one);
assert(before!==one.game.me.x);
two.close();await new Promise(done=>setImmediate(done));await send(one);
assert(one.complete);assert.equal(one.game.me.place,1);one.close();
console.log('Two client lifecycles with shared gear, movement, drop and victory passed');
