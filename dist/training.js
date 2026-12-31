// Local practice is never registered in the online queue or sent in room configuration.
(function(D){
'use strict';
const {dist,sin,cos,atan,angle,len,clamp}=D;
const levels=[
 {range:50,turn:2.45,scatter:.091,think:.51,wait:.72},
 {range:83,turn:3.9,scatter:.045,think:.30,wait:.36},
 {range:135,turn:5.2,scatter:.022,think:.17,wait:.17}
];
// A human leads the first flight group. Keep the three wingmates on board
// until Jump, including when the player reaches the automatic exit point.
D.dropTeam=(g,leader)=>{
 for(let slot=1;slot<g.teamSize;slot++){
  const mate=g.actors[slot];
  if(!mate.air)continue;
  const bearing=slot*2.094+leader.yaw;
  // Search near the marker first, including on narrow bridges.
  let x=leader.pin.x,z=leader.pin.z;
  for(let j=0;j<32;j++){
   const t=bearing+j*2.4,d=10+((j+2)%5-2)*2;
   const u=leader.pin.x+sin(t)*d,v=leader.pin.z+cos(t)*d;
   if(!g.map.open(u,v,1.15)||g.map.wetAt?.(u,v)||!g.map.outside(u,v,1.15))continue;
   if(g.actors.slice(1,slot).some(a=>a.pin&&len(a.pin.x-u,a.pin.z-v)<5))continue;
   x=u;z=v;break;
  }
  g.with(slot,()=>{
   g.mark([x,z]);
   if(mate.air===3)g.exit();
  });
 }
};
function squadDrop(g,a){
 const slot=a.i%g.teamSize,lead=g.actors[a.i-slot];
 const dest=lead.pin||g.map.places[0];
 if(slot&&lead.pin){
  const t=slot*2.094+a.team;
  g.mark([dest.x+sin(t)*14,dest.z+cos(t)*14]);
 }else{
  // Pick one loot cluster per team, spread along both sides of the flight path.
  const f=g.flight,side=(a.team%2?1:-1)*(130+g.r()*330);
  const x=f.x+side,z=f.z-side*.55;
  let goal=dest,best=Infinity;
  for(const o of g.map.pickups){
   if(!o.live||o.k==='cache')continue;
   const d=(o.x-x)**2+(o.z-z)**2;
   if(d<best){best=d;goal=o}
  }
  g.mark([goal.x??goal[1],goal.z??goal[2]]);
 }
 g.exit();
}
function patient(g,a){
 if(!g.squad||a.danger>0)return null;
 const start=a.i-a.i%g.teamSize,end=Math.min(g.actors.length,start+g.teamSize);
 for(let i=start;i<end;i++){
  const target=g.actors[i];
  if(!target.alive||!target.down||target.danger||dist(target,a)>48)continue;
  // Only one rescuer. The other healthy members remain able to fight.
  let closest=null,range=Infinity;
  for(let j=start;j<end;j++){
   const b=g.actors[j];
   if(!b.alive||b.down||b.air||b.ride>=0||b.danger)continue;
   if(b.rescue&&b.partner===i){closest=b;break}
   if(b.human||b.rescue)continue;
   const d=dist(b,target);
   if(d<range){range=d;closest=b}
  }
  if(closest===a)return target;
 }
 return null;
}
function sight(g,a,b,limit){
 return b!==a&&b.ride<0&&b.alive&&!b.air&&b.team!==a.team&&dist(a,b)<limit&&g.map.clear(a,b);
}
function availableGun(g,a,o){
 if(!o.live||!o.items)return false;
 // Don't take the unarmed human's landing case or wait next to it for loot.
 const leader=g.actors[0];
 if(g.squad&&a.team===0&&leader.wep<0&&leader.alive&&o.owner!==a.i&&dist(o,leader)<3.65)return false;
 return Object.keys(o.items).some(k=>k.startsWith('gun'));
}
function plan(g,a,brain,l){
 const map=g.map;
 let enemy=null,range=l.range*l.range;
 for(const b of g.actors){
  if(!b.alive||b.team===a.team||b.air||b.ride>=0)continue;
  const d=(a.x-b.x)**2+(a.z-b.z)**2;
  if(d<range&&map.clear(a,b)){enemy=b;range=d}
 }
 if(enemy!==brain.enemy){brain.wait=l.wait+g.r()*.18;brain.enemy=enemy}
 if(a.wep<0||!a.loaded[a.wep]&&!a.reserve[a.wep]){
  const crate=map.pickups.find(o=>g.canLoot(o)&&availableGun(g,a,o));
  if(crate)g.take([map.pickups.indexOf(crate),'all']);
  if(a.wep>=0&&!a.loaded[a.wep])g.reload();
 }
 if(a.hp<58&&!enemy&&a.stock[0]&&!a.healing)g.heal(0);
 const weapon=g.gun,ring=g.zone.next||g.zone;
 const gap=dist(a,ring)-ring.r*.82;
 const lead=g.actors[a.i-a.i%g.teamSize];
 const escort=g.squad&&a!==lead&&lead.alive&&!lead.down&&!lead.air;
 brain.patient=patient(g,a);
 brain.rotate=a.danger>0||gap>0&&(g.closing||gap>Math.max(0,g.until-8)*6);
 if(brain.patient){
  brain.goal=brain.patient;brain.cover=false;brain.enemy=null;brain.car=null;return;
 }
 if(brain.rotate){
  brain.goal=ring;brain.cover=false;
 }else if(a.wep<0){
  let d=Infinity;
  for(const o of map.pickups){
   const score=dist(a,o);
   if(d>score&&availableGun(g,a,o)){brain.goal=o;d=score}
  }
 }else if(escort&&dist(a,lead)>(enemy?37:13)&&!lead.danger){
  brain.goal=lead;brain.cover=false;
 }else if(enemy){
  const far=dist(a,enemy)>Math.min(weapon.range*.65,35);
  brain.cover=false;
  if(a.hp<58||a.reloading){
   for(const o of map.within(a.x-11,a.z-11,a.x+11,a.z+11)){
    if(o.base||o.h<1.2||dist(a,o)>10)continue;
    const t=atan(o.x-enemy.x,o.z-enemy.z);
    const p={x:o.x+sin(t)*(o.w*.5+1.68),z:o.z+cos(t)*(o.d*.5+1.68),y:0};
    if(map.open(p.x,p.z,.55)&&!map.clear(p,enemy)){brain.goal=p;brain.cover=true;break}
   }
  }
  if(!brain.cover)brain.goal=far?enemy:{x:a.x+cos(a.yaw)*a.side*4,z:a.z-sin(a.yaw)*a.side*4};
 }else if(escort){
  const t=(a.i%g.teamSize)*2.094+lead.yaw;
  const offset=brain.formation??={};
  offset.x=lead.x+sin(t)*6;offset.z=lead.z+cos(t)*6;
  brain.goal=offset;brain.cover=false;
 }else if(!brain.goal||brain.goal.alive===false||dist(a,brain.goal)<4||brain.goal===brain.lastEnemy||brain.goal.live===false||brain.stuck>1.2){
  const z=ring,r=Math.min(z.r*.58,260);
  const target=map.safe?.[Math.floor(g.r()*(map.safe?.length||0))];
  brain.goal=target&&dist(target,z)<r?target:map.near(z.x+(g.r()-.5)*r,z.z+(g.r()-.5)*r,.7);
  brain.cover=false;
 }
 // Seek a nearby unoccupied car for a long rotation. Keep the actual goal separate.
 brain.car=null;
 if(!enemy&&a.wep>=0&&!a.healing&&brain.goal&&dist(a,brain.goal)>100&&g.skyTime>=(brain.retry||0)){
  let range=65;
  for(const c of map.rides){
   const d=dist(c,a);
   if(d>=range||!c.hp||!c.fuel||c.driver>=0||map.cast(a.x,1,a.z,c.x-a.x,0,c.z-a.z,1,null,c)<.998)continue;
   brain.car=c;range=d;
  }
 }
 brain.lastEnemy=enemy;
 brain.error=(g.r()-.5)*2*l.scatter;
 if(g.r()<.15)a.side*=-1;
}
function wheel(g,a,b,dt){
 const c=g.map.rides[a.ride],target=a.danger>0?(g.zone.next||g.zone):b.goal||g.zone;
 const yaw=angle(atan(target.x-a.x,target.z-a.z)-c.a);
 const range=dist(a,target);
 b.scan-=dt;
 if(b.scan<=0){
  b.scan=.25;
  if(range<18||g.actors.some(p=>p.alive&&!p.air&&p.ride<0&&p.team!==a.team&&dist(p,a)<26&&
     g.map.cast(a.x,1.35,a.z,p.x-a.x,0,p.z-a.z,1,null,c)>.99))a.parking=true;
  // Test the route ahead before steering around a bend or a blocked street.
  const d=clamp(c.speed*.65,4,12);
  b.steer=undefined;
  for(const k of [0,.62,-.62,1,-1]){
   const turn=clamp(yaw,-.47,.47)+k,heading=c.a+turn;
   if([.5,1].every(f=>D.Cars.clear(g,c,c.x+sin(heading)*d*f,c.z+cos(heading)*d*f,heading))){
    b.steer=clamp(turn*2,-1,1);break;
   }
  }
  if(b.steer===undefined)a.parking=true;
 }
 b.blocked=Math.abs(c.speed)<.5?b.blocked+dt:0;
 if(b.blocked>.85)a.parking=true;
 g.drive(dt,{x:b.steer||0,z:Math.abs(yaw)>1?.32:range<38?.43:.76});
 if(a.ride<0){b.timer=0;b.car=null;b.retry=g.skyTime+10}
}
// Local, bounded A*. Validate the shoulders too, so a clear centre ray cannot
// steer a bot through a narrow crack. Only training calls this code.
function passage(map,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,d=len(dx,dz);
 if(!d)return true;
 for(const w of [0,-.41,.41]){
  if(map.cast(a.x+w*dz/d,1,a.z-w*dx/d,dx,0,dz,1)<.9999)return false;
 }
 return true;
}
const width=45,total=width**2,mid=total>>1;
const cost=new Float32Array(total),parent=new Int16Array(total),state=new Uint8Array(total);
const rank=new Float32Array(total),queue=new Int16Array(total);
function detour(map,a,b){
 const px=i=>a.x+i%width-22,pz=i=>a.z+Math.floor(i/width)-22;
 const metric=i=>len(px(i)-b.x,pz(i)-b.z);
 state.fill(0);queue[0]=mid;cost[mid]=0;rank[mid]=metric(mid);state[mid]=1;
 let size=1,best=mid,bestD=rank[mid];
 for(let iter=0;iter<215&&size;iter++){
  let k=0;
  for(let j=1;j<size;j++)if(rank[queue[j]]<rank[queue[k]])k=j;
  const i=queue[k],here={x:px(i),z:pz(i)},d=metric(i);
  queue[k]=queue[--size];state[i]=2;
  if(d<bestD){bestD=d;best=i}
  if(d<25&&passage(map,here,b)){best=i;break}
  if(i<width||i>=total-width||! (i%width)||i%width===width-1)continue;
  for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++){
   const j=i+u+v*width,g=cost[i]+(u*v?Math.SQRT2:1);
   if(state[j]===2||state[j]===1&&cost[j]<=g)continue;
   if(!map.open(px(j),pz(j),.43)||!passage(map,here,{x:px(j),z:pz(j)}))continue;
   if(!state[j])queue[size++]=j;
   cost[j]=g;parent[j]=i;rank[j]=g+1.23*metric(j);state[j]=1;
  }
 }
 const route=[];
 for(let i=best;i!==mid;i=parent[i])route.push({x:px(i),z:pz(i)});
 return route;
}
function waypoint(g,a,b,target,dt){
 const map=g.map;
 b.check=(b.check||0)-dt;
 if(b.destination!==target){b.destination=target;b.route=null;b.check=0}
 if(b.check<=0){
  const d=dist(a,target),f=Math.min(1,13/(d||1));
  const ahead={x:a.x+(target.x-a.x)*f,z:a.z+(target.z-a.z)*f};
  if(passage(map,a,ahead))b.route=null;
  else if(!b.route?.length||b.stuck>.22){
   if(g.routesLeft>0){g.routesLeft--;b.route=detour(map,a,target)}
   else{b.check=.03+.01*(a.i%7);return target}
  }
  b.check=b.route?.length ? .41 : .17+(a.i%12)*.007;
 }
 const path=b.route;
 if(!path?.length)return target;
 while(path.length>1&&passage(map,a,path[path.length-2]))path.pop();
 if(dist(a,path[path.length-1])<.23){path.pop();b.check=0}
 return path[path.length-1]||target;
}
function bot(g,a,dt){
 const brain=a.brain,l=levels[g.difficulty];
 if(a.air){
  if(a.air===3&&g.skyTime>=brain.exit){
   if(g.squad)squadDrop(g,a);
   else{
    const f=g.flight;
    const pick=g.map.pickups.filter(o=>o.live).sort((u,v)=>dist(u,f)-dist(v,f));
    const dest=pick[(a.i*7)%Math.min(17,pick.length)]||g.map.places[0];
    g.mark([dest.x??dest[1],dest.z??dest[2]]);g.exit();
   }
  }
  g.descend(a,dt);return
 }
 if(a.down||a.rescue){
  brain.timer=0;g.drive(dt,{});return;
 }
 if(a.ride>=0){wheel(g,a,brain,dt);return}
 brain.timer-=dt;brain.wait-=dt;
 if(brain.timer<=0){plan(g,a,brain,l);brain.timer=l.think+g.r()*.1}
 if(brain.patient?.down&&dist(a,brain.patient)<3.3&&g.map.clear(a,brain.patient)){
  g.revive();if(a.rescue){brain.timer=0;return}
 }
 if(brain.car&&D.Cars.nearby(g,a)===brain.car){
  D.Cars.toggle(g);brain.scan=0;brain.blocked=0;return;
 }
 const target=brain.car||brain.goal||g.zone,e=brain.enemy;
 const canSee=e&&sight(g,a,e,l.range)&&!a.healing;
 const next=waypoint(g,a,brain,target,dt);
 const focus=canSee?e:next;
 const bearing=atan(focus.x-a.x,focus.z-a.z)+(canSee?brain.error:0);
 const turn=angle(bearing-a.yaw);
 a.yaw=angle(a.yaw+clamp(turn,-dt*l.turn,dt*l.turn));
 a.pitch=canSee?clamp(atan(e.y+1.13-a.y-1.83,dist(a,e)+3)+brain.error*.32,-.55,.48):-.05;
 const fire=canSee&&Math.abs(turn)<.125&&brain.wait<=0&&dist(a,e)<g.gun.range;
 if(fire&&a.wep>=0&&!a.loaded[a.wep])g.reload();
 const path=atan(next.x-a.x,next.z-a.z);
 let move=path;
 if(brain.stuck>.35||next===target&&!g.map.open(a.x+sin(path)*1.36,a.z+cos(path)*1.36,.5)){
  for(const rot of [1,-1,1.56,-1.56,2.42,-2.42,3.14]){
   const t=path+rot*a.side;
   if(g.map.open(a.x+sin(t)*1.76,a.z+cos(t)*1.76,.56)){move=t;break}
  }
 }
 const speed=next===target&&dist(a,target)<1.7?0:(canSee&&!brain.rotate ? .62 : 1);
 const x=a.x,z=a.z;
 a.crouch=!!brain.cover&&dist(a,target)<3;
 g.drive(dt,{x:sin(move-a.yaw)*speed,z:cos(move-a.yaw)*speed,fire,sprint:brain.rotate||!!brain.patient||target===g.actors[0]});
 brain.stuck=speed&&len(x-a.x,z-a.z)<.3*dt?brain.stuck+dt:0;
 if(brain.stuck>.7){a.side*=-1;brain.goal=null;brain.stuck=0}
}
D.trainingStep=(g,dt)=>{
 if(!g.training)return;
 // Far opponents run movement at 20 Hz. Keep the player, nearby threats,
 // airborne teams, vehicles and timed rescues on the normal tick.
 g.routesLeft=2;
 g.botTick=(g.botTick||0)+1;
 const view=g.view;
 for(const a of g.actors){
  if(a.human||!a.alive||g.state!=='live')continue;
  if(!a.brain){
   const exit=g.squad?(a.team===0?Infinity:
     1.5+(a.team-1)*(g.flight.span-4)/Math.max(1,Math.ceil(g.actors.length/g.teamSize)-2)+(a.i%g.teamSize)*.12):
     1.9+(a.i-1)*2.38+g.r();
   a.brain={exit,timer:0,wait:0,stuck:0};
  }
  const b=a.brain;
  b.elapsed=(b.elapsed||0)+dt;
  if(g.actors.length>16&&a.team!==view.team&&!a.air&&!a.down&&!a.rescue&&a.ride<0&&
    (g.botTick+a.i)%3&&b.elapsed<.049&&dist(a,view)>90)continue;
  const elapsed=b.elapsed;b.elapsed=0;
  g.with(a.i,()=>bot(g,a,elapsed));
 }
};
})(globalThis.Drop);
