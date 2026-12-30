// Local practice is never registered in the online queue or sent in room configuration.
(function(D){
'use strict';
const {dist,sin,cos,atan,angle,len,clamp}=D;
const levels=[
 {range:50,turn:2.45,scatter:.091,think:.51,wait:.72},
 {range:83,turn:3.9,scatter:.045,think:.30,wait:.36},
 {range:135,turn:5.2,scatter:.022,think:.17,wait:.17}
];
function sight(g,a,b,limit){
 return b!==a&&b.ride<0&&b.alive&&!b.air&&b.team!==a.team&&dist(a,b)<limit&&g.map.clear(a,b);
}
function plan(g,a,brain,l){
 const map=g.map,weapon=g.gun,enemy=g.actors.filter(b=>sight(g,a,b,l.range)).sort((u,v)=>dist(a,u)-dist(a,v))[0];
 if(enemy!==brain.enemy){brain.wait=l.wait+g.r()*.18;brain.enemy=enemy}
 if(a.wep<0||!a.loaded[a.wep]&&!a.reserve[a.wep]){
  const crate=map.pickups.find(o=>g.canLoot(o)&&Object.keys(o.items).some(k=>k.startsWith('gun')));
  if(crate)g.take([map.pickups.indexOf(crate),'all']);
  if(a.wep>=0&&!a.loaded[a.wep])g.reload();
 }
 if(a.hp<58&&!enemy&&a.stock[0]&&!a.healing)g.heal(0);
 const ring=g.zone;
 if(a.danger>0||g.closing&&dist(a,ring)>ring.r*.75){
  brain.goal=ring;brain.cover=false;
 }else if(a.wep<0){
  let d=Infinity;
  for(const o of map.pickups){
   const score=dist(a,o);
   if(d>score&&o.live&&o.items&&Object.keys(o.items).some(k=>k.startsWith('gun'))){brain.goal=o;d=score}
  }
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
 }else if(!brain.goal||dist(a,brain.goal)<4||brain.goal===brain.lastEnemy||brain.goal.live===false||brain.stuck>1.2){
  const z=g.zone,r=Math.min(z.r*.58,260);
  const target=map.safe[Math.floor(g.r()*map.safe.length)];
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
 const c=g.map.rides[a.ride],target=a.danger>0?g.zone:b.goal||g.zone;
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
function waypoint(map,a,b,target,dt){
 b.check=(b.check||0)-dt;
 if(b.destination!==target){b.destination=target;b.route=null;b.check=0}
 if(b.check<=0){
  const d=dist(a,target),f=Math.min(1,13/(d||1));
  const ahead={x:a.x+(target.x-a.x)*f,z:a.z+(target.z-a.z)*f};
  if(passage(map,a,ahead))b.route=null;
  else if(!b.route?.length||b.stuck>.22)b.route=detour(map,a,target);
  b.check=b.route?.length ? .41 : .17+a.i*.007;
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
   const f=g.flight;
   const pick=g.map.pickups.filter(o=>o.live).sort((u,v)=>dist(u,f)-dist(v,f));
   const dest=pick[(a.i*7)%Math.min(17,pick.length)]||g.map.places[0];
   g.mark([dest.x??dest[1],dest.z??dest[2]]);g.exit();
  }
  g.descend(a,dt);return
 }
 if(a.ride>=0){wheel(g,a,brain,dt);return}
 brain.timer-=dt;brain.wait-=dt;
 if(brain.timer<=0){plan(g,a,brain,l);brain.timer=l.think+g.r()*.1}
 if(brain.car&&D.Cars.nearby(g,a)===brain.car){
  D.Cars.toggle(g);brain.scan=0;brain.blocked=0;return;
 }
 const target=brain.car||brain.goal||g.zone,e=brain.enemy;
 const canSee=e&&sight(g,a,e,l.range)&&!a.healing;
 const next=waypoint(g.map,a,brain,target,dt);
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
 const speed=next===target&&dist(a,target)<1.7?0:canSee?.62:1;
 const x=a.x,z=a.z;
 a.crouch=!!brain.cover&&dist(a,target)<3;
 g.drive(dt,{x:sin(move-a.yaw)*speed,z:cos(move-a.yaw)*speed,fire,sprint:!canSee&&a.danger>0});
 brain.stuck=speed&&len(x-a.x,z-a.z)<.3*dt?brain.stuck+dt:0;
 if(brain.stuck>.7){a.side*=-1;brain.goal=null;brain.stuck=0}
}
D.trainingStep=(g,dt)=>{
 if(!g.training)return;
 for(const a of g.actors){
  if(a.human||!a.alive||g.state!=='live')continue;
  if(!a.brain)a.brain={exit:1.9+(a.i-1)*2.38+g.r(),timer:0,wait:0,stuck:0};
  g.with(a.i,()=>bot(g,a,dt));
 }
};
})(globalThis.Drop);
