const assert=require('node:assert/strict');
for(const file of ['brand','locations','island','india','vehicles','match','render','wardrobe','training','scenery','cities','actors'])require('../dist/'+file+'.js');
const D=global.Drop,geo=require('../dist/maps/ahmedabad-atal-bridge.json');
const oblique=[0,0,9.6,7.2,4.8,13.6,-4.8,6.4];
const tile={...geo,id:'oblique',lat:0,lon:0,water:[],sea:[],rails:[],roads:[],green:[],
 b:[[6.6,oblique],...Array.from({length:20},(_,i)=>{
  const x=22+i*14;return [7,[x,0,x+10,0,x+10,10,x,10]];
 })]};
const map=new D.Island(0,false,2,false,tile);
const home=map.homes[0],e=home.entry;
assert(e&&Math.abs(e.l-12)<1e-6);
const at=(t,n=0)=>({x:e.x+t*e.dx-.6*n,z:e.z+t*e.dz+.8*n});
const ray=(t,y)=>{const p=at(t,-2);return map.cast(p.x,y,p.z,-.6,0,.8,4)};
assert.equal(ray(.5,1.2),4);
assert(ray(.5,2.8)<2&&ray(.12,1.2)<2);
assert(map.open(...Object.values(at(.5)),.44));
assert(!map.open(...Object.values(at(.12)),.44));
for(const t of [.12,.5]){
 const a={...at(t,-2),y:0,stride:0};
 for(let i=0;i<40;i++)map.move(a,-.06,.08);
 assert.equal(map.roofAt(a.x,a.z)===home,t===.5);
 if(t===.12)assert(D.dist(a,at(.12,-.51))<.001);
}
const centre=at(.5,3),drop=map.near(centre.x,centre.z,.9);
assert(!map.roofAt(drop.x,drop.z)&&map.open(drop.x,drop.z,.9));
const closed=map.homes.find(h=>!h.entry);
assert(closed&&!map.outside(closed.x,closed.z,1));
const cam={x:0,y:2,z:-12,lean:true};
const gpu=D.landscape(map,cam,true),cpu=D.landscape(map,cam,false),styles=new Set();
assert(cpu.panels.length>20&&cpu.count===gpu.count);
for(let i=3;i<gpu.count;i+=12){
 const id=gpu.words[i]>>>24;
 if(id<64||id>=80)continue;
 styles.add(id);
 const word=cpu.words[i],panel=cpu.panels[word&0xffffff];
 assert(panel&&Number.isFinite(panel.u+panel.v+panel.sy));
}
assert(styles.size>=6);
assert.notEqual(D.sceneKey(map,cam),D.sceneKey(map,{...cam,scoped:true}));
const g=new D.Match(4,false,{geometry:geo,arena:geo.id,guns:[0,0],teamSize:1,training:true});
g.map.cells.clear();g.map.rides=[];g.map.pickups=[];g.map.wetAt=()=>false;
g.map.block('wall',0,0,11,.3,4,0);
const bot=g.actors[1],goal={x:0,z:8};
Object.assign(bot,{air:0,x:0,y:0,z:-5,yaw:0,wep:0,slots:[0],brain:{goal,timer:30,wait:0,stuck:0}});
let around=false;
for(let i=0;i<300;i++){
 g.skyTime+=1/60;D.trainingStep(g,1/60);
 if(Math.abs(bot.x)>5.8)around=true;
 assert(Math.abs(bot.z)>.5||Math.abs(bot.x)>5.5);
}
assert(around&&D.dist(bot,goal)<2,JSON.stringify([bot.x,bot.z]));
console.log('Diagonal walls, door clearance, interior drops, facade variety, software panel references and training detour passed');
