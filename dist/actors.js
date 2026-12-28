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
function diver(m,a,accent,close){
 m.set(a.x,a.y+1,a.z,a.yaw);
 const sleeve=(v,w,r,R,col)=>close?m.sleeve(v,w,r,R,col,10):m.beam(v,w,r+R,col);
 sleeve([0,0,-.36],[0,0,.30],.213,.287,0x223545);
 m.taper(0,-.13,.55,.173,.211,.244,0x162635,14);
 m.taper(0,.099,.55,.219,.158,.094,0x30434d,14);
 m.taper(0,.19,.55,.16,.053,.036,0x43535c,14);
 m.box(0,.22,.55,.061,.016,.28,accent);
 m.taper(0,.187,0,.26,.241,.146,0x3c3c32,12,1.31);
 m.taper(0,.33,0,.237,.183,.062,0x765d41,12,1.37);
 m.box(0,.395,.02,.288,.029,.39,0x907452);
 for(const q of [-1,1]){
   const elbow=[.6*q,.1,.12],knee=[q*.267,-.064,-.794],ankle=[q*.393,.273,-1.15];
   sleeve([.223*q,.01,.28],elbow,.12,.084,0x24384b);
   sleeve([.234*q,.012,.27],[.38*q,.056,.22],.124,.117,accent);
   sleeve(elbow,[.82*q,.24,.43],.084,.059,0x435464);
   sleeve([.786*q,.22,.41],[.86*q,.267,.489],.077,.052,0x19252f);
   sleeve([q*.116,0,-.27],knee,.137,.096,0x2c3a47);
   sleeve(knee,ankle,.1,.071,0x26313d);
   sleeve(ankle,[ankle[0],.183,-1.283],.096,.081,0x141e27);
   m.beam([q*.129,.408,-.236],[q*.129,.408,.252],.042,0x342b21,.019);
   if(close){
    m.beam([q*.129,.426,.012],[q*.129,.426,.089],.054,0x9e9f8a,.021);
    m.beam([q*.172,.313,.261],[q*.27,.028,.355],.057,0x8b7355);
    m.beam([q*.18,.276,-.217],[q*.198,.042,-.447],.055,0x8b7355);
   }
 }
}
function person(m,a,game,cam){
 const mine=a===game.view,ally=a.team===game.me.team,far=dist(a,cam)>24;
 const accent=mine?paints[0]:ally?0x49e6ff:paints[1+a.i%5],cloth=mine?0x414638:ally?0x284847:0x704d38,boot=0x202833,armor=0x373e33,web=0xb88a56;
 if(a.air===2)return diver(m,a,accent,mine||!far);
 const walk=sin(a.stride)*a.move,jump=a.y>.09;
 const base=jump?.025:.037*Math.abs(walk),duck=a.duck||0;
 m.set(a.x,.048,a.z,0);
 if(a.y<12){
   const road=game.map.roads.some(o=>Math.abs((o.v?a.x:a.z)-o.at)<5);
   const shadow=road?0x32383d:game.map.id===1?0x7898b6:game.map.id===2?0x874e32:0x454830;
   m.oval(0,.01,0,.42,.31,tone(shadow,.82),12);
   if(!far&&!a.air){
    const q=(1-.3*duck)*(game.map.night?.54:1);
    m.quad([-.23,.013,.09],[.18,.013,-.21],[-1.17*q,.013,-.9*q],[-1.54*q,.013,-.51*q],shadow);
    m.oval(-1.22*q,.014,-.6*q,.46,.42,shadow,13);
    m.oval(-1.63*q,.015,-.85*q,.22,.21,shadow,12);
   }
 }
 if(mine&&!cam.show)return;
 m.set(a.x,a.y+base,a.z,a.yaw);m.tint=a.hit>0&&!mine?.55:0;
 for(const s of [-1,1]){
   const kick=jump?s*.17:walk*.345*s;
   const hip=[s*.123,.92-.53*duck,0],knee=[s*(.151+.06*duck),.508+Math.abs(kick)*.32-.085*duck,.064+kick*.52+duck*.316],
         ankle=[s*.161,.123+Math.max(0,-kick)*.54,kick-.02];
   if(far){
    m.beam(hip,knee,.207,cloth,.204);m.beam(knee,ankle,.158,boot,.163);
   }else{
    m.sleeve(hip,knee,.133,.104,cloth,10);
    m.sleeve(knee,ankle,.108,.072,0x2b3941,10);
    m.sleeve(knee,knee.map((x,i)=>.78*x+.22*ankle[i]),.111,.104,boot);
    m.taper(ankle[0],ankle[1]-.071,ankle[2],.105,.097,.16,boot,10,1.24);
   }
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
 m.taper(0,1.446,0,.241,.224,.144,[0xa34e2c,0x587569,0x876748,0x7f3934][a.i%4],8,.92);
 if(!far)for(let i=0;i<3;i++)m.box(-.326,1.373-i*.026,.023,.03,.026,.139,[0xef8c2c,0xf6efd8,0x247447][i]);
 m.taper(0,1.531,0,.187,.219,.202,0x17232e,8,.97);
 if(far)m.taper(0,1.65,0,.236,.176,.223,armor,8,1.1);
 else{
  const shell=[[1.636,.229],[1.698,.239],[1.77,.225],[1.822,.202],[1.861,.159],[1.887,.096],[1.896,.013]];
  for(let i=1;i<shell.length;i++){
   const [y,r]=shell[i-1],[t,k]=shell[i];
   m.taper(0,y,0,r,k,t-y,tone(0x3b4a53,.74+.085*i),20,1.115);
   const strip=(sign,h,R)=>[sign*Math.min(.035,R*.52),h,-1.13*Math.sqrt(R*R-Math.min(.035,R*.52)**2)];
   m.quad(strip(-1,y,r),strip(1,y,r),strip(1,t,k),strip(-1,t,k),accent);
  }
  m.taper(0,1.624,0,.234,.238,.029,0x1a2228,20,1.135);
 }
 m.box(0,1.675,.209,.35,.139,.121,0xff9624);
 m.box(0,1.755,.21,.413,.05,.135,0x182430);
 m.box(0,1.28,.19,.378,.206,.071,accent);
 if(!far){
   m.box(0,1.893,0,.074,.012,.157,accent);
   m.box(0,1.718,-.267,.08,.092,.018,0x22272e);
   m.box(0,1.68,-.252,.327,.066,.05,0x18202b);
   m.box(0,1.68,-.283,.146,.025,.022,0x8c9fa4);
   for(const s of [-1,1]){
     m.box(s*.22,1.64,0,.076,.193,.185,0x151e2a);
     m.box(s*.25,1.64,.01,.033,.126,.118,0x465260);
     m.box(s*.165,1.31,-.213,.071,.44,.185,web);
     m.box(s*.165,1.24,.21,.063,.292,.08,web);
     m.box(s*.22,1.05,-.136,.092,.162,.133,web);
   }
   // Shaped canvas pack, level-dependent side pouches, webbing and buckles.
   const width=.213+.021*(a.bag-1),bag=a.bag===3?0x475141:a.bag===2?0x62654d:0x745c40;
   const pack=(y,r,R,h,t)=>m.taper(0,y,-.28,width*r,width*R,h,tone(bag,t),14,.71);
   pack(1.015,.64,.93,.066,.62);pack(1.077,.93,1,.313,1);
   pack(1.39,1,.92,.071,1.13);pack(1.46,.92,.62,.039,1.24);
   m.box(0,1.242,-.399,.328,.269,.098,tone(bag,.76));
   m.box(0,1.256,-.437,.305,.227,.043,tone(bag,1.17));
   m.box(0,1.404,-.427,.322,.084,.059,tone(bag,1.29));
   for(let k=0;k<4;k++)m.box(0,1.172+k*.049,-.462,.289,.024,.019,tone(bag,.75));
   for(const s of [-1,1]){
    m.box(s*.106,1.271,-.471,.029,.342,.022,0x3c372b);
    for(const y of [1.146,1.369]){
      m.box(s*.106,y,-.484,.048,.055,.014,0x222a2b);
      m.box(s*.106,y,-.49,.028,.018,.011,0x91968b);
    }
    m.taper(s*width,1.092,-.26,.056,.066,.172+.038*a.bag,tone(bag,.84),9,1.42);
    m.taper(s*width,1.253+.038*a.bag,-.26,.07,.06,.048,tone(bag,1.08),9,1.41);
   }
   m.box(0,1.393,-.459,.108,.043,.01,0xd2c5a4);
   m.box(0,1.393,-.467,.085,.022,.01,0x343f46);
   m.box(.163,1.475,-.381,.044,.19,.035,0x13232e);
   m.box(.163,1.594,-.381,.012,.115,.019,0x262528);
   m.beam([-.15,1.49,-.076],[-.32,1.27,-.326],.103,0x187483,.049);
 }
 const flying=a.air===1;
 const lift=a.pitch*.62;
 for(const s of [-1,1]){
   const shoulder=[s*.314,1.396,0],elbow=flying?[s*.51,1.44,.11]:[s*(s>0?.439:.35),1.161,s>0?-.038:.351],
      hand=flying?[s*.46,1.8,.14]:[s>0?.274:.235,1.319+lift*(s>0?.24:.73),s>0?.285:.706];
   if(far){
    m.beam(shoulder,elbow,.161,cloth,.185);m.beam(elbow,hand,.132,0x374455,.127);
    m.box(shoulder[0],1.407,.01,.167,.169,.245,accent);
   }else{
    m.sleeve(shoulder,elbow,.113,.083,cloth,11);
    m.sleeve(elbow,hand,.088,.059,0x46545a,10);
    m.sleeve(hand,hand.map((x,i)=>.7*x+.3*elbow[i]),.07,.083,0x1e252e);
    m.taper(shoulder[0],1.335,.01,.111,.121,.088,accent,12,1.19);
    m.taper(shoulder[0],1.422,.01,.122,.083,.049,tone(accent,1.12),12,1.19);
    m.taper(shoulder[0],1.47,.01,.085,.038,.013,0x737b77,12,1.12);
   }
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
    m.beam([-.19,.91,-.515],[.21,1.56,-.528],.092,0x192732,.111);
    m.sleeve([.177,1.49,-.526],[.21+(L-.76)*.52,1.56+(L-.76)*.75,-.534],.033,.024,0x23292d);
    m.beam([.076,1.29,-.516],[.212,1.44,-.51],.075,0x393c35,.072);
    m.beam([-.165,.94,-.517],[-.212,.96,-.517],.098,0x141d24,.099);
    m.beam([-.13,1,-.528],[.068,1.31,-.532],.107,finish,.068);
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
