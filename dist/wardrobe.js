(function(D){
'use strict';
const {sin,cos,len,clamp,tone,mix,PI}=D;
const styles={
 gender:['Male','Female'],face:['Umber','Warm','Deep'],hair:['Cropped','Side part','Tied back'],
 shirt:['Charcoal','Indigo','Khaki','Ivory'],jacket:['None','Field jacket','Sand jacket'],
 outfit:['Civilian','Tactical','Mountain'],pants:['Graphite','Olive','Denim','Sand'],
 boots:['Black boots','Brown boots','Trainers'],gloves:['Bare hands','Black gloves','Tan gloves'],
 accessory:['None','Maroon scarf','Sage scarf','Headset']
};
const defaults={gender:0,face:1,hair:1,shirt:0,jacket:0,outfit:1,pants:0,boots:0,gloves:1,accessory:1};
const clean=v=>Object.fromEntries(Object.entries(styles).map(([k,list])=>[k,Number.isInteger(v?.[k])&&list[v[k]]?v[k]:defaults[k]]));
function uniform(i){return clean({gender:i%2,face:i%3,hair:(i+1)%3,shirt:i%4,pants:i%4,boots:i%3,outfit:i%3,accessory:i%4})}
let pixels;
if(typeof Image!=='undefined'){
 const image=new Image();
 image.onload=()=>{const p=document.createElement('canvas');p.width=1024;p.height=512;
 const ctx=p.getContext('2d');ctx.drawImage(image,0,0);pixels=ctx.getImageData(0,0,1024,512).data};
 image.src='faces.webp';
}
function colors(c){
 const cloth=[0x393b3e,0x325277,0xa88758,0xe1d8ca][c.shirt];
 const coat=[cloth,0x4b5545,0x987d5e][c.jacket];
 const skin=[0xa06242,0xc68456,0x774634][c.face];
 return {cloth,coat,skin,leg:[0x36383c,0x515240,0x394b63,0x8e7459][c.pants],boot:[0x1a1b20,0x593a2a,0x94918c][c.boots],glove:[skin,0x191b1c,0x846445][c.gloves]};
}
// A joint between two links of known lengths in a plane oriented by a bend pole.
function solve(a,b,r,s,pole){
 const v=b.map((x,i)=>x-a[i]),d=Math.max(.0001,len(...v)),u=v.map(x=>x/d);
 const dot=u.reduce((t,x,i)=>t+x*pole[i],0),p=pole.map((x,i)=>x-dot*u[i]);
 const along=clamp((r*r-s*s+d*d)/(2*d),0,r),offset=Math.sqrt(Math.max(0,r*r-along*along))/(len(...p)||1);
 return a.map((x,i)=>x+u[i]*along+p[i]*offset)
}
function skull(m,c,p,dy,detail,time,hit,helmet,close){
 const female=c.gender,s=1-.047*female,cy=dy+1.641,cr=0x19181a;
 const faceHeight=.249,rx=(.092+[.002,0,.009][c.face])*s;
 const point=(t,a)=>{
  const q=cos(a),u=sin(a),jaw=clamp((t+.015)*8,.58,1);
  const r=Math.sqrt(Math.max(0,1-(2*t-1)**2));
  const nose=Math.exp(-((t-.427)**2)*150-u*u*104)*.027;
  const cheek=.012*Math.exp(-((t-.51)**2)*36);
  return [rx*u*r*jaw,cy+(t-.5)*faceHeight*s,(q>0?.090+cheek:.116)*q*r+(q>0?nose+.018*(1-t):0)+.024];
 };
 const rows=close?139:detail===2?58:detail===1?18:7,cols=close?174:detail===2?96:detail===1?28:10;
 const hairline=(a,x)=>.79+.073*Math.abs(sin(a))-(c.hair===1?.10*Math.sin(a):0)-.56*clamp((.58-cos(a))*1.7,0,1);
 function dye(t,a,j){
  const [x]=point(t,a),q=cos(a);
  if(t>hairline(a,x))return tone(cr,.83+.4*t+.09*sin(j*11));
  let col=p.skin;
  if(pixels&&detail&&q>.25){
   const u=clamp((female?.507:.505)+x/(rx*2)*.60,.184,.815);
   const v=clamp((female?.924:.936)-t*(female?.965:.94),.09,.912);
   const i=((Math.floor(v*512)*1024+Math.floor(u*512)+female*512)*4);
   const sample=pixels[i]<<16|pixels[i+1]<<8|pixels[i+2];
   col=mix(p.skin,tone(sample,[.88,1.03,.68][c.face]),clamp((q-.25)*2.8,0,.96));
  }
  return tone(col,.78+.22*q+.12*sin(a));
 }
 for(let i=0;i<rows;i++){
  let l=i/rows,h=(i+1)/rows;
  for(let j=0;j<cols;j++){
   const a=(j/cols-.5)*2*PI,b=((j+1)/cols-.5)*2*PI;
   m.quad(point(l,a),point(h,a),point(h,b),point(l,b),dye((l+h)/2,(a+b)/2,j))
  }
 }
 if(!detail)return;
 for(const k of [-1,1]){
  m.taper(k*rx*.987,cy-.031,.016,.009,.012,.059,tone(p.skin,.89),12,1.5);
  m.taper(k*rx*.99,cy+.028,.016,.012,.004,.007,p.skin,9,1.54);
  m.sleeve([k*rx*.92,cy+.006,.052],[k*rx*.79,cy+.067,.041],.004,.012,cr,9);
  if(c.accessory===3){
   m.taper(k*.104,cy-.038,.01,.023,.022,.07,0x202326,10,1.37);
   if(k===1)m.beam([.106,cy-.018,.027],[.034,cy-.05,.155],.008,0x171820);
  }
 }
 if(!pixels||Math.sin(time*1.77)>.992||hit){
  for(const k of [-1,1])m.sleeve([.016*k,cy+.005,.135],[k*.046,cy+.004,.123],.0029,.0021,0x42291e,6);
 }
 if(!pixels||hit)m.sleeve([-.022,cy-.067,.119],[.022,cy-.067,.119],.004,hit?.007:.003,0x834137,8);
 if(c.hair===2){
  m.taper(0,cy-.047,-.103,.04,.057,.097,cr,11);
  m.sleeve([0,cy,-.114],[.016*sin(time*2),cy-.206,-.149],.042,.022,cr,12);
 }else if(c.hair===1&&!helmet){
  for(let j=0;j<9;j++)m.sleeve([-.067+.005*j,cy+.073,.084-.01*j],[.041+.004*j,cy+.113-.002*j,.024-.007*j],.016,.026,0x1b1919,10);
 }
 if(helmet){
  m.taper(0,cy+.028,.01,.133,.117,.085,0x434b43,18,1.12);m.taper(0,cy+.112,.01,.117,.055,.045,0x555b4f,18,1.12);
  m.taper(0,cy+.023,.01,.141,.14,.021,0x292c28,18,1.14);
 }
}
// The wardrobe and the live match use this same articulated mesh.
function body(m,a,c,detail,time,close=false){
 const p=colors(c),d=a.duck||0,s=1-.103*c.gender,fire=a.fire||0;
 const walk=sin(a.stride)*a.move,fall=a.air===1,armed=a.wep>=0,down=a.down>0;
 const breathing=.006*sin(time*2.8+a.i),dy=-d*.404+breathing+.023*Math.abs(walk)-(down?.32:0);
 const n=detail===2?19:detail?11:6,trim=c.outfit===2?0xb49252:0x363d41;
 const joint=(v,w,r,R,col)=>m.sleeve(v,w,r,R,col,n);
 // Cloth follows the posed bone. Folds and stitching are left out of distant meshes.
 function panel(v,w,color,sections){
  let start=v,r=sections[0];
  for(let i=1;i<sections.length;i+=3){
   const t=sections[i],end=t===1?w:v.map((p,j)=>p+(w[j]-p)*t);
   joint(start,end,r,sections[i+1],tone(color,sections[i+2]));
   r=sections[i+1];start=end;
  }
 }
 const ring=(y,r,R,h,col,depth=.7)=>m.taper(0,y+dy,0,r,R,h,col,n,depth);
 for(const k of [-1,1]){
  const hip=[k*.102,.879+dy,0],ankle=[k*(.125+d*.045),.103+Math.max(0,-k*cos(a.stride))*a.move*.155+(fall?.08:0),walk*k*.279-d*.04-(fall?.24:0)];
  const knee=solve(hip,ankle,.411,.402,[k*.14,0,1]);
  if(detail===2){
   panel(hip,knee,p.leg,[.105,.23,.109,1.08,.54,.093,1,.72,.086,.96,.80,.088,1.14,.85,.081,.75,.92,.086,1,1,.077,.87]);
   panel(knee,ankle,p.leg,[.078,.22,.084,.85,.34,.078,1.09,.41,.084,.84,.7,.07,1,.74,.077,.8,.82,.075,1.13,.86,.069,.74,1,.055,.88]);
  }else {joint(hip,knee,.104,.074,p.leg);joint(knee,ankle,.082,.049,tone(p.leg,.94))}
  joint(ankle,ankle.map((x,i)=>.63*x+.37*knee[i]),.062,.073,p.boot);
  const [x,y,z]=ankle;m.taper(x,y-.091,z+.046,.074,.066,.073,p.boot,n,1.87);
  m.taper(x,y-.103,z+.048,.077,.076,.029,0x1d2022,n,1.88);
  if(detail){
   const mid=hip.map((x,i)=>(x+knee[i])*.5);
   m.box(mid[0]+k*.085,mid[1]+.058,mid[2],.053,.138,.128,tone(p.leg,1.13));
   m.box(mid[0]+k*.089,mid[1]+.108,mid[2],.055,.03,.141,tone(p.leg,.68));
   if(c.outfit){
    m.taper(knee[0],knee[1]-.056,knee[2]+.045,.071,.076,.132,trim,9,.87);
    if(detail===2){
     m.taper(knee[0],knee[1]-.05,knee[2]+.072,.059,.062,.11,tone(trim,.73),10,.77);
     for(const ofs of [-.027,.012])m.box(knee[0],knee[1]+ofs,knee[2]+.117,.068,.006,.006,tone(trim,1.18));
    }
   }
   if(detail===2){m.taper(x,y+.097,z,.075,.073,.022,tone(p.boot,1.4),n);
    for(let idx=0;idx<6;idx++)m.box(x,y-.101,z+idx*.043-.063,.125,.012,.03,0x161617);
   }
   for(let j=0;j<4;j++)m.box(x,y+j*.022-.013,z+.064,.078,.007,.016,tone(p.boot,1.7));
  }
 }
 ring(.795,.172,.192,.131,p.leg,.69);
 if(detail===2){
  for(let j=0;j<5;j++){
   let r=.179*s+.005*j;
   ring(.982+.023*j,r+.006,r,.021,tone(p.coat,1.08-.08*(j%3)),.737);
  }
  for(let j=-3;j<=3;j++)if(j){
   let x=.194*sin(j*.428),z=.14*cos(j*.428);
   m.box(x,.954+dy,z,.026,.063,.015,tone(p.leg,1.22));
   m.box(x,.954+dy,-z,.026,.063,.015,tone(p.leg,1.22));
  }
  m.beam([0,1.033+dy,.128],[0,1.353+dy,.169],.009,0x1e2325);
  m.box(0,1.303+dy,.172,.016,.039,.01,0x8d8271);
  for(const k of [-1,1]){
   m.beam([.065*k,1.425+dy,.143],[.148*k,1.405+dy,.114],.009,tone(p.coat,1.45));
   m.beam([.164*k,1.377+dy,-.113],[.129*k,1.06+dy,-.106],.011,tone(p.coat,.71));
   if(c.outfit){
    m.beam([k*.132,1.459+dy,-.085],[k*.132,1.459+dy,.103],.054,trim,.026);
    m.beam([k*.132,1.461+dy,.103],[k*.116,1.355+dy,.155],.046,trim,.016);
    for(let j=0;j<4;j++)m.box(k*.11,1.187-j*.043+dy,.129-j*.008,.104,.016,.03,tone(trim,.89));
   }
  }
 }
 ring(.917,.184,.172*s,.156,p.coat);ring(1.07,.172*s,.228*s,.258,p.coat,.705);
 ring(1.322,.23*s,.202*s,.119,p.coat,.667);ring(1.438,.202*s,.085,.067,tone(p.coat,1.08),.67);
 ring(.924,.195,.195,.054,0x222326);
 ring(1.441,.074,.065,.132,p.skin,.97);
 if(detail){
  m.box(0,dy+.951,.139,.077,.04,.018,0x887966);
  if(c.jacket){
   m.box(0,dy+1.23,.148,.127,.43,.026,p.cloth);
   for(const k of [-1,1])m.beam([k*.08,dy+1.44,.138],[k*.064,dy+1.02,.128],.019,0x292c2b);
  }
  if(c.outfit){
   for(const k of [-1,1]){
    m.beam([.146*k,dy+1.455,-.087],[.145*k,dy+1.046,-.123],.055,trim,.023);
    m.box(.122*k,dy+1.294,.136,.106,.089,.036,tone(p.coat,.85));
    m.box(.12*k,dy+1.324,.158,.113,.022,.014,trim);
    m.box(.164*k,dy+.97,.096,.057,.12,.077,trim);
   }
  }
 }
 if(a.armor>0){
  ring(1.027,.212,.246,.35,0x303834,.76);
  if(detail)for(let j=0;j<4;j++)m.box((j-1.5)*.086,dy+1.194,.178,.076,.149,.044,0x454942);
 }
 if(c.accessory===1||c.accessory===2){
  const scarf=c.accessory===1?0x692f29:0x60735e;
  for(let j=0;j<4;j++)ring(1.407+.027*j,.164-j*.013,.136-j*.01,.05,tone(scarf,1-.092*j),.91);
  if(detail)m.tri([-.13,1.444+dy,.099],[.11,1.438+dy,.095],[.045,1.316+dy,.201],scarf);
 }
 skull(m,c,p,dy,detail,time,a.hit>0,a.helmet,close);
 if(a.bag>0){
  const col=[0,0x745745,0x555746,0x42493f][a.bag];
  m.taper(0,1+dy,-.201,.159,.194,.31+.04*a.bag,col,n,.57);
  m.box(0,1.17+dy,-.291,.261,.19,.076,tone(col,1.19));
  for(const k of [-1,1])m.box(.112*k,1.25+dy,-.315,.028,.306,.028,0x292e25);
 }
 const lift=a.pitch*.62;
 for(const k of [-1,1]){
  const joint0=[.206*k*s,dy+1.383,0];
  const strike=fire>0&&!armed&&k>0?sin(PI*fire/.43):0;
  const hand=fall?[k*.41,1.799,.14]:armed?[k>0?.249:.233,1.31+dy+lift*(k>0?.24:.64),k>0?.263:.578]:
  [k*(.291-.172*strike),dy+.848+.045*Math.abs(walk)+.514*strike,.054-k*walk*.298+strike*.475];
  const elbow=solve(joint0,hand,.303,.267,[k*.66,-.84,-.61]);
  if(detail){
   m.taper(joint0[0],joint0[1]-.079,0,.09,.088,.11,p.coat,n,1.07);
   m.taper(joint0[0],joint0[1]+.031,0,.088,.069,.032,tone(p.coat,1.08),n,1.07);
   m.taper(joint0[0],joint0[1]+.063,0,.069,.021,.024,tone(p.coat,1.17),n,1.07);
  }
  if(detail===2){
   panel(joint0,elbow,p.coat,[.087,.36,.091,1,.55,.078,1.07,.66,.08,.8,.72,.073,1.1,.81,.076,.83,1,.061,.95]);
   panel(elbow,hand,c.jacket||c.outfit?p.coat:p.skin,[.062,.12,.071,.83,.28,.071,1.07,.44,.061,1,.48,.065,.8,.71,.052,1.08,.86,.055,.84,1,.037,1]);
   if(k>0){
    const wrist=hand.map((x,i)=>x*.79+elbow[i]*.21);
    m.box(wrist[0]+.048,wrist[1],wrist[2],.02,.049,.061,0x272a2c);
    m.box(wrist[0]+.06,wrist[1],wrist[2],.006,.037,.045,0x4f6063)
   }
  }else {joint(joint0,elbow,.084,.059,p.coat);joint(elbow,hand,.066,.039,c.jacket||c.outfit?p.coat:p.skin)}
  const end=[hand[0],hand[1]-(armed||strike?.026:.089),hand[2]+(armed||strike?.071:.015)];
  joint(hand,end,.042,.045,p.glove);
  if(detail){
   joint(hand,hand.map((x,i)=>x*.82+elbow[i]*.18),.046,.051,0x212527);
   for(let j=0;j<4;j++){
    const t=[end[0]+.008*k,end[1],end[2]+j*.016-.023];
    joint(t,[t[0]-.014*k,t[1]-(armed?.024:.041),t[2]+.008],.011,.009,p.glove)
   }
   if(c.outfit&&k===-1)for(let j=0;j<3;j++)m.box(joint0[0]-.094,joint0[1]-.045-j*.013,.027,.02,.014,.073,[0xff9b35,0xd3d6c7,0x26855d][j]);
  }
 }
 return {lift,dy};
}
Object.assign(D,{Wardrobe:{styles,clean,defaults,uniform,colors,body,solve}});
})(globalThis.Drop);
