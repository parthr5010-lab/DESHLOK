// Real simulation, no network service. The online roster never acquires bots.
const assert=require('node:assert/strict');
for(const n of ['brand','locations','island','india','vehicles','match','render','wardrobe','training','scenery','cities','actors','network'])require('../dist/'+n+'.js');
const D=global.Drop,geo=require('../dist/maps/ahmedabad-atal-bridge.json');
const squad={geometry:geo,arena:geo.id,teamSize:4,training:true,difficulty:1};
const g=new D.Match(122,true,squad);
assert.equal(g.left,54);assert.equal(g.teams,14);
assert.equal(g.humans,1);assert.equal(g.actors.filter(a=>a.human).length,1);
assert.equal(g.actors.filter(a=>a.team===0&&!a.human).length,3);
assert.equal(g.actors.filter(a=>a.team!==0&&!a.human).length,50);
assert.equal(new Set(g.actors.map(a=>a.name)).size,54);
assert(g.actors.slice(1).every(a=>a.name.startsWith('BOT · ')&&!a.name.includes('undefined')));
assert(g.actors.every(a=>a.air===3&&a.wep===-1&&!a.armor&&!a.helmet&&!a.bag&&D.load(a)===0));
for(let i=0;i<620;i++)g.step(1/60);
const friends=g.actors.slice(1,4);
assert(friends.every(a=>a.air===3));assert(g.actors.slice(4).some(a=>a.air!==3));
g.mark([10,-8]);g.exit();
assert(friends.every(a=>a.air===2&&D.dist(a.target,g.me.target)<20));
g.mark([-10,-8]);
assert(friends.every(a=>a.air===2&&D.dist(a.target,g.me.target)<20));
for(let i=0;i<3000;i++){g.step(1/60);g.events.length=0}
assert.equal(g.me.air,0);assert.equal(g.me.wep,-1);
assert(g.actors.every(a=>!a.air));
assert(friends.every(a=>a.wep>=0&&D.dist(a,g.me)<28));
assert(g.actors.filter(a=>a.wep>=0).length>=45);
const hp=g.me.hp;g.hurt(g.me,1000,friends[0]);assert.equal(g.me.hp,hp);
for(let i=0;i<23000&&g.state!=='over';i++){g.step(1/60);g.events.length=0}
assert.equal(g.state,'over');assert.equal(g.teams,1);
assert(g.actors.every(a=>Number.isInteger(a.place)&&a.place>=1&&a.place<=14));
console.log('54-person training, team jump, new marker, loot, friendly fire and match completion passed');

// Isolate the rescue from enemy fire and check only one bot commits.
const r=new D.Match(301,false,squad);
r.map.cells.clear();r.map.rides=[];r.map.wetAt=()=>false;
for(const a of r.actors.slice(0,4))Object.assign(a,{x:a.i*1.25,y:0,z:0,air:0,wep:0,slots:[0]});
r.hurt(r.me,110,r.actors[4]);assert(r.me.down);
for(let i=0;i<60;i++)r.step(1/60);
assert.equal(r.actors.filter(a=>a.rescue>0).length,1);
for(let i=0;i<195;i++)r.step(1/60);
assert(!r.me.down&&r.me.alive&&r.me.hp===36);
console.log('Bot teammate rescued the knocked human after a four-second channel');

const online={...squad,training:false,guns:Array(8).fill(0)};
assert.throws(()=>new D.Match(1,false,{...online,guns:Array(54).fill(0)}),/Incomplete human teams/);
const host=new D.Match(19,false,online),peer=new D.Match(19,true,{...online,me:1});
assert(host.actors.every(a=>a.human)&&host.left===8);
host.exit();
assert.equal(host.zones.length,10);
const sync=()=>{
 D.restore(peer,JSON.parse(JSON.stringify(D.snapshot(host,1,[]))));
 assert.deepEqual(peer.zone,host.zone);
 assert.equal(peer.until,host.until);assert.equal(peer.closing,host.closing);
};
for(let i=1;i<=4;i++){
 const prev=host.zones[2*i-2],hold=host.zones[2*i-1],target=host.zones[2*i];
 assert.equal(hold.t-prev.t,[75,50,35,20][i-1]);
 assert.equal(target.t-hold.t,[85,60,40,30][i-1]);
 assert.equal(target.r,[540,245,88,14][i-1]);
 host.clock=hold.t-10;host.updateRing(1/60);sync();
 assert.equal(host.zone.round,i);assert(!host.closing);assert.equal(host.zone.r,prev.r);
 assert.equal(host.until,10);assert.deepEqual(host.zone.next,target);
 host.clock=(hold.t+target.t)/2;host.updateRing(1/60);sync();
 assert(host.closing);assert.equal(host.zone.r,(prev.r+target.r)/2);
 assert.equal(host.zone.x,(prev.x+target.x)/2);
 host.clock=target.t;host.updateRing(1/60);sync();
 assert(!host.closing);assert.equal(host.zone.r,target.r);
}
assert.equal(host.events.filter(e=>e.text==='Zone closes in 10s').length,4);
assert.equal(host.events.filter(e=>e.text==='Zone closing').length,4);
assert.equal(host.zone.next,null);assert.equal(host.until,18);
const safe=host.me,exposed=host.actors[4];
Object.assign(safe,{x:host.zone.x,z:host.zone.z,y:0,air:0});
Object.assign(exposed,{x:host.zone.x+20,z:host.zone.z,y:0,air:0});
host.updateRing(1);assert.equal(safe.hp,100);assert.equal(exposed.hp,90);
host.clock=host.endTime+1;host.updateRing(1);assert.equal(safe.hp,65);
console.log('Human-only rooms, four distinct waits and closures, warnings, damage, sudden death and peer snapshots passed');
