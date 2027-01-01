const assert=require('node:assert/strict');
for(const f of ['locations','island','india','vehicles','match','wardrobe','network','training','controls'])require('../dist/'+f+'.js');
const D=global.Drop,C=D.Controls,geo=require('../dist/maps/ahmedabad-kankaria-lake.json');
const template=new D.Island(0,false,2,false,geo);
const make=(training=false)=>new D.Match(118,false,{guns:Array(8).fill(0),arena:geo.id,geometry:geo,template,teamSize:4,training});
const prefs=C.clean({y:null,car:{brake:{x:400,y:-80,size:300,opacity:-1}},kick:[60,'xyz'],8:125});
assert.deepEqual(prefs.car.brake,{x:100,y:0,size:165,opacity:25});
assert.equal(prefs.y,100);assert.equal(prefs.kick[1],100);
assert.deepEqual(C.clean(JSON.parse(JSON.stringify(prefs))),prefs);
const defaults=C.clean();
for(const [w,h] of [[720,320],[844,390],[915,412],[1366,768],[1920,1080]]){
 for(const mode of ['foot','car']){
  const boxes=[];
  for(const key in C.layouts[mode]){
   const b=C.project(mode,key,defaults[mode][key],w,h);
   assert(b.x-b.width/2>=0&&b.y-b.height/2>=0&&b.x+b.width/2<=w&&b.y+b.height/2<=h);
   for(const o of boxes)assert(Math.abs(b.x-o.x)>=(b.width+o.width)/2-1||Math.abs(b.y-o.y)>=(b.height+o.height)/2-1,[w,h,key,o.key].join(' '));
   boxes.push({...b,key});
  }
 }
}
const g=make(),m=g.me;
Object.assign(m,{x:10,y:0,z:10,air:0,fpp:true,zoom:.94,ads:true,wep:0});
const initial=g.camera(),o={yaw:0,pitch:0};
C.rotate(o,Math.PI,.08,prefs);
const cam=g.camera(o);
assert(cam.orbit&&!cam.first&&!cam.scoped&&Math.cos(cam.yaw-m.yaw)<-.999);
assert.deepEqual(g.camera(),initial);assert.equal(m.ads,true);
g.hurt(m,150,g.actors[5]);assert(m.down&&!m.zoom&&!m.kick);
g.watch(1);assert.equal(g.view,m);assert(g.camera(o).orbit);
assert(!g.camera().first&&!g.camera().scoped);g.hurt(m,100,g.actors[4]);
assert(!m.alive);assert.equal(g.view.i,1);
g.watch(-1);assert.equal(g.view.i,3);g.watch(1);assert.equal(g.view.i,1);
g.actors[1].alive=false;assert.equal(g.view.i,2);g.watch(1);assert.equal(g.view.i,3);
g.watchIndex=5;assert.equal(g.view.i,2);
g.actors[2].alive=g.actors[3].alive=false;g.watch(1);assert.equal(g.view.i,6);
console.log('Landscape layouts, bounded saved profiles, independent camera, knockout and spectating passed');
for(let i=0;i<D.weapons.length;i++){
 prefs.pull[i]=140;
 for(const n of [1,2,4,6,8]){
  m.lens[i]=n;m.wep=i;m.zoom=1;
  const a=C.aimScale(prefs,m,false),b=C.aimScale(prefs,m,true);
  assert(Math.abs(a.y-b.y/1.4)<1e-8);
  assert(Math.abs(a.x-prefs[n]/100/(1+(n-1)*.82))<1e-8);
 }
}
for(const training of [true,false]){
 const game=make(training),a=game.me;
 Object.assign(a,{air:0,y:0,wep:0,slots:[0]});a.loaded[0]=3;
 game.practiceKick=prefs.kick;D.act(game,'shoot');
 assert(Math.abs(game.kick-D.weapons[0].kick*(training?.6:1))<1e-8);
}
console.log('12 weapon pull profiles, all 5 optics and isolated training kick passed');
const h=make(),player=h.me;
function pos(c,d,s=0){return {x:c.x+Math.sin(c.a)*d+Math.cos(c.a)*s,z:c.z+Math.cos(c.a)*d-Math.sin(c.a)*s}}
const car=h.map.rides.find(c=>[0,2,4,6,8,10,12,14].every(d=>{const p=pos(c,d);return D.Cars.clear(h,c,p.x,p.z,c.a)}));
for(const i of [0,1]){
 const a=h.actors[i];
 Object.assign(a,pos(car,0,i?-2.8:2.7),{air:0,y:0,wep:0,slots:[0]});a.loaded[0]=2;a.reserve[0]=30;
 h.with(i,()=>D.act(h,'ride'));assert.equal(a.ride,car.id);
}
const driving=C.drive(new Set(),new Set(['gas','steerL']),{steer:50},0,0);
assert.deepEqual(driving,{x:-.5,z:1,brake:false});
for(let i=0;i<70;i++)h.step(1/60,{z:1});
assert(car.speed>5);const heading=car.a;
const brake=C.drive(new Set(),new Set(['brake','gas']),prefs,0,0);
for(let i=0;i<22;i++)h.step(1/60,brake);
assert.equal(car.speed,0);assert.equal(car.driver,0);
for(let i=0;i<19;i++)h.step(1/60,C.drive(new Set(),new Set(['reverse']),prefs,0,0));
assert(car.speed<0);
for(let i=0;i<10;i++)h.step(1/60,{brake:true});
assert.equal(car.speed,0);
const target=h.actors[4];Object.assign(target,pos(car,10),{air:0,y:0});
for(const i of [0,1]){
 h.with(i,()=>{
  h.look(.1,0);assert.equal(car.a,heading);h.look(-.1,0);
  const hit=h.findTarget();assert.equal(hit?.b.i,4);
  D.act(h,'shoot');assert.equal(h.me.loaded[0],1);D.act(h,'reload');
 });
}
assert(target.hp<100);assert.equal(car.hp,100);
for(let i=0;i<120;i++)h.step(1/60,{});
assert.equal(player.loaded[0],30);assert.equal(h.actors[1].loaded[0],30);
D.act(h,'ride');assert.equal(player.ride,-1);assert.equal(car.driver,1);
console.log('Gas, steering, independent brake, reverse, driver and passenger fire, reloading and exit passed');
