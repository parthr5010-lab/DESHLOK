(function(D){
'use strict';
const {sin,cos,len,clamp,tone,mix,PI}=D;
const styles={
 model:['Runner','Custom'],
 gender:['Male','Female'],face:['Umber','Warm','Deep'],hair:['Cropped','Side part','Tied back'],
 shirt:['Charcoal','Indigo','Khaki','Ivory'],jacket:['None','Field jacket','Sand jacket'],
 outfit:['Civilian','Tactical','Mountain'],pants:['Graphite','Olive','Denim','Sand'],
 boots:['Black boots','Brown boots','Trainers'],gloves:['Bare hands','Black gloves','Tan gloves'],
 accessory:['None','Maroon scarf','Sage scarf','Headset']
};
const defaults={model:0,gender:0,face:1,hair:1,shirt:0,jacket:0,outfit:1,pants:0,boots:0,gloves:1,accessory:1};
const clean=v=>Object.fromEntries(Object.entries(styles).map(([k,list])=>[k,Number.isInteger(v?.[k])&&list[v[k]]?v[k]:defaults[k]]));
function uniform(i){return clean({model:1,gender:i%2,face:i%3,hair:(i+1)%3,shirt:i%4,pants:i%4,boots:i%3,outfit:i%3,accessory:i%4})}
let pixels,portrait;
if(typeof Image!=='undefined'){
 const image=portrait=new Image();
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
// The face atlas is sampled at the visible skin surface in the dressing room.
// A live mesh stores UV coordinates in the colour bytes only on the GPU.
// The CPU keeps a sampler per visible head so one face cannot replace another.
// Cache bind positions only. Each render still applies breathing, facial motion,
// hair sway and the pose in world space. Limit the cache on mobile devices.
const heads=new Map();
function skull(m,c,p,dy,detail,time,hit,helmet,close,pose,diving){
 const female=c.gender,s=1-.047*female,cy=dy+1.658,cr=0x1b1717;
 const faceHeight=.253*s,rx=(.090+[.002,0,.004][c.face])*s;
 const blink=clamp((cos(time*1.67+.36*sin(time*.82))-.989)*108,0,1);
 const lids=hit?1:blink,breath=.5+.5*sin(time*2.8);
 const brow=female?.481:.465,lips=female?.751:.735;
 const hairline=(q,u)=>.795-.163*(1-q)-(c.hair===1?.053*u*Math.max(0,q):0)-.258*clamp((.08-q)*3.7,0,1);
 const key=[female,c.face,c.hair,detail,close].join('/');
 let shape=heads.get(key);
 if(!shape){
  if(heads.size>=12)heads.delete(heads.keys().next().value);
  heads.set(key,shape=[]);
 }
 let index=0;
 function point(t,a,offset=0){
  let v=shape[index++];
  if(!v){
   v=shape[index-1]=bind(t,a,offset);
  }
  const pt=[v[0],cy+v[1],v[2]+v[3]*breath];
  if(gpuFace&&!offset)pt[3]=dye(t,pt[0],v[4],true);
  return pt;
 }
 function bind(t,a,offset){
  const q=cos(a),u=sin(a);
  const jaw=clamp((female?.635:.74)+t*(female?1.28:1.15),.63,1);
  const temple=1-.041*Math.exp(-((t-.576)**2)*87);
  const mandible=(female?.004:.009)*Math.exp(-((t-.192)**2)*100)*Math.abs(u);
  const r=Math.sqrt(Math.max(0,1-(2*t-1)**2));
  const cheek=.012*Math.exp(-((t-.44)**2)*37);
  const cap=clamp((t-hairline(q,u))*18,0,1)*(c.hair===0?.002:.007);
  const bridge=Math.exp(-((t-.414)**2)*57-u*u*105)*.015;
  const tip=Math.exp(-((t-.34)**2)*255-u*u*108)*.011;
  const socket=.006*Math.exp(-((Math.abs(u)-.37)**2)*50-((t-.47)**2)*270);
  const mouth=.008*Math.exp(-((t-.191)**2)*127-u*u*8);
  const ridge=.005*Math.exp(-((Math.abs(u)-.37)**2)*28-((t-.565)**2)*340);
  const cheekbone=(female?.007:.005)*Math.exp(-((Math.abs(u)-.59)**2)*31-((t-.378)**2)*110);
  const chin=.019*Math.exp(-((t-.075)**2)*56);
  const z=r*q*(q>0?.092+cheek:.122)+Math.max(0,q)*(bridge+tip+mouth+chin+ridge+cheekbone-socket+.012*(1-t));
  const pad=(cap+offset)*Math.min(1,3*r);
  return [(rx*r*jaw*temple+mandible+pad)*u,(t-.5)*(faceHeight+2*(cap+offset)),z+.021+pad*q,Math.max(0,q)*mouth*.25,q];
 }
 function dye(t,x,q,uv=false){
  if(!uv&&t>hairline(q,clamp(x/rx,-1,1)))return tone(cr,.86+.25*t+.085*sin(x*4251+t*15));
  let col=p.skin;
  if(uv||pixels&&detail&&q>.21){
   const u=clamp((female?.507:.505)-x/(rx*2)*.593,.186,.816);
   let v=clamp((female?.924:.936)-t*(female?.965:.94),.082,.912);
   // Upper and lower lids meet at the lash line. Brow and lip motion follow
   // the idle breath and flinch response without deforming the whole face.
   const dx=(Math.abs(u-.507)-.124)/.067;
   const eye=Math.max(0,1-dx*dx),line=brow+.012-.013*eye;
   let lash=0;
   if(eye>0&&lids>0){
    const height=Math.sqrt(eye)*.041,cut=line-height+lids*height*1.25;
    if(v<cut&&v>line-height-.015){
     lash=clamp(1-Math.abs(v-cut)*250,0,1)*lids;
     v-=Math.max(0,v-line+height)*.92;
    }
   }
   if(hit&&v<brow)v-=.013*eye;
   if(Math.abs(v-lips)<.049)v-=(v-lips)*(.065*breath+(hit?.21:0))*Math.max(0,1-Math.abs(u-.507)*11);
   const weight=clamp((q-.21)*2.59,0,.988);
   if(uv)return Math.round(u*255)|Math.round(v*255)<<8|Math.round(weight*255)<<16;
   const i=((Math.floor(v*512)*1024+Math.floor(u*512)+female*512)*4);
   const sample=pixels[i]<<16|pixels[i+1]<<8|pixels[i+2];
   col=mix(p.skin,tone(sample,[.86,1,.68][c.face]),weight);
   if(lash>0)col=mix(col,0x2e1a12,lash);
  }
  const jawShadow=.11*clamp((.23-t)*6,0,1);
  const highlight=.055*clamp(1-Math.abs(t-.37)*11,0,1)*Math.abs(x/rx);
  return tone(col,.71+.28*q+.115*x/rx+.08*t-jawShadow+highlight);
 }
 const rows=close?50:detail===2?34:detail===1?15:7,cols=close?76:detail===2?52:detail===1?24:10;
 const gpuFace=!!(detail===1&&pixels&&m.skinUV);
 const sampled=!!(pixels&&detail&&!gpuFace&&!diving);
 if(sampled){
  const cs=m.c,sn=m.s,ox=m.x,oy=m.y,oz=m.z;
  m.faceSample=(X,Y,Z)=>{
   X-=ox;Z-=oz;Y-=oy;
   const x=X*cs-Z*sn,z=X*sn+Z*cs-.021;
   const t=clamp((Y-cy)/faceHeight+.5,0,1),q=z/(Math.hypot(x,z)||1);
   return dye(t,x,q);
  };
  if(detail===2)m.mat=14;
  else{m.skinSamples??=[];m.mat=32+m.skinSamples.length;m.skinSamples.push(m.faceSample)}
 }
 let lower=Array.from({length:cols+1},(_,j)=>point(0,(j/cols-.5)*2*PI));
 for(let i=0;i<rows;i++){
  const t=(i+.5)/rows;
  const upper=Array.from({length:cols+1},(_,j)=>point((i+1)/rows,(j/cols-.5)*2*PI));
  for(let j=0;j<cols;j++){
   const q=cos(((j+.5)/cols-.5)*2*PI),x=(lower[j][0]+upper[j+1][0])*.5;
   if(gpuFace){
    const A=lower[j],B=upper[j],C=upper[j+1],E=lower[j+1];
    if(t>hairline(q,clamp(x/rx,-1,1))){
     m.mat=16;m.quad(A,B,C,E,tone(cr,.92+.13*q));
    }else{
     m.mat=20+c.face+female*3;
     for(const pt of [A,B,C,C,E,A])m.add(pt[0],pt[1],pt[2],pt[3]);
    }
   }else m.quad(lower[j],upper[j],upper[j+1],lower[j+1],sampled?p.skin:dye(t,x,q));
  }
  lower=upper;
 }
 m.mat=0;
 if(!detail){
  if(helmet)m.taper(0,cy+.024,.01,.136,.087,.123,0x434b43,8,1.12);
  else if(c.hair===2)m.sleeve([0,cy+.046,-.08],[.023*pose,cy-.153,-.158],.048,.025,cr,6);
  return;
 }
 for(const k of [-1,1]){
  const auricle=(t)=>[k*rx*(1+.104*sin(t)),cy+.03*cos(t)-.006,.018+.014*sin(t)+.004*cos(t)];
  let prev=auricle(0);
  const loops=detail===2?12:7;
  for(let i=1;i<=loops;i++){
   const next=auricle(2*PI*i/loops);
   m.tri([k*1.005*rx,cy-.008,.026],prev,next,tone(p.skin,.56+.13*cos(2*PI*i/loops)));
   m.tri([k*1.02*rx,cy-.006,.007],next,prev,tone(p.skin,.83));
   if(detail===2)m.sleeve(prev,next,.0039,.0043,tone(p.skin,.97),5);prev=next;
  }
  m.sleeve([k*rx*.954,cy+.002,.046],[k*rx*.83,cy+.064,.049],.003,.010,cr,8);
  if(c.accessory===3){
   m.taper(k*.104,cy-.038,.01,.023,.022,.07,0x202326,10,1.37);
   if(k===1)m.beam([.106,cy-.018,.027],[.034,cy-.05,.155],.008,0x171820);
  }
 }
 if(!pixels){
  for(const k of [-1,1])m.sleeve([.016*k,cy-.005,.135],[k*.046,cy-.004,.123],.0029,.0021,0x42291e,6);
  m.sleeve([-.022,cy-.067,.119],[.022,cy-.067,.119],.004,hit?.007:.003,0x834137,8);
 }
 // Sweep curved locks from the hairline towards the crown. The tied style
 // has a secondary pendulum motion driven by stride and breathing.
 m.mat=16;
 if(!helmet){
  const count=detail===2?104:30,steps=detail===2?15:6;
  let prev;
  for(let i=0;i<=count;i++){
   const a=(i/count-.5)*2*PI,u=sin(a),q=cos(a),ii=i%count;
   const base=hairline(q,u)-.006*sin(ii*19.12);
   const strip=[];
   for(let j=0;j<=steps;j++){
    const t=j/steps;
    const sweep=(c.hair===1?.45:c.hair===2?.108*u:0)*sin(t*PI*.63);
    const lift=(c.hair===1?.008:c.hair===2?.004:.0015)*(.85+.38*q);
    const v=point(base+(1-base)*t,a+sweep,(.001+lift*sin(t*PI))*(1+.24*sin(ii*134.8)));
    if(j===steps){v[0]=0;v[2]=.021}
    if(c.hair===1)v[1]+=(.01+.011*q-.005*u)*sin(t*PI);
    strip.push(v);
    if(!prev||!j)continue;
    const shine=.84+.16*q+.26*sin(ii*83)+.81*Math.exp(-((t-.51-.09*u)**2)*39);
    m.quad(prev[j-1],strip[j-1],v,prev[j],tone(cr,shine));
   }
   prev=strip;
  }
 }
 if(c.hair===2){
  const sway=.018*sin(time*2)+.06*pose,tail=(t,k)=>[sway*t+k*.013*(1-t*.5),cy+.052-.23*t,-.088-.089*sin(t*2.23)];
  let prev=tail(0,0);
  for(let j=1;j<=7;j++){
   const end=tail(j/7,0),r=j=>.034+.012*sin(j*.74)-.017*j/7;
   m.sleeve(prev,end,r(j-1),r(j),tone(cr,.95+.07*cos(j)),12);prev=end;
  }
  m.sleeve(tail(.21,0),tail(.27,0),.044,.044,0x463334,12);
 }
 if(detail===2&&c.hair!==0&&female&&!helmet){
  for(const k of [-1,1])for(let i=0;i<6;i++){
   const tip=t=>[k*(rx*(.64+.32*t)+.003*sin(6*t+i)+.004*sin(3.8*t)),cy+.087-.112*t-.002*i,
    .094-.054*t+.002*sin(i*61+t*6)];
   let prev=tip(0);
   for(let j=1;j<=9;j++){
    const next=tip(j/9),r=(female?.0024:.0014)*(1-(j-1)/10);
    m.sleeve(prev,next,r,r*.86,tone(cr,.82+i*.074),5);prev=next;
   }
  }
 }
 m.mat=0;
 if(helmet){
  m.taper(0,cy+.028,.01,.133,.117,.085,0x434b43,18,1.12);m.taper(0,cy+.112,.01,.117,.055,.045,0x555b4f,18,1.12);
  m.taper(0,cy+.023,.01,.141,.14,.021,0x292c28,18,1.14);
 }
}
// Blend the spine and pelvis around their local pivots after limb IK. The first
// and last vertex offsets keep gear and other characters outside this pose.
function spine(mesh,start,end,dy,turn,lean){
 const cs=mesh.c,sn=mesh.s,v=mesh.data;
 const ct=cos(turn),st=sin(turn),cp=cos(lean),sp=sin(lean);
 for(let i=start;i<end;i+=4){
  const h=v[i+1]-mesh.y-dy-.82;
  if(h<=0)continue;
  let w=Math.min(1,h*2.25);w=w*w*(3-2*w);
  const X=v[i]-mesh.x,Z=v[i+2]-mesh.z;
  const x=X*cs-Z*sn,z=X*sn+Z*cs;
  const dx=((ct-1)*x+st*z)*w,dz=((ct*z-st*x)*cp+sp*h-z)*w;
  v[i]+=dx*cs+dz*sn;v[i+1]+=w*(h*(cp-1)-(ct*z-st*x)*sp);v[i+2]+=dz*cs-dx*sn;
 }
}
// Smooth skin across each pair of bones. A single ring at the hinge follows
// the bisector, with progressively less rotation towards the cuffs.
const circleCache=new Map();
function circles(n){
 if(!circleCache.has(n))circleCache.set(n,Array.from({length:n},(_,i)=>[cos(2*PI*i/n),sin(2*PI*i/n)]));
 return circleCache.get(n);
}
function unit(x,y,z){
 const r=len(x,y,z)||1;return [x/r,y/r,z/r];
}
function limb(m,A,B,C,radii,cloth,lower,n,folds){
 const u=unit(B[0]-A[0],B[1]-A[1],B[2]-A[2]),v=unit(C[0]-B[0],C[1]-B[1],C[2]-B[2]);
 let prev,axis=Math.abs(u[0])>.82?[0,0,1]:[1,0,0];
 const circle=circles(n);
 const steps=folds?[0,.18,.39,.61,.74,.82,.86,.91,1,1.09,1.15,1.26,1.34,1.52,1.71,1.77,1.82,1.91,2]:[0,.38,.83,1,1.26,1.67,2];
 for(const t of steps){
  const d=clamp((t-.78)/.44,0,1),p=t<=1?A:B,q=t<=1?B:C,f=t<=1?t:t-1;
  const [x,y,z]=unit(u[0]*(1-d)+v[0]*d,u[1]*(1-d)+v[1]*d,u[2]*(1-d)+v[2]*d);
  const [i,j,k]=unit(y*axis[2]-z*axis[1],z*axis[0]-x*axis[2],x*axis[1]-y*axis[0]);
  axis=[j*z-k*y,k*x-i*z,i*y-j*x];
  const e=Math.min(4,t*2),b=Math.min(3,Math.floor(e)),r=radii[b]+(radii[b+1]-radii[b])*(e-b);
  const row=[],col=t<=1?cloth:lower;
  for(let h=0;h<n;h++){
   const [a,l]=circle[h],dx=a*axis[0]+l*i,dy=a*axis[1]+l*j,dz=a*axis[2]+l*k;
   const crease=t>.66&&t<1.93&&(cloth===lower||t<=1||folds)?(folds?.048:.031)*sin(t*43+2*l)*(.82+.34*a):0;
   const R=r*(1+crease);
   row.push([p[0]+(q[0]-p[0])*f+dx*R,p[1]+(q[1]-p[1])*f+dy*R,p[2]+(q[2]-p[2])*f+dz*R*1.045]);
   if(prev&&h)m.quad(prev[h-1],prev[h],row[h],row[h-1],tone(col,.85+.17*dx+.19*dy+.12*dz+crease*2.2));
  }
  if(prev)m.quad(prev[n-1],prev[0],row[0],row[n-1],tone(col,.97));
  else for(let i=0;i<n;i++)m.tri(A,row[(i+1)%n],row[i],cloth);
  prev=row;
 }
 for(let i=0;i<n;i++)m.tri(C,prev[i],prev[(i+1)%n],tone(lower,.64));
}
function torso(m,dy,s,p,n,high,cloth){
 const rings=[[.913,.181,.129],[.966,.182,.128],[1.012,.191,.137],[1.049,.181,.131],[1.105,.174,.13],[1.182,.19,.14],[1.25,.209,.149],[1.327,.222,.154],[1.39,.23,.136],[1.431,.202,.112],[1.466,.115,.083],[1.478,.064,.062]];
 let prev;
 for(const [y,w,d] of rings){
  const row=circles(n).map(([u,v])=>{
   const f=(high?.0044:.0033)*cos(y*98+u*4+v*3)-.006*Math.exp(-u*u*56)*Math.max(0,-v);
   return [u*(w*s+f),y+dy+f*.65,v*(d+f)*(.98+.065*v)];
  });
  if(prev)for(let j=0;j<n;j++){
   const h=(j+1)%n,[u,v]=circles(n)[j];
   m.quad(prev[j],prev[h],row[h],row[j],tone(p.coat,.85+.13*u+.09*v+.09*sin((y-.94)*7)));
  }
  prev=row;
 }
 if(high){
  for(const k of [-1,1]){
   const seam=[k*.093,1.452+dy,-.082];
   m.beam(seam,[k*.148,1.372+dy,-.106],.008,tone(p.coat,1.58));
   m.beam([k*.148,1.372+dy,-.106],[k*.11,1.061+dy,-.113],.006,tone(p.coat,1.29));
   if(cloth)m.beam([k*.14,1.388+dy,-.094],[k*.128,1.22+dy,-.123],.038,tone(p.coat,.68),.014);
  }
 }
}
// A planted foot travels back at constant speed, then recovers with a bent knee.
// The shorter running stance leaves a flight interval between support feet.
function footfall(phase,side,run){
 const t=((phase/(2*PI)+(side<0?.5:0))%1+1)%1,stance=.61-.245*run;
 const u=clamp(t/stance,0,1),v=clamp((t-stance)/(1-stance),0,1);
 const swing=sin(PI*v),roll=clamp((u-.74)/.26,0,1);
 const stride=(1-2*u+2*v*v*(3-2*v))*(.292+.055*run)-.093*run*swing*swing;
 const lift=swing*swing*(.123+.185*run)*(1+.36*run*cos(PI*v));
 const pitch=(.145-.051*run)*Math.max(0,1-4*u)-(.29+.31*run)*roll*(1-v)
  -(.19+.4*run)*swing*swing+(.145-.051*run)*v*v*v;
 return {stride,lift,pitch};
}
function rollSole(m,start,x,y,z,pitch){
 const v=m.data,c=cos(pitch),s=sin(pitch),raise=Math.max(0,-.103*(1-c)+(s<0?-.193:.097)*s);
 const X=m.x+x*m.c+z*m.s,Z=m.z+z*m.c-x*m.s;
 for(let i=start;i<m.count;i+=4){
  const h=v[i+1]-m.y-y,d=(v[i]-X)*m.s+(v[i+2]-Z)*m.c,delta=d*(c-1)-h*s;
  v[i]+=m.s*delta;v[i+1]+=h*(c-1)+d*s+raise;v[i+2]+=m.c*delta;
 }
}
function spare(m,a,dy,detail,pack=false){
 // Keep the spare attached to the back, using its own length instead of the active gun.
 if(detail&&a.wep>=0&&a.slots?.length>1){
  const id=a.slots.find(i=>i!==a.wep),gun=D.weapons[id]?.base??id;
  if(gun!=null){
   const reach=[.97,.78,1.1,.96,.91,1.16][gun]||.94,z=pack||a.bag?-.376:-.188;
   const rail=(t,w=0)=>[-.237+t*.49+w*.87,.803+dy+t*.872-w*.49,z];
   m.beam(rail(.01),rail(.21),.052,0x2b3134,.081);
   m.beam(rail(.18),rail(.61),.065,0x20282c,.087);
   m.beam(rail(.45),rail(.651),.069,0x41453e,.068);
   m.sleeve(rail(.62),rail(reach),.022,.015,0x212326,7);
   m.beam(rail(.35,.018),rail(.305,.132),.044,0x303738,.061);
   m.beam(rail(.21,-.067),rail(.41,-.067),.037,0x1d2328,.036);
   m.beam(rail(.025,-.052),rail(.025,.052),.061,0x191c1d,.022);
  }
 }
}
function glide(m,start,cycle,sidestep){
 const x=m.x,y=m.y,z=m.z,yaw=m._rot(),flutter=sin(cycle*5.8);
  // Rotate the dressed rig into a belly-down glide about its waist.
  const bank=.065*flutter-.108*sidestep,tilt=1.385+.036*sin(cycle*3.1);
  const ct=cos(tilt),st=sin(tilt),cb=cos(bank),sb=sin(bank),cs=cos(yaw),sn=sin(yaw);
  const v=m.data;
  for(let j=start;j<m.count;j+=4){
   const X=v[j]-x,Y=v[j+1]-y-1,Z=v[j+2]-z;
   const u=X*cs-Z*sn,f=X*sn+Z*cs,h=Y*ct-f*st;
   const right=u*cb-h*sb,front=f*ct+Y*st;
   v[j]=x+cs*right+sn*front;v[j+1]=y+1+u*sb+h*cb;v[j+2]=z+cs*front-sn*right;
  }
}
// The wardrobe and the live match use this same articulated mesh.
function body(m,a,c,detail,time,close=false){
 const p=colors(c),d=a.duck||0,s=1-.103*c.gender,fire=a.fire||0;
 const diving=a.air===2,fall=a.air===1,armed=a.wep>=0,down=a.down>0;
 const gait=a.air||down?0:clamp(a.move*2.24,0,1);
 const run=clamp(a.run??(a.move-.49)*2.4,0,1)*(1-d)*gait;
 const walk=cos(a.stride-.32-run*.55)*gait,weight=sin(a.stride-.27)*gait;
 const sidestep=a.sideStep||0,forward=a.travel??1,airborne=!a.air&&a.y>0?clamp(a.y*3,0,1):0;
 const cycle=time+a.i*.479,flutter=sin(cycle*5.8);
 const reload=armed&&a.reloading?sin(PI*clamp(a.reloading/D.weapons[a.wep].reload,0,1)):0;
 const recoil=armed?clamp((a.fire||0)/D.weapons[a.wep].delay,0,1)**5:0;
 const hit=clamp((a.hit||0)/.13,0,1),start=m.count,oldMat=m.mat||0;
 const idle=sin(time*1.72+a.i*.77),twist=walk*(armed?.039:.155)+.018*idle-.084*hit;
 const lean=(armed?.017:.05)*gait+run*(armed?.014:.114)+.096*d-.13*hit+(down?.23:0)+.038*airborne;
 m.mat=15;
 const breathing=.006*sin(time*2.8+a.i),dy=-d*.404+breathing-(.017+.021*run)*cos(2*a.stride-1.31)*gait-.017*gait-(down?.32:0)-.022*hit;
 const n=detail===2?20:detail?10:5,trim=c.outfit===2?0xb49252:0x363d41;
 const joint=(v,w,r,R,col)=>m.sleeve(v,w,r,R,col,n);
 const ring=(y,r,R,h,col,depth=.7)=>m.taper(0,y+dy,0,r,R,h,col,n,depth);
 for(const k of [-1,1]){
  const step=footfall(a.stride,k,run),stride=step.stride*gait*(1-.31*d)*(1-airborne);
  const sway=.021*weight*(1-.45*run);
  const hip=[k*.093+sway,.884+dy+.012*k*weight,k*walk*.039];
  const ankle=diving?[k*(.283+.028*flutter),.192+.032*k*flutter,-.244]:[
   k*(.113+d*.045-.025*gait+.039*Math.abs(sidestep)*gait)+clamp(stride*sidestep*.54,-.066,.066),
   .103+step.lift*gait*(1-.38*d)+(fall?.079+.027*k*flutter:0)+airborne*(k>0?.163:.065),
   stride*forward-k*.079*sidestep*gait-d*.04-(fall?.24:0)+airborne*k*.148];
  const knee=solve(hip,ankle,.411,.402,[k*.13+sidestep*.21,0,1]);
  if(detail)limb(m,hip,knee,ankle,[.103,.101,.077,.082,.053],p.leg,tone(p.leg,.95),n,detail===2);
  else{joint(hip,knee,.103,.074,p.leg);joint(knee,ankle,.081,.049,p.leg)}
  joint(ankle,ankle.map((x,i)=>.63*x+.37*knee[i]),.062,.073,p.boot);
  const [x,y,z]=ankle,sole=m.count;
  m.taper(x,y-.09,z+.048,.074,.064,.061,p.boot,n,1.94);
  if(detail){
   m.taper(x,y-.031,z+.032,.064,.057,.04,tone(p.boot,1.1),n,1.59);
   m.taper(x,y+.002,z+.004,.058,.06,.051,p.boot,n,1.1);
  }
  m.taper(x,y-.103,z+.048,.077,.076,.029,0x1d2022,n,1.88);
   if(detail===2){m.taper(x,y+.097,z,.076,.074,.022,tone(p.boot,1.4),n);
    for(let idx=0;idx<6;idx++)m.box(x,y-.101,z+idx*.043-.063,.125,.012,.03,0x161617);
   }
   if(detail===2)for(let j=0;j<4;j++)for(const side of [-1,1]){
    m.beam([x-.032*side,y+j*.022-.009,z+.071],[x+.032*side,y+j*.022+.012,z+.073],.005,tone(p.boot,1.94));
   }
  if(gait)rollSole(m,sole,x,y,z,step.pitch*gait*forward);
  if(detail===1&&!a.air&&!airborne&&!a.y&&step.lift*gait<.057){
   m.mat=0;
   m.oval(x,.041,z+.033,.087,.164,0x363430,10);
   m.mat=15;
  }
  if(detail){
   const mid=hip.map((x,i)=>(x+knee[i])*.5);
   // Curved gussets and flap follow the local thigh, even while crouching.
   const cargo=[mid[0]+k*.076,mid[1]+.05,mid[2]];
   m.taper(cargo[0],cargo[1]-.068,cargo[2],.034,.038,.125,tone(p.leg,1.11),8,1.91);
   m.taper(cargo[0],cargo[1]+.031,cargo[2],.042,.039,.031,tone(p.leg,.86),8,1.95);
   if(detail===2)m.box(cargo[0]+k*.041,cargo[1]+.041,cargo[2],.004,.014,.019,trim);
   if(c.outfit){
    m.taper(knee[0],knee[1]-.056,knee[2]+.045,.071,.076,.132,trim,9,.87);
    if(detail===2){
     m.taper(knee[0],knee[1]-.05,knee[2]+.072,.059,.062,.11,tone(trim,.73),10,.77);
     for(const ofs of [-.027,.012])m.box(knee[0],knee[1]+ofs,knee[2]+.117,.068,.006,.006,tone(trim,1.18));
    }
   }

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
   if(!c.accessory)m.beam([.065*k,1.425+dy,.129],[.148*k,1.405+dy,.089],.005,tone(p.coat,1.35));
   m.beam([.164*k,1.377+dy,-.113],[.129*k,1.06+dy,-.106],.011,tone(p.coat,.71));
   if(c.outfit){
    m.beam([k*.132,1.459+dy,-.085],[k*.132,1.459+dy,.081],.054,trim,.026);
    m.beam([k*.132,1.461+dy,.081],[k*.116,1.355+dy,.139],.046,trim,.016);
    m.beam([k*.116,1.355+dy,.139],[k*.12,1.287+dy,.155],.043,trim,.016);
    for(const side of [-1,1])m.beam([k*.132+side*.017,1.459+dy,.089],[k*.116+side*.017,1.355+dy,.147],.002,tone(trim,1.48));
    m.box(k*.12,dy+1.39,.131,.054,.024,.011,0x202325);
    m.box(k*.12,dy+1.39,.138,.043,.009,.006,0x61584a);
    for(let j=0;j<4;j++)m.box(k*.11,1.187-j*.043+dy,.129-j*.008,.104,.016,.03,tone(trim,.89));
   }
  }
 }
 if(detail)torso(m,dy,s,p,n,detail===2,c.outfit);
 else{
  ring(.917,.184,.172*s,.156,p.coat);ring(1.07,.172*s,.228*s,.258,p.coat,.705);
  ring(1.322,.23*s,.202*s,.119,p.coat,.667);ring(1.438,.202*s,.085,.067,tone(p.coat,1.08),.67);
 }
 ring(.924,.195,.195,.054,0x222326);
 ring(1.441,.068*s,.051*s,.111,tone(p.skin,.87),.97);
 ring(1.551,.051*s,.052*s,.052,tone(p.skin,.75),.96);
 if(detail){
  m.box(0,dy+.951,.139,.077,.04,.018,0x887966);
  if(c.jacket){
   m.box(0,dy+1.23,.148,.127,.43,.026,p.cloth);
   for(const k of [-1,1])m.beam([k*.08,dy+1.44,.138],[k*.064,dy+1.02,.128],.019,0x292c2b);
  }
  if(c.outfit){
   for(const k of [-1,1]){
    m.beam([.146*k,dy+1.455,-.087],[.145*k,dy+1.046,-.123],.055,trim,.023);
    const px=.119*k*s;
    m.taper(px,dy+1.244,.125,.049,.058,.087,tone(p.coat,.86),n,.56);
    m.taper(px,dy+1.309,.132,.058,.057,.029,trim,n,.51);
    m.taper(.153*k,dy+.917,.088,.039,.042,.111,trim,8,.96);
    if(detail===2){
     m.box(px,dy+1.318,.163,.012,.009,.004,0x8c8881);
     m.beam([px-.035,dy+1.255,.147],[px+.035,dy+1.255,.147],.002,tone(p.coat,1.5));
    }
   }
  }
 }
 if(a.armor>0){
  ring(1.027,.212,.246,.35,0x303834,.76);
  if(detail)for(let j=0;j<4;j++)m.box((j-1.5)*.086,dy+1.194,.178,.076,.149,.044,0x454942);
 }
 if(c.accessory===1||c.accessory===2){
  const scarf=c.accessory===1?0x692f29:0x60735e;
  const folds=detail===2?18:detail?6:3;
  const edge=(j,k)=>{
   const a=k*PI*2/n,u=j/folds,q=cos(a);
   const r=.147-.065*u+.006*sin(8*PI*u+2*sin(a))+.005*cos(5*a+u*2);
   const tail=Math.max(0,q)**5*(1-u)**3;
   return [sin(a)*r,dy+1.433+.109*u-.123*tail+.009*sin(2*a+u*4),q*r*.91+.085*tail+.025];
  };
  for(let j=0;j<folds;j++)for(let k=0;k<n;k++){
   const a=k*2*PI/n,f=.84+.15*cos(a+.63)+.16*sin(j*8*PI/folds+2*sin(a));
   m.quad(edge(j,k),edge(j+1,k),edge(j+1,k+1),edge(j,k+1),tone(scarf,f));
  }
 }

 if(a.bag>0){
  const col=[0,0x745745,0x555746,0x42493f][a.bag];
  const bottom=.998+dy,ht=.308+.039*a.bag,web=0x292e27;
  m.taper(0,bottom,-.193,.139,.18,.059,col,n,.56);
  m.taper(0,bottom+.059,-.193,.18,.172,ht-.106,tone(col,1.09),n,.56);
  m.taper(0,bottom+ht-.047,-.193,.172,.132,.047,col,n,.56);
  if(detail){
   m.taper(0,bottom+.045,-.27,.128,.144,.137,tone(col,1.16),n,.43);
   m.taper(0,bottom+.171,-.277,.15,.14,.041,tone(col,.91),n,.45);
   for(const k of [-1,1]){
    const x=.096*k;
    m.beam([x,bottom+.025,-.323],[x,bottom+.228,-.327],.021,web,.018);
    m.box(x,bottom+.14,-.338,.03,.042,.013,0x161a19);
    m.beam([x,bottom+.216,-.317],[x,bottom+ht,-.253],.021,web,.018);
    m.beam([x,bottom+ht,-.225],[k*.134,1.454+dy,-.056],.044,web,.025);
    m.beam([k*.134,1.454+dy,-.056],[k*.137,1.42+dy,.115],.044,web,.025);
   }
   for(let i=0;i<2;i++)m.box(0,bottom+.27+i*.038,-.295,.253,.016,.012,web);
  }
 }
 spare(m,a,dy,detail);
 const lift=clamp(a.pitch*.62,-.46,.42)+recoil*.077-reload*.24;
 for(const k of [-1,1]){
  const joint0=[.206*k*s,dy+1.383-.014*k*walk,-.014*k*walk];
  const strike=fire>0&&!armed&&k>0?sin(PI*fire/.43):0;
  const hand=diving?[k*.70,1.481+.065*k*flutter,-.164+.031*k*flutter]:
  fall?[k*.41,1.799+.024*k*flutter,.14]:down?[k*.217,.14,.345]:
  armed?[k>0?.249:.217,1.31+dy+lift*(k>0?.24:.58)-(k<0?.084*reload:0),(k>0?.263:.47-.16*reload)-.032*recoil]:
  [k*(.275-.172*strike+.012*gait),dy+.855+.106*Math.abs(walk)+.514*strike+.155*airborne+run*(.175-.089*k*walk),.044+.166*run-k*walk*(.238+.053*run)+strike*.445];
  const elbow=solve(joint0,hand,.303,.267,[k*.66,-.84,-.61]);
  if(detail){
   const [x,y,z]=joint0;
   m.taper(x,y-.064,z,.077,.089,.083,p.coat,n,1.07);
   m.taper(x,y+.019,z,.089,.069,.04,tone(p.coat,1.08),n,1.07);
   m.taper(x,y+.059,z,.069,.025,.024,tone(p.coat,1.14),n,1.07);
  }
  if(detail===2){
   limb(m,joint0,elbow,hand,[.087,.083,.061,.066,.038],p.coat,c.jacket||c.outfit?p.coat:p.skin,n,true);
   if(k>0){
    const wrist=hand.map((x,i)=>x*.79+elbow[i]*.21);
    m.box(wrist[0]+.048,wrist[1],wrist[2],.02,.049,.061,0x272a2c);
    m.box(wrist[0]+.06,wrist[1],wrist[2],.006,.037,.045,0x4f6063)
   }
  }else if(detail)limb(m,joint0,elbow,hand,[.086,.08,.06,.065,.039],p.coat,c.jacket||c.outfit?p.coat:p.skin,n,false);
  else {joint(joint0,elbow,.084,.059,p.coat);joint(elbow,hand,.066,.039,c.jacket||c.outfit?p.coat:p.skin)}
  const end=[hand[0],hand[1]-(armed||strike?.026:.089),hand[2]+(armed||strike?.071:.015)];
  joint(hand,end,.042,.045,p.glove);
  if(detail){
   joint(hand,hand.map((x,i)=>x*.82+elbow[i]*.18),.046,.051,0x212527);
   for(let j=0;j<4;j++){
    const t=[end[0]+.008*k,end[1],end[2]+j*.016-.023];
    joint(t,[t[0]-.014*k,t[1]-(armed?.024:.041),t[2]+.008],.011,.009,p.glove)
   }
   joint([hand[0]-.031*k,hand[1]-.018,hand[2]+.013],
    [end[0]-.032*k,end[1]+.013,end[2]+.034],.019,.012,tone(p.glove,1.06));
   if(c.outfit&&k===-1)for(let j=0;j<3;j++)m.box(joint0[0]-.094,joint0[1]-.045-j*.013,.027,.02,.014,.073,[0xff9b35,0xd3d6c7,0x26855d][j]);
  }
 }
 if(detail)spine(m,start,m.count,dy,twist,lean);
 const yaw=m._rot(),x=m.x,z=m.z,y=m.y;
 const look=(armed?.012:.066)*idle-.088*hit+.31*twist-.042*sidestep*gait;
 const shift=detail?sin(lean)*.82:0;
 m.mat=0;m.set(x+m.s*shift,y,z+m.c*shift,yaw+look);
 skull(m,c,p,dy+(detail?(cos(lean)-1)*.82:0),detail,cycle,hit>.1,a.helmet,close,walk,diving);
 if(diving)glide(m,start,cycle,sidestep);
 m.set(x,y,z,yaw);m.mat=oldMat;
 return {lift,dy};
}
Object.assign(D,{Wardrobe:{get portrait(){return pixels?portrait:null},styles,clean,defaults,uniform,colors,body,solve,footfall,skull,glide,spare}});
})(globalThis.Drop);
