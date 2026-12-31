const assert=require('node:assert/strict');
for(const file of ['brand','locations','island','india','vehicles','match','render','wardrobe','scenery','cities','actors','network'])require('../dist/'+file+'.js');
const D=global.Drop;
const start=performance.now();
let tris=0,maxWall=0;
for(const [n,row] of Battlefields.entries()){
 const geo=require('../dist/maps/'+row.id+'.json'),teamSize=[1,2,4][n%3],guns=Array.from({length:2*teamSize},(_,i)=>i);
 const options={arena:row.id,geometry:geo,guns,teamSize,lighting:'auto'};
 const g=new D.Match(n,n%2===1,options);
 assert(g.actors.length===guns.length&&g.actors.every(a=>a.human)&&g.teams===2);
 assert(g.map.safe.length>0&&g.map.pickups.length>0,row.id);
 assert.equal(g.map.homes.length,geo.b.length);
 assert(g.map.rides.length>0&&g.map.rides.every(c=>!g.map.wetAt(c.x,c.z)&&c.driver===-1&&c.passenger===-1&&c.plates.every(p=>p.text.startsWith(geo.code))));
 assert(g.map.rides.some(c=>D.Cars.clear(g,c,c.x,c.z,c.a)),row.id+' has no accessible car');
 const [lat,lon]=D.India.gps(geo,0,0);assert(lat===row.lat&&lon===row.lon);
 if(row.id==='ahmedabad-kankaria-lake'){
  assert(g.map.wetAt(122,0)&&!g.map.wetAt(-20,-10)&&!g.map.wetAt(-19,-158));
  assert(g.map.places.some(a=>a[0]==='Nagina Wadi')&&g.map.pickups.some(o=>o.x===2&&o.z===12));
 }
 const check=()=>{
  const cam=D.setCamera(g.camera(),854,384);
  const mesh=D.landscape(g.map,cam,false);
  tris=Math.max(tris,mesh.count/12);
  assert(mesh.count>120&&mesh.data.subarray(0,mesh.count).every(Number.isFinite),row.id);
  const actors=new D.Mesh(4096);D.actors(actors,g,cam,g.skyTime);assert(actors.count>0);
 };
 check();
 g.mark([0,0]);g.exit();
 for(const j of [2,4,6,8]){
  const p=g.zones[j],q=g.zones[j-2];
  assert(D.dist(q,p)+p.r<=q.r+.001&&Math.max(Math.abs(p.x),Math.abs(p.z))+p.r<=g.map.edge,row.id);
  assert(g.map.open(p.x,p.z,1)&&!g.map.roofAt(p.x,p.z)&&!g.map.wetAt(p.x,p.z),row.id);
 }
 for(let j=0;j<9000&&g.me.air;j++)g.descend(g.me,1/60);
 assert(!g.me.air&&!g.map.roofAt(g.me.x,g.me.z)&&g.map.open(g.me.x,g.me.z,.39)&&!g.map.wetAt(g.me.x,g.me.z),row.id);
 check();
 g.setLighting('night');check();
 if(n<4)console.log(row.id,g.map.homes.length,g.map.streets.length,g.map.safe.length);
 maxWall=Math.max(maxWall,g.map.cells.size);
}
console.log(Battlefields.length,'geographic matches with flight, landing, daylight and night passed. Peak sampled triangles',tris,'time',Math.round(performance.now()-start),'ms');
