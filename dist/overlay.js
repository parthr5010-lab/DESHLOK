(function(D){
'use strict';
const tr=D.locale.t;
const {cos,sin,angle,atan,clamp,dist,PI,TAU}=D;
const $=id=>document.getElementById(id),label=(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v};
const arc=(ctx,x,y,r,col,fill=false,width=1,start=0,end=TAU)=>{
 ctx.beginPath();ctx.arc(x,y,r,start,end);
 if(fill){ctx.fillStyle=col;ctx.fill()}else{ctx.lineWidth=width;ctx.strokeStyle=col;ctx.stroke()}
};
const line=(ctx,x,y,u,v,col,width=1)=>{ctx.strokeStyle=col;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke()};
const time=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const base=document.createElement('canvas');base.width=base.height=512;
const radar=$('map').querySelector('canvas').getContext('2d');
const sky=$('sky').getContext('2d'),fx=$('fx').getContext('2d');
let scale=1;
const M=x=>256+x*scale,N=z=>256-z*scale;
let noteTime=0,logs=[],lastMap=-1,wasBig=false,skyStamp,particles=[];
function reset(map){
 logs=[];noteTime=0;lastMap=-1;skyStamp='';wasBig=false;$('note').hidden=true;$('map').classList.remove('big');
 scale=512/map.size;
 const c=base.getContext('2d'),r=D.rng(402+map.id);
 if(map.geo)D.India.draw(c,map.geo);else{
 c.fillStyle=['#597858','#728e9e','#ac6740'][map.id];c.fillRect(0,0,512,512);
 for(let i=0;i<900;i++){
  c.fillStyle=r()>.5?'#f4efa010':'#021f2312';c.beginPath();c.ellipse(512*r(),512*r(),r()*36,r()*22,r()*PI,0,TAU);c.fill();
 }
 for(const {v,at} of map.roads){
  if(v)line(c,M(at),0,M(at),512,'#ddc99a',3);
  else line(c,0,N(at),512,N(at),'#ddc99a',3);
 }
 for(const o of map.props){
  if(o.kind==='wall')continue;
  c.fillStyle=o.kind==='house'?'#362e2c':o.kind==='palm'?'#28482e8a':o.kind==='container'?'#304044':'#4b3d35';
  c.fillRect(M(o.x)-1,N(o.z)-1,Math.max(1,o.w*scale),Math.max(1,o.d*scale));
 }
 }
 for(let i=1;i<=7;i++){
  const p=i*64;line(c,p,0,p,512,'#edfeff43');line(c,0,p,512,p,'#edfeff43');
 }
 for(const [,x,z] of map.places)arc(c,M(x),N(z),10,'#132937aa',true);
 particles=Array.from({length:135},()=>[r(),r(),.5+r()*.5]);
}
function minimap(g,t,yaw){
 const c=radar,big=$('map').classList.contains('big'),m=g.me,z=g.zone;
 if(big===wasBig&&Math.abs(t-lastMap)<.055)return;
 lastMap=t;wasBig=big;
 const all=big||m.air,zoom=all?1:g.map.size/280;
 const ox=all?256:M(g.view.x),oz=all?256:N(g.view.z);
 const X=x=>(M(x)-ox)*zoom+256,Z=x=>(N(x)-oz)*zoom+256;
 c.fillStyle='#102434';c.fillRect(0,0,512,512);c.drawImage(base,256-ox*zoom,256-oz*zoom,512*zoom,512*zoom);
 if(g.started){
  c.beginPath();c.rect(0,0,512,512);c.arc(X(z.x),Z(z.z),scale*z.r*zoom,0,TAU,true);c.fillStyle='#0370d59a';c.fill('evenodd');
  arc(c,X(z.x),Z(z.z),z.r*scale*zoom,'#89faff',false,big?3:7);
  const next=z.next;
  if(next){
   const x=X(next.x),y=Z(next.z),r=next.r*scale*zoom;
   arc(c,x,y,r,'#061827ab',false,big?6:11);
   arc(c,x,y,r,'#fffdf0',false,big?3:6);
   if(dist(g.view,next)>next.r){
    const v=g.view,f=next.r/dist(v,next);
    c.save();c.setLineDash(big?[7,6]:[16,13]);
    line(c,X(v.x),Z(v.z),x+(X(v.x)-x)*f,y+(Z(v.z)-y)*f,'#fffdf0',big?2:5);
    c.restore();
   }
  }
 }
 if(m.air){
  c.save();c.setLineDash(big?[11,8]:[25,13]);
  line(c,135,476,377,36,'#fff9e1',big?4:9);c.restore();
 }
 if(big){
  c.textAlign='center';c.font='700 21px Space,system-ui,sans-serif';c.lineWidth=5;c.strokeStyle='#132535cc';c.fillStyle='#fff9de';
  for(const [n,x,z] of g.map.places){
   c.strokeText(tr(n),M(x),N(z)-16);c.fillText(tr(n),M(x),N(z)-16);
   arc(c,M(x),N(z),6,'#ffbe3c',true)
  }
  c.fillText('N',256,24);
 }
 if(big||!all)for(const car of g.map.rides){
  if(!car.hp||!car.fuel||car.driver>=0||!big&&dist(car,g.view)>182)continue;
  const x=X(car.x),y=Z(car.z),k=big?.77:1.4;
  c.save();c.translate(x,y);c.scale(k,k);c.fillStyle='#061c27';c.fillRect(-10,-8,20,16);
  c.fillStyle='#66eced';c.fillRect(-8,-2,16,6);c.fillRect(-5,-6,10,5);
  c.fillRect(-7,4,3,2);c.fillRect(4,4,3,2);c.fillStyle='#153e51';c.fillRect(-3,-5,6,3);c.restore();
 }
 if(big)for(const o of g.map.pickups)if(o.extra&&o.live&&o.k==='crate')arc(c,M(o.x),N(o.z),8,'#ff7233',true);
 if(!all)for(const o of g.map.pickups){
   if(!o.live||!o.items||dist(o,m)>180)continue;
   const side=o.k==='crate'?14:o.k==='pack'?16:7;
   c.fillStyle=o.k==='crate'?'#ff5835':o.k==='pack'?'#59ff95':'#ffd15e';
   c.fillRect(X(o.x)-side/2,Z(o.z)-side/2,side,side);
 }
 for(const a of g.actors){
   if(a!==m&&a.alive&&a.team===m.team&&a.air!==3){
    arc(c,X(a.x),Z(a.z),big?8:12,'#023957',true);arc(c,X(a.x),Z(a.z),big?6:9,'#6bebff',true);
   }else if(a.team!==m.team&&a.alive&&a.seen>0&&dist(a,m)<55){
    arc(c,X(a.x),Z(a.z),big?7:12,'#731e18',true);arc(c,X(a.x),Z(a.z),big?5:9,'#ff5332',true);
   }
 }
 const v=g.view;
 if(m.pin){
  const u=X(m.pin.x),w=Z(m.pin.z),r=big?12:20;
  line(c,X(v.x),Z(v.z),u,w,'#ffd851af',big?3:5);arc(c,u,w,r,'#4b2a14',true);arc(c,u,w,r-3,'#ffce35',true);arc(c,u,w,r*.4,'#512b1b',true);
 }
 c.save();c.translate(X(v.x),Z(v.z));c.rotate(v.air===3?g.flight.yaw:yaw);c.scale(big?.53:1,big?.53:1);
 c.beginPath();
 const path=v.air===3?[[0,-40],[6,-28],[6,-9],[37,8],[36,16],[6,8],[4,24],[14,32],[14,37],[0,33],[-14,37],[-14,32],[-4,24],[-6,8],[-36,16],[-37,8],[-6,-9],[-6,-28]]:[[0,-32],[19,19],[0,11],[-19,19]];
 path.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.fillStyle=v.air===3?'#f9fcff':'#ffe05e';c.strokeStyle='#192738';c.lineWidth=7;c.stroke();c.fill();c.restore();
}
// Build a few reusable, feathered cloud banks, with lit upper edges and
// cooler undersides. Their direction is locked to the landscape.
const clouds=[];
function cloud(id){
 if(clouds[id])return clouds[id];
 const r=D.rng(7193+id*791),c=document.createElement('canvas');
 c.width=448;c.height=164;
 const ctx=c.getContext('2d');
 function puff(x,y,w,h,rgb,a){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,rgb+'de');g.addColorStop(.63,rgb+'89');g.addColorStop(1,rgb+'00');
  ctx.globalAlpha=a;ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 for(let j=0;j<28;j++){
  const u=(r()-.5)*290;
  puff(224+u,108+r()*21,29+r()*61,8+r()*24,'#a8b8ca',.42);
 }
 for(let j=0;j<68;j++){
  const u=(r()-.5)*333,d=Math.max(0,1-Math.abs(u)/171);
  const x=224+u,y=104+(r()-.5)*19-d*(13+36*r())*(1+.3*sin(u*.072+id));
  const w=14+30*r(),h=(10+21*r())*(.75+.53*d);
  puff(x,y,w,h,'#d1dae1',.47);
  puff(x+6,y-5,w*.86,h*.86,'#fffaf0',.66);
 }
 return clouds[id]=c;
}
function atmosphere(g,c,cam){
 const {w,h,focal,yaw,dark}=cam;
 c.save();
 if(cam.y>235){
  // Wisps below the flight path move with the drop. Leave the centre clear.
  for(let j=0;j<16;j++){
   const x=(.5+angle((j+.23)*TAU/16-yaw)*focal/w)*w;
   if(x<-.5*w||x>1.5*w)continue;
   const y=h*((j*.373+g.skyTime*.041)%1.4-.21),width=h*(.56+.57*cos(j*33)**2);
   const edge=clamp((Math.abs(x-w/2)/w-.14)*3.6,0,1);
   c.globalAlpha=edge*(.5-.37*dark)*clamp((cam.y-235)/170,0,1);
   if(c.globalAlpha>.005)c.drawImage(cloud(j%4),x-width*.5,y,width,width*.24);
  }
 }
 c.globalAlpha=1;
 const grade=c.createRadialGradient(w*.49,h*.46,h*.22,w*.5,h*.48,Math.hypot(w,h)*.57);
 grade.addColorStop(0,'#03152a00');grade.addColorStop(.61,'#09172b08');grade.addColorStop(1,'#06112252');
 c.fillStyle=grade;c.fillRect(0,0,w,h);
 const twilight=4*dark*(1-dark);
 if(twilight>.02){
  const tint=c.createLinearGradient(0,0,0,h);
  tint.addColorStop(0,'#f8893e51');tint.addColorStop(1,'#61235308');
  c.globalAlpha=twilight;c.fillStyle=tint;c.fillRect(0,0,w,h);
 }
 if(g.view.air===3){
   const f=g.flight;
   for(const q of [-1,1]){
    const wing=(x,y,z)=>D.project(cam,f.x+cos(f.yaw)*x+sin(f.yaw)*z,f.y+y,f.z+cos(f.yaw)*z-sin(f.yaw)*x);
    const a=wing(q*21,1.86,-.94),b=wing(q*21.56,1.45,-22);
    if(!a||!b)continue;
    const grad=c.createLinearGradient(a.x,a.y,b.x,b.y);
    grad.addColorStop(0,'#f6feffba');grad.addColorStop(.4,'#e7f2ff53');grad.addColorStop(1,'#c2e2ff00');
    c.globalAlpha=.9-.38*dark;
    line(c,a.x,a.y,b.x,b.y,grad,Math.max(1,h*.003));
    c.globalAlpha=.3-.19*dark;
    line(c,a.x,a.y,b.x,b.y,grad,Math.max(3,h*.011));
   }
 }
 c.restore();
}
function weather(g,c,cam){
 const {w,h}=cam,now=g.skyTime,m=g.view;
 atmosphere(g,c,cam);
 // Drifting supply flare smoke. Test each height against the world before compositing.
 if(cam.y<190)for(const o of g.map.pickups){
  if(!o.live||o.k!=='crate'||dist(m,o)>180)continue;
  for(let j=0;j<18;j++){
   const t=(j/18+now*.195)%1;
   const x=o.x+2.48*t+.26*t*sin(8*t+now),y=1.25+8.6*t,z=o.z+.46*t*cos(12*t-now);
   const p=D.project(cam,x,y,z);if(!p||p.d<1.1)continue;
   const r=Math.min(.25*h,cam.focal*(.33+1.32*t)/p.d);
   if(p.x<-r||p.x>w+r||p.y<-r||p.y>h+r)continue;
   if(g.map.cast(cam.x,cam.y,cam.z,x-cam.x,y-cam.y,z-cam.z,1)<.985)continue;
   const plume=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
   plume.addColorStop(0,'rgba(255,72,32,'+(.68*(1-t))+')');
   plume.addColorStop(.57,'rgba(218,55,39,'+(.41*(1-t))+')');
   plume.addColorStop(1,'rgba(216,81,47,0)');
   c.fillStyle=plume;c.fillRect(p.x-r,p.y-r,2*r,2*r);
  }
 }
 if(g.map.night&&m.air===3){
  const f=g.flight;
  c.save();c.globalCompositeOperation='lighter';
  for(const [x,y,z,col] of [[21,2,.63,'#37ffae'],[-21,2,.63,'#ff3e28'],[0,8.8,-17,'#ff3d27']]){
   const p=D.project(cam,f.x+cos(f.yaw)*x+sin(f.yaw)*z,f.y+y,f.z+cos(f.yaw)*z-sin(f.yaw)*x);
   if(!p)continue;
   const r=clamp(cam.focal*1.69/p.d,6,26),light=c.createRadialGradient(p.x,p.y,0,p.x,p.y,r);
   light.addColorStop(0,col+'cc');light.addColorStop(.24,col+'4a');light.addColorStop(1,col+'00');
   c.fillStyle=light;c.globalAlpha=x?.87:.36+.58*Math.pow(cos(now*3.2),8);c.fillRect(p.x-r,p.y-r,r*2,r*2);
  }
  c.restore();
 }
 if(g.map.night){
  c.save();c.globalCompositeOperation='lighter';
  if(cam.y<22)for(const o of g.map.lanterns){
    if(dist(m,o)>96)continue;
    const x=o.x-1.73*o.c,z=o.z,s=D.project(cam,x,5.28,z),b=D.project(cam,x,.06,z);
    if(!s||!b||s.d<2||s.x<-140||s.x>w+140)continue;
    if(g.map.cast(cam.x,cam.y,cam.z,x-cam.x,5.28-cam.y,z-cam.z,1)<.98)continue;
    const q=o.c===1?'#ffa947':'#5bcaff',R=Math.min(h*.38,cam.focal*2.3/s.d);
    const halo=c.createRadialGradient(s.x,s.y,0,s.x,s.y,R);
    halo.addColorStop(0,'#fffeddd9');halo.addColorStop(.13,q+'76');halo.addColorStop(.35,q+'24');halo.addColorStop(1,q+'00');
    c.fillStyle=halo;c.fillRect(s.x-R,s.y-R,R*2,R*2);
    if(cam.y<5.28&&b.d>1){
     const grad=c.createLinearGradient(s.x,s.y,b.x,b.y);
     grad.addColorStop(0,q+'20');grad.addColorStop(1,q+'04');
     c.fillStyle=grad;
     for(let j=1;j<5;j++){
      const r=Math.min(h*.55,cam.focal*.72*j/b.d);
      c.beginPath();c.moveTo(s.x-R*.14,s.y);c.lineTo(s.x+R*.14,s.y);
      c.lineTo(b.x+r,b.y);c.lineTo(b.x-r,b.y);c.fill();
     }
    }
  }
  if(cam.y<9)for(const o of g.map.stalls){
    if(dist(m,o)>60)continue;
    const a=D.project(cam,o.x,2.36,o.z),b=D.project(cam,o.x-o.sign*5,.1,o.z);
    if(!a||!b||a.d<2||b.d<2||a.x<-100||a.x>w+100)continue;
    if(g.map.cast(cam.x,cam.y,cam.z,o.x-cam.x,2.36-cam.y,o.z-cam.z,1)<.52)continue;
    const r=Math.min(160,cam.focal*1.55/b.d),grad=c.createLinearGradient(a.x,a.y,b.x,b.y);
    grad.addColorStop(0,'#ffb5504a');grad.addColorStop(1,'#f9c96005');
    c.fillStyle=grad;c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x-r,b.y);c.lineTo(b.x+r,b.y);c.fill();
    const glow=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);glow.addColorStop(0,'#ffae4845');glow.addColorStop(1,'#ff803800');
    c.fillStyle=glow;c.fillRect(a.x-r,a.y-r,2*r,2*r);
  }
  c.globalAlpha=cam.y>120?.42:cam.dark;
  c.strokeStyle='#c6e4ff59';c.lineWidth=.84;c.beginPath();
  for(const [a,b,d] of particles){
   const x=((a+now*.16*d+4-cam.yaw*.14)%1)*w,y=((b+now*1.71*d)%1)*h;
   c.moveTo(x,y);c.lineTo(x-2*d,y-13*d);
  }
  c.stroke();c.restore();
 }
 if(m.air){
   c.save();c.textAlign='center';c.shadowColor='#07121f';c.shadowBlur=5;
   const foils=[];
   for(const [n,x,z] of g.map.places){
     const p=D.project(cam,x,22,z);
     if(!p||p.x<92||p.x>w-110||p.y<54||p.y>h-75||p.d>g.map.size*.95)continue;
     if(Math.abs(p.x-w/2)<w*.16&&Math.abs(p.y-h/2)<h*.244||foils.some(q=>Math.abs(q.x-p.x)<111&&Math.abs(q.y-p.y)<32))continue;
     foils.push(p);c.font='700 '+clamp(h*.033,12,21)+'px Space,sans-serif';c.fillStyle='#fff9e7';c.fillText(tr(n),p.x,p.y);
     line(c,p.x,p.y+5,p.x,p.y+19,'#fff8');arc(c,p.x,p.y+19,2,'#ffd373',true);
   }
   c.restore();
 }
 if(m.pin&&dist(m.pin,m)>4){
   const diff=angle(atan(m.pin.x-m.x,m.pin.z-m.z)-cam.yaw);
   const x=clamp(w*.5+diff*cam.focal,65,w-85),y=clamp(.16*h,47,104);
   c.save();c.shadowColor='#061a20';c.shadowBlur=3;c.fillStyle='#ffcf48';c.font='700 13px Space,sans-serif';c.textAlign='center';
   c.fillText('◆ '+Math.ceil(dist(m,m.pin))+' '+tr('m'),x,y);c.restore();
 }
}
function resize(w,h){
 const scale=Math.min(devicePixelRatio||1,1.5);
 for(const c of [sky,fx]){
  const k=c===fx?scale:Math.min(scale,850/w);
  c.canvas.width=Math.round(w*k);c.canvas.height=Math.round(h*k);c.setTransform(k,0,0,k,0,0);
 }
 lastMap=-1;skyStamp='';
}
function skybox(cam){
 const {w,h,oy,focal,pitch,yaw}=cam,hz=oy+Math.tan(pitch)*focal;
 const dark=cam.dark??Number(cam.night),stamp=cam.map+'-'+Math.round(dark*100)+'-'+Math.round(hz)+'/'+Math.round(yaw*focal*.5)+'/'+Math.round(focal);
 if(skyStamp===stamp)return;
 skyStamp=stamp;const c=sky;
 const grad=c.createLinearGradient(0,hz-focal*.86,0,hz+focal*.05);
 const nightColors=[0x020919,0x0a1e38,0x163957,0x25425a],sunset=[0x34417c,0xb96c77,0xf09b68,0xffc17d];
 [0,.41,.75,1].forEach((k,i)=>{
   const day=parseInt(D.maps[cam.map].sky[i].slice(1),16);
   const tone=dark<.5?D.mix(day,sunset[i],dark*2):D.mix(sunset[i],nightColors[i],dark*2-1);
   grad.addColorStop(k,'#'+tone.toString(16).padStart(6,'0'));
 });
 c.fillStyle=grad;c.fillRect(0,0,w,h);
 const sx=w*.5+angle(.53-yaw)*focal,sy=hz-focal*(.025+.365*Math.abs(1-2*dark));
 c.save();c.globalAlpha=Math.abs(1-2*dark);
 if(cam.night){
  const rng=D.rng(552);
  for(let i=0;i<185;i++)arc(c,w*.5+angle(rng()*TAU-yaw)*focal,hz-focal*rng(),rng()+.25,'#c8faffaa',true);
  const halo=c.createRadialGradient(sx,sy,0,sx,sy,focal*.35);
  halo.addColorStop(0,'#eaffff');halo.addColorStop(.16,'#8edbff59');halo.addColorStop(1,'#337fff00');
  c.fillStyle=halo;c.fillRect(0,0,w,h);arc(c,sx,sy,focal*.045,'#dcfeff',true);
 }else if(sx>-focal&&sx<w+focal){
  const halo=c.createRadialGradient(sx,sy,0,sx,sy,focal*.47);halo.addColorStop(0,'#fffacb');halo.addColorStop(.15,'#ffe09fbc');halo.addColorStop(1,'#ffd47800');
  c.fillStyle=halo;c.fillRect(0,0,w,h);arc(c,sx,sy,focal*.045,'#fff9d8',true);
 }
 c.restore();
 c.save();
 for(let i=0;i<29;i++){
  const x=w*.5+angle(i/29*TAU-yaw)*focal;
  const y=hz-(.05+.33*(1+sin(i*41)))*focal;
  const width=focal*(.49+.18*cos(i*9)),height=width*(.21+.083*sin(i*33));
  if(x<-width*.5||x>w+width*.5||y<-height||y>h+height)continue;
  c.globalAlpha=(.71-.57*dark)*(.8+.19*cos(i*23));
  c.drawImage(cloud(i%4),x-width*.5,y-height*.64,width,height);
 }
 c.restore();
}
function compass(g,w,h,yaw){
 const tiny=w<620,small=w<981||h<600;
 const c=fx,x=w/2,top=small?10:16,unit=tiny?Math.max(1.68,Math.min(2.15,(w/2-117)/30)):small?2.1:3.8;
 const deg=yaw*180/PI,limit=tiny?(w<374?20:28):49;
 const names=['N','NE','E','SE','S','SW','W','NW'];
 c.save();c.shadowColor='#062535';c.shadowBlur=3;c.shadowOffsetY=1;c.textAlign='center';
 c.font='700 '+(tiny?10:small?11:14)+'px Space,sans-serif';
 for(let i=Math.ceil((deg-limit)/5)*5;i<=deg+limit;i+=5){
   const px=x+(i-deg)*unit,num=(i+720)%360;
   if(num%15===0){c.fillStyle=num%45===0?'#fff9d3':'#fff';c.fillText(num%45===0?names[num/45]:num,px,top+(small?10:15));}
   line(c,px,top+(small?14:21),px,top+(small?14:21)+(num%15===0?6:3),'#fff',1.25);
 }
 c.beginPath();c.moveTo(x,top+(small?19:30));c.lineTo(x-5,top+(small?25:37));c.lineTo(x+5,top+(small?25:37));c.fillStyle='#ffbd32';c.fill();
 c.restore();
}
function sights(g,cam){
 const c=fx,{w,h,ox:x,oy:y}=cam;
 c.clearRect(0,0,w,h);weather(g,c,cam);
 if(g.map.geo&&!g.me.air){
  c.save();c.textAlign='center';c.textBaseline='middle';
  for(const o of g.map.signs){
   const plate=o.style==='plate',road=o.style==='road',max=plate?8:road?37:29;
   if(dist(o,cam)>max)continue;
   const p=D.project(cam,o.x,o.y,o.z);
   if(!p||p.d<1||p.x<0||p.x>w||p.y<0||p.y>h)continue;
   if(g.map.cast(cam.x,cam.y,cam.z,o.x-cam.x,o.y-cam.y,o.z-cam.z,1)<.95)continue;
   const size=clamp(cam.focal*(plate?.088:.33)/p.d,plate?6:9,plate?17:25);
   c.font='bold '+size+'px system-ui';const ww=Math.min(c.measureText(o.text).width+size,cam.focal*(plate?.7:3.95)/p.d);
   c.fillStyle=plate?'#ede8d5':road?'#125533':'#963b14';c.fillRect(p.x-ww/2,p.y-size*.78,ww,1.56*size);
   c.fillStyle=plate?'#0e191f':'#fff4d4';c.fillText(o.text,p.x,p.y,ww*.92);
  }
  if(g.cue&&g.cue.until>g.skyTime){
   const aim=g.cue.bearing-cam.yaw,foot=g.cue.type==='foot';
   c.translate(x,y);c.rotate(aim);c.strokeStyle=foot?'#ffc654':'#ff5333';c.lineWidth=6;
   c.beginPath();c.arc(0,0,h*.19,-PI/2-.23,-PI/2+.23);c.stroke();
   c.translate(0,-h*.19-16);c.rotate(-aim);c.font='bold 12px Space, sans-serif';c.fillStyle='#fff9dc';c.fillText(tr(foot?'Steps':'Shots'),0,0);
  }
  c.restore();
 }
 if(g.view.danger>0||g.me.alive&&g.red>0){
   const fade=c.createRadialGradient(x,y,.23*Math.min(w,h),x,y,.55*Math.max(w,h));
   fade.addColorStop(0,'#10263c00');fade.addColorStop(1,g.me.alive&&g.red?'rgba(255,48,31,'+Math.min(.79,g.red*3)+')':'#008aff99');
   c.fillStyle=fade;c.fillRect(0,0,w,h);
 }
 if(!cam.orbit&&!g.me.down&&(g.me.ride<0||g.me.wep>=0)&&!g.me.air&&g.state==='live'&&g.me.alive){
  const zoom=g.zoom>.45;
  if(!zoom&&g.wep===3)arc(c,x,y,Math.min(34,cam.focal*.074),'#fff9',false,1.7);
  if(zoom&&g.me.lens[g.wep]>1){
    const r=Math.min(w,h)*.39;
    c.beginPath();c.rect(0,0,w,h);c.arc(x,y,r,0,TAU,true);c.fillStyle='rgba(3,14,24,'+(.81*g.zoom)+')';c.fill('evenodd');
    arc(c,x,y,r,'#0b1620',false,8);arc(c,x,y,r-6,'#ffffff80',false,1.3);
    for(const s of [-1,1]){
     line(c,x+s*9,y,x+s*r,y,'#11212a',1.4);line(c,x,y+s*9,x,y+s*r,'#11212a',1.4);
     for(let i=1;i<5;i++){const d=s*r*i/5;line(c,x+d,y-4,x+d,y+4,'#11212a',1.6);line(c,x-4,y+d,x+4,y+d,'#11212a',1.6)}
    }
  }
  const col=g.findTarget(cam)?'#ff5334':zoom?'#ff5e3c':'#fff';
  c.save();c.translate(x,y);c.shadowColor='#111b28';c.shadowBlur=3;
  arc(c,0,0,zoom?2.6:2.1,col,true);
  for(let i=0;i<4;i++){
   c.rotate(PI/2);const r=6+g.kick*510+3*g.me.move;
   if(!zoom)line(c,0,r,0,r+7.5,col,2);
   if(g.pip||g.reward)line(c,5,5,14,14,g.reward?'#ff5033':'#fff3ab',2.8);
  }
  if(g.red){const a=angle(g.source-g.me.yaw)-PI*.5;arc(c,0,0,Math.min(w,h)*.18,'#ff3929',false,6,a-.39,a+.39)}
  const progress=g.healing?g.healing/D.aid[g.me.supply].time:g.reloading/g.gun.reload;
  if(progress)arc(c,0,0,24,'#ffcd4f',false,3,-PI/2,TAU*(1-progress)-PI/2);
  c.restore();
  for(const n of g.floating){
    if(n.owner!==g.index)continue;
    const p=D.project(cam,n.x,n.y,n.z);if(!p)continue;
    c.textAlign='center';c.font='700 '+(n.head?26:20)+'px Space,sans-serif';c.fillStyle=n.head?'#ffc548':'white';
    c.strokeStyle='#13212a';c.lineWidth=3;const yy=p.y-10-65*(.56-n.t);c.strokeText(n.n,p.x,yy);c.fillText(n.n,p.x,yy);
  }
 }
 if(g.squad&&g.me.air!==3){
  const c=fx;c.save();c.textAlign='center';c.font='700 12px Space,sans-serif';c.shadowColor='#092636';c.shadowBlur=3;
  for(const a of g.actors){
   if(a.air===3||a===g.view||a.team!==g.me.team||!a.alive)continue;
   const p=D.project(cam,a.x,a.y+2.24-.5*a.duck,a.z);
   if(!p||p.d<1.8||p.d>90||a.air&&g.view.air&&dist(a,g.view)<4)continue;
   arc(c,p.x,p.y,4.3,'#6af5ff',true);
   if(p.d<36){c.fillStyle='#caffff';c.fillText(a.name,p.x,p.y-9)}
  }
  c.restore();
 }
 if(!g.me.down&&g.me.ride<0&&!g.me.air&&g.state==='live'&&g.me.alive){
  c.save();c.textAlign='center';c.font='700 12px Space,sans-serif';
  for(const o of g.map.pickups){
   if(!o.live)continue;
   const d=dist(o,g.me);
   if(o.items){
     if(d>22||d<=3.65||g.zoom>.2)continue;
     const dx=o.x-g.me.x,dz=o.z-g.me.z;
     const factor=o.k==='cache'?1-.84/Math.max(Math.abs(dx),Math.abs(dz)):1;
     if(!g.map.clear(g.me,{x:g.me.x+dx*factor,z:g.me.z+dz*factor,y:0}))continue;
     const p=D.project(cam,o.x,o.h?o.h+.47:1.42,o.z);if(!p||p.d<1)continue;
     const tone=o.k==='pack'?'#76ff9d':o.k==='crate'?'#ff8e64':'#ffd270';
     if(Math.hypot(p.x-w/2,p.y-h/2)<26)continue;
     c.save();c.translate(p.x,p.y);
     c.shadowColor='#03121a';c.shadowBlur=3;c.lineJoin='round';
     line(c,-5,-4,0,0,tone,2.5);line(c,0,0,5,-4,tone,2.5);
     if(d<9){c.fillStyle=tone;c.fillText(D.boxName(g,o)+'  '+Math.ceil(d)+tr('m'),0,-9)}
     c.restore();continue;
   }
   if(d>6||!g.map.clear(g.me,{x:o.x,z:o.z,y:0})||g.zoom>.2)continue;
   const p=D.project(cam,o.x,1.26,o.z);if(!p||p.d<1)continue;
   const name=tr(o.k.startsWith('gun')?D.weapons[Number(o.k.slice(3))].name:{vest:'Armor',med:'Medkit',band:'Bandage',boost:'Energy',ammo:'Ammo'}[o.k]);
   const size=c.measureText(name).width+12;c.fillStyle='#071b2ab8';c.fillRect(p.x-size/2,p.y-14,size,19);c.fillStyle='#fff';c.fillText(name,p.x,p.y);
  }
  c.restore()
 }
 compass(g,w,h,cam.yaw);minimap(g,g.skyTime,cam.yaw);
}
function status(g,dt,yaw=g.view.yaw){
 const m=g.me,landing=!!m.air;
 const big=$('map').classList.contains('big');
 $('mapinfo').hidden=!big;
 const light=$('lightkey'),night=g.map.night;
 const key=[D.locale.lang,g.map.id,g.lighting,+night,g.lightRemaining].join('/');
 if(light.dataset.status!==key){
  light.dataset.status=key;
  const current=tr(night?'Night':'Day');
  light.dataset.light=night?'night':'day';
  light.querySelector('use').setAttribute('href',night?'#moonicon':'#sunicon');
  light.querySelector('span').textContent=g.lighting==='auto'?time(g.lightRemaining):current;
  light.setAttribute('aria-label',tr('Time of day')+' · '+(g.lighting==='auto'?tr('Auto')+' · ':'')+current);
  $('arena').setAttribute('aria-label',g.map.info.name+' · '+tr(night?'Rainy night':'Day'));
 }
 $('land').hidden=m.air===1;
 label('landlabel',tr(m.air===3?'Jump':'Open parachute'));
 $('markdrop').hidden=m.air!==3;
 const nearest=m.pin&&g.map.places.find(([,x,z])=>Math.hypot(x-m.pin.x,z-m.pin.z)<55);
 label('marked',tr(nearest?nearest[0]:m.pin?'Waypoint':'Mark landing'));
 label('mapkm',g.map.geo?g.map.geo.city+' · 2 km':g.map.km+' × '+g.map.km+' km');
 if(big)label('mapcar',tr('Cyan icons · Available cars'));
 if(big&&g.map.geo){const u=m.pin||m;label('gpsread',D.India.gps(g.map.geo,u.x,u.z).map(x=>x.toFixed(5)).join('°, ')+'°')}
 label('alt',tr(m.air===3?'In flight':m.air===2?'Free fall':'Gliding')+'   ·   '+Math.ceil(m.y)+' '+tr('m'));
 $('hands').hidden=m.wep!==-1;
 $('mag').hidden=$('scopebtn').hidden=$('reloadgun').hidden=m.wep<0;
 const car=g.map.rides[m.ride],near=car||D.Cars.nearby(g);
 $('ride').hidden=!!car||!near;$('dashboard').hidden=$('cockpit').hidden=!car;
 $('eye').hidden=g.view.air===3;
 $('hud').classList.toggle('riding',!!car);
 $('hud').classList.toggle('knocked',!!m.down);
 if(near)label('ride',tr(car?'Exit car':near.driver<0?'Drive':'Ride along')+(m.touch?'':'  [J]'));
 if(car){
  const driving=car.driver===m.i;
  $('pedals').hidden=!driving;$('mountedGun').hidden=m.wep<0;
  if(m.wep>=0)label('carAmmo',g.gun.name+' · '+(m.reloading?tr('Reloading'):m.loaded[m.wep]+' / '+m.reserve[m.wep]));
  label('speed',(car.speed<0?'R  ':'')+Math.round(Math.abs(car.speed)*3.6)+' km/h');
  label('gauges',tr('Fuel')+' '+Math.ceil(car.fuel)+'%   ·   '+tr('Car')+' '+Math.ceil(car.hp)+'%   ·   HP '+Math.ceil(m.hp));
  label('driveHelp',tr(!driving?'Passenger':m.touch?'Use pedals or stick':'WASD · Space to brake'));
 }
 $('revive').hidden=!!car||!!m.rescue||!g.allyInReach();
 label('mag',(m.lens[m.wep]||1)+'×');
 $('mag').setAttribute('aria-label',tr('Scope')+' '+m.lens[m.wep]+'×');
 $('stick').hidden=m.air===3||!!m.down||!!car&&car.driver!==m.i;
 $('bagfill').style.height=Math.min(100,D.load(m)/D.capacity(m)*100)+'%';
 $('landing').hidden=!landing;$('ground').hidden=landing||!!car||!m.alive;$('stick').toggleAttribute('inert',!m.alive||m.air===3);
 $('stick').style.visibility=m.alive?'visible':'hidden';
 $('watch').hidden=!!m.alive;if(!m.alive){
  label('watchName',tr('Spectating · {0}',g.view.name));
  $('prevView').hidden=$('nextView').hidden=g.spectators().length<2;
 }
 const sb=$('squadbar');sb.hidden=!g.squad;
 if(g.squad){
   const rows=g.actors.filter(a=>a!==m&&a.team===m.team).map(a=>'<div><em>'+ (a.i+1) +'</em>'+a.name+'<span>'+(a.down?tr('Knocked'):a.alive?Math.ceil(a.hp):tr('OUT'))+'</span><i style="width:'+Math.ceil(a.hp)+'%"></i></div>').join('');
   if(sb.dataset.state!==rows){sb.dataset.state=rows;sb.innerHTML=rows}
 }
 label('left',g.left);label('kills',m.frags);
 if(!landing){
  const hp=Math.ceil(m.hp),armor=Math.ceil(m.armor);
  label('hp',hp);label('vest',armor);label('meds',m.stock[0]);label('bands',m.stock[1]);label('boosts',m.boost>0?Math.ceil(m.boost)+tr('s'):m.stock[2]);
  $('boostbtn').classList.toggle('active',m.boost>0);
  ['heal','bandbtn','boostbtn'].forEach((id,i)=>$(id).classList.toggle('empty',!m.stock[i]&&!(i===2&&m.boost)));
  $('hpbar').style.width=hp+'%';$('hpbar').style.color=hp<30?'#ff553e':'#f9fcff';
  $('armorbar').style.width=armor/60*100+'%';
  $('crouch').classList.toggle('active',m.crouch);
  $('reloadgun').classList.toggle('active',!!m.reloading);
  $('scopebtn').classList.toggle('active',g.ads);
  $('task').hidden=!g.healing&&!g.reloading&&!m.down&&!m.rescue;
  if(!$('task').hidden)label('task',m.down?tr('Knocked')+' · '+Math.ceil(m.down)+'s':m.rescue?tr('Revive')+' · '+m.rescue.toFixed(1)+'s':g.healing?tr(D.aid[m.supply].name)+' '+g.healing.toFixed(1)+tr('s'):tr('Reloading'));
 }
 const ring=g.zone,goal=ring.next||ring,view=g.view,live=!!(g.started&&ring.round);
 const danger=view.alive&&dist(view,ring)>ring.r;
 const distance=Math.ceil(Math.max(0,dist(view,goal)-goal.r));
 const zone=$('zone');
 zone.classList.toggle('danger',danger);
 zone.classList.toggle('closing',g.closing||!!ring.final||g.until<=10);
 $('round').hidden=!live;
 if(live)label('round',ring.round+'/4');
 const text=live?time(g.until):landing?g.map.km+' × '+g.map.km+' km':tr(g.closing?'Move':'Zone')+' '+time(g.until);
 const s=zone.lastElementChild;if(s.textContent!==text)s.textContent=text;
 $('bearing').style.transform='rotate('+(atan(goal.x-view.x,goal.z-view.z)-yaw)+'rad)';
 $('zoneRange').hidden=!live||!distance;
 if(live&&distance)label('zoneRange',distance+' '+tr('m'));
 $('mapCircle').hidden=!live;
 if(big&&live)label('mapCircle',tr(ring.final?'Final circle':g.closing?'Zone closing':'Next zone')+' · '+ring.round+'/4 · '+time(g.until));
 noteTime-=dt;if(noteTime<=0)$('note').hidden=true;
 logs=logs.filter(l=>l.t>g.clock);label('feed',logs.map(l=>l.text.replace(/^The zone/,tr('The zone'))).join('\n'));
}
function message(e,g){
 if(['enemy','foot'].includes(e.type)&&Number.isFinite(e.bearing))g.cue={...e,until:g.skyTime+.81};
 if(e.type==='feed'){
  logs.unshift({text:e.text,t:g.clock+3.35});logs.length=Math.min(3,logs.length);
 }else if(e.type==='notice'||e.type==='frag'){
  const el=$('note');noteTime=e.type==='frag'?1.9:2.35;
  el.firstElementChild.textContent=e.type==='frag'?tr('Eliminated {0}',e.name):D.locale.notice(e.text);el.lastElementChild.textContent=D.locale.notice(e.detail);
  el.hidden=false;
 }
}
function localize(){lastMap=-1;noteTime=0;$('note').hidden=true}
D.overlay={localize,resize,skybox,sights,status,message,reset,time};
})(globalThis.Drop);
