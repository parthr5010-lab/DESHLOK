(function(D){
'use strict';
const {Island,PI,TAU,cos,sin,atan,len,dist,clamp,rng,angle,blendRGB}=D;
const weapons=[
 {name:'RANGER',type:'AR',cap:30,delay:.119,reload:1.74,damage:25,range:220,kick:.009,zoom:.5,color:'#ffb344',desc:'Balanced automatic rifle'},
 {name:'SWIFT',type:'SMG',cap:36,delay:.075,reload:1.37,damage:18,range:82,kick:.006,zoom:.38,color:'#66e8c5',desc:'Fast bursts at close range'},
 {name:'FALCON',type:'DMR',cap:14,delay:.30,reload:1.85,damage:52,range:340,kick:.021,zoom:.65,color:'#c79cff',desc:'Precision at long range'},
 {name:'BREACH',type:'SG',cap:6,delay:.67,reload:2.3,damage:96,range:26,kick:.054,zoom:.31,color:'#ff8052',desc:'Wide spread up close'},
 {name:'BISON',type:'LMG',cap:70,delay:.137,reload:3.15,damage:31,range:180,kick:.017,zoom:.43,color:'#dbdf88',desc:'Heavy, sustained fire'},
 {name:'NOVA',type:'SR',cap:5,delay:1.08,reload:2.65,damage:98,range:480,kick:.086,zoom:.81,color:'#85d5ff',desc:'Bolt action with a deep zoom'}
];
for(const [i,name,cap,delay,damage,range,kick,color] of [
 [0,'EMBER',32,.127,31,245,.012,'#e78354'],[0,'LYNX',25,.098,22,175,.008,'#97c15b'],
 [1,'PULSE',25,.064,16,61,.006,'#ffbb2c'],[1,'GHOST',48,.088,20,75,.007,'#64c8cb'],
 [5,'CEDAR',7,.88,86,410,.06,'#c29375'],[5,'POLAR',8,1.3,109,530,.089,'#bcd9ec']
])weapons.push({...weapons[i],name,cap,delay,damage,range,kick,color,base:i});
const maxZoom=w=>({SMG:2,SG:2,AR:4,LMG:4,DMR:8,SR:8})[w.type];
const healthMass=[20,3,8],mass=n=>({SMG:1,AR:2,LMG:2,DMR:3,SR:5,SG:4})[weapons[n].type];
const load=m=>m.reserve.reduce((s,n,i)=>s+n*mass(i),0)+m.plates*2+m.stock.reduce((s,n,i)=>s+n*healthMass[i],0);
const capacity=m=>[74,340,510,690][m.bag];
const aid=[
 {id:'med',name:'Medkit',time:3.6,limit:100,heal:100,hot:'E'},
 {id:'band',name:'Bandage',time:1.35,limit:75,heal:18,hot:'B'},
 {id:'boost',name:'Energy',time:1.1,limit:100,heal:0,hot:'V'}
];
const names=['Aarav','Meera','Kabir','Diya','Arjun','Zoya','Vihaan','Ananya','Dev','Kavya','Ishaan','Riya','Krish','Nisha','Aditya','Simran',
 'Jay','Harsh','Aisha','Rohan','Parth','Tara','Neel','Priya','Yash','Anika','Kunal','Aditi','Sahil','Ira','Om','Mahi',
 'Veer','Sana','Ishan','Jiya','Dhruv','Anjali','Manav','Avni','Raj','Sakshi','Nikhil','Asha','Ravi','Reva','Pranav','Khushi',
 'Rudra','Bhavya','Atharv','Suhani','Karan','Naina'];
D.playerNames=names;
const slot=(x,n=weapons.length)=>Number.isInteger(x)&&x>=0&&x<n?x:0;
// A crate has one shared stock list. Its map index stays fixed through the round.
const fists={name:'Fists',type:'Melee',range:2.15,cap:0,damage:22,delay:.43,reload:1};
const lootTypes=['helmet','bag1','bag2','bag3','scope2','scope4','scope6','scope8','med','band','boost','vest',...weapons.flatMap((_,n)=>['gun'+n,'ammo'+n])];
function supply(guns,rare=false){
 const items={};
 for(const n of new Set(guns)){items['gun'+n]=weapons[n].cap+1;items['ammo'+n]=weapons[n].cap*(rare?3:2)}
 return {['bag'+(rare?3:2)]:1,['scope'+(rare?8:[2,4,6][guns[0]%3])]:1,...items,med:rare?2:1,band:rare?5:3,boost:rare?2:1,vest:rare?60:30};
}
function spoils(a){
 const items={};
 // Gun values include one for the weapon itself, so even an empty gun can be picked up.
 for(const n of a.slots){
   items['gun'+n]=a.loaded[n]+1;
   if(a.reserve[n])items['ammo'+n]=a.reserve[n];
 }
 for(let n=0;n<a.reserve.length;n++)if(a.reserve[n])items['ammo'+n]=a.reserve[n];
 for(let i=0;i<aid.length;i++)if(a.stock[i])items[aid[i].id]=a.stock[i];
 if(a.bag)items['bag'+a.bag]=1;if(a.helmet)items.helmet=1;for(const scope of a.scopes)if(scope>1)items['scope'+scope]=1;
 const plates=Math.ceil(a.armor)+a.plates;
 if(plates)items.vest=plates;
 return {x:a.x,z:a.z,k:'pack',extra:true,live:!!Object.keys(items).length,owner:a.i,items,changed:true};
}
function stockMap(map,r){
 let n=0;
 for(const o of map.pickups)if(o.k==='crate'||o.k==='case'){
   const k=Math.floor(r()*weapons.length);n++;
   o.items=supply(o.k==='crate'?[5+(k%2)*6,k]:[k,(k+1+Math.floor(r()*11))%weapons.length],o.k==='crate');
   if(r()<.35)o.items.helmet=1;
   if(r()<.52&&o.k!=='crate'){delete o.items.bag2;o.items.bag1=1}
   if(r()<.42)delete o.items.vest;
 }
 for(const b of map.blocks)if(b.kind==='crate')map.pickups.push({x:b.x,z:b.z,h:b.h,k:'cache',live:true,items:supply([n++%weapons.length])});
}
function soldier(p,i,g){
 const human=!g.training||i===0;
 return {...p,i,human,fpp:false,ride:-1,parking:false,helmet:0,down:0,rescue:0,partner:-1,look:g.looks[i],air:3,leg:1,pin:null,target:null,guide:false,grace:0,
   bag:0,scopes:[1],
   lens:weapons.map(()=>1),name:human?names[i]:'BOT · '+names[i],team:Math.floor(i/g.teamSize),place:0,killer:'',touch:g.touches[i]??g.touch,
   y:0,vy:0,yaw:i?atan(-p.x,-p.z):0,hp:100,armor:0,
   stride:0,move:0,think:0,aim:null,next:0,fire:0,side:g.r()>.5?1:-1,steer:0,frustrated:0,
   hit:0,goal:null,alive:true,frags:0,alert:0,seen:0,damage:0,
   pitch:-.055,ads:false,zoom:0,kick:0,red:0,source:0,pip:0,reward:0,danger:0,
   wep:-1,slots:[],loaded:weapons.map(()=>0),reserve:weapons.map(()=>0),
   crouch:false,duck:0,plates:0,healing:0,supply:0,stock:[0,0,0],boost:0,reloading:0,lastFoot:0};
}
// Wait, then move to each smaller circle. All times use match seconds.
const rounds=[
 {wait:75,move:85,r:540}, {wait:50,move:60,r:245},
 {wait:35,move:40,r:88}, {wait:20,move:30,r:14}
];
function circles(map,random){
 const scale=map.km/2,init={x:0,z:0,r:map.edge*1.43,t:0};
 const stages=[init];
 let prev=init;
 for(const [i,rule] of rounds.entries()){
  const radius=rule.r*scale;
  // Sample a dry road within the old ring. Reuse the previous dry centre
  // when a small coastal circle has no other accessible candidate.
  const limit=Math.min(prev.r-radius,map.edge-radius);
  const heading=random()*TAU,distance=limit*(.32+.58*random());
  const x=prev.x+sin(heading)*distance,z=prev.z+cos(heading)*distance;
  let best=null,score=Infinity;
  for(const p of map.safe||[]){
   if(Math.abs(p.x)>map.edge-radius||Math.abs(p.z)>map.edge-radius||
      (p.x-prev.x)**2+(p.z-prev.z)**2>(prev.r-radius)**2)continue;
   const d=(x-p.x)**2+(z-p.z)**2;
   if(d<score&&map.open(p.x,p.z,1.1)){score=d;best=p}
  }
  // Sparse roads can otherwise pin several rounds to exactly the same point.
  if(i&&(!best||dist(best,prev)<4)){
   for(let j=0;j<32;j++){
    const t=heading+2.4*j,d=distance*(1-j/34);
    const u=prev.x+sin(t)*d,v=prev.z+cos(t)*d;
    if(Math.max(Math.abs(u),Math.abs(v))+radius<=map.edge&&map.open(u,v,1.1)
       &&!map.wetAt?.(u,v)&&map.outside(u,v,1.1)){best={x:u,z:v};break}
   }
  }
  if(!best)best=i&&map.geo?prev:map.near(x,z,1.1);
  const t=prev.t+rule.wait;
  stages.push({...prev,t});
  prev={x:best.x,z:best.z,r:radius,t:t+rule.move*scale,round:i+1};
  stages.push(prev);
 }
 // Give survivors a last stand inside a playable circle before sudden death.
 stages.push({...prev,t:prev.t+18,final:true});
 return stages;
}
// The scene, weather and room snapshots all use the same simulation clock.
// Older builds saved a boolean. Preserve explicit Day even when saved as a string.
const LIGHT_SECONDS=30;
const lightMode=(mode,night)=>{
 if(['day','night','auto'].includes(mode))return mode;
 if([false,0,'false','0','day'].includes(night))return 'day';
 if([true,1,'true','1','night'].includes(night))return 'night';
 return 'auto';
};
class Match{
 constructor(seed=555,touch=false,{map=0,squad=false,guns=[0],touches=[],me=0,km=2,night=false,lighting,arena,teamSize,geometry,training=false,difficulty=1,looks=[],template=null}={}){
  this.lighting=lightMode(lighting,night);this.lightStart=0;
  const geo=geometry||D.India?.loaded.get(arena);
  if(arena&&(!geo||geo.id!==arena))throw Error('Missing sector data');
  this.teamSize=teamSize|| (squad?4:1);
  const localSquad=training===true&&this.teamSize===4&&me===0;
  // The final pair makes exactly 50 opponents. Only local practice can
  // exceed the network seat cap or include a partially filled squad.
  if(localSquad)guns=Array(4+50).fill(0);
  if(arena&&!localSquad&&(![1,2,4].includes(this.teamSize)||guns.length<2*this.teamSize||guns.length>16||guns.length%this.teamSize||me>=guns.length))throw Error('Incomplete human teams');
  this.map=template&&template.geo===geo?
   Object.assign(Object.create(Island.prototype),template,{spawn:template.spawn.slice(),pickups:template.pickups.map(p=>({...p})),night:this.lighting==='night'}):
   new Island(geo?(geo.eco==='dry'?2:0):slot(map,3),squad,geo?2:km,this.lighting==='night',geo);
  if(geo)D.Cars.setup(this);
  this.training=training===true;
  this.difficulty=[0,1,2].includes(difficulty)?difficulty:1;
  this.looks=guns.map((_,i)=>D.Wardrobe?.clean(looks?.[i]||D.Wardrobe.uniform(i)));
  this.map.spawn=Array.from({length:guns.length},(_,i)=>this.map.spawn[i]||{x:0,z:0});
  this.nextDrop=62;
  stockMap(this.map,rng(seed^77413));this.r=rng(seed);this.touch=touch;
  this.squad=this.teamSize>1;this.guns=guns;this.touches=touches;this.humans=this.training?1:guns.length;this.index=me;
  this.actors=this.map.spawn.map((p,i)=>soldier(p,i,this));this.me=this.actors[me];
  this.state='live';this.clock=0;this.skyTime=0;this.started=false;this.left=this.actors.length;
  this.events=[];this.traces=[];this.floating=[];
  this.zone={x:0,z:0,r:this.map.edge*1.43};this.phase=1;this.until=rounds[0].wait;this.closing=false;
  const f=this.flight;
  for(const a of this.actors)Object.assign(a,{x:f.x,y:f.y,z:f.z,yaw:f.yaw+.32,pitch:-.02});
 }
 get lightElapsed(){return Math.max(0,this.skyTime-this.lightStart+1e-7)}
 get lightRemaining(){return this.lighting==='auto'?Math.ceil(LIGHT_SECONDS-this.lightElapsed%LIGHT_SECONDS):0}
 get darkness(){
  if(this.lighting!=='auto')return Number(this.map.night);
  // Centre a six-second fade on sunrise or sunset. Start in full daylight.
  const elapsed=this.lightElapsed-(LIGHT_SECONDS-3);
  if(elapsed<0)return 0;
  const phase=elapsed%(2*LIGHT_SECONDS);
  const value=clamp(Math.min(phase,LIGHT_SECONDS+6-phase)/6,0,1);
  return value*value*(3-2*value);
 }
 syncLight(){
  this.map.night=this.lighting==='night'||(this.lighting==='auto'&&Math.floor(this.lightElapsed/LIGHT_SECONDS)%2===1);
 }
 setLighting(mode,from=this.skyTime){
  if(!['day','night','auto'].includes(mode))return;
  this.lighting=mode;
  this.lightStart=Number.isFinite(from)?clamp(from,0,this.skyTime):this.skyTime;
  this.syncLight();
 }
 get view(){
  const m=this.me;
  if(m.alive)return m;
  const ally=this.actors.find(a=>a.alive&&a.team===m.team),selected=this.actors[this.watchIndex];
  if(selected?.alive&&(!ally||selected.team===m.team))return selected;
  return ally||this.actors.find(a=>a.alive)||m;
 }
 // The viewing choice never enters player snapshots.
 spectators(){
  if(this.me.alive)return [];
  const alive=this.actors.filter(a=>a.alive),team=alive.filter(a=>a.team===this.me.team);
  return team.length?team:alive;
 }
 watch(step){
  const list=this.spectators();
  if(list.length)this.watchIndex=list[(list.indexOf(this.view)+list.length+Math.sign(step))%list.length].i;
 }
 get gun(){return weapons[this.me.wep]||fists}
 get teams(){return new Set(this.actors.filter(a=>a.alive).map(a=>a.team)).size}
 with(i,fn){const prev=this.me;this.me=this.actors[i];try{return fn()}finally{this.me=prev}}
 event(type,data={},to=this.me.i){
  if(!this.training||to===-1||to===this.index)this.events.push({type,...data,to});
 }
 tell(text,detail=''){this.event('notice',{text,detail})}
 get flight(){
   const span=this.map.km===4?48:32,t=this.skyTime/span,leg=Math.floor(t),dir=leg%2?-1:1;
   const z=this.map.size*.86*(t-leg-.5)*dir;
   return {x:z*.55,z,y:this.map.km===4?870:570,yaw:atan(.55*dir,dir),dir,span};
 }
 mark(p){
   const a=this.me;
   if(!Array.isArray(p)||!Number.isFinite(p[0])||!Number.isFinite(p[1]))return;
   a.pin=this.map.near(p[0],p[1],1);
   if(a.air&&a.air<3){
    a.target=a.pin;a.guide=true;a.yaw=atan(a.pin.x-a.x,a.pin.z-a.z);
    if(this.training&&this.squad&&a.human)D.dropTeam(this,a);
   }
   this.event('voice',{line:1});
 }
 exit(){
   const a=this.me;
   if(a.air===2){a.air=1;this.event('chute');return}
   if(a.air!==3)return;
   const f=this.flight;
   a.air=2;a.yaw=f.yaw;a.pitch=-.045;a.guide=true;
   // A jump without a marker heads for a nearby town along the flight path.
   if(!a.pin){
    const u=f.x+sin(f.yaw)*230,v=f.z+cos(f.yaw)*230;
    let best=Infinity;
    for(const [,x,z] of this.map.places){
     const d=len(x-u,z-v);
     if(d<best){best=d;a.pin=this.map.near(x,z,1.2)}
    }
   }
   a.target=a.pin;
   a.yaw=atan(a.pin.x-a.x,a.pin.z-a.z);
   this.event('exit');
   if(!this.started){
    this.started=true;
    this.zones=circles(this.map,this.r);
    this.zone.next=this.zones[2];this.zone.round=1;
    this.endTime=this.zones.at(-1).t;
   }
   if(this.training&&this.squad&&a.human)D.dropTeam(this,a);
 }
 descend(a,dt,vx=0,vz=0,predict=false){
   if(a.air===3){
    const f=this.flight;
    if(a.leg!==f.dir){a.leg=f.dir;a.yaw=f.yaw+.32}
    a.x=f.x;a.z=f.z;a.y=f.y;return;
   }
   const steer=len(vx,vz);
   if(steer>.14)a.guide=false;
   const to=a.target||a,d=dist(a,to),open=a.air===1;
   const glide=open?32:85,down=open?(a.y>115?21:12):54;
   let fall=down;
   if(a.guide&&d>.12){
    const seconds=open?a.y/down:Math.max(0,(a.y-100)/down)+Math.min(100,a.y)/12;
    const fly=open?glide:Math.min(glide,Math.max(0,(d-180)/Math.max(.5,seconds-8))+4);
    const step=Math.min(d,dt*Math.min(fly,d/Math.max(.1,seconds)*(open?1.27:1.6)));
    a.x+=(to.x-a.x)/d*step;a.z+=(to.z-a.z)/d*step;
    if(!open&&d>glide*Math.max(0,a.y-100)/down+215)fall=Math.max(3,(a.y-100)*glide/Math.max(d-170,1));
    if(open&&d>seconds*glide*.89)fall=Math.max(1.5,a.y*glide*.9/Math.max(1,d));
    if(!a.human)a.yaw=atan(to.x-a.x,to.z-a.z);
   }else if(!a.guide){
    a.x+=vx*dt*glide;a.z+=vz*dt*glide;
   }
   const e=this.map.edge-1;
   a.x=clamp(a.x,-e,e);a.z=clamp(a.z,-e,e);a.y=Math.max(0,a.y-dt*fall);a.vy=-fall;
   if(a.air===2&&a.y<100){a.air=1;if(!predict&&a.human)this.event('chute',{},a.i)}
   if(a.y>0||predict)return;
   Object.assign(a,this.map.near(a.x,a.z,1.15),{air:0,y:0,vy:0,pitch:-.06,next:2+this.r()*2,grace:3.5});
   {
    const landingKit=this.training&&this.squad;
    if(!this.map.pickups.some(o=>o.live&&o.items&&dist(o,a)<3&&
       (!landingKit||o.owner===undefined&&Object.keys(o.items).some(k=>k.startsWith('gun'))&&this.map.clear(a,{...o,y:0})))){
     // Leave a distinct unclaimed case on the ground, even on a narrow bridge.
     const p=this.map.near(a.x+sin(a.yaw)*2.35+cos(a.yaw),a.z+cos(a.yaw)*2.35-sin(a.yaw),.8);
     if(landingKit&&(dist(a,p)>=3.55||!this.map.clear(a,{...p,y:0}))){
      p.x=a.x;p.z=a.z;
     }
     if(dist(a,p)<3.55&&this.map.clear(a,{...p,y:0}))this.map.pickups.push({...p,k:'case',owner:a.i,extra:true,live:true,items:supply([Math.floor(this.r()*weapons.length)]),changed:true});
    }
    this.event('notice',{text:'Touchdown',detail:'Open nearby crates to choose your loot'},a.i);
    this.event('land',{},a.i);
   }
 }
 camera(orbit=null){
  const m=this.view,yaw=orbit?angle(m.yaw+orbit.yaw):m.yaw,zoom=orbit||m.down?0:m.zoom;
  const c=cos(yaw),s=sin(yaw),air=m.air===3,diving=m.air===2,chute=m.air===1;
  const p=orbit?orbit.pitch:m.pitch+m.kick-(air?.48:diving?.80:chute?.39:0),cs=cos(p),sn=sin(p);
  const first=!orbit&&!!m.fpp&&!m.air&&!m.down&&m.ride<0;
  const room=!m.air&&this.map.roofAt?.(m.x,m.z),ceiling=room?Math.min(room.h,3.12)-.15:Infinity;
  const eye=Math.min(ceiling,m.y+(orbit&&!m.air&&m.ride<0?(m.down?.79:1.24-.32*m.duck):air?1.8:diving?1:chute?2.3:1.56-.53*m.duck+(first?0:1-zoom)*.42+sin(m.stride*2)*m.move*.028));
  const back=first?0:m.ride>=0?7.1:air?49:diving?6.25:chute?8.5:(1-zoom)*3.42-.06, side=orbit||first||m.air||m.ride>=0?0:(1-zoom)*.73;
  const dx=-s*cs*back+c*side,dz=-c*cs*back-s*side,dy=-sn*back;
  let t=1;
  if(!m.air){
    t=clamp(this.map.cast(m.x,eye,m.z,dx,dy,dz,1,null,this.map.rides[m.ride])-.065,0,1);
    if(room&&dy>0)t=Math.min(t,(ceiling-eye)/dy);
    for(const h of this.map.buildings)if(Math.abs(m.x-h.x)<h.w*.5&&Math.abs(m.z-h.z)<h.d*.5&&dy>0)t=Math.min(t,(3.18-eye)/dy);
    if(eye+dy*t<.32)t=(eye-.32)/-dy;
  }
  const dark=this.darkness;
  return {dark,orbit:!!orbit,scoped:zoom>.25,x:m.x+dx*t,y:eye+dy*t,z:m.z+dz*t,yaw,pitch:p,view:2*Math.atan(Math.tan(.595)/(1+(Math.max(1.32,(m.lens[m.wep]||1))-1)*zoom)),night:this.map.night,alt:m.y,
    rx:c,rz:-s,fx:s*cs,fy:sn,fz:c*cs,ux:-s*sn,uy:cs,uz:-c*sn,first,show:!first&&t>.32&&zoom<.68,fog:blendRGB(this.map.info.fog,0x173957,dark),map:this.map.id};
 }
 look(dx,dy){
  const m=this.me;if(!m.alive||m.down)return;
  if(m.ride>=0)return D.Cars.aim(this,m,m.yaw+dx,m.pitch+dy);
  m.yaw=angle(m.yaw+dx);m.pitch=clamp(m.pitch+dy,-.93,.77);
 }
 // Seated shots originate above the roof, never behind the car.
 muzzle(cam){
  const m=this.me;
  return m.ride<0?cam:{...cam,x:m.x,y:1.98,z:m.z};
 }
 findTarget(cam=this.camera(),extra=0){
  const m=this.me;
  if(!m.alive)return null;
  const car=this.map.rides[m.ride];
  if(car)cam=this.muzzle(cam);
  let best=null,rank=Infinity;
  for(const b of this.actors){
    if(b.air||b.ride>=0||b.team===m.team||!b.alive)continue;
    const x=b.x-cam.x,y=b.y+1.07-.46*b.duck-cam.y,z=b.z-cam.z;
    const f=x*cam.fx+y*cam.fy+z*cam.fz;
    if(f<.2||f>this.gun.range+3)continue;
    const off=x*cam.rx+z*cam.rz,up=x*cam.ux+y*cam.uy+z*cam.uz;
    const grace=f*((m.touch?.038:.015)+extra+(m.wep===3?.078:0))/(1+((m.lens[m.wep]||1)-.5)*m.zoom);
    if(Math.abs(off)>.43+grace||Math.abs(up)>.93-.23*b.duck+grace)continue;
    // A player in the reticle blocks a more distant aim-assist candidate.
    const direct=Math.abs(off)<.37&&Math.abs(up)<.84-.20*b.duck;
    const error=direct?f*.001:1+len(off,up*.62)/f+.00028*f;
    if(error>=rank||(!car&&!this.map.clear(m,b))||this.map.cast(cam.x,cam.y,cam.z,x,y,z,1,null,car)<.998)continue;
    rank=error;best={b,f,off,up};
  }
  return best;
 }
 shoot(){
   const m=this.me,g=this.gun;
   if(!m.alive||m.air||this.state!=='live'||m.fire>0||m.reloading>0||m.healing>0)return;
   if(m.down||m.rescue||m.ride>=0&&m.wep<0)return;
   if(m.wep<0){
    m.fire=fists.delay;this.event('step');
    const b=this.actors.filter(b=>b.team!==m.team&&b.alive&&!b.air&&dist(m,b)<2.15&&Math.abs(b.y-m.y)<1.6&&Math.abs(angle(atan(b.x-m.x,b.z-m.z)-m.yaw))<.93&&this.map.clear(m,b)).sort((a,b)=>dist(m,a)-dist(m,b))[0];
    if(b){this.hurt(b,fists.damage,m);m.pip=.13}
    return
   }
   if(m.loaded[m.wep]===0){this.reload();return}
   m.loaded[m.wep]--;m.fire=g.delay;m.seen=1;
   const view=this.camera(),hit=this.findTarget(view),cam=this.muzzle(view);
   const impact={},limit=this.map.cast(cam.x,cam.y,cam.z,cam.fx,cam.fy,cam.fz,g.range,impact,this.map.rides[m.ride]);
   if(!hit&&impact.object?.kind==='car')D.Cars.damage(this,impact.object,g.damage*.42,m);
   let to={x:cam.x+cam.fx*limit,y:cam.y+cam.fy*limit,z:cam.z+cam.fz*limit};
   if(hit){
    const {b,f,off,up}=hit,head=up<-.4&&up>-.91&&Math.abs(off)<.365;
    const attenuation=m.wep===3?clamp(1.4-f*.044,.2,1):g.type==='SMG'&&f>42?.7:1;
    const damage=Math.round(g.damage*(head?(b.helmet?1.12:1.68):1)*attenuation);
    this.hurt(b,damage,m);m.pip=.124;
    this.floating.push({x:b.x,y:b.y+1.97,z:b.z,t:.56,n:damage,head,owner:m.i});
    to={x:b.x,y:b.y+(head?1.65:1.15)-.5*b.duck,z:b.z};
   }
   const practice=this.training&&m.human?clamp(this.practiceKick?.[m.wep]??100,25,200)/100:1;
   this.tracer(m,to);m.kick=Math.min(.1,m.kick+g.kick*(m.crouch?.72:1)*practice);this.event('shot',{gun:m.wep});
   if(!m.loaded[m.wep])this.reload();
 }
 tracer(a,b){
   this.traces.push({x:a.x+sin(a.yaw)*.78+cos(a.yaw)*.27,y:a.ride>=0?1.98:a.y+1.34-.53*a.duck,z:a.z+cos(a.yaw)*.78-sin(a.yaw)*.27,to:b,t:.096,owner:a.i});
   for(const m of this.actors)if(m.human&&m.alive&&m.team!==a.team&&dist(a,m)<110)this.event('enemy',{d:dist(a,m),bearing:atan(a.x-m.x,a.z-m.z)},m.i);
 }
 hurt(a,amount,attacker,force=false){
   if(!a.alive||a.air||this.state!=='live'||(attacker&&attacker.team===a.team))return;
   if(a.rescue>0){a.rescue=0;a.partner=-1}
   if(attacker){
    const blocked=Math.min(a.armor,.61*amount);a.armor-=blocked;amount-=blocked;a.hit=.13;
    if(a.human){
     if(a.hp>30&&a.hp-amount<=30)this.event('voice',{line:8},a.i);
     a.red=.37;a.source=atan(attacker.x-a.x,attacker.z-a.z);this.event('hurt',{},a.i);
    }else if(attacker.alive){a.aim=attacker;a.alert=3.8;a.think=0}
    attacker.damage+=Math.min(a.hp,amount);
   }
   a.hp=Math.max(0,a.hp-amount);
   if(a.hp>0)return;
   if(a.ride>=0)D.Cars.leave(this,a,true);
   if(this.squad&&!a.down&&!force&&this.actors.some(p=>p.team===a.team&&p!==a&&p.alive&&!p.down)){
    a.down=24;a.zoom=a.kick=0;a.hp=35;a.crouch=true;a.healing=a.reloading=a.boost=0;a.ads=false;a.knockedBy=attacker?.i;
    this.event('feed',{text:a.name+' · Knocked'},-1);return;
   }
   a.down=0;a.alive=false;a.killer=attacker?attacker.name:'the zone';a.ads=false;a.healing=a.reloading=0;
   this.left--;this.map.pickups.push(spoils(a));
   if(attacker){
    attacker.frags++;attacker.reward=.4;
    if(attacker.human)this.event('frag',{name:a.name,detail:'Green crate · '+Math.ceil(dist(a,attacker))+' m'},attacker.i);
   }
   this.event('feed',{text:(attacker?attacker.name:'The zone')+'  /  '+a.name},-1);
   if(!this.actors.some(b=>b.alive&&b.team===a.team&&!b.down)){
    for(const b of this.actors)if(b.alive&&b.team===a.team&&b.down)this.hurt(b,10000,this.actors[b.knockedBy]||null,true);
    if(this.state==='over'||a.place)return;
   }
   if(!this.actors.some(b=>b.alive&&b.team===a.team)){
     const place=this.teams+1;
     for(const b of this.actors)if(b.team===a.team)b.place=place;
   }
   if(this.teams<=1){
    for(const a of this.actors)if(!a.place)a.place=1;
    this.state='over';this.event('end',{},-1);
   }
 }
 allyInReach(a=this.me){
  if(!this.squad||a.ride>=0||a.air||a.down||!a.alive)return;
  return this.actors.find(b=>b.team===a.team&&b.alive&&b.down&&dist(a,b)<3.3&&this.map.clear(a,b));
 }
 revive(){
  const a=this.me,b=this.allyInReach(a);if(!b||a.rescue)return;
  a.partner=b.i;a.rescue=4;a.ads=false;a.healing=a.reloading=0;
 }
 drop(){
   const r=Math.min(this.zone.r*.5,275),p=this.map.near(this.zone.x+r*(2*this.r()-1),this.zone.z+r*(2*this.r()-1),1.2);
   this.map.pickups.push({...p,live:true,extra:true,owner:0,k:'crate',items:{...supply([5,Math.floor(this.r()*12)],true),helmet:1},changed:true});
   this.event('notice',{text:'Supply drop',detail:'Orange crate on the map'},-1);
 }
 reload(){
   const m=this.me;
   if(m.wep<0||m.down||m.air||this.state!=='live'||!m.alive||m.healing||m.reloading||m.loaded[m.wep]===this.gun.cap)return;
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
   if(m.air||this.state!=='live'||!m.alive)return;
   m.healing=m.reloading=0;
   if(!m.slots.length||m.down)return;
   const cur=m.slots.indexOf(m.wep);
   m.wep=m.slots.includes(w)?w:m.slots[(cur+1)%m.slots.length];m.fire=.2;
   this.event('change');this.tell(this.gun.name,this.gun.type);
 }
 heal(k=0){
   const m=this.me,s=aid[k];
   if(!s||!m.alive||m.air||this.state!=='live'||m.healing)return;
   if(k!==2&&m.hp>=s.limit-.05){this.tell(k?'Bandage limit · 75 HP':'Health full');return}
   if(k===2&&m.boost>0){this.tell('Energy active');return}
   if(!m.stock[k]){this.tell('No '+s.name.toLowerCase()+' left','Look for supplies');return}
   m.supply=k;m.healing=s.time;m.ads=false;m.reloading=0;this.event('heal');
 }
 jump(){let m=this.me;if(this.state==='live'&&m.alive&&m.y<.01){m.crouch=false;m.vy=5.88}}
 crouch(){if(this.state==='live'&&this.me.alive&&this.me.y<.01)this.me.crouch=!this.me.crouch}
 aim(){let m=this.me;if(m.wep>=0&&!m.down&&!m.air&&this.state==='live'&&m.alive&&!m.healing)m.ads=!m.ads}
 canLoot(o){
   const m=this.me;
   if(m.down||m.ride>=0||m.air||!o?.live||!o.items||!m.alive||this.state!=='live'||dist(m,o)>3.65)return false;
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
 optic(value){
   const a=this.me;
   if(a.wep>=0&&!a.air&&a.scopes.includes(value)&&value<=maxZoom(this.gun)){a.lens[a.wep]=value;this.event('change')}
 }
 discard(key){
   const a=this.me;
   if(a.air||a.healing||a.reloading||!lootTypes.includes(key))return;
   let n=0;
   if(key.startsWith('ammo')){
    const i=Number(key.slice(4));n=Math.min(a.reserve[i],weapons[i].cap);a.reserve[i]-=n;
   }else if(key==='vest'){n=a.plates;a.plates=0}
   else{const i=aid.findIndex(s=>s.id===key);if(i>=0&&a.stock[i]){n=1;a.stock[i]--}}
   if(n){
     let o=this.map.pickups.find(b=>b.extra&&b.owner===a.i&&b.k==='case'&&this.canLoot(b));
     if(!o){o={x:a.x,z:a.z,k:'case',owner:a.i,extra:true,live:true,items:{}};this.map.pickups.push(o)}
     o.items[key]=(o.items[key]||0)+n;o.changed=true;this.event('pickup');
   }
 }
 take(request){
   if(!Array.isArray(request)||!Number.isInteger(request[0]))return;
   const [index,key]=request,o=this.map.pickups[index],m=this.me;
   if(!this.canLoot(o)||!(key==='all'||lootTypes.includes(key)))return;
   const names=[];let equip,full=false;
   const list=Object.keys(o.items).sort((a,b)=>Number(b.startsWith('bag'))-Number(a.startsWith('bag')));
   for(const k of list){
    if(key!=='all'&&key!==k)continue;
    let q=o.items[k],n=Number(k.replace(/^\D+/,''));if(!q)continue;
    const room=()=>Math.max(0,capacity(m)-load(m));
    const fit=(mass)=>Math.min(q,Math.floor(room()/mass));
    if(k.startsWith('bag')){
      if(n<=m.bag)continue;
      if(m.bag)o.items['bag'+m.bag]=1;m.bag=n;names.push('Backpack');q=0;
    }else if(k==='helmet'){if(m.helmet)continue;m.helmet=1;q=0;names.push('Helmet');
    }else if(k.startsWith('scope')){
      if(m.scopes.includes(n))continue;
      m.scopes.push(n);m.scopes.sort((a,b)=>a-b);names.push(n+'×');q=0;
      if(n<=maxZoom(this.gun))this.optic(n);
    }else if(k.startsWith('gun')){
      const w=weapons[n];
      if(!m.slots.includes(n)){
        if(m.slots.length<2)m.slots.push(n);
        else{
         if(key==='all')continue;
         const old=m.wep;o.items['gun'+old]=m.loaded[old]+1;
         m.slots[m.slots.indexOf(old)]=n;m.loaded[old]=0;
        }
        m.loaded[n]=q-1;
        m.lens[n]=m.scopes.filter(s=>s<=maxZoom(w)).at(-1);
        equip=n;names.push(w.name+' '+w.type);q=0;
      }else if(q>1){
        const rounds=Math.min(q-1,fit(mass(n)));m.reserve[n]+=rounds;
        if(rounds)names.push(w.name+' · spare rounds');
        q-=rounds;if(q>1)full=true;
      }
    }else if(k.startsWith('ammo')){
      const take=fit(mass(n));m.reserve[n]+=take;q-=take;
      if(take)names.push(weapons[n].type+' ammo +'+take);
      if(q)full=true;
    }else if(k==='vest'){
      const gain=Math.min(q,Math.ceil(60-m.armor));m.armor=Math.min(60,m.armor+gain);q-=gain;
      const take=fit(2);m.plates+=take;q-=take;
      if(take+gain)names.push('Armor +'+(take+gain));if(q)full=true;
    }else{
      const i=aid.findIndex(s=>s.id===k);if(i<0)continue;
      const take=fit(healthMass[i]);m.stock[i]+=take;q-=take;
      if(take)names.push(aid[i].name+' +'+take);if(q)full=true;
    }
    if(q)o.items[k]=q;else delete o.items[k];
   }
   o.live=Object.keys(o.items).length>0;o.changed=true;
   if(equip!==undefined)this.swap(equip);
   if(names.length)this.event('pickup');
   if(full){this.tell('Backpack full','Drop supplies or upgrade your bag');this.event('voice',{line:6})}
   else if(names.length)this.tell(names.length===1?names[0]:'Collected '+names.length+' items',names.length>1?'Check your backpack':'');
   else this.tell('Tap a gun to swap','Two weapon slots');
 }
 plate(){
   const m=this.me;
   if(!m.alive||m.air||this.state!=='live')return;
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
   }else if(k==='ammo'){
    const n=m.wep,c=Math.min(this.gun.cap*2,Math.floor((capacity(m)-load(m))/mass(n)));if(!c)return;
    m.reserve[n]+=c;this.tell('Ammo +'+c);
   }else{
    const idx=aid.findIndex(a=>a.id===k),n=idx===1?3:1;
    if(idx===-1||load(m)+n*healthMass[idx]>capacity(m))return;
    m.stock[idx]+=n;this.tell(aid[idx].name+' +'+n);
   }
   item.live=false;this.event('pickup');
 }
 updateRing(dt){
   const stages=this.zones;
   while(this.phase<stages.length-1&&this.clock>=stages[this.phase].t){
    this.phase++;const shrink=stages[this.phase].r<stages[this.phase-1].r;
    const final=stages[this.phase].final;
    this.event('notice',{text:final?'Final circle':shrink?'Zone closing':'Zone stable',
     detail:final?'All ground becomes unsafe in 18s':shrink?'Head for the white circle':'Find cover and resupply'},-1);
   }
   const b=stages[this.phase],a=stages[this.phase-1],t=clamp((this.clock-a.t)/(b.t-a.t),0,1);
   this.closing=b.r<a.r;this.until=Math.ceil(Math.max(0,b.t-this.clock));
   // Metadata travels with the circle in existing server and peer snapshots.
   // Leave older in-flight checkpoints on their original schedule.
   if(stages[2].round){
    const next=this.closing||b.final?b:stages[this.phase+1];
    this.zone.round=next.round;
    this.zone.next=b.final?null:next;
    this.zone.final=!!b.final;
    if(!this.closing&&!b.final&&this.clock>=b.t-10&&this.clock-dt<b.t-10)
     this.event('notice',{text:'Zone closes in 10s',detail:'Head for the white circle'},-1);
   }
   for(const key of ['x','z','r'])this.zone[key]=a[key]+(b[key]-a[key])*t;

   for(const a of this.actors){
    a.danger=Math.max(0,dist(a,this.zone)-this.zone.r);
    if(a.alive&&(a.danger>0||this.clock>this.endTime))this.hurt(a,(this.clock>this.endTime?35:this.zone.r<90?10:this.zone.r<300?5:1.2)*dt,null);
   }
 }
 weaponTick(m,dt,predict){
   m.kick*=Math.exp(-16*dt);m.zoom+=((m.ads?1:0)-m.zoom)*Math.min(1,dt*17);
   m.reward=Math.max(0,m.reward-dt);
   if(m.reloading&&!predict){
     m.reloading=Math.max(0,m.reloading-dt);
     if(!m.reloading){let n=Math.min(this.gun.cap-m.loaded[m.wep],m.reserve[m.wep]);m.loaded[m.wep]+=n;m.reserve[m.wep]-=n;this.event('change')}
   }
 }
 drive(dt,input={},predict=false){
   const m=this.me;if(!m.alive)return;
   if(m.ride>=0){
    if(input.turn||input.tilt)this.look((input.turn||0)*dt*2.3,(input.tilt||0)*dt*1.38);
    D.Cars.step(this,m,dt,input,predict);
    if(m.ride<0)return;
    this.weaponTick(m,dt,predict);
    if(!predict&&input.fire)this.shoot();
    return;
   }
   if(m.down){
    m.duck=1;m.ads=false;m.move=0;m.red=Math.max(0,m.red-dt);
    if(!predict){m.down=Math.max(0,m.down-dt);if(!m.down)this.hurt(m,10000,this.actors[m.knockedBy]||null,true)}
    return;
   }
   if(m.rescue&&!predict){
    const b=this.actors[m.partner];
    if(input.fire||input.z||input.x||!b?.down||!b.alive||dist(b,m)>=3.3||!this.map.clear(m,b)){m.rescue=0;m.partner=-1}
    else if((m.rescue=Math.max(0,m.rescue-dt))===0){b.down=0;b.hp=36;b.knockedBy=null;b.crouch=false;m.partner=-1;this.event('feed',{text:b.name+' · Revived'},-1)}
    else return;
   }
   const strafe=input.x||0,forward=input.z||0,mag=Math.max(1,len(strafe,forward));
   if(input.turn||input.tilt)this.look((input.turn||0)*dt*2.3,(input.tilt||0)*dt*1.38);
   const c=cos(m.yaw),s=sin(m.yaw);
   const vx=(forward*s+strafe*c)/mag,vz=(forward*c-strafe*s)/mag;
   if(m.air){this.descend(m,dt,vx,vz,predict);return}
   m.duck+=((m.crouch?1:0)-m.duck)*Math.min(1,dt*16);
   this.weaponTick(m,dt,predict);
   m.red=Math.max(0,m.red-dt);m.pip=Math.max(0,m.pip-dt);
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
   const water=this.map.wetAt?.(m.x,m.z);
   const speed=(water?.45:1)*(m.healing?2.1:m.crouch?2.8:m.ads?3.55:input.sprint?9.3:7.2)*(m.boost?1.17:1)*(m.wep===4?.9:1);
   m.vy-=dt*17;m.y=Math.max(0,m.y+m.vy*dt);if(!m.y)m.vy=0;
   const travel=this.map.move(m,vx*speed*dt,vz*speed*dt);
   m.move+=(clamp(travel/(dt*6),0,1)-m.move)*Math.min(1,dt*12);
   if(predict)return;
   if(m.stride-m.lastFoot>PI&&m.y===0){m.lastFoot=m.stride;this.event('step');
    if(!m.crouch)for(const b of this.actors)if(b.human&&b.alive&&b.team!==m.team&&dist(m,b)<27)this.event('foot',{d:dist(m,b),bearing:atan(m.x-b.x,m.z-b.z)},b.i);
   }
   for(const item of this.map.pickups)if(item.live&&!item.items&&dist(m,item)<1.8&&this.map.clear(m,{...item,y:0}))this.collect(item);
   if(input.fire){
     if(m.human&&m.touch){
       const cam=this.camera(),hit=this.findTarget(cam,.066);
       if(hit)this.look(atan(hit.off,hit.f)*dt*6,atan(hit.up,hit.f)*dt*5);
     }
     this.shoot();
   }
 }
 step(dt,input={},inputs=[]){
   if(this.state==='over')return;
   this.skyTime+=dt;this.syncLight();
   if(this.training)D.trainingStep(this,dt);
   if(this.started&&this.clock>=this.nextDrop&&this.zone.r>72){this.nextDrop+=85;this.drop()}
   if(this.actors.length>1&&this.skyTime>=this.flight.span-.15)for(const a of this.actors)if(a.alive&&a.air===3)this.with(a.i,()=>this.exit());
   if(this.started){this.clock+=dt;this.updateRing(dt);if(this.state!=='live')return}
   for(const a of this.actors){
    if(!a.alive)continue;
    a.grace=Math.max(0,a.grace-dt);a.fire=Math.max(0,a.fire-dt);a.seen=Math.max(0,a.seen-dt);a.hit=Math.max(0,a.hit-dt);
   }
   for(let i=0;i<this.humans&&this.state==='live';i++)if(this.actors[i].human)this.with(i,()=>this.drive(dt,i?inputs[i]:input));
   this.fade(dt);
 }
 fade(dt){for(const list of [this.traces,this.floating])for(let i=list.length-1;i>=0;i--){list[i].t-=dt;if(list[i].t<=0)list.splice(i,1)}}
}
for(const prop of ['pitch','kick','zoom','ads','red','source','pip','reward','danger','wep','loaded','reserve','healing','reloading','place','damage'])
 Object.defineProperty(Match.prototype,prop,{get(){return this.me[prop]},set(v){this.me[prop]=v}});
Object.assign(D,{weapons,Match,aid,slot,lootTypes,load,capacity,maxZoom,lightMode,LIGHT_SECONDS});
})(globalThis.Drop);
