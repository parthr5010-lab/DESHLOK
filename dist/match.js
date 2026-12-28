(function(D){
'use strict';
const {Island,PI,TAU,cos,sin,atan,len,dist,clamp,rng,angle}=D;
const weapons=[
 {name:'RANGER',type:'AR',cap:30,delay:.119,reload:1.74,damage:25,range:86,kick:.009,zoom:.5,color:'#ffb344',desc:'Balanced automatic rifle'},
 {name:'SWIFT',type:'SMG',cap:36,delay:.075,reload:1.37,damage:18,range:43,kick:.006,zoom:.38,color:'#66e8c5',desc:'Fast bursts at close range'},
 {name:'FALCON',type:'DMR',cap:14,delay:.30,reload:1.85,damage:52,range:115,kick:.021,zoom:.65,color:'#c79cff',desc:'Precision at long range'},
 {name:'BREACH',type:'SG',cap:6,delay:.67,reload:2.3,damage:96,range:26,kick:.054,zoom:.31,color:'#ff8052',desc:'Wide spread up close'},
 {name:'BISON',type:'LMG',cap:70,delay:.137,reload:3.15,damage:31,range:72,kick:.017,zoom:.43,color:'#dbdf88',desc:'Heavy, sustained fire'},
 {name:'NOVA',type:'SR',cap:5,delay:1.08,reload:2.65,damage:98,range:155,kick:.086,zoom:.81,color:'#85d5ff',desc:'Bolt action with a deep zoom'}
];
const aid=[
 {id:'med',name:'Medkit',time:3.6,limit:100,heal:100,hot:'E'},
 {id:'band',name:'Bandage',time:1.35,limit:75,heal:18,hot:'B'},
 {id:'boost',name:'Energy',time:1.1,limit:100,heal:0,hot:'V'}
];
const names=['Ace','Blaze','Echo','Storm','Flint','Crow','Comet','Mako','Ember','Dust','Kestrel','Wasp','Argo','Orca','Strix','Dusk'];
const slot=(x,n=weapons.length)=>Number.isInteger(x)&&x>=0&&x<n?x:0;
// A crate has one shared stock list. Its map index stays fixed through the round.
const lootTypes=['med','band','boost','vest',...weapons.flatMap((_,n)=>['gun'+n,'ammo'+n])];
function supply(guns,rare=false){
 const items={};
 for(const n of new Set(guns)){items['gun'+n]=weapons[n].cap+1;items['ammo'+n]=weapons[n].cap*(rare?3:2)}
 return {...items,med:rare?2:1,band:rare?5:3,boost:rare?2:1,vest:rare?60:30};
}
function spoils(a){
 const items={};
 // Gun values include one for the weapon itself, so even an empty gun can be picked up.
 for(const n of [a.wep,...a.slots]){
   items['gun'+n]=a.loaded[n]+1;
   if(a.reserve[n])items['ammo'+n]=a.reserve[n];
 }
 for(let n=0;n<a.reserve.length;n++)if(a.reserve[n])items['ammo'+n]=a.reserve[n];
 for(let i=0;i<aid.length;i++)if(a.stock[i])items[aid[i].id]=a.stock[i];
 const plates=Math.ceil(a.armor)+a.plates;
 if(plates)items.vest=plates;
 return {x:a.x,z:a.z,k:'pack',live:true,owner:a.i,items,changed:true};
}
function stockMap(map){
 let n=0;
 for(const o of map.pickups)if(o.k==='crate')o.items=supply([5,(n++ + map.id)%5],true);
 for(const block of map.blocks)if(block.kind==='crate'){
  map.pickups.push({x:block.x,z:block.z,h:block.h,k:'cache',live:true,items:supply([(n++ + map.id)%6])});
 }
 const used=[];
 for(let i=0;i<4;i++){
   const a=map.spawn[i],angle=i?atan(-a.x,-a.z):0;
   const target=map.near(a.x+sin(angle)*2.3+cos(angle)*1.8,a.z+cos(angle)*2.3-sin(angle)*1.8,.92);
   if(used.some(b=>dist(b,target)<2.2))continue;
   used.push(target);
   map.pickups.push({...target,k:'case',live:true,items:supply([(2+i+map.id)%6,(3+i+map.id)%6])});
 }
}
function soldier(p,i,g){
 const human=i<g.humans,gun=human?slot(g.guns[i]):i%6;
 return {...p,i,human,name:names[i],team:g.squad?i>>2:i,place:0,killer:'',touch:g.touches[i]??g.touch,
   y:0,vy:0,yaw:i?atan(-p.x,-p.z):0,hp:human?100:85,armor:!human&&i%3===0?18:0,
   stride:0,move:0,think:0,aim:null,next:0,fire:0,side:g.r()>.5?1:-1,steer:0,frustrated:0,
   hit:0,goal:null,alive:true,frags:0,alert:0,seen:0,damage:0,
   pitch:-.055,ads:false,zoom:0,kick:0,red:0,source:0,pip:0,reward:0,danger:0,
   wep:gun,slots:[gun,gun===1?0:1],loaded:weapons.map((w,n)=>n===gun||n===(gun===1?0:1)?w.cap:0),reserve:weapons.map((w,n)=>n===gun||n===(gun===1?0:1)?w.cap*(human?4:2):0),
   crouch:false,duck:0,plates:human?0:15,healing:0,supply:0,stock:human?[2,5,2]:[1,2+i%4,1],boost:0,reloading:0,lastFoot:0};
}
class Match{
 constructor(seed=555,touch=false,{map=0,squad=false,guns=[0],touches=[],me=0}={}){
  this.map=new Island(slot(map,3),squad);stockMap(this.map);this.r=rng(seed);this.touch=touch;
  this.squad=squad;this.guns=guns;this.touches=touches;this.humans=guns.length;this.index=me;
  this.actors=this.map.spawn.map((p,i)=>soldier(p,i,this));this.me=this.actors[me];
  this.state='landing';this.drop=4.4;this.clock=0;this.left=16;
  this.events=[];this.traces=[];this.floating=[];
  this.zones=[{x:0,z:0,r:90,t:0},{x:0,z:0,r:90,t:16},{x:4,z:1,r:57,t:51},
    {x:4,z:1,r:57,t:62},{x:1,z:4,r:32,t:92},{x:1,z:4,r:32,t:100},{x:.2,z:2,r:13,t:128},{x:0,z:0,r:3,t:153},{x:0,z:0,r:0,t:168}];
  this.zone={x:0,z:0,r:90};this.phase=1;this.until=16;this.closing=false;
  this.updateDrop();
 }
 get view(){
  const m=this.me;
  return m.alive?m:this.actors.find(a=>a.alive&&a.team===m.team)||this.actors.find(a=>a.alive)||m;
 }
 get gun(){return weapons[this.me.wep]}
 get teams(){return new Set(this.actors.filter(a=>a.alive).map(a=>a.team)).size}
 with(i,fn){const prev=this.me;this.me=this.actors[i];try{return fn()}finally{this.me=prev}}
 event(type,data={},to=this.me.i){this.events.push({type,...data,to})}
 tell(text,detail=''){this.event('notice',{text,detail})}
 updateDrop(){
   const v=this.drop/4.4;
   for(const a of this.actors)a.y=(32+4*Math.sin(a.i*8))*Math.pow(v,1.2);
 }
 land(){
  if(this.state!=='landing')return;
  this.drop=0;this.updateDrop();this.state='live';
  for(const a of this.actors){this.map.move(a,0,0);a.next=1.9+this.r()*2}
  this.event('notice',{text:'Touchdown',detail:'Open nearby crates to choose your loot'},-1);
  this.event('land',{},-1);
 }
 camera(){
  const m=this.view,c=cos(m.yaw),s=sin(m.yaw),drop=this.drop/4.4;
  const p=m.pitch+m.kick-drop*.43,cs=cos(p),sn=sin(p);
  const eye=m.y+1.56-.53*m.duck+(1-m.zoom)*.42+sin(m.stride*2)*m.move*.028+drop*2;
  const back=(1-m.zoom)*3.42-.06+drop*7, side=(1-m.zoom)*.73;
  const dx=-s*cs*back+c*side,dz=-c*cs*back-s*side,dy=-sn*back;
  let t=1;
  if(this.drop===0){
    t=clamp(this.map.cast(m.x,eye,m.z,dx,dy,dz,1)-.065,0,1);
    for(const h of this.map.buildings)if(Math.abs(m.x-h.x)<h.w*.5&&Math.abs(m.z-h.z)<h.d*.5&&dy>0)t=Math.min(t,(3.18-eye)/dy);
    if(eye+dy*t<.32)t=(eye-.32)/-dy;
  }
  return {x:m.x+dx*t,y:eye+dy*t,z:m.z+dz*t,yaw:m.yaw,pitch:p,view:1.19-weapons[m.wep].zoom*m.zoom+.04*drop,
    rx:c,rz:-s,fx:s*cs,fy:sn,fz:c*cs,ux:-s*sn,uy:cs,uz:-c*sn,show:t>.32&&m.zoom<.68,fog:this.map.info.fog,map:this.map.id};
 }
 look(dx,dy){const m=this.me;if(!m.alive)return;m.yaw=angle(m.yaw+dx);m.pitch=clamp(m.pitch+dy,-.93,.77)}
 findTarget(cam=this.camera(),extra=0){
  const m=this.me;
  if(!m.alive)return null;
  let best=null,rank=Infinity;
  for(const b of this.actors){
    if(b.team===m.team||!b.alive)continue;
    const x=b.x-cam.x,y=b.y+1.07-.46*b.duck-cam.y,z=b.z-cam.z;
    const f=x*cam.fx+y*cam.fy+z*cam.fz;
    if(f<.2||f>this.gun.range+3)continue;
    const off=x*cam.rx+z*cam.rz,up=x*cam.ux+y*cam.uy+z*cam.uz;
    const grace=f*((m.touch?.038:.015)+extra+(m.wep===3?.078:0))*(1-.36*m.zoom);
    if(Math.abs(off)>.43+grace||Math.abs(up)>.93-.23*b.duck+grace)continue;
    // A player in the reticle blocks a more distant aim-assist candidate.
    const direct=Math.abs(off)<.37&&Math.abs(up)<.84-.20*b.duck;
    const error=direct?f*.001:1+len(off,up*.62)/f+.00028*f;
    if(error>=rank||!this.map.clear(m,b)||this.map.cast(cam.x,cam.y,cam.z,x,y,z,1)<.998)continue;
    rank=error;best={b,f,off,up};
  }
  return best;
 }
 shoot(){
   const m=this.me,g=this.gun;
   if(!m.alive||this.state!=='live'||m.fire>0||m.reloading>0||m.healing>0)return;
   if(m.loaded[m.wep]===0){this.reload();return}
   m.loaded[m.wep]--;m.fire=g.delay;m.seen=1;
   const cam=this.camera(),hit=this.findTarget(cam);
   const limit=this.map.cast(cam.x,cam.y,cam.z,cam.fx,cam.fy,cam.fz,g.range);
   let to={x:cam.x+cam.fx*limit,y:cam.y+cam.fy*limit,z:cam.z+cam.fz*limit};
   if(hit){
    const {b,f,off,up}=hit,head=up<-.4&&up>-.91&&Math.abs(off)<.365;
    const attenuation=m.wep===3?clamp(1.4-f*.044,.2,1):m.wep===1&&f>26?.7:1;
    const damage=Math.round(g.damage*(head?1.68:1)*attenuation);
    this.hurt(b,damage,m);m.pip=.124;
    this.floating.push({x:b.x,y:b.y+1.97,z:b.z,t:.56,n:damage,head,owner:m.i});
    to={x:b.x,y:b.y+(head?1.65:1.15)-.5*b.duck,z:b.z};
   }
   this.tracer(m,to);m.kick=Math.min(.1,m.kick+g.kick*(m.crouch?.72:1));this.event('shot',{gun:m.wep});
   if(!m.loaded[m.wep])this.reload();
 }
 tracer(a,b){
   this.traces.push({x:a.x+sin(a.yaw)*.78+cos(a.yaw)*.27,y:a.y+1.34-.53*a.duck,z:a.z+cos(a.yaw)*.78-sin(a.yaw)*.27,to:b,t:.096,owner:a.i});
   for(const m of this.actors)if(m.human&&m!==a&&dist(a,m)<50)this.event('enemy',{d:dist(a,m)},m.i);
 }
 hurt(a,amount,attacker){
   if(!a.alive||this.state!=='live'||(attacker&&attacker.team===a.team))return;
   if(attacker){
    const blocked=Math.min(a.armor,.61*amount);a.armor-=blocked;amount-=blocked;a.hit=.13;
    if(a.human){
     a.red=.37;a.source=atan(attacker.x-a.x,attacker.z-a.z);this.event('hurt',{},a.i);
    }else if(attacker.alive){a.aim=attacker;a.alert=3.8;a.think=0}
    attacker.damage+=Math.min(a.hp,amount);
   }
   a.hp=Math.max(0,a.hp-amount);
   if(a.hp>0)return;
   a.alive=false;a.killer=attacker?attacker.name:'the zone';a.ads=false;a.healing=a.reloading=0;
   this.left--;this.map.pickups.push(spoils(a));
   if(attacker){
    attacker.frags++;attacker.reward=.4;
    if(attacker.human)this.event('frag',{name:a.name,detail:'Green crate · '+Math.ceil(dist(a,attacker))+' m'},attacker.i);
   }
   this.event('feed',{text:(attacker?attacker.name:'The zone')+'  /  '+a.name},-1);
   if(!this.actors.some(b=>b.alive&&b.team===a.team)){
     const place=this.teams+1;
     for(const b of this.actors)if(b.team===a.team)b.place=place;
   }
   if(this.teams<=1||!this.actors.some(a=>a.alive&&(a.human||this.squad&&a.team===0))){
    for(const a of this.actors)if(!a.place)a.place=1;
    this.state='over';this.event('end',{},-1);
   }
 }
 reload(){
   const m=this.me;
   if(this.state!=='live'||!m.alive||m.healing||m.reloading||m.loaded[m.wep]===this.gun.cap)return;
   if(!m.reserve[m.wep]){
     if(!m.loaded[m.wep]&&!m.fire){
       const spare=m.slots.find(n=>m.loaded[n]||m.reserve[n]);
       if(spare!==undefined)this.swap(spare);
       else{m.fire=.9;this.tell('Out of ammo','Find a crate')}
     }else if(m.loaded[m.wep])this.tell('No reserve ammo');
     return;
   }
   m.reloading=this.gun.reload;this.event('reload');
 }
 swap(w){
   const m=this.me;
   if(this.state!=='live'||!m.alive)return;
   m.healing=m.reloading=0;
   const cur=m.slots.indexOf(m.wep);
   m.wep=m.slots.includes(w)?w:m.slots[(cur+1)%m.slots.length];m.fire=.2;
   this.event('change');this.tell(this.gun.name,this.gun.type);
 }
 heal(k=0){
   const m=this.me,s=aid[k];
   if(!s||!m.alive||this.state!=='live'||m.healing)return;
   if(k!==2&&m.hp>=s.limit-.05){this.tell(k?'Bandage limit · 75 HP':'Health full');return}
   if(k===2&&m.boost>0){this.tell('Energy active');return}
   if(!m.stock[k]){this.tell('No '+s.name.toLowerCase()+' left','Look for supplies');return}
   m.supply=k;m.healing=s.time;m.ads=false;m.reloading=0;this.event('heal');
 }
 jump(){let m=this.me;if(this.state==='live'&&m.alive&&m.y<.01){m.crouch=false;m.vy=5.88}}
 crouch(){if(this.state==='live'&&this.me.alive&&this.me.y<.01)this.me.crouch=!this.me.crouch}
 aim(){let m=this.me;if(this.state==='live'&&m.alive&&!m.healing)m.ads=!m.ads}
 canLoot(o){
   const m=this.me;
   if(!o?.live||!o.items||!m.alive||this.state!=='live'||dist(m,o)>3.65)return false;
   let x=o.x-m.x,z=o.z-m.z;
   if(o.k==='cache'){
     x-=clamp(x,-.81,.81);z-=clamp(z,-.81,.81);
   }
   const y=1.49-.53*m.duck+m.y;
   return this.map.cast(m.x,y,m.z,x,.78-y,z,1)>.998;
 }
 nearby(){
   return this.map.pickups.filter(o=>this.canLoot(o)).sort((a,b)=>dist(this.me,a)-dist(this.me,b));
 }
 take(request){
   if(!Array.isArray(request)||!Number.isInteger(request[0]))return;
   const [index,key]=request,o=this.map.pickups[index],m=this.me;
   if(!this.canLoot(o)||!(key==='all'||lootTypes.includes(key)))return;
   const names=[];let equip;
   for(const k of Object.keys(o.items)){
     if(key!=='all'&&key!==k)continue;
     const q=o.items[k];
     if(!q)continue;
     if(k.startsWith('gun')){
       const n=Number(k.slice(3)),w=weapons[n];
       if(!m.slots.includes(n)){
         m.slots.push(n);m.loaded[n]=q-1;if(key!=='all')equip=n;
         names.push(w.name+' '+w.type);
       }else{
         m.reserve[n]+=q-1;names.push(w.name+' · spare rounds');
       }
     }else if(k.startsWith('ammo')){
       const n=Number(k.slice(4));
       m.reserve[n]+=q;names.push(weapons[n].type+' ammo +'+q);
     }else if(k==='vest'){
       const gain=Math.min(q,Math.ceil(60-m.armor));
       m.armor=Math.min(60,m.armor+gain);m.plates+=q-gain;names.push('Armor +'+q);
     }else{
       const i=aid.findIndex(s=>s.id===k);if(i<0)continue;
       m.stock[i]+=q;names.push(aid[i].name+' +'+q);
     }
     delete o.items[k];
   }
   if(!names.length)return;
   o.live=Object.keys(o.items).length>0;o.changed=true;
   if(equip!==undefined)this.swap(equip);
   this.event('pickup');this.tell(names.length===1?names[0]:'Collected '+names.length+' items',names.length>1?'Check your backpack':'');
 }
 plate(){
   const m=this.me;
   if(!m.alive||this.state!=='live')return;
   const n=Math.min(m.plates,Math.ceil(60-m.armor));
   if(!n){this.tell(m.plates?'Armor full':'No spare armor');return}
   m.armor=Math.min(60,m.armor+n);m.plates-=n;this.event('pickup');this.tell('Armor +'+n);
 }
 collect(item){
   if(!item.live||item.items)return;
   const m=this.me,k=item.k;
   if(k==='vest'){
     if(m.armor>=59)return;
     const gain=Math.ceil(Math.min(60-m.armor,40));m.armor=Math.min(60,m.armor+40);this.tell('Armor +'+gain);
   }else if(['med','band','boost'].includes(k)){
     const idx=aid.findIndex(a=>a.id===k),n=idx===1?3:1;
     m.stock[idx]+=n;this.tell(aid[idx].name+' +'+n);
   }else if(k.startsWith('gun')){
     const n=Number(k.slice(3)),w=weapons[n],found=!m.slots.includes(n);
     if(found){m.slots.push(n);m.loaded[n]=w.cap}
     m.reserve[n]+=2*w.cap;
     this.tell(w.name+' '+w.type,found?'Added to backpack':'Ammo +'+w.cap*2);
   }else{
     for(const w of m.slots)m.reserve[w]+=weapons[w].cap*2;
     this.tell('Ammo +2 mags');
   }
   item.live=false;this.event('pickup');
 }
 updateRing(dt){
   const stages=this.zones;
   if(this.phase<stages.length-1&&this.clock>=stages[this.phase].t){
    this.phase++;const shrink=stages[this.phase].r<stages[this.phase-1].r;
    this.event('notice',{text:shrink?'Zone closing':'Zone stable',detail:shrink?'Follow the blue marker':'Find cover and resupply'},-1);
   }
   const b=stages[this.phase],a=stages[this.phase-1],t=clamp((this.clock-a.t)/(b.t-a.t),0,1);
   this.closing=b.r<a.r;this.until=Math.ceil(Math.max(0,b.t-this.clock));
   for(const key of ['x','z','r'])this.zone[key]=a[key]+(b[key]-a[key])*t;

   for(const a of this.actors){
    a.danger=Math.max(0,dist(a,this.zone)-this.zone.r);
    if(a.alive&&(a.danger>0||this.clock>168))this.hurt(a,(this.clock>168?35:this.clock>122?10:this.clock>60?6:3.5)*dt,null);
   }
 }
 bot(b,dt){
   const r=this.r;
   b.think-=dt;b.next-=dt;b.steer-=dt;b.alert-=dt;
   if(b.aim&&!b.aim.alive)b.aim=null;
   if(b.think<=0){
     b.think=.17+r()*.24;
     let target=null,best=1e4;
     for(const a of this.actors){
       if(a.team===b.team||!a.alive)continue;
       const d=dist(a,b);
       if(d>(this.clock<70?41:54)||d>best+12)continue;
       const weight=d*(a===b.aim&&b.alert>0?.42:1)*(a.human?1.16:1);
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
   const leader=this.squad&&this.actors.find(p=>p.alive&&p.team===b.team);
   const follow=leader&&leader!==b&&dist(leader,b)>8;
   const target=flee?this.zone:a||(follow?leader:b.goal)||this.zone;
   let direction=atan(target.x-b.x,target.z-b.z);
   let speed=flee?5.4:follow?6.4:3.15;
   if(!a&&leader&&leader!==b&&!follow&&dist(b,leader)>4)speed=.8;
   if(a){
     const d=dist(a,b),ang=atan(a.x-b.x,a.z-b.z);
     b.yaw=angle(b.yaw+clamp(angle(ang-b.yaw),-dt*6,dt*6));
     if(!flee){
       direction=ang+b.side*(d>22?.31:d<6?2.25:1.41);
       speed=d>22?3.15:1.56;
     }
     if(b.next<=0&&Math.abs(angle(ang-b.yaw))<.35 && this.map.clear(b,a) && (!a.human||this.clock>4)){
       b.next=.46+r()*.42;b.fire=.13;b.seen=.9;
       const player=a.human;
       const chance=clamp((player?.51:.73)-d*.009,.13,.83);
       const hit=r()<chance;
       const end={x:a.x+(hit?0:(r()-.5)*5),y:a.y+(hit?1.14-.48*a.duck:r()*3+.15),z:a.z+(hit?0:(r()-.5)*5)};
       this.tracer(b,end);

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
 drive(dt,input={},predict=false){
   const m=this.me;if(!m.alive)return;
   const strafe=input.x||0,forward=input.z||0,mag=Math.max(1,len(strafe,forward));
   if(input.turn||input.tilt)this.look((input.turn||0)*dt*2.3,(input.tilt||0)*dt*1.38);
   const c=cos(m.yaw),s=sin(m.yaw);
   const vx=(forward*s+strafe*c)/mag,vz=(forward*c-strafe*s)/mag;
   if(this.state==='landing'){
     const x=m.x+vx*dt*6,z=m.z+vz*dt*6;
     if(len(x,z)<81&&this.map.open(x,z,.75)&&!this.map.buildings.some(h=>Math.abs(x-h.x)<h.w/2+.34&&Math.abs(z-h.z)<h.d/2+.34)){m.x=x;m.z=z}
     return;
   }
   m.duck+=((m.crouch?1:0)-m.duck)*Math.min(1,dt*16);
   m.kick*=Math.exp(-16*dt);m.zoom+=((m.ads?1:0)-m.zoom)*Math.min(1,dt*17);
   m.red=Math.max(0,m.red-dt);m.pip=Math.max(0,m.pip-dt);m.reward=Math.max(0,m.reward-dt);
   if(m.reloading&&!predict){
     m.reloading=Math.max(0,m.reloading-dt);
     if(!m.reloading){let n=Math.min(this.gun.cap-m.loaded[m.wep],m.reserve[m.wep]);m.loaded[m.wep]+=n;m.reserve[m.wep]-=n;this.event('change')}
   }
   if(m.healing&&!predict){
     m.healing=Math.max(0,m.healing-dt);
     if(!m.healing){
       const s=aid[m.supply];m.stock[m.supply]--;
       if(m.supply===2)m.boost=12;
       else m.hp=Math.max(m.hp,Math.min(s.limit,m.hp+s.heal));
       this.tell(m.supply===2?'Energy · 12s':s.name+' used');this.event('pickup')
     }
   }
   if(m.boost>0){m.boost=Math.max(0,m.boost-dt);m.hp=Math.min(100,m.hp+dt*3)}
   const speed=(m.healing?2.1:m.crouch?2.8:m.ads?3.55:input.sprint?9.3:7.2)*(m.boost?1.17:1)*(m.wep===4?.9:1);
   m.vy-=dt*17;m.y=Math.max(0,m.y+m.vy*dt);if(!m.y)m.vy=0;
   const travel=this.map.move(m,vx*speed*dt,vz*speed*dt);
   m.move+=(clamp(travel/(dt*6),0,1)-m.move)*Math.min(1,dt*12);
   if(predict)return;
   if(m.stride-m.lastFoot>PI&&m.y===0){m.lastFoot=m.stride;this.event('step')}
   for(const item of this.map.pickups)if(item.live&&!item.items&&dist(m,item)<1.8&&this.map.clear(m,{...item,y:0}))this.collect(item);
   if(input.fire){
     if(m.touch){
       const cam=this.camera(),hit=this.findTarget(cam,.066);
       if(hit)this.look(atan(hit.off,hit.f)*dt*6,atan(hit.up,hit.f)*dt*5);
     }
     this.shoot();
   }
 }
 step(dt,input={},inputs=[]){
   if(this.state==='over')return;
   if(this.state==='landing'){
    for(let i=0;i<this.humans;i++)if(this.actors[i].human)this.with(i,()=>this.drive(dt,i?inputs[i]:input));
    this.drop=Math.max(0,this.drop-dt);this.updateDrop();if(!this.drop)this.land();return;
   }
   this.clock+=dt;this.updateRing(dt);if(this.state!=='live')return;
   for(const a of this.actors){
    if(!a.alive)continue;
    a.fire=Math.max(0,a.fire-dt);a.seen=Math.max(0,a.seen-dt);a.hit=Math.max(0,a.hit-dt);
   }
   for(let i=0;i<this.humans&&this.state==='live';i++)if(this.actors[i].human)this.with(i,()=>this.drive(dt,i?inputs[i]:input));
   for(const b of this.actors)if(!b.human&&b.alive&&this.state==='live')this.bot(b,dt);
   this.fade(dt);
 }
 fade(dt){for(const list of [this.traces,this.floating])for(let i=list.length-1;i>=0;i--){list[i].t-=dt;if(list[i].t<=0)list.splice(i,1)}}
}
for(const prop of ['pitch','kick','zoom','ads','red','source','pip','reward','danger','wep','loaded','reserve','healing','reloading','place','damage'])
 Object.defineProperty(Match.prototype,prop,{get(){return this.me[prop]},set(v){this.me[prop]=v}});
Object.assign(D,{weapons,Match,aid,slot,lootTypes});
})(globalThis.Drop);
