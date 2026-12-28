(function(D){
'use strict';
const {Mesh,tone,mix,rng,PI,TAU,sin,cos,len,dist,clamp}=D;
const plaster=[0xf1d49d,0x86c5c8,0xec9e62], metal=[0x3487a2,0xc86431,0x718460];
function sceneKey(map,cam){
 return cam.y>165?'air':(cam.y>42?'mid':'near')+':'+Math.round(cam.x/96)+':'+Math.round(cam.z/96);
}
function landscape(map,cam={x:0,y:12,z:0},gpu=false){
 const m=new Mesh(32000),r=rng(3478+map.id*73);
 const snow=map.id===1,sand=map.id===2;
 const paint=snow?[0x6097ac,0x93776c,0xa55742]:sand?[0xd7a26d,0xdb7d4d,0xe2b680]:plaster;
 const shadowTone=snow?0x94b5d1:sand?0x985941:0x887a53;
 const pick=arr=>arr[Math.floor(r()*arr.length)];
 const edge=map.edge,high=cam.y>165,mid=cam.y>42,night=map.night;
 const x0=Math.round(cam.x/96)*96,z0=Math.round(cam.z/96)*96;
 const reach=high?edge*3:mid?940:570;
 const near=(x,z,extra=0)=>high||(Math.abs(x-x0)<reach+extra&&Math.abs(z-z0)<reach+extra);
 m.night=night&&!gpu;
 m.oval(0,-3,0,edge*6,edge*6,sand?0xad6946:0x237597,32);
 function plot(x,z,w,d,y,col){
   m.quad([x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],col);
 }
 const size=map.size/48;
 for(let i=0;i<48;i++)for(let j=0;j<48;j++){
   const x=(i-23.5)*size,z=(j-23.5)*size;
   const shade=.47+sin(i*.66+j*.54)*.26+cos(j*.96-i)*.16+r()*.10;
   const col=mix(snow?0xc1ddee:sand?0xbb6635:0x548554,snow?0xf6fbff:sand?0xeab560:0xb9b458,shade);
   if(!near(x,z,size))continue;
   plot(x,z,size+.11,size+.11,-.08,col);
   if((i+j)%4!==0)m.oval(x,.002,z,size*.41,size*.37,tone(col,.93),6);
 }
 if(!high)plot(0,0,map.size,map.size,-.18,snow?0xcfe3f3:sand?0xe0a353:0x799655);
 for(let k=0;k<64;k++){
  const a=k*TAU/64,s=sin(a),c=cos(a),d=(edge+80)/Math.max(Math.abs(s),Math.abs(c))+r()*106;
  const h=30+r()*173;
  m.set(d*s,-3,d*c,a);
  m.taper(0,0,0,edge*.124,28,h,snow?0x6680a6:sand?0x9e4731:0x586661,7,.86);
  if(snow)m.taper(0,h*.71,0,edge*.035+23,7,h*.36,0xc0dcfa,7,.89);
 }
 m.set();
 for(const {at,v} of map.roads){
   for(let j=-edge+25;j<edge;j+=50){
    const x=v?at:j,z=v?j:at;
    if(!near(x,z,60))continue;
    const road=(d,w,l,h,col)=>plot(x+(v?d:0),z+(v?0:d),v?w:l,v?l:w,h,col);
    road(0,12,50,.008,0x928879);
    m.mat=1;road(0,10,50,v?.024:.018,night?0x303c4a:0x626261);m.mat=0;
    road(4.45,.126,50,.04,0xe4e1be);road(-4.45,.126,50,.04,0xe4e1be);
    if(night){
     m.mat=5;
     // Cat's eyes along the roads double as wayfinding lights on approach.
     for(const s of [-1,1])road(4.48*s,high?1.79:.19,high?3.6:.39,.068,s>0?0xffbc5c:0x75dffc);
     m.mat=0;
    }
    if(high)continue;
    for(let j=-22;j<25;j+=8)plot(x+(v?0:j),z+(v?j:0),v?.12:2.7,v?2.7:.12,.042,0xecd386);
   }
 }
 if(!mid){
  const rand=rng((x0*131+z0+1600)>>>0);
  for(let i=0;i<980;i++){
   const x=x0+rand()*210-105,z=z0+rand()*210-105;
   if(map.roads.some(p=>Math.abs((p.v?x:z)-p.at)<6)||!map.outside(x,z,.4))continue;
   m.oval(x,.009,z,1.2,.55,snow?0xb2cddd:sand?0xb96841:0x718f41,5);
   for(let j=0;j<3;j++){
    const a=x+rand()-.5,b=z+rand()-.5,h=.12+rand()*.42;
    m.tri([a-.07,0,b],[a+.07,0,b+.03],[a+.16,h,b+.2],snow?0x84acc1:sand?0xc98641:pick([0x647d39,0xaeb448,0xbec955]));
   }
  }
 }
 m.instances=[];
 const market=new Mesh(2000);
 market.night=night&&!gpu;
 function stand(b){
  const lamp=0xffc759;
  b.box(0,1,0,1.65,.9,3.8,0x815231);
  for(const s of [-1,1])for(const q of [-1,1])b.box(s,1.3,1.75*q,.1,2.6,.1,0x3e3841);
  for(let k=-3;k<=3;k++)b.box(0,2.68,k*.56,2.85,.27,.56,k%2?0xc14328:0xf2ce95);
  b.mat=10;b.box(-1.49,2.58,0,.05,.70,2.82,0xff9848);b.mat=0;
  b.box(-.83,1.22,0,.54,.12,4.05,0xb9844b);
  // A vendor, a customer and a canopy hung with bulbs.
  for(const [x,z,k] of [[-.05,.6,0x368198],[-2,-.83,0xa83f46]]){
   for(const a of [-1,1]){
    b.beam([x,.07,z+a*.15],[x,.93,z+a*.1],.145,0x182734);
    b.beam([x,1.4,z+a*.24],[x-.25,.97,z+a*.26],.107,0xa86e51);
   }
   b.taper(x,.83,z,.22,.25,.64,k,8);
   b.taper(x,1.46,z,.14,.185,.32,0xbe805c,9);
   b.taper(x,1.72,z,.20,.135,.16,0x24202b,9);
  }
  b.beam([-1.18,2.45,-1.75],[-1.18,2.45,1.75],.027,0x20232a);
  for(let j=-4;j<=4;j++){
   b.mat=j%2?5:6;b.taper(-1.19,2.24,j*.395,.069,.088,.124,j%2?lamp:0x80eeff,6);
  }
  b.mat=0;
 }
 stand(market);
 for(const o of map.stalls){
   if(!near(o.x,o.z))continue;
   if(high||len(o.x-x0,o.z-z0)>215){
    m.box(o.x,1.3,o.z,2.8,2.6,4,0xc47840);
    if(night){m.mat=5;plot(o.x,o.z,2.94,4.12,2.66,o.sign===1?0xfc8654:0x6ce6ff);m.mat=0}
    continue;
   }
   if(gpu)m.instances.push(o.x,0,o.z,o.sign);
   else{
     market.set(o.x,0,o.z,o.sign<0?PI:0);
     m.set(o.x,0,o.z,o.sign<0?PI:0);stand(m);
     if(night){
      m.mat=6;
      for(let k=0;k<21;k++)m.oval(-4-k*.10,.05,k*.139-1.43,2.25-.087*k,.03+.051*sin(k)**2,k%3?0x74563f:0x296481,6);
      m.mat=0;
     }
     m.set();
   }
   m.set(o.x,0,o.z);m.beam([0,2,0],[-o.sign*8,4.2,0],.035,0x242331);
   for(let f=1;f<=8;f++){m.mat=f%3?5:6;m.taper(-o.sign*f,1.88+f*.275,0,.09,.061,.17,f%3?0xffc863:0x55dafa,6)}
   m.mat=0;m.set();
 }
 m.instanceMesh=market;
 function shadow(w,d,h,col=shadowTone){
   const x=w*.5,z=d*.5;
   m.quad([-x,.032,z],[x,.032,z],[x-h*.85,.032,z-h*.46],[-x-h*.85,.032,z-h*.46],col);
   m.quad([-x,.033,z],[-x,.033,-z],[-x-h*.85,.033,-z-h*.46],[-x-h*.85,.033,z-h*.46],col);
 }
 for(const o of map.props){
  const {x,z,w,d,h,kind,c}=o;if(!near(x,z)||kind==='stall')continue;
   const far=high||len(x-x0,z-z0)>(mid?123:175);
   m.set(x,0,z);m.mat=0;
   if(kind==='lamp'){
    if(far){
      if(night){m.mat=5;m.oval(0,5.5,0,high?2.34:.68,high?2.34:.68,c===1?0xffb77c:0x56efff,6);m.mat=0}
      continue;
    }
    m.taper(0,0,0,.23,.17,.82,0x364351,9);
    m.taper(0,.8,0,.128,.082,4.82,0x576579,8);
    m.beam([0,4.54,0],[-1.1*c,5.48,0],.071,0x364352);
    m.beam([0,5.56,0],[-1.87*c,5.56,0],.123,0x38465a);
    m.box(-1.73*c,5.46,0,1.18,.21,.52,0x2a3b46);
    m.mat=night?5:0;
    m.box(-1.73*c,5.34,0,.96,.08,.46,c===1?0xffc685:0x93ebff);
    for(let j=0;j<3;j++)m.taper(0,1.2+.145*j,0,.14,.14,.065,j===1?0x638899:0xffb055,8);
    if(night){
     m.box(-c*.26,3.44,.01,.53,1.31,.18,c===1?0xfa4757:0x12e3e9);
     m.mat=0;m.box(-c*.26,3.44,.01,.47,1.22,.2,0x172631);
     m.mat=5;
     for(const s of [-1,1])for(let j=0;j<3;j++){
      const y=3.08+.29*j;
      for(const k of [-1,1])m.beam([-c*.26,y+.14,s*.122],[-c*.26+k*.16,y,s*.12],.044,c===1?0xff7165:0x9cffff);
     }
    }
    m.mat=0;continue;
   }
   if(far){
    if(kind==='wall'||kind==='crate'||kind==='barrier')continue;
    if(kind==='palm'||kind==='rock'){
      const col=kind==='rock'?(snow?0xa4b4c4:0x966541):snow?0x325751:sand?0x747937:0x35613b;
      const radius=kind==='rock'?w*.6:2.6;
      m.tri([-radius,0,0],[radius,0,0],[0,h,0],col);m.tri([0,0,-radius],[0,0,radius],[0,h,0],tone(col,1.16));
      if(high)m.oval(0,h*.4,0,radius,radius,col,4);continue;
    }
    m.box(0,h/2,0,w,h,d,kind==='container'?metal[c]:paint[c%3]);
    if(kind==='house'){m.box(0,h+.38,0,w+.42,.85,d+.42,snow?0xdbedff:sand?0xc27038:0xb55b3a)}
    if(!high&&kind==='mast')m.box(0,12,0,1.5,16,1.5,0xb64a36);
    continue;
   }
   if(kind==='palm'&&snow){
    m.oval(-h*.28,.036,-h*.19,h*.38,.88,shadowTone,6);
    m.taper(0,0,0,.39,.26,h*.8,0x695449,6);
    for(let j=0;j<3;j++){
      const y=h*(.225+j*.22),r=h*(.28-.048*j);
      m.taper(0,y,0,r,.08,h*.39,0x256061,7,1,c);
      m.taper(0,y+.48,0,r*.89,.04,h*.35,0xe6f7ff,7,1,c);
    }
    continue;
   }
   if(kind==='palm'&&sand){
    const height=h*.55;
    m.oval(-height*.36,.035,0,height*.52,.53,shadowTone,6);
    m.taper(0,0,0,.41,.33,height,0x4a7952,6);
    for(const side of [-1,1]){
     const y=height*(.48+.14*side);
     m.box(.53*side,y,0,1.13,.38,.39,0x4e895a);
     m.taper(side*1.07,y-.16,0,.23,.2,.37*height,0x5a945e,6);
    }
    continue;
   }
  if(kind==='palm'){
    const u=r()*.45-.17;
    m.oval(-h*.39,.036,-h*.21,h*.43,.48,0xa38e51,6);
    m.oval(-h*.8,.037,-h*.44,1.36,.86,0x9a874d,7);
    m.beam([0,-.06,0],[u,h*.51,0],.46,0x905831);
    m.beam([u,h*.5,0],[u*2,h,.03],.32,0xa16b3a);
    for(let i=1;i<=4;i++)m.taper(i*u*.4,h*i/5,0,.34-i*.029,.27-i*.02,.18,0x6c442c,5);
    for(let j=0;j<10;j++){
     const a=j*TAU/10+c,u0=sin(a),v0=cos(a),s=2.1+r()*1.65;
     const y=h+.4+r()*.85,end=h-.62+r()*1.35;
     const p=[u*2,h,0],l=[u*2+s*u0*.47-.56*v0,y-.34,s*v0*.47+.56*u0],rt=[u*2+s*u0*.47+.56*v0,y-.34,s*v0*.47-.56*u0];
     const tip=[u*2+u0*s,end,v0*s],mid=[u*2+u0*s*.47,y,v0*s*.47],v=pick([0x547e38,0x5f903e,0x396b37,0x7d9c3c,0x408348]);
     m.tri(p,mid,l,v);m.tri(p,mid,rt,tone(v,.77));m.tri(l,mid,tip,tone(v,1.24));m.tri(rt,mid,tip,v);
    }
    continue;
  }
  if(kind==='house'){
    const tint=paint[c];shadow(w,d,h);
    m.box(0,3.59,0,w+.42,.24,d+.42,0xe3d1b3);
    for(const s of [-1,1]){
      m.box(0,2.99,s*(d*.5-.15),w,1.12,.3,tint);
      m.box(0,2.48,s*(d*.5+.1),2.86,.2,.7,0x6e5138);
      m.box(0,3.35,s*(d*.5+.07),w+.2,.13,.18,0x885d45);
      for(const q of [-1,1]){
        m.box(q*1.19,1.19,s*(d*.5+.015),.12,2.36,.14,0xe9c98d);
        m.box(q*(w/4+.57),.33,s*(d*.5+.015),(w-2.33)/2,.59,.08,0x776352);
        const xn=q*(w*.314);
        m.mat=night?5:0;m.box(xn,1.86,s*(d*.5+.04),1.29,1.23,.085,night?0xffb34a:0x293d42);m.mat=0;
        m.box(xn,1.83,s*(d*.5+.11),.097,1.22,.08,0x9c6b42);
        m.box(xn,1.19,s*(d*.5+.1),1.43,.14,.22,0xe8c697);
        m.mat=night&&s===q?5:0;
        m.box(w*.504*s,1.93,d*.226*q,.13,1.1,1.38,m.mat?(c?0x62c5e8:0xffb353):0x274a54);
        m.mat=0;
        m.box(w*.511*s,1.93,d*.226*q,.145,1.15,.08,0x55393a);
        m.box(w*.515*s,1.34,d*.226*q,.16,.15,1.62,0xe3c5a0);
      }
    }
    m.oval(0,.028,0,w*.47,d*.44,(snow?0x8fa1b7:sand?0xac7554:0x9f875f),8);
    if(o.roof){
      const a=w/2+.46,b=d/2+.44;
      for(const s of [-1,1]){
        m.quad([-a,3.69,b*s],[a,3.69,b*s],[a-.85,5.17,0],[-a+.85,5.17,0],s===1?(snow?0xb9ccdf:sand?0xce6341:0xcf5c35):(snow?0xf4fcff:sand?0xe9955f:0xe17b42));
        m.tri([s*a,3.7,-b],[s*a,3.7,b],[s*(a-.85),5.17,0],s===1?0xd6743f:0xb04f30);
        for(let j=1;j<=3;j++)m.box(0,3.71+j*.37,b*s*(1-j/4),w+.9-j*.414,.1,.12,(snow?0xd3e8f8:sand?0xb45c39:0xbc5432));
      }
      m.box(0,5.19,0,w-.71,.2,.23,0xa95436);
    }else{
     for(const s of [-1,1])m.box(0,3.92,s*d*.5,w+.22,.45,.25,0xe2c69a);
     m.box(w*.24,4.17,1,1.66,1.17,1.27,0x708887);
     m.box(w*.24,4.17,.347,1.37,.68,.06,0x3c535a);
     m.box(-w*.27,4.95,-1,.092,2.8,.1,0x4a5561);
    }
    continue;
  }
  if(kind==='wall'){m.mat=2;m.box(0,h*.5,0,w,h,d,paint[c]);continue}
  if(kind==='rock'){
    m.oval(-.48,.037,-.29,w*.65,d*.65,0x998251,8);
    m.taper(0,-.05,0,w*.58,w*.37,h*.82,pick([0xaf7558,0x98634b,0xba8661]),6,d/w,c);
    m.taper(0,h*.81,0,w*.37,w*.26,h*.18,(snow?0xf4faff:sand?0xe68e50:0xc28e66),6,d/w,c);continue;
  }
  shadow(w,d,h);
  if(kind==='container'){
   const a=Math.max(w,d),b=Math.min(w,d),col=metal[c];
   m.set(x,0,z,w<d?PI/2:0);m.box(0,h*.5,0,a,h,b,col);
   for(const s of [-1,1]){
    for(let j=-3.5;j<=3.51;j+=.59)m.box(j,h*.51,s*(b*.5+.028),.135,h-.32,.08,tone(col,1.15));
    for(const y of [.16,h-.16])m.box(0,y,s*(b*.5+.069),a+.06,.22,.15,tone(col,.76));
    for(const j of [-1.09,-.27,.27,1.09])m.box((a*.5+.05)*s,h*.5,j,.08,h-.27,.075,0x475a5b);
    m.box(-2.65,2.23,s*(b*.5+.092),1.31,.4,.04,0xe9d3a3);
   }
   continue;
  }
  if(kind==='barrier'){
   m.box(0,h*.5,0,w,h,d,0x8f8c79);m.box(0,h-.1,0,w+.08,.235,d+.08,0xc2bca7);
   for(let j=-2;j<=2;j++){
    const px=w>d?j:0,pz=w<d?j:0;
    m.box(px,h*.54,pz,w>d?.53:w+.035,.23,w<d?.53:d+.035,0xe7a648);
   }
   continue;
  }
  if(kind==='mast'){
    m.box(0,h*.5,0,w,h,d,0xb29376);m.box(0,h+.1,0,w+.5,.32,d+.5,0x4a535a);
    m.box(0,h*.55,-d*.5-.045,2.2,h*.67,.09,0x32404a);
    const height=c?14:22;
    for(let j=0;j<7;j++){
     const col=j%2?0xfef4d2:0xe04a32;
     const y=h+j*height/7,ny=h+(j+1)*height/7,k=1.84-j*.225,n=k-.225;
     for(let i=0;i<4;i++){
      const a=i*PI/2+PI/4,l=a+PI/2;
      const b=[cos(a)*k,y,sin(a)*k],v=[cos(l)*k,y,sin(l)*k],u=[cos(a)*n,ny,sin(a)*n];
      m.beam(b,u,.2,col);m.beam(v,u,.117,col);m.beam(b,v,.14,col);
     }
    }
    m.taper(0,h+height,0,.28,.19,1.35,0xb33125,6);m.box(0,h+height+1.45,0,.36,.32,.36,0xffb31e);
    m.taper(1.24,h+height*.61,0,.69,.68,1.82,0xf2e3bf,8);
    continue;
  }
  if(kind==='lighthouse'){
   for(let i=0;i<4;i++)m.taper(0,i*3.5,0,3.68-i*.4,3.28-i*.4,3.5,i%2?0xb6432f:0xf7ead2,12);
   m.taper(0,14,0,3,3,.5,0x2e4656,12);m.mat=5;m.taper(0,14.5,0,1.87,1.87,2.9,0xffbe57,10);m.mat=0;
   m.taper(0,17.4,0,2.41,.18,1.7,0x9f4633,10);continue;
  }
  if(kind==='crate'){
   for(let j=0;j<(h>2?2:1);j++){
    const y=j*1.3;
    m.box(0,y+.65,0,w,1.29,d,0xae7439);
    for(const s of [-1,1]){
      m.box(0,y+1.23*s*.45+.65,0,w+.07,.18,d+.07,0xd19a59);
      m.box(s*.53,y+.66,0,.12,1.39,d+.056,0x6f563b);
      m.beam([-.56,y+.16,.825*s],[.56,y+1.13,.825*s],.125,0xd29b58);
    }
   }
  }
 }
 m.mat=0;m.set();return m;
}
Object.assign(D,{landscape,sceneKey});
})(globalThis.Drop);
