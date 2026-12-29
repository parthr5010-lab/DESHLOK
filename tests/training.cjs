const assert=require('node:assert/strict');
for(const f of ['brand','locations','island','india','vehicles','match','render','wardrobe','training','scenery','cities','actors','network'])require('../dist/'+f+'.js');
const D=global.Drop,geo=require('../dist/maps/ahmedabad-atal-bridge.json');
const options={geometry:geo,arena:geo.id,guns:Array(12).fill(0),teamSize:1,training:true,looks:[{gender:1,hair:2,outfit:2}]};
const blank=a=>a.wep===-1&&!a.slots.length&&!a.armor&&!a.bag&&!a.helmet&&D.load(a)===0&&a.loaded.every(x=>!x)&&a.stock.every(x=>!x);
for(const difficulty of [0,1,2]){
 const g=new D.Match(11+difficulty,false,{...options,difficulty});
 assert.equal(g.actors.filter(a=>a.human).length,1);assert.equal(g.me.look.gender,1);
 assert(g.actors.every(blank));
 g.mark([10,-8]);g.exit();
 for(let i=0;i<4800;i++){
  const air=g.me.air;g.step(1/60);
  if(air&&!g.me.air){
   assert(blank(g.me));
   const o=g.nearby()[0];assert(o);
   g.take([g.map.pickups.indexOf(o),'all']);
   assert(g.me.wep>=0&&g.me.bag&&g.me.slots.length>0);assert(!o.items.bag0);
  }
  if(i%30===0)g.events.length=0;
  if(i%120===0){
   const mesh=new D.Mesh();D.actors(mesh,g,D.setCamera(g.camera(),842,380),g.skyTime);
   assert(mesh.data.subarray(0,mesh.count).every(Number.isFinite));
  }
 }
 const armed=g.actors.filter(a=>!a.human&&a.wep>=0).length;
 assert(armed>=8);assert(g.actors.every(a=>!a.air));assert(g.map.pickups.some(o=>o.extra&&o.k==='crate'));
 console.log('difficulty',difficulty,'armed bots',armed,'alive',g.left);
}
const opts={...options,training:false,guns:[0,1,2,3],teamSize:2};
const g=new D.Match(4,false,opts),guest=new D.Match(4,true,{...opts,me:1});
assert(g.actors.every(a=>a.human&&blank(a)));
for(const a of g.actors)Object.assign(a,{x:a.i*.5,z:-8,air:0,y:0,yaw:Math.PI/2});
g.shoot();assert(g.actors[2].hp<100);assert.equal(g.actors[1].hp,100);
g.hurt(g.actors[1],120,g.actors[2]);assert(g.actors[1].down);g.revive();assert(g.me.rescue);
D.restore(guest,JSON.parse(JSON.stringify(D.snapshot(g,1,[]))));assert(guest.me.down&&guest.me.wep===-1);
for(let j=0;j<245;j++)g.step(1/60);
assert.equal(g.actors[1].down,0);assert.equal(g.actors[1].hp,36);
g.hurt(g.actors[2],200,g.me);g.hurt(g.actors[3],200,g.me);assert.equal(g.state,'over');assert.equal(g.me.place,1);
console.log('fists, knockout, revive, snapshot and win passed');
