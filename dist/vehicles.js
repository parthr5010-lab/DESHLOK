// Only spawn points are cached with the map. Every match owns its car and seat state.
(function(D){
'use strict';
const {sin,cos,clamp,dist,angle}=D;
function place(c,x,z,a){
 const s=sin(a),t=cos(a);
 const w=.94*Math.abs(t)+2.1*Math.abs(s),d=.94*Math.abs(s)+2.1*Math.abs(t);
 Object.assign(c,{x,z,a,w:w*2,d:d*2,l:x-w,r:x+w,b:z-d,t:z+d});
 for(const p of c.plates){p.x=x+p.offset*s;p.z=z+p.offset*t}
}
function setup(g){
 const map=g.map;
 map.signs=map.signs.slice();
 map.rides=map.vehicles.map((o,id)=>{
  const plates=[-2.18,2.18].map(offset=>({offset,y:.51,text:o.plate,style:'plate'}));
  map.signs.push(...plates);
  const c={kind:'car',id,h:1.57,c:o.c,plates,hp:100,fuel:100,speed:0,driver:-1,passenger:-1,changed:false};
  place(c,o.x,o.z,o.a);return c;
 });
}
function aim(g,a,yaw,pitch){
 const car=g.map.rides[a.ride];
 if(!car||!Number.isFinite(yaw)||!Number.isFinite(pitch))return;
 a.rideYaw=angle(yaw-car.a);a.yaw=angle(yaw);a.pitch=clamp(pitch,-.63,.22);
}
function sync(g,c){
 for(const i of [c.driver,c.passenger]){
  if(i<0)continue;
  const a=g.actors[i];
  a.ride=c.id;a.x=c.x;a.z=c.z;a.y=0;a.yaw=angle(c.a+(a.rideYaw||0));
 }
}
function pack(g){
 return g.map.rides.filter(c=>c.changed).map(c=>[c.id,c.x,c.z,c.a,c.speed,c.hp,c.fuel,c.driver,c.passenger]);
}
function unpack(g,rows=[]){
 for(const [id,x,z,a,v,hp,fuel,driver,passenger] of rows){
  const c=g.map.rides[id];
  if(!Number.isInteger(id)||!c||![x,z,a,v,hp,fuel].every(Number.isFinite)||
     Math.max(Math.abs(x),Math.abs(z))>=g.map.edge||Math.abs(a)>Math.PI||Math.abs(v)>30||
     hp<0||hp>100||fuel<0||fuel>100||![driver,passenger].every(i=>i===-1||Number.isInteger(i)&&g.actors[i]?.ride===id)||
     passenger>=0&&(driver<0||passenger===driver))throw Error('Invalid car frame');
  place(c,x,z,a);Object.assign(c,{speed:v,hp,fuel,driver,passenger,changed:true});
  for(const i of [driver,passenger])if(i>=0){
   const a=g.actors[i];aim(g,a,a.yaw,a.pitch);
  }
  sync(g,c);
 }
 for(const a of g.actors)if(a.ride>=0){
  const c=g.map.rides[a.ride];
  if(!c||c.driver!==a.i&&c.passenger!==a.i)throw Error('Invalid seat');
 }
}
function nearby(g,a=g.me){
 if(!a.alive||a.air||a.down||a.rescue||a.y>.35||a.ride>=0||g.state!=='live')return;
 let best,range=3.85;
 for(const c of g.map.rides){
  if(!c.hp||!c.fuel||Math.abs(c.speed)>1.6||c.passenger>=0||
     (c.driver>=0&&g.actors[c.driver].team!==a.team))continue;
  const d=dist(a,c);
  if(d<range&&g.map.cast(a.x,1.08,a.z,c.x-a.x,0,c.z-a.z,1,null,c)>.999){range=d;best=c}
 }
 return best;
}
function leave(g,a,forced=false){
 const c=g.map.rides[a.ride];if(!c)return;
 const driver=a.i===c.driver;
 if(!forced&&Math.abs(c.speed)>1.6){
  if(driver){a.parking=true;g.tell('Braking')}
  else g.tell('Wait for the driver to stop');
  return;
 }
 // Test both doors and both ends, including the path out past the bodywork.
 let spot;
 for(const dir of [1,-1,0,2,.5,-.5,1.5,-1.5]){
  const bearing=c.a+dir*Math.PI/2,r=3.05;
  const dx=sin(bearing)*r,dz=cos(bearing)*r,x=c.x+dx,z=c.z+dz;
  if(g.map.open(x,z,.5)&&!g.map.wetAt(x,z)&&g.map.cast(c.x,.85,c.z,dx,0,dz,1,null,c)>.999&&
     !g.actors.some(b=>b!==a&&b.alive&&!b.air&&b.ride<0&&Math.hypot(b.x-x,b.z-z)<.85)){spot={x,z};break}
 }
 a.parking=false;
 if(!spot&&!forced&&a.human){g.tell('Door blocked');return}
 if(!spot)spot=g.map.near(c.x,c.z,.5);
 if(driver){c.speed=0;c.driver=c.passenger}
 c.passenger=-1;
 Object.assign(a,{ride:-1,rideYaw:0,x:spot.x,z:spot.z,y:0,pitch:-.055,move:0,vy:0});
}
function toggle(g){
 const a=g.me;if(a.ride>=0)return leave(g,a);
 const c=nearby(g,a);if(!c)return;
 c[c.driver<0?'driver':'passenger']=a.i;c.changed=true;
 Object.assign(a,{rideYaw:0,pitch:a.wep<0?-.21:-.07,ads:false,crouch:false,zoom:0,duck:0,move:0,kick:0,fire:0,healing:0,reloading:0,vy:0,parking:false});
 sync(g,c);
}
function damage(g,c,n,attacker){
 if(!c.hp||attacker&&c.driver>=0&&g.actors[c.driver].team===attacker.team)return;
 c.hp=Math.max(0,c.hp-n);c.changed=true;
 if(c.hp)return;
 c.speed=0;
 for(const i of [c.passenger,c.driver])if(i>=0){
  const a=g.actors[i];leave(g,a,true);
  g.hurt(a,32,attacker||null);
 }
}
// Three overlapping discs cover the chassis. Substeps stop fast cars at thin walls.
function clear(g,c,x,z,a){
 const s=sin(a),t=cos(a);
 for(const d of [1.23,0,-1.23]){
  const u=x+s*d,v=z+t*d;
  if(!g.map.open(u,v,1.2,c)||g.map.wetAt(u,v))return false;
  for(const p of g.actors)if(p.alive&&!p.air&&p.ride<0&&Math.abs(p.x-u)<1.55&&Math.hypot(p.x-u,p.z-v)<1.55)return false;
 }
 return true;
}
function step(g,a,dt,input,predict){
 const c=g.map.rides[a.ride];
 if(!c)return;
 a.red=Math.max(0,a.red-dt);a.pip=Math.max(0,a.pip-dt);
 if(a.boost){a.boost=Math.max(0,a.boost-dt);a.hp=Math.min(100,a.hp+3*dt)}
 if(c.driver!==a.i){sync(g,c);return}
 const brake=input.brake===true;
 const throttle=brake||a.parking||!c.fuel?0:clamp(input.z||0,-1,1),steer=clamp(input.x||0,-1,1);
 const target=throttle*(throttle<0?7:24);
 const accel=(brake?20:a.parking||target*c.speed<0?14:!throttle?7:5.8)*dt;
 c.speed+=clamp(target-c.speed,-accel,accel);
 const count=Math.max(1,Math.ceil(Math.abs(c.speed)*dt/.4)),d=c.speed*dt/count;
 for(let i=0;d&&i<count;i++){
  const yaw=angle(c.a+steer*d/(3.9+Math.abs(c.speed)*.52));
  const x=c.x+sin(yaw)*d,z=c.z+cos(yaw)*d;
  if(!clear(g,c,x,z,yaw)){
   const impact=Math.abs(c.speed);c.speed=0;
   if(!predict&&impact>5)damage(g,c,Math.round((impact-5)*2.5));
   break;
  }
  place(c,x,z,yaw);
  c.fuel=Math.max(0,c.fuel-Math.abs(d)*.025);
 }
 sync(g,c);
 if(!predict&&a.ride>=0&&(a.parking||!c.fuel)&&Math.abs(c.speed)<.2){
  if(!c.fuel&&c.passenger>=0)leave(g,g.actors[c.passenger],true);
  leave(g,a,!c.fuel);
 }
}
D.Cars={aim,setup,pack,unpack,nearby,toggle,step,leave,damage,clear};
})(globalThis.Drop);
