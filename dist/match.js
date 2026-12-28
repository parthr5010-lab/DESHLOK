(function(D){
'use strict';
const {Island,PI,TAU,cos,sin,atan,len,dist,clamp,rng,angle}=D;
const weapons=[
 {name:'RANGER',type:'AR',cap:30,delay:.119,reload:1.74,damage:25},
 {name:'SWIFT',type:'SMG',cap:36,delay:.079,reload:1.37,damage:18},
 {name:'FALCON',type:'DMR',cap:14,delay:.265,reload:1.85,damage:52}
];
const names=['You','Fennec','Rook','Strider','Flint','Crow','Comet','Mako','Ember','Dust','Kestrel','Wasp','Argo','Orca','Strix','Dusk','Lynx'];
class Match{
 constructor(seed=773,touch=false){
  this.map=new Island();this.r=rng(seed);this.touch=touch;
  this.actors=this.map.spawn.map((p,i)=>({...p,i,name:names[i],y:0,vy:0,yaw:i?atan(-p.x,-p.z):0,hp:i?85:100,
   armor:i&&i%3===0?18:0,stride:0,move:0,think:0,aim:null,next:0,fire:0,stun:0,side:this.r()>.5?1:-1,
   steer:0,frustrated:0,hit:0,goal:null,alive:true,frags:0,alert:0,seen:0}));
  this.me=this.actors[0];this.state='landing';this.drop=4.4;this.clock=0;this.left=16;this.place=0;
  this.events=[];this.traces=[];this.floating=[];this.newZone=0;
  this.pitch=-.055;this.ads=false;this.zoom=0;this.kick=0;this.danger=0;this.source=0;this.red=0;this.pip=0;
  this.wep=0;this.hasFalcon=false;this.loaded=[30,36,14];this.reserve=[120,108,56];this.healing=0;this.meds=2;this.reloading=0;
  this.lastFoot=0;this.reward=0;this.damage=0;
  this.zones=[{x:0,z:0,r:90,t:0},{x:0,z:0,r:90,t:16},{x:4,z:1,r:57,t:51},
    {x:4,z:1,r:57,t:62},{x:1,z:4,r:32,t:92},{x:1,z:4,r:32,t:100},{x:.2,z:2,r:13,t:128},{x:0,z:0,r:3,t:153},{x:0,z:0,r:0,t:168}];
  this.zone={x:0,z:0,r:90};this.phase=1;this.until=16;this.closing=false;
  this.updateDrop();
 }
 event(type,data={}){this.events.push({type,...data})}
 tell(text,detail=''){this.event('notice',{text,detail})}
 get gun(){return weapons[this.wep]}
 updateDrop(){
  const v=this.drop/4.4;
  for(const a of this.actors)a.y=(32+4*Math.sin(a.i*8))*Math.pow(v,1.2);
 }
 land(){
  if(this.state!=='landing')return;
  this.drop=0;this.updateDrop();this.state='live';
  for(const a of this.actors) {
    if(this.map.buildings.some(b=>Math.abs(b.x-a.x)<b.w*.5+.25&&Math.abs(b.z-a.z)<b.d*.5+.25)){
      a.z-=6;
    }
    this.map.move(a,0,0);
    a.next=1.9+this.r()*2;
  }
  this.tell('Touchdown','Pick up supplies by walking over them');
  this.event('land');
 }
 camera(){
  const m=this.me,c=cos(m.yaw),s=sin(m.yaw),drop=this.drop/4.4;
  const p=this.pitch+this.kick-drop*.43,cs=cos(p),sn=sin(p);
  const eye=m.y+1.56+(1-this.zoom)*.42+sin(m.stride*2)*m.move*.028+drop*2;
  const back=(1-this.zoom)*3.42-.06+drop*7, side=(1-this.zoom)*.73;
  const dx=-s*cs*back+c*side,dz=-c*cs*back-s*side,dy=-sn*back;
  let t=1;
  if(this.drop===0){
    t=clamp(this.map.cast(m.x,eye,m.z,dx,dy,dz,1)-.065,0,1);
    for(const h of this.map.buildings)if(Math.abs(m.x-h.x)<h.w*.5&&Math.abs(m.z-h.z)<h.d*.5&&dy>0)t=Math.min(t,(3.18-eye)/dy);
    if(eye+dy*t<.32)t=(eye-.32)/-dy;
  }
  return {x:m.x+dx*t,y:eye+dy*t,z:m.z+dz*t,yaw:m.yaw,pitch:p,view:1.19-.52*this.zoom+.04*drop,
    rx:c,rz:-s,fx:s*cs,fy:sn,fz:c*cs,ux:-s*sn,uy:cs,uz:-c*sn,show:t>.32&&this.zoom<.68};
 }
 look(dx,dy){this.me.yaw=angle(this.me.yaw+dx);this.pitch=clamp(this.pitch+dy,-.93,.77)}
 findTarget(cam=this.camera(),extra=0){
  let best=null,rank=Infinity;
  for(const b of this.actors){
    if(!b.i||!b.alive)continue;
    const x=b.x-cam.x,y=b.y+1.07-cam.y,z=b.z-cam.z;
    const f=x*cam.fx+y*cam.fy+z*cam.fz;
    if(f<.2||f>112)continue;
    const off=x*cam.rx+z*cam.rz,up=x*cam.ux+y*cam.uy+z*cam.uz;
    const grace=f*((this.touch?.038:.015)+extra)*(1-.36*this.zoom);
    if(Math.abs(off)>.43+grace||Math.abs(up)>.93+grace)continue;
    const error=len(off,up*.62)/f+.00028*f;
    if(error>=rank||!this.map.clear(this.me,b))continue;
    if(this.map.cast(cam.x,cam.y,cam.z,x,y,z,1)<.998)continue;
    rank=error;best={b,f,off,up};
  }
  return best;
 }
 shoot(){
   const m=this.me,g=this.gun;
   if(this.state!=='live'||m.fire>0||this.reloading>0||this.healing>0)return;
   if(this.loaded[this.wep]===0){this.reload();return}
   this.loaded[this.wep]--;m.fire=g.delay;m.seen=1;
   const cam=this.camera(),hit=this.findTarget(cam);
   const limit=this.map.cast(cam.x,cam.y,cam.z,cam.fx,cam.fy,cam.fz,100);
   let to={x:cam.x+cam.fx*limit,y:cam.y+cam.fy*limit,z:cam.z+cam.fz*limit};
   if(hit){
    const {b,f,off,up}=hit,head=up<-.4&&up>-.91&&Math.abs(off)<.365;
    const damage=Math.round(g.damage*(head?1.68:1)*(this.wep===1&&f>26?.7:1));
    this.hurt(b,damage,m);this.pip=.124;
    this.floating.push({x:b.x,y:b.y+1.97,z:b.z,t:.56,n:damage,head});
    to={x:b.x,y:b.y+(head?1.65:1.15),z:b.z};
   }
   this.tracer(m,to,true);this.kick=Math.min(.04,this.kick+.008+this.wep*.001);this.event('shot',{gun:this.wep});
   if(!this.loaded[this.wep])this.reload();
 }
 tracer(a,b,mine){
   const r=mine?.29:.16;
   this.traces.push({x:a.x+sin(a.yaw)*.78+cos(a.yaw)*r,y:a.y+1.34,z:a.z+cos(a.yaw)*.78-sin(a.yaw)*r,to:b,t:.096,mine});
 }
 hurt(a,amount,attacker){
   if(!a.alive||this.state!=='live')return;
   if(attacker){
    const blocked=Math.min(a.armor,.61*amount);a.armor-=blocked;amount-=blocked;a.hit=.13;
    if(a.i===0){
      this.red=.37;this.source=atan(attacker.x-a.x,attacker.z-a.z);this.event('hurt');
    }else if(attacker.alive){a.aim=attacker;a.alert=3.8;a.think=0;}
    if(attacker===this.me)this.damage+=Math.min(a.hp,amount);
   }
   a.hp=Math.max(0,a.hp-amount);
   if(a.hp>0)return;
   a.alive=false;
   if(attacker)attacker.frags++;
   this.left--;
   if(a.i) this.map.pickups.push({x:a.x,z:a.z,k:'pack',live:true});
   if(attacker===this.me){this.reward=.4;this.event('frag',{name:a.name});}
   else this.event('feed',{text:(attacker?attacker.name:'The zone')+'  /  '+a.name});
   if(a===this.me||this.left===1){
     this.state='over';this.place=a===this.me?this.left+1:1;
     this.event('end',{who:attacker?attacker.name:'the zone'});
   }
 }
 reload(){
   if(this.state!=='live'||this.healing||this.reloading||this.loaded[this.wep]===this.gun.cap)return;
   if(!this.reserve[this.wep]){this.swap();return}
   this.reloading=this.gun.reload;this.event('reload');
 }
 swap(){
   if(this.state!=='live')return;
   this.healing=0;this.reloading=0;
   this.wep=(this.wep+1)%(this.hasFalcon?3:2);this.me.fire=.19;this.event('change');this.tell(this.gun.name,this.gun.type);
   if(this.loaded[this.wep]+this.reserve[this.wep]===0){
    const n=this.hasFalcon?3:2;
    for(let i=0;i<n;i++){
     if(this.loaded[this.wep]+this.reserve[this.wep]>0)break;
     this.wep=(this.wep+1)%n;
    }
    if(this.loaded[this.wep]+this.reserve[this.wep]===0){
      this.wep=1;this.reserve[1]=this.gun.cap;this.tell('Backup ammo','Swift SMG');
    }else this.tell(this.gun.name,this.gun.type);
   }
 }
 heal(){
   if(this.state!=='live'||this.healing)return;
   if(this.me.hp>=99.9){this.tell('Health full');return}
   if(!this.meds){this.tell('Out of medkits','Look for green supplies');return}
   this.healing=2.25;this.ads=false;this.reloading=0;this.event('heal');
 }
 jump(){if(this.state==='live'&&this.me.y<.01)this.me.vy=5.88;}
 aim(){if(this.state==='live'&&!this.healing)this.ads=!this.ads;}
 collect(item){
   const m=this.me,k=item.k;
   if(k==='vest'){
     if(m.armor>=59)return;
     m.armor=Math.min(60,m.armor+40);this.tell('Armor +40');
   }else if(k==='med'){
     this.meds++;this.tell('Medkit +1');
   }else if(k==='crate'||k==='rifle'){
     this.reloading=0;this.wep=2;this.hasFalcon=true;this.loaded[2]=14;this.reserve[2]=56;
     if(k==='crate'){m.armor=60;this.meds++;this.tell('Supply drop','Falcon DMR  ·  Full armor  ·  Medkit')}
     else this.tell('Falcon DMR','High damage  ·  Long range');
   }else{
     this.reserve[0]+=60;this.reserve[1]+=36;if(this.hasFalcon)this.reserve[2]+=14;
     if(k==='pack'){this.meds++;m.armor=Math.min(60,m.armor+12);}
     this.tell(k==='pack'?'Field pack':'Ammo +60',k==='pack'?'Ammo  ·  Armor  ·  Medkit':'');
   }
   item.live=false;this.event('pickup');
 }
 updateRing(dt){
   const stages=this.zones;
   if(this.phase<stages.length-1&&this.clock>=stages[this.phase].t){
    this.phase++;const shrink=stages[this.phase].r<stages[this.phase-1].r;
    this.tell(shrink?'Zone closing':'Zone stable',shrink?'Follow the blue marker':'Find cover and resupply');
   }
   const b=stages[this.phase],a=stages[this.phase-1],t=clamp((this.clock-a.t)/(b.t-a.t),0,1);
   this.closing=b.r<a.r;this.until=Math.ceil(Math.max(0,b.t-this.clock));
   for(const key of ['x','z','r'])this.zone[key]=a[key]+(b[key]-a[key])*t;
   this.danger=Math.max(0,dist(this.me,this.zone)-this.zone.r);
   for(const a of this.actors){
    if(a.alive&&(dist(a,this.zone)>this.zone.r||this.clock>168))this.hurt(a,(this.clock>168?35:this.clock>122?10:this.clock>60?6:3.5)*dt,null);
   }
 }
 bot(b,dt){
   const r=this.r,m=this.me;
   b.think-=dt;b.next-=dt;b.steer-=dt;b.alert-=dt;
   if(b.aim&&!b.aim.alive)b.aim=null;
   if(b.think<=0){
     b.think=.17+r()*.24;
     let target=null,best=1e4;
     for(const a of this.actors){
       if(a===b||!a.alive)continue;
       const d=dist(a,b);
       if(d>(this.clock<70?41:54)||d>best+12)continue;
       const weight=d*(a===b.aim&&b.alert>0?.42:1)*(a===m?1.16:1);
       if(weight<best&&this.map.clear(b,a)){best=weight;target=a}
     }
     if(target&&target!==b.aim)b.next=Math.max(b.next,.65+r()*.7);
     b.aim=target;
     if(r()<.18)b.side*=-1;
     if(!b.goal||dist(b,b.goal)<3||r()<.048){
      const t=r()*TAU,d=(.24+r()*.56)*this.zone.r;
      b.goal={x:this.zone.x+d*sin(t),z:this.zone.z+d*cos(t)};
     }
   }
   const a=b.aim;
   const flee=dist(b,this.zone)>this.zone.r-3;
   const target=flee?this.zone:a||b.goal||this.zone;
   let direction=atan(target.x-b.x,target.z-b.z);
   let speed=flee?5.4:3.15;
   if(a){
     const d=dist(a,b),ang=atan(a.x-b.x,a.z-b.z);
     b.yaw=angle(b.yaw+clamp(angle(ang-b.yaw),-dt*6,dt*6));
     if(!flee){
       direction=ang+b.side*(d>22?.31:d<6?2.25:1.41);
       speed=d>22?3.15:1.56;
     }
     if(b.next<=0&&Math.abs(angle(ang-b.yaw))<.35 && this.map.clear(b,a) && (a!==m||this.clock>4)){
       b.next=.46+r()*.42;b.fire=.13;b.seen=.9;
       const player=a===m;
       const chance=clamp((player?.51:.73)-d*.009,.13,.83);
       const hit=r()<chance;
       const end={x:a.x+(hit?0:(r()-.5)*5),y:a.y+(hit?1.14:r()*3+.15),z:a.z+(hit?0:(r()-.5)*5)};
       this.tracer(b,end,false);
       if(dist(b,m)<50)this.event('enemy',{d:dist(b,m)});
       if(hit)this.hurt(a,(player?6:8.5)+r()*(player?5:6),b);
     }
   }else b.yaw=angle(b.yaw+clamp(angle(direction-b.yaw),-dt*5,dt*5));
   if(b.steer>0)direction=b.detour;
   const travel=this.map.move(b,sin(direction)*dt*speed,cos(direction)*dt*speed);
   b.move=clamp(travel/(dt*3),0,1);
   if(travel<dt*speed*.29){
     b.detour=direction+b.side*(1.24+r()*.68);b.steer=.52+r()*.94;b.frustrated++;
     if(b.frustrated>5){b.goal=null;b.side*=-1;b.frustrated=0;}
   }
 }
 step(dt,input={}){
   if(this.state==='over')return;
   const m=this.me;
   const strafe=input.x||0,forward=input.z||0;
   const mag=Math.max(1,len(strafe,forward));
   if(input.turn||input.tilt)this.look((input.turn||0)*dt*2.3,(input.tilt||0)*dt*1.38);
   const c=cos(m.yaw),s=sin(m.yaw);
   const vx=(forward*s+strafe*c)/mag,vz=(forward*c-strafe*s)/mag;
   if(this.state==='landing'){
     this.drop=Math.max(0,this.drop-dt);
     let x=m.x+vx*dt*6,z=m.z+vz*dt*6;
     if(len(x,z)<81&&this.map.open(x,z,.75)&&!this.map.buildings.some(h=>Math.abs(x-h.x)<h.w/2+.34&&Math.abs(z-h.z)<h.d/2+.34)){m.x=x;m.z=z}
     this.updateDrop();if(!this.drop)this.land();return;
   }
   this.clock+=dt;this.updateRing(dt);if(this.state!=='live')return;
   this.kick*=Math.exp(-16*dt);this.zoom+=((this.ads?1:0)-this.zoom)*Math.min(1,dt*17);
   this.red=Math.max(0,this.red-dt);this.pip=Math.max(0,this.pip-dt);this.reward=Math.max(0,this.reward-dt);
   for(const a of this.actors){
    if(!a.alive)continue;
    a.fire=Math.max(0,a.fire-dt);a.seen=Math.max(0,a.seen-dt);a.hit=Math.max(0,a.hit-dt);
   }
   if(this.reloading){
     this.reloading=Math.max(0,this.reloading-dt);
     if(!this.reloading){let n=Math.min(this.gun.cap-this.loaded[this.wep],this.reserve[this.wep]);this.loaded[this.wep]+=n;this.reserve[this.wep]-=n;this.event('change')}
   }
   if(this.healing){
     this.healing=Math.max(0,this.healing-dt);
     if(!this.healing){m.hp=Math.min(100,m.hp+65);this.meds--;this.tell('Health restored');this.event('pickup')}
   }
   const speed=this.healing?2.1:this.ads?3.55:input.sprint?9.3:7.2;
   m.vy-=dt*17;m.y=Math.max(0,m.y+m.vy*dt);if(!m.y)m.vy=0;
   const travel=this.map.move(m,vx*speed*dt,vz*speed*dt);
   m.move+=(clamp(travel/(dt*6),0,1)-m.move)*Math.min(1,dt*12);
   if(m.stride-this.lastFoot>PI&&m.y===0){this.lastFoot=m.stride;this.event('step')}
   for(const item of this.map.pickups)if(item.live&&dist(m,item)<1.95)this.collect(item);
   if(input.fire){
     if(this.touch){
       const cam=this.camera(),hit=this.findTarget(cam,.066);
       if(hit)this.look(atan(hit.off,hit.f)*dt*6,atan(hit.up,hit.f)*dt*5);
     }
     this.shoot();
   }
   for(const b of this.actors){
    if(!b.i||!b.alive||this.state!=='live')continue;
    this.bot(b,dt);
   }
   for(const list of [this.traces,this.floating])for(let i=list.length-1;i>=0;i--){list[i].t-=dt;if(list[i].t<=0)list.splice(i,1)}
 }
}
Object.assign(D,{weapons,Match});
})(globalThis.Drop);
