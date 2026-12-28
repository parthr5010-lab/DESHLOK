(function(D){
'use strict';
const {TAU,PI,sin,cos,dist,clamp,tone,mix,len,Mesh}=D;
const paints=[0xf68117,0xe04830,0xe86735,0xc83426,0xfe4945,0xe44b24];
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
  if(j%4===0)m.beam([cos(a)*.23,1.31,0],sail(j,0),.024,0xe8d6aa);
 }
}
function aircraft(m,g){
 const f=g.flight,now=g.skyTime;
 m.set(f.x,f.y,f.z,f.yaw);
 const steel=0x617686,stripe=0xf88124,paint=0x30465a;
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
    m.beam([a[0],a[1]+.04,a[2]],b,.25,0xafc2c9,.19);m.mat=0;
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
     m.tri(p(a,-5.5,.68),p(b,-5.5,.68),[x,.44,z-5.49],0x101a28);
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
   m.beam([q*21,1.94,-.68],[q*21.72,1.52,-21],.078,0xbcd6de,.052);
 }
 m.mat=5;m.box(0,8.66,-17,.35,.14,.31,0xff3425);m.mat=0;
 m.set();
}
function diver(m,a,accent){
 m.set(a.x,a.y+1,a.z,a.yaw);
 m.box(0,0,.03,.55,.36,.85,0x1f3146);
 m.taper(0,-.085,.59,.228,.21,.36,0x243348,14);
 m.box(0,.193,.62,.12,.036,.4,accent);
 m.box(0,.23,.05,.45,.22,.62,0x735035);
 for(const q of [-1,1]){
   m.beam([.26*q,.01,.29],[.59*q,.07,.09],.18,accent,.16);
   m.beam([.59*q,.07,.09],[.82*q,.24,.43],.13,0x314353);
   m.beam([q*.11,0,-.31],[q*.29,-.04,-.78],.2,0x293745);
   m.beam([q*.29,-.04,-.78],[q*.41,.29,-1.13],.17,0x202831);
   m.box(.41*q,.31,-1.14,.18,.18,.3,0x101b23);
   m.beam([q*.17,.34,-.25],[q*.17,.34,.28],.051,0xd39845);
 }
}
function person(m,a,game,cam){
 const mine=a===game.view,ally=a.team===game.me.team,far=dist(a,cam)>24;
 const accent=mine?paints[0]:ally?0x49e6ff:paints[1+a.i%5],cloth=mine?0x24364c:ally?0x194e68:0x60423c,boot=0x202833,armor=0x32475a,web=0xb88a56;
 if(a.air===2)return diver(m,a,accent);
 const walk=sin(a.stride)*a.move,jump=a.y>.09;
 const base=jump?.025:.037*Math.abs(walk),duck=a.duck||0;
 m.set(a.x,.048,a.z,0);
 m.oval(-.32,.012,-.16,.86,.32,game.map.id===1?0x7898b6:game.map.id===2?0x874e32:0x817249,8);
 if(mine&&!cam.show)return;
 m.set(a.x,a.y+base,a.z,a.yaw);m.tint=a.hit>0&&!mine?.55:0;
 for(const s of [-1,1]){
   const kick=jump?s*.17:walk*.345*s;
   const hip=[s*.123,.92-.53*duck,0],knee=[s*(.151+.06*duck),.508+Math.abs(kick)*.32-.085*duck,.064+kick*.52+duck*.316],
         ankle=[s*.161,.123+Math.max(0,-kick)*.54,kick-.02];
   m.beam(hip,knee,.207,cloth,.204);
   m.beam(knee,ankle,.158,boot,.163);
   if(!far){
    m.box(...[ankle[0],ankle[1]-.049,ankle[2]+.056],.181,.147,.31,0x252d38);
    m.box(knee[0],knee[1],knee[2]+.099,.177,.163,.067,0x626968);
    m.box(hip[0]+s*.088,.823-duck*.53,kick*.24,.105,.202,.208,0x465761);
   }
 }
 m.set(a.x,a.y+base-.53*duck,a.z,a.yaw);
 m.taper(0,.82,0,.267,.31,.272,cloth,6,.69,PI/6);
 m.taper(0,1.01,0,.286,.373,.46,armor,8,.66,.394);
 m.taper(0,.987,0,.305,.3,.108,0x202936,8,.68);
 m.taper(0,1.446,0,.241,.224,.144,0x16606a,8,.92);
 m.taper(0,1.531,0,.187,.219,.202,0x17232e,8,.97);
 m.taper(0,1.65,0,.232,.222,.164,cloth,10,1.1,.314);
 m.taper(0,1.811,0,.223,.158,.074,armor,10,1.1,.314);
 m.box(0,1.675,.209,.35,.139,.121,0xff9624);
 m.box(0,1.755,.21,.413,.05,.135,0x182430);
 m.box(0,1.28,.19,.378,.206,.071,accent);
 if(!far){
   m.box(0,1.887,0,.076,.013,.304,accent);
   m.beam([0,1.891,-.139],[0,1.81,-.24],.035,accent,.076);
   m.box(0,1.757,-.248,.074,.121,.023,accent);
   m.box(0,1.68,-.252,.327,.066,.05,0x18202b);
   m.box(0,1.68,-.283,.146,.025,.022,0x8c9fa4);
   for(const s of [-1,1]){
     m.box(s*.22,1.64,0,.076,.193,.185,0x151e2a);
     m.box(s*.25,1.64,.01,.033,.126,.118,0x465260);
     m.box(s*.165,1.31,-.213,.071,.44,.185,web);
     m.box(s*.165,1.24,.21,.063,.292,.08,web);
     m.box(s*.22,1.05,-.136,.092,.162,.133,web);
   }
   m.box(0,1.258,-.276,.375,.446,.229,0x26333c);
   m.box(0,1.285,-.333,.356,.406,.17,0x765639);
   m.box(0,1.255,-.388,.315,.316,.088,0x9e7749);
   m.box(0,1.361,-.438,.316,.09,.029,0xba8a4e);
   m.box(0,1.222,-.438,.23,.058,.024,0x352d28);
   for(const s of [-1,1])m.box(s*.108,1.265,-.453,.036,.309,.02,0x49392b);
   m.box(.163,1.475,-.381,.044,.19,.035,0x13232e);
   m.box(.163,1.594,-.381,.012,.115,.019,0x262528);
   m.beam([-.15,1.49,-.076],[-.32,1.27,-.326],.103,0x187483,.049);
 }
 const flying=a.air===1;
 const lift=a.pitch*.62;
 for(const s of [-1,1]){
   const shoulder=[s*.314,1.396,0],elbow=flying?[s*.51,1.44,.11]:[s*(s>0?.439:.35),1.161,s>0?-.038:.351],
      hand=flying?[s*.46,1.8,.14]:[s>0?.274:.235,1.319+lift*(s>0?.24:.73),s>0?.285:.706];
   m.beam(shoulder,elbow,.161,cloth,.185);m.beam(elbow,hand,.132,0x374455,.127);
   m.box(shoulder[0],1.407,.01,.167,.169,.245,accent);
   m.box(...hand,.124,.127,.121,boot);
   if(!far){m.box(s*.317,1.425,-.118,.102,.044,.015,0xffd7af);
    m.box(s*.401,1.458,.022,.015,.056,.125,0xfad8aa)}
 }
 if(flying)parachute(m,mine?0xff8b28:accent);
 else{
   const gun=D.weapons[a.wep].base??a.wep,y=1.39,L=[1.1,.83,1.26,1.04,1.24,1.46][gun],metal=0x1d2932,finish=lootColor['gun'+a.wep];
   const rail=(z,h=0)=>[.27,y+lift*z+h,z];
   m.beam(rail(.01),rail(.77),.094,metal,.135);m.beam(rail(.70),rail(L),gun===3?.091:.052,0x121a23);
   m.beam(rail(.41,.044),rail(.72,.044),.109,finish,.057);
   if(gun===2||gun===5){
    m.beam(rail(.22,.13),rail(.60,.13),.106,0x17212d,.105);
    m.beam(rail(.38,.11),rail(.38),.048,0x222d32);
   }else if(gun===3)m.beam(rail(.58,-.089),rail(.89,-.089),.106,0xa57548);
   else m.beam(rail(.29,.094),rail(.53,.094),.079,0x4a5d65,.061);
   m.box(.27,1.251+lift*.44,.469,gun===4?.186:.073,gun===1?.28:.18,gun===4?.218:.102,0x202630);
   if(mine&&!far){
    m.beam([-.19,.91,-.449],[.21,1.56,-.465],.092,0x192732,.121);
    m.beam([.21,1.56,-.465],[.21+(L-.76)*.52,1.56+(L-.76)*.75,-.468],.057,0x202630);
    m.beam([-.13,1,-.456],[.068,1.31,-.47],.107,finish,.068);
   }
   if(a.fire>(a.human?D.weapons[gun].delay-.057:.073)){
    m.taper(.27,y+lift*L-.086,L+.04,.133,.017,.19,0xffc434,6);
    m.box(.27,y+lift*L,L+.1,.075,.076,.18,0xffefab);
   }
 }
 m.tint=0;
}
function actors(mesh,g,c,now){
 const m=mesh.reset(),me=g.view;
 if(me.air===3){aircraft(m,g);return m}
 if(me.air&&dist(g.flight,me)<225&&Math.abs(me.y-g.flight.y)<150)aircraft(m,g);
 for(const a of g.actors){
  if(!a.alive||a.air===3)continue;
  if(a!==me&&((a.x-c.x)*c.fx+(a.z-c.z)*c.fz+(a.y-c.y)*c.fy<-4||dist(a,me)>(me.zoom>.25?540:225)))continue;
  // Keep teammates clear of the camera until they have split from the jump.
  if(a!==me&&a.air&&me.air&&Math.abs(me.y-a.y)<4&&dist(a,me)<(a.air===1?5.5:2.75))continue;
  person(m,a,g,c);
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
 return m;
}
Object.assign(D,{actors,lootColor});
})(globalThis.Drop);
