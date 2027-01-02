(function(D){
'use strict';
const {TAU,PI,sin,cos,dist,clamp,tone,mix,len,Mesh}=D;
const paints=[0xdc7124,0xe04830,0xe86735,0xc83426,0xfe4945,0xe44b24];
const lootColor={ammo:0xf6b333,vest:0x49e6f9,crate:0xfd6436,band:0xffebbe,boost:0xff902e,med:0x73ee81,pack:0x68f5ab,case:0xffbc3f,rifle:0xcf8dff};
D.weapons.forEach((w,i)=>lootColor['gun'+i]=parseInt(w.color.slice(1),16));
function parachute(m,accent){
 const steps=48;
 const point=(a,r,y)=>[cos(a)*r,y,sin(a)*r*.72];
 const sail=(j,k)=>{
  const p=k*.5*PI/6,r=2.85*cos(p);
  return point(j*TAU/steps,r,3.74+1.27*sin(p)+(j%2?.095:0)*cos(p));
 };
 m.set(m.x,m.y,m.z,m._rot());
 for(let j=0;j<steps;j++){
  const a=j*TAU/steps;
  const color=j%6<2?0x263748:accent;
  for(let k=0;k<6;k++){
   const tint=.8+k*.065+.1*cos(a-.5)+(j%2===0?.14:0);
   m.quad(sail(j,k),sail(j+1,k),sail(j+1,k+1),sail(j,k+1),tone(color,tint));
  }
  if(j%4===0){
   const harness=[cos(a)*.27,1.31,0],split=[cos(a)*1.29,2.47,sin(a)*.74];
   m.beam(harness,split,.023,0xcdbea6);
   for(const k of [-1,1])m.beam(split,sail(j+k,0),.014,0xd1c4ac);
   for(let k=0;k<5;k++)m.beam(sail(j,k),sail(j,k+1),.018,0x363a36);
  }
  const low=k=>sail(k,0).map((v,i)=>i===1?v-.051:v);
  m.quad(sail(j,0),sail(j+1,0),low(j+1),low(j),0x232f35);
 }
}
function aircraft(m,g){
 const f=g.flight,now=g.skyTime;
 m.set(f.x,f.y,f.z,f.yaw);
 const steel=0x637784,stripe=0xdb6b22,paint=0x2a3945;
 // Circular body cross sections, tapered nose, and upward-swept rear ramp.
 const rings=[[-18,.7,2.5],[-15,1.16,2.1],[-8,2.41,.32],[-4,2.75,0],[8,2.75,0],[12,2.34,.08],[14,1.55,-.16],[15,.7,-.38],[15.24,.04,-.33]];
 for(let k=1;k<rings.length;k++){
  const pt=([z,r,y],a)=>[r*cos(a),y+r*sin(a),z];
  m.mat=3;
  for(let j=0;j<28;j++){
   const a=j*TAU/28,b=(j+1)*TAU/28;
   m.quad(pt(rings[k-1],a),pt(rings[k],a),pt(rings[k],b),pt(rings[k-1],b),tone(k===6&&j>0&&j<14?0x112438:k===2?0xa5b3bc:steel,.77+.35*sin(a+.21)));
  }
 }
 m.mat=0;
 for(const q of [-1,1]){
   const wing=(x,w,z,y,l,t,col)=>{
    const a=[q*x,y,z],b=[q*w,y+.38,z-t],c=[q*w,y+.38,z-t-l*.41],d=[q*x,y,z-l];
    const lift=p=>[p[0],p[1]-.57,p[2]];m.mat=3;
    m.quad(a,b,c,d,col);m.quad(lift(a),lift(b),lift(c),lift(d),tone(col,.64));
    m.quad(c,d,lift(d),lift(c),paint);m.quad(b,c,lift(c),lift(b),stripe);
    m.beam([a[0],a[1]+.04,a[2]],b,.22,0xafc2c9,.14);m.mat=0;
    const surface=(u,v)=>[q*(x+(w-x)*u),y+.38*u+.033,z-t*u-v*l*(1-.59*u)];
    m.beam(surface(.065,.767),surface(.975,.767),.088,0x263943,.051);
    for(let i=1;i<(w>12?10:5);i++){
     const u=i/(w>12?10:5);
     m.beam(surface(u,.018),surface(u,.987),.042,0x465867,.04);
     if(w>12)m.beam(surface(u,.79),surface(u,1.07),.099,0x324452,.075);
    }
    if(w>12){
     m.beam(surface(.18,.24),surface(.75,.24),.08,0x94a6ad,.052);
     for(const u of [.27,.572])m.beam(surface(u,.47),surface(u,.73),.74,0x475a66,.071);
    }
   };
   wing(1,21,6.55,1.77,8.26,4.36,0x738b9b);
   wing(.1,8.3,-12.84,2.76,4.7,3.2,0x879eac);
   for(let k=0;k<2;k++)m.beam([q*(17+k*1.35),2.22,2.73-k*.29],[q*(17+k*1.35),2.22,-1.82+k*.04],.81,stripe,.06);
   m.mat=5;m.box(21*q,2.03,.63,.23,.29,.54,q===1?0x63ffa6:0xff493e);m.mat=0;
   for(let k=0;k<7;k++)m.box(q*2.74,.48,-3+k*1.5,.09,.5,.63,0x182836);
   m.beam([q*2.76,-.05,-4],[q*2.76,-.05,8],.11,stripe,.24);
   for(let i=0;i<2;i++){
    const x=q*(6.3+i*6),z=6.6-i*1.6;
    m.mat=3;
    for(let j=0;j<16;j++){
     const p=(a,L,r)=>[x+r*cos(a),.44+r*sin(a),z+L],a=j*TAU/16,b=(j+1)*TAU/16;
     m.quad(p(a,-5.5,.68),p(b,-5.5,.68),p(b,-.42,1.21),p(a,-.42,1.21),tone(paint,.86+.31*sin(a)));
     m.quad(p(a,-.42,1.21),p(b,-.42,1.21),p(b,0,1.15),p(a,0,1.15),stripe);
     m.quad(p(a,-5.5,.68),p(b,-5.5,.68),p(b,-5.64,.48),p(a,-5.64,.48),tone(0x9da5aa,.78+.31*sin(a)));
     m.tri(p(a,-5.64,.48),p(b,-5.64,.48),[x,.44,z-5.52],0x101a28);
     m.quad(p(a,-3.74,.88),p(b,-3.74,.88),p(b,-3.48,.916),p(a,-3.48,.916),tone(0x7d878c,.7+.31*sin(a)));
    }
    m.mat=4;m.beam([x,.44,z-.3],[x,.44,z+1.04],.76,0x9ca4ad);
    m.mat=0;for(let j=0;j<5;j++){
     const a=now*18+j*TAU/5;
     m.beam([x,.44,z+.35],[x+2.46*cos(a),.44+2.46*sin(a),z+.44],.15,0x172631,.3);
    }
    m.mat=5;m.box(x,.44,z+1.1,.25,.29,.09,0xffdc9e);m.mat=0;
   }
   m.mat=3;
   m.quad([q*.35,1,-8],[q*.23,8.6,-15.4],[q*.23,8.61,-18.4],[q*.35,1.9,-16.5],paint);
   m.quad([q*.35,5,-12.1],[q*.32,7.7,-14.65],[q*.32,7.7,-18.2],[q*.35,5,-17.55],stripe);m.mat=0;
   for(const k of [0,1])m.beam([q*.39,5.66+k*.68,-14.18-k*.6],[q*.39,5.66+k*.68,-17.8],.24,0xf1deba,.083);
   m.beam([q*1.13,2.554,-4],[q*1.13,2.554,8],.052,0x2a3b44,.06);
   for(const z of [-3,0,3,6])m.beam([q*.06,2.787,z],[q*1.11,2.555,z],.069,0x47555f,.04);
 }
 m.mat=5;m.box(0,8.66,-17,.35,.14,.31,0xff3425);m.mat=0;
 m.set();
}
// Animation has its own clock and must never feed back into combat or network state.
const poses=new WeakMap();
function motion(a,now){
 let p=poses.get(a);
 if(!p||p.air!==a.air||now<p.time||now-p.time>.35){
  const view=Object.create(a);
  Object.assign(view,{sideStep:0,travel:1,move:a.move,run:clamp((a.move-.49)*2.4,0,1),duck:a.duck||0,stride:a.stride});
  p={view,time:now,x:a.x,z:a.z,air:a.air};poses.set(a,p);
 }
 const v=p.view,dt=now-p.time;
 if(dt>0){
  const dx=a.x-p.x,dz=a.z-p.z,d=Math.hypot(dx,dz),blend=1-Math.exp(-dt*14);
  if(d>.0005&&d<3){
   const s=sin(a.yaw),c=cos(a.yaw);
   v.sideStep+=((dx*c-dz*s)/d-v.sideStep)*blend;
   v.travel+=((dx*s+dz*c)/d-v.travel)*blend;
  }
  v.move+=(a.move-v.move)*blend;
  v.duck+=((a.duck||0)-(v.duck||0))*blend;
  const pace=clamp(d/dt,0,10),run=clamp((v.move-.49)*2.4,0,1);
  v.run+=(run-v.run)*blend;
  // Use local cadence even when a replicated stride counter jumps or wraps.
  const speed=clamp(.7*v.move*6+.3*pace,0,9.4);
  v.stride+=dt*clamp(speed*2.44,4.85,14.2)*clamp(v.move*6,0,1);
  p.x=a.x;p.z=a.z;p.time=now;
 }
 return v;
}
function person(m,a,game,cam){
 const mine=a===game.view,c=a.look||D.Wardrobe.defaults;
 const range=Math.hypot(a.x-cam.x,a.y+1-cam.y,a.z-cam.z);
 const far=!mine&&range>(cam.lean?10:cam.fine?24:16)*Math.max(1,(cam.focal||0)/650);
 const runner=a.human&&c.model===0&&D.Runner;
 const track=mine&&!a.air?(cam.track||0):0;
 if(mine&&runner&&a.y<2&&!a.air)m.blob=[a.x,a.z,track,.58*(1-a.y/2)];
 else if(a.y<9){
  m.set(a.x,.052,a.z,a.yaw);
  m.oval(0,0,0,.32,.222,game.map.night?0x162734:0x4c4637,10);
 }
 if(mine&&!cam.show)return;
 const accent=mine?paints[0]:a.team===game.me.team?0x49e6ff:paints[1+a.i%5];
 m.set(a.x,a.y+(runner?track:0),a.z,a.yaw);m.tint=a.hit>0&&!mine?.46:0;
 const actor=motion(a,game.skyTime);
 const {lift,dy}=runner?runner.body(m,actor,c,far?0:1,game.skyTime):D.Wardrobe.body(m,actor,c,far?0:1,game.skyTime);
 if(a.air===1)parachute(m,accent);
 else if(a.wep>=0){
   const gun=D.weapons[a.wep].base??a.wep,y=1.39+dy,L=[1.1,.83,1.26,1.04,1.24,1.46][gun],metal=0x1d2932,finish=lootColor['gun'+a.wep];
   const rail=(z,h=0)=>[.27,y+lift*z+h,z];
   m.beam(rail(.01),rail(.77),.094,metal,.135);m.beam(rail(.70),rail(L),gun===3?.091:.052,0x121a23);
   m.beam(rail(.41,.044),rail(.72,.044),.109,finish,.057);
   if(gun===2||gun===5){
    m.beam(rail(.22,.13),rail(.60,.13),.106,0x17212d,.105);
    m.beam(rail(.38,.11),rail(.38),.048,0x222d32);
   }else if(gun===3)m.beam(rail(.58,-.089),rail(.89,-.089),.106,0xa57548);
   else m.beam(rail(.29,.094),rail(.53,.094),.079,0x4a5d65,.061);
   m.box(.27,1.251+dy+lift*.44,.469,gun===4?.186:.073,gun===1?.28:.18,gun===4?.218:.102,0x202630);
   if(a.fire>(a.human?D.weapons[gun].delay-.057:.073)){
    m.taper(.27,y+lift*L-.086,L+.04,.133,.017,.19,0xffc434,6);
    m.box(.27,y+lift*L,L+.1,.075,.076,.18,0xffefab);
   }
 }
 m.tint=0;
}
// Place the local forearms and equipment in the camera basis. Simulation and
// action hit tests still use the authoritative eye, even when looking up or down.
function hands(m,a,c,now){
 if(!c.first||a.zoom>.63)return;
 const look=a.look||D.Wardrobe.defaults,outfit=D.Wardrobe.colors(look);
 const runner=look.model===0,hand=runner?outfit.skin:outfit.glove;
 if(runner)outfit.coat=0x1f2228;
 const bob=sin(a.stride)*a.move*.011,breath=sin(now*2)*.003;
 const lift=breath+bob-a.zoom*.24-((a.reloading||a.healing) ? .1 : 0);
 const pt=(x,y,z)=>[c.x+c.rx*x+c.ux*(y+lift)+c.fx*z,c.y+c.uy*(y+lift)+c.fy*z,c.z+c.rz*x+c.uz*(y+lift)+c.fz*z];
 m.set();m.mat=15;
 const fist=(k,x,y,z)=>{
  const forearm=pt(k*.26,-.32,.13),wrist=pt(x+k*.037,y-.065,z-.082);
  const along=t=>forearm.map((v,j)=>v+(wrist[j]-v)*t);
  const bare=!runner&&!look.jacket&&!look.outfit;
  m.sleeve(forearm,along(.7),.074,.052,bare?outfit.skin:outfit.coat,12);
  m.sleeve(along(.7),wrist,.052,.041,bare?outfit.skin:outfit.coat,12);
  if(!bare||look.gloves){
   m.sleeve(along(.81),wrist,.052,.048,0x272a2d,12);
   m.sleeve(along(.84),along(.88),.053,.052,tone(outfit.coat,1.36),12);
  }
  m.sleeve(wrist,pt(x,y,z),.042,.052,hand,12);
  for(let i=0;i<4;i++){
   const u=x+(i-1.5)*.023;
   m.sleeve(pt(u,y+.034,z-.008),pt(u,y+.019,z+.041),.014,.012,tone(hand,1.16),7);
   m.sleeve(pt(u,y+.019,z+.041),pt(u,y-.015,z+.039),.012,.011,hand,7);
  }
  m.sleeve(pt(x-k*.038,y-.032,z),pt(x-k*.055,y+.01,z+.024),.022,.016,hand,7);
 };
 if(a.wep<0){
  const jab=Math.sin(PI*clamp(a.fire/.43,0,1));
  fist(-1,-.187,-.139,.345);
  fist(1,.188-.12*jab,-.143+.1*jab,.33+.32*jab);
 }else{
  const w=D.weapons[a.wep],base=w.base??a.wep,metal=0x212b31;
  const recoil=clamp(a.fire/w.delay,0,1)**4;
  const rail=(z,h=0,side=0)=>pt(.184-.148*z+side,-.127+.071*z+h+recoil*.018,z-.038*recoil);
  const end=[.87,.71,.95,.78,.89,1.02][base];
  fist(1,.157,-.205,.304);fist(-1,.047,-.138,.54);
  m.mat=3;
  m.beam(rail(.19),rail(.61),.076,metal,.11);
  m.sleeve(rail(.56),rail(end),.026,.019,0x18212a,10);
  m.beam(rail(.29,.051),rail(.56,.051),.059,lootColor['gun'+a.wep],.018);
  for(let i=0;i<7;i++)m.beam(rail(.34+i*.031,.065),rail(.353+i*.031,.065),.055,0x2f393d,.013);
  if(a.lens[a.wep]>1||base===2||base===5){
   m.sleeve(rail(.27,.099),rail(.5,.099),.048,.039,0x14191e,12);
   m.sleeve(rail(.265,.099),rail(.26,.099),.036,.036,0x406273,12);
  }
  if(recoil>.55){m.mat=5;m.sleeve(rail(end),rail(end+.13),.051,.002,0xffcf62,7)}
 }
 m.mat=0;
}
function actors(mesh,g,c,now){
 const m=mesh.reset(),me=g.view;
 if(me.air===3){aircraft(m,g);return m}
 if(me.air&&dist(g.flight,me)<225&&Math.abs(me.y-g.flight.y)<150)aircraft(m,g);
 for(const a of g.actors){
  if(!a.alive||a.air===3||a.ride>=0)continue;
  if(a!==me){
   const dx=a.x-c.x,dz=a.z-c.z,dy=a.y+1-c.y,depth=dx*c.fx+dz*c.fz+dy*c.fy;
   const r=a.air===1?9:2;
   if(depth<-r||dist(a,me)>(me.zoom>.25?540:225))continue;
   if(c.focal&&(Math.abs(dx*c.rx+dz*c.rz)>r+(depth+r)*c.ox/c.focal||
    Math.abs(dx*c.ux+dy*c.uy+dz*c.uz)>r+(depth+r)*c.oy/c.focal))continue;
  }
  // Keep teammates clear of the camera until they have split from the jump.
  if(a!==me&&a.air&&me.air&&Math.abs(me.y-a.y)<4&&dist(a,me)<(a.air===1?5.5:2.75))continue;
  person(m,a,g,c);
 }
 for(const o of g.map.rides){
  if(dist(me,o)>178||(o.x-c.x)*c.fx+(o.z-c.z)*c.fz<-4&&c.y<4)continue;
  D.carMesh(m,o,g.map.night);
 }
 for(const item of g.map.pickups){
  if(!item.live)continue;
  const {x,z,k}=item,far=dist(me,item)>35;
  if((x-c.x)*c.fx+(z-c.z)*c.fz<-4&&c.y<4)continue;
  if((far&&k!=='crate')||dist(me,item)>180)continue;
  if(k==='cache'){
    m.set(x,item.h,z,0);
    for(const side of [-1,1]){
      m.box(0,-.18,side*.83,.63,.15,.05,0xffb23a);
      m.box(.83*side,-.18,0,.05,.15,.63,0xffb23a);
    }
    m.box(0,0,0,.53,.06,.34,0xffc746);
    continue;
  }
  if(k==='pack'||k==='case'){
    const death=k==='pack',mark=death?0x4bff96:0xffbf44;
    m.set(x,0,z,death?-.37:.26);
    m.oval(-.18,.035,-.07,1.01,.57,g.map.id===1?0x819ab3:0x77644a,8);
    m.box(0,.294,0,1.35,.52,.804,death?0x3d594d:0x314656);
    m.box(0,.606,0,1.39,.138,.85,death?0x618369:0xcc721c);
    m.box(0,.526,0,1.38,.049,.845,mark);
    m.box(0,.081,0,1.4,.11,.84,0x1e303a);
    for(const side of [-1,1]){
     m.box(side*.444,.39,0,.12,.608,.88,0x1c2d35);
     for(const q of [-1,1])m.box(side*.444,.448,.45*q,.135,.156,.046,0xa6bbc3);
     m.box(0,.32,side*.41,.273,.103,.042,mark);
     m.box(0,.32,side*.412,.102,.282,.043,mark);
    }
    if(death){
     for(let j=0;j<7;j++){
      const t=(now*1.1+j/7)%1;
      m.set(x+.37*sin(j*2+t),.65+t*1.62,z+.21*cos(j*3+t),t*4);
      const r=.055*(1-t)+.019;
      m.box(0,0,0,r,r*2,r,mark);
     }
    }else{
     m.set(x,.961+sin(now*3)*.064,z,now*.77);
     m.taper(0,-.135,0,.01,.126,.152,mark,4);m.taper(0,.017,0,.126,.01,.116,0xffe490,4);
    }
    continue;
  }
  const cl=lootColor[k],size=k==='crate'?1.36:.714;
  m.set(x,0,z,.32);
  m.oval(-size*.2,.045,-size*.08,size*.93,size*.54,g.map.id===1?0x7898b6:0x85734a,6);
  m.box(0,size*.364,0,size,size*.712,size*.83,cl);
  m.box(0,size*.426,0,size*1.03,size*.397,size*.844,0x3a4952);
  for(const s of [-1,1])m.box(s*.299*size,.38*size,0,size*.091,.754*size,.87*size,0x253443);
  if(k==='med'){
   m.box(0,.318,-.31,.27,.078,.034,0xf1ffeb);m.box(0,.318,-.31,.072,.27,.034,0xf1ffeb);
  }else if(k==='band'){
    for(const s of [-1,1])m.taper(.12*s,.5,0,.102,.102,.18,0xfff6e3,7);
  }else if(k==='boost'){
    m.taper(0,.5,0,.127,.127,.39,0xff8c21,8);m.taper(0,.88,0,.129,.129,.044,0xeaf4e3,8);
  }else if(k.startsWith('gun')){
    m.box(0,.68,0,.87,.114,.118,0x1b2938);m.box(.45,.69,0,.31,.059,.073,0x18242e);
    m.box(-.09,.604,0,.104,.196,.106,cl);m.box(.01,.796,0,.216,.08,.117,cl);
  }else if(k==='crate'){
   m.mat=5;m.taper(0,.976,0,.122,.094,.29,0xff5627,8);m.mat=0;
  }else if(!far){
   m.set(x,.942+.095*sin(x+now*2.67),z,now*1.27);
   m.taper(0,-.169,0,.008,.142,.172,cl,4);m.taper(0,0,0,.142,.008,.156,cl,4);
  }
 }
 m.set();
 for(const tr of g.traces){
  const {x,y,z,to}=tr;
  const delta=len(to.x-x,to.y-y,to.z-z),u=1-Math.min(1,tr.t/.096),v=Math.min(1,u+9/Math.max(1,delta));
  const pt=t=>[x+(to.x-x)*t,y+(to.y-y)*t,z+(to.z-z)*t];
  m.beam(pt(u),pt(v),tr.owner===g.index?.026:.034,tr.owner===g.index?0xffce4f:0xff7b42);
 }
 const zone=g.zone,rad=zone.r;
 if(rad<g.map.edge*1.42){
   const n=rad>250?268:112;
   for(let i=0;i<n;i++){
    const a=i*TAU/n,b=(i+1)*TAU/n,x=zone.x+sin(a)*rad,z=zone.z+cos(a)*rad,xx=zone.x+sin(b)*rad,zz=zone.z+cos(b)*rad;
    const col=i%2?0x4de5ff:0x85fbff;
    m.quad([x,.05,z],[x,.17,z],[xx,.17,zz],[xx,.05,zz],col);
    if(i%2===0&&rad>7)m.beam([x,0,z],[x+.23*sin(now+i),3+sin(i*1.71+now)*1.52,z],.04,0x43cdff);
    if(i%3===0){const h=.66+sin(i+now)*.14;m.quad([x,h,z],[x,h+.05,z],[xx,h+.05,zz],[xx,h,zz],0x60d1ff)}
   }
 }
 if(me===g.me&&me.alive)hands(m,me,c,now);
 return m;
}
Object.assign(D,{actors,lootColor,aircraft});
})(globalThis.Drop);
