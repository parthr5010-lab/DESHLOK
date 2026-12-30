// Build only the active view's street geometry. Local metres, north along positive Z.
(function(D){
'use strict';
const {len,cos,sin,clamp,Mesh,mix,tone,PI}=D;
function polygon(mesh,a,h,color){
 const poly=[];
 for(let i=0;i<a.length;i+=2)poly.push([a[i],h,a[i+1]]);
 const side=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
 let area=0;for(let i=0;i<poly.length;i++)area+=side([0,0,0],poly[i],poly[(i+1)%poly.length]);
 if(area<0)poly.reverse();
 while(poly.length>=3){
  let cut=false;
  for(let i=0;i<poly.length;i++){
   const a=poly[(i+poly.length-1)%poly.length],b=poly[i],c=poly[(i+1)%poly.length];
   if(side(a,b,c)<0)continue;
   if(side(a,b,c)>0){
    if(poly.some(d=>d!==a&&d!==b&&d!==c&&side(a,b,d)>0&&side(b,c,d)>0&&side(c,a,d)>0))continue;
    mesh.tri(a,b,c,color);
   }
   poly.splice(i,1);cut=true;break;
  }
  if(!cut)break;
 }
}
function strip(m,x,z,w,d,h,c){
 m.quad([x-w/2,h,z-d/2],[x+w/2,h,z-d/2],[x+w/2,h,z+d/2],[x-w/2,h,z+d/2],c);
}
function hills(m,g,color){
 const a=g.heights;if(!a)return;
 function v(i,j){
  const x=i*150-2400,z=j*150-2400,r=Math.max(Math.abs(x),Math.abs(z));
  return [x,(a[j*33+i]-a[544])*clamp((r-1050)/750,0,1)-.26,z];
 }
 for(let j=0;j<32;j++)for(let i=0;i<32;i++){
  const p=v(i,j),b=v(i+1,j),c=v(i+1,j+1),d=v(i,j+1);
  if(Math.max(Math.abs(p[0]+75),Math.abs(p[2]+75))<975)continue;
  m.quad(p,b,c,d,tone(color,clamp(.8+(b[1]-p[1])/250,.52,1.17)));
 }
}
function atal(m,s,night,far){
 const n=30,step=s.l/n;
 const hues=[0xf7902f,0xf5c32d,0x2388a1,0xe45236,0x67a6b7];
 const span=i=>5.7+2.8*Math.sin(i/n*PI)**2;
 m.set(s.cx,0,s.cz,s.angle);
 for(let i=0;i<n;i++){
  const z=i*step-s.l/2,t=z+step,h=5.8+sin(PI*i/n)**2*4,w=span(i),u=span(i+1);
  m.mat=2;m.quad([-w,.03,z],[w,.03,z],[u,.03,t],[-u,.03,t],0xb98552);
  for(const k of [-1,1]){
   const a=[k*w,.14,z],b=[k*u,.14,t],peak=[0,h+.8,(z+t)*.5],panel=[k*w*.65,h*.78,z];
   m.mat=4;m.beam(a,peak,.28,0xe4e6df);m.beam(peak,b,.25,0xf2f0ea);
   m.beam([k*w,1,z],[k*u,1,t],.15,0xe2e8eb);
   if(!far)m.beam(a,[k*w,1,z],.1,0x6d7276);
   m.mat=night?5:0;m.tri(panel,peak,[k*u*.47,h*.68,t],hues[(i+(k>0?2:0))%5]);
   if(!far){m.mat=4;m.beam(panel,peak,.18,0xeee7d6);m.beam(a,panel,.26,0xeee7d6)}
  }
 }
 m.set();m.mat=0;
}
function carMesh(m,o,night){
 const c=!o.hp?0x393536:[0xe7e0d4,0x97342b,0x335074,0x787e80,0xd6c6a2][o.c%5];
 m.set(o.x,0,o.z,o.a);m.mat=0;
 strip(m,0,0,2.16,4.46,.033,0x3d3935);
 m.mat=3;m.box(0,.62,0,1.85,.61,4.16,c);m.box(0,.913,0,1.81,.18,3.96,c);
 const top=[[-.736,1.57,-1.22],[.736,1.57,-1.22],[.736,1.57,.71],[-.736,1.57,.71]];
 const low=[[-.885,.965,-1.76],[.885,.965,-1.76],[.885,.965,1.26],[-.885,.965,1.26]];
 m.quad(...top,c);m.mat=4;
 for(let i=0;i<4;i++){
  let j=(i+1)%4;m.quad(top[i],low[i],low[j],top[j],0x253f4b);m.beam(top[i],low[i],.079,c);
 }
 for(let k of [-1,1]){
  m.beam([.755*k,1.57,-.29],[.91*k,.946,-.33],.069,0x161e23);
  m.box(0,.42,2.091*k,1.72,.18,.08,0x545854);
  m.box(0,.536,2.145*k,.63,.165,.025,0xfbf4d8);
  m.mat=0;
  for(const q of [-1,1]){
   m.sleeve([.77*k,.35,q*1.33],[.994*k,.35,q*1.33],.342,.342,0x202123,14);
   m.sleeve([.994*k,.35,q*1.33],[1.004*k,.35,q*1.33],.22,.22,0x98a3a7,10);
   m.mat=o.hp&&(night||q<0&&o.driver>=0&&o.speed<1)?5:0;
   m.box(.618*k,.802,2.091*q,.492,.197,.054,!o.hp?0x393336:q>0?0xffffd6:0xe73829);m.mat=0;
   if(q<0){
    m.box(.992*k,1.02,.76,.234,.117,.185,c);
    m.box(.926*k,.903,.36,.045,.048,.237,0xb9bcbc);
    m.box(.926*k,.903,-.85,.045,.048,.237,0xb9bcbc);
   }
   m.sleeve([1.004*k,.35,q*1.33],[1.02*k,.35,q*1.33],.074,.074,0x41454b,7);
  }
 }
 m.set();
}
function tree(m,x,z,h,eco){
 m.mat=0;m.taper(x,0,z,.22,.105,h*.79,0x725840,6);
 if(eco==='coast'){
  for(let k=0;k<8;k++){
   const a=k*.785,dx=sin(a),dz=cos(a),v=[x+dx*1.68,h*.88,z+dz*1.68];
   m.quad([x,.763*h,z],[v[0]+dz*.52,v[1],v[2]-dx*.52],[x+dx*3,h*.59,z+dz*3],[v[0]-dz*.52,v[1],v[2]+dx*.52],k%2?0x486233:0x668340);
  }
 }else if(eco==='hill'){
  for(let k=0;k<3;k++)m.taper(x,h*(.29+.18*k),z,h*(.26-.04*k),.03,h*.47,0x2c5942,7);
 }else{
  for(let k=0;k<3;k++){
   let a=x+sin(k*2.1)*h*.14,b=z+cos(k*2.1)*h*.14,r=h*.223;
   m.taper(a,h*.49,b,r*.55,r,h*.25,k?0x51682d:0x344f26,7);m.taper(a,h*.74,b,r,r*.34,h*(.2+.05*k),eco==='dry'?0x85823f:k?0x647d3b:0x799241,7);
  }
 }
}
// The atlas contains reconstructed details. OSM provides footprints, not facade photos.
function architecture(h,eco){
 const styles=h.h>=16?[8,1,10,8,9,1]:eco==='dry'?[0,4,11,2,5,6,0]:eco==='coast'?[3,6,11,1,10,5,7]:[0,1,2,3,4,5,6,7,9,10,11];
 const tile=styles[Math.floor(h.style*styles.length)];
 return [tile,tile===2?13:tile===1||tile===10?14:tile===7||tile===8||tile===9?15:12];
}
// Store bay and floor coordinates in the existing colour stream. No second vertex buffer.
function facade(m,h,e,finish,blank,close,detail){
 const {x,z,dx,dz,l,door,a,b}=e,y=h.h,shade=Math.round(181+44*Math.abs(dx/l)+h.style*27);
 const nx=h.winding*dz/l,nz=-h.winding*dx/l;
 const at=(t,H,r=0)=>[x+t*dx+nx*r,H,z+t*dz+nz*r];
 function part(i,j,lo,hi,tile){
  const w=l*(j-i),ht=hi-lo;
  if(w<1.65||ht<2.4)tile=blank;
  const bays=clamp(Math.round(w/(tile===8?5.6:tile===10?4.8:3.9)),1,63);
  const rows=clamp(Math.round(ht/3.3),1,63);
  m.mat=64+tile;
  if(m.panels){
   // The software path reconstructs interpolated UVs after the depth test.
   const n=m.panels.push({x:x+dx*i,z:z+dz*i,u:dx*bays/(l*w),v:dz*bays/(l*w),hi,sy:rows/ht,shade:shade/255})-1;
   m.quad(at(i,lo),at(j,lo),at(j,hi),at(i,hi),((n&255)<<16)|(n&0xff00)|(n>>16));
  }else{
   const v=(t,H,U,V)=>m.add(x+t*dx,H,z+t*dz,(shade<<16)|(V<<10)|(U<<2));
   v(i,lo,0,rows);v(j,lo,bays,rows);v(j,hi,bays,0);
   v(j,hi,bays,0);v(i,hi,0,0);v(i,lo,0,rows);
  }
  if(close&&h.entry&&lo<3){
   const top=Math.min(hi,3.13);
   m.mat=2;
   const inner=(u,v,c)=>m.quad(at(i,u,-.105),at(j,u,-.105),at(j,v,-.105),at(i,v,-.105),c);
   if(lo<.8)inner(lo,.8,0x7e968e);
   inner(Math.max(.8,lo),top,0xe0d5be);
  }
 }
 if(door){
  const floor=y<5.65?y:3.3;
  part(0,a,-.1,floor,finish);part(b,1,-.1,floor,finish);
  part(a,b,2.55,floor,blank);
  if(y>floor)part(0,1,floor,y,finish);
  if(close){
   m.mat=2;
   for(const t of [a,b])m.quad(at(t,0,.02),at(t,2.55,.02),at(t,2.55,-.13),at(t,0,-.13),0x675343);
   m.quad(at(a,2.55,.035),at(b,2.55,.035),at(b,2.55,-.14),at(a,2.55,-.14),0xb29573);
   m.mat=0;
   m.beam(at(a,2.64,.16),at(b,2.64,.16),.56,h.n%2?0x556f68:0xa37852,.15);
   for(const t of [a,b])m.beam(at(t,.01),at(t,2.55),.15,0x5f4735,.15);
  }
 }else part(0,1,-.1,y,finish);
 if(detail&&l>2.7){
  m.mat=2;
  m.quad(at(0,y-.16,.016),at(1,y-.16,.016),at(1,y,.016),at(0,y,.016),0xe6dac6);
 }
}
function landscape(map,cam,gpu){
 const g=map.geo,night=map.night,m=new Mesh(24000),high=cam.y>165,mid=cam.y>42;
 const cx=Math.round(cam.x/96)*96,cz=Math.round(cam.z/96)*96,L=mid?820:cam.fine?660:cam.scoped?605:cam.lean?375:cam.mobileAuto?450:gpu?545:385;
 const near=(x,z,k=0)=>high||Math.abs(x-cx)<L+k&&Math.abs(z-cz)<L+k;
 const [earth,water]=D.India.palettes[g.eco];
 m.terrain=true;m.mat=7;
 strip(m,0,0,2110,2110,-.1,earth);hills(m,g,earth);
 for(const p of g.green)polygon(m,p,-.071,g.eco==='dry'?0x899047:0x638448);
 m.mat=8;for(const p of map.lakes)polygon(m,p,-.039,water);
 for(const p of g.rails)D.India.coords(p,(x,z,u,v)=>{
  if(!near(x,z,len(u-x,v-z)))return;
  const l=len(u-x,v-z);m.set((x+u)/2,0,(z+v)/2,Math.atan2(u-x,v-z));m.mat=0;
  strip(m,0,0,3.8,l,-.021,0x69635b);for(const k of [-1,1])strip(m,k*.8,0,.15,l,-.016,0x302f29)
 });
 m.set();
 for(const s of map.streets){
  if(!near(s.cx,s.cz,s.l*.5))continue;
  if(s.atal){atal(m,s,night,mid);continue}
  const {w,l,bridge,name,cx:x,cz:z}=s,y=bridge?.02:0,detailed=!mid&&len(cx-x,cz-z)<(cam.lean?105:152)+l*.5;
  m.set(x,0,z,s.angle);m.mat=1;
  strip(m,0,0,w,l+Math.min(w*.44,2.6),y,/BRTS/i.test(name)?0x995043:w<4?0xa99b88:0x595757);
  if(w>=7&&detailed){
   m.mat=0;
   for(let p=-l*.5+1;p<l*.5;p+=6)strip(m,0,p,.14,Math.min(2.8,l),y+.008,0xe1d3a6);
   for(let i of [-1,1])strip(m,i*(w/2-.25),0,.13,l,y+.008,0xdedbc8);
  }
  if(bridge&&w>=7&&!mid&&l>9){
   m.mat=2;
   for(const i of [-1,1])m.box(w*.5*i,.41,0,.19,.8,l,0xaaa694);
  }
 }
 m.set();m.mat=0;
 if(g.id==='ahmedabad-kankaria-lake'&&near(-19,-125,190)){
  // Walkway and garden surfaces use the dry corridor cut out of the OSM lake polygon.
  m.set();m.mat=2;strip(m,-19,-153,11,218,.012,0xc49e77);
  for(const k of [-1,1]){
   strip(m,-19+k*5.2,-153,.32,216,.023,0xfce7c1);
   for(let i=0;i<4;i++)strip(m,-17+k*31,-23+i*21,15,16,.018,0x588044);
  }
  m.mat=0;
  if(!mid){
   for(let j=0;j<73;j++)strip(m,-19,-45-j*3,10,.065,.022,0x826c5a);
   for(const k of [-1,1])for(let j=0;j<5;j++){
    const x=-16+k*22,z=-22+15*j;
    m.box(x,.18,z,1.7,.34,1.7,0x9b7154);
    m.taper(x,.34,z,.7,.72,.53,0x58723b,8);
   }
  }
 }
 m.indian=true;
 if(!gpu)m.panels=[];
 for(const h of map.homes){
  const {x,z,p,edges,style,radius}=h,y=h.h;
  if(!near(x,z,radius))continue;
  const range=len(cx-x,cz-z)-radius,close=!mid&&range<100;
  const [finish,blank]=architecture(h,g.eco);
  m.mat=2;
  polygon(m,p,y,tone(0xbeb3a6,.8+style*.23));
  if(close&&h.entry){
   polygon(m,p,.034,0x998f80);
   if(y>3.13)polygon(m,p,3.12,0xc7beac);
  }
  for(const e of edges)facade(m,h,e,finish,blank,close,close&&(!cam.lean||range<76));
  if(close&&!cam.lean&&style<.5&&D.India.inside(p,x,z)){
   m.mat=0;m.taper(x,y,z,.83,.8,1.14,0x262e34,10);m.taper(x,y+1.14,z,.8,.42,.13,0x39414a,10);
  }
 }
 if(!mid){
  for(const [x,z,h] of map.trees){
   const d=len(x-cx,z-cz);if(d>240)continue;
   if(d>(cam.lean?72:cam.fine?166:106)){m.mat=0;m.taper(x,0,z,1.65,.38,h,0x607842,5)}else tree(m,x,z,h,g.eco);
  }
  for(const o of map.lanterns){
   if(len(o.x-cx,o.z-cz)>157)continue;
   m.set(o.x,0,o.z);m.mat=4;m.taper(0,0,0,.101,.066,5.3,0x756f66,6);
   m.box(-.86*o.c,5.29,0,1.84,.095,.12,0x67767e);
   m.mat=night?5:0;m.box(-1.73*o.c,5.26,0,.53,.105,.32,0xffdd9c);
  }
  for(const s of map.stalls){
   if(len(cx-s.x,cz-s.z)>270)continue;
   m.set(s.x,0,s.z);m.mat=13;m.box(0,1.62,0,4,3.32,3,0x9e7052);
   m.mat=0;m.box(0,2.6,-1.88,4.5,.11,1.33,0xa54520);m.mat=night?5:0;
   m.box(0,2.98,-1.55,3.98,.57,.05,0x107163);
  }

 }
 m.set();m.mat=0;return m;
}
D.carMesh=carMesh;D.indiaMesh=landscape;
})(globalThis.Drop);
