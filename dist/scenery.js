(function(D){
'use strict';
const {Mesh,tone,mix,rng,PI,TAU,sin,cos,len,dist,clamp}=D;
const plaster=[0xf1d49d,0x86c5c8,0xec9e62], metal=[0x3487a2,0xc86431,0x718460];
function landscape(map){
 const m=new Mesh(42000),r=rng(3478+map.id*73);
 const snow=map.id===1,sand=map.id===2;
 const paint=snow?[0x6097ac,0x93776c,0xa55742]:sand?[0xd7a26d,0xdb7d4d,0xe2b680]:plaster;
 const shadowTone=snow?0x94b5d1:sand?0x985941:0x887a53;
 const pick=arr=>arr[Math.floor(r()*arr.length)];
 m.oval(0,-1.4,0,412,412,(snow?0x568dad:sand?0xaf643b:0x1e9fb7),64);
 const edge=[],inner=[];
 for(let i=0;i<=64;i++){
   const a=i*TAU/64,rad=90+sin(a*6)*2+sin(a*11)*1.1;
   edge.push([rad*cos(a),0,rad*sin(a)]);
   inner.push([cos(a)*(rad-6),0,sin(a)*(rad-6)]);
 }
 for(let i=0;i<64;i++){
   const a=edge[i],b=edge[i+1],v=(p,y,t)=>[p[0]*t,y,p[2]*t];
   m.quad(a,b,v(b,-1.6,1.04),v(a,-1.6,1.04),(snow?0xbbcedb:sand?0xc96f46:0xe4b776));
   m.quad(v(a,-1.33,1.04),v(b,-1.33,1.04),v(b,-1.33,1.06),v(a,-1.33,1.06),(snow?0xb9ecfd:sand?0xefa365:0x9ff6de));
   m.quad(a,b,inner[i+1],inner[i],(snow?0xcddfe9:sand?0xd88955:0xeecb8d));
 }
 const grid=[];
 for(let i=0;i<=16;i++){
   grid[i]=[];
   for(let j=0;j<=16;j++){
    const x=(i-8)/8,z=(j-8)/8;
    grid[i][j]=[(x*Math.sqrt(1-z*z*.5))*86.4+(r()-.5)*1.65,-.012,(z*Math.sqrt(1-x*x*.5))*86.4+(r()-.5)*1.65];
   }
 }
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
   const a=grid[i][j],b=grid[i+1][j],c=grid[i+1][j+1],d=grid[i][j+1];
   const col=mix((snow?0xf7faff:sand?0xe5a25b:0xbdba64),(snow?0xcee5f1:sand?0xc77b49:0xd4b471),.5+.5*cos(i*.76+j*1.31));
   m.tri(a,b,c,tone(col,.965+r()*.075));m.tri(c,d,a,tone(col,.96+r()*.095));
 }
 // Sandy roads and the markings that lead to the harbour.
 for(let i=-80;i<80;i+=8){
  m.quad([-3.6,.004,i],[-3.6,.004,i+8],[3.6,.004,i+8],[3.6,.004,i],(snow?0xadc6da:sand?0xf1c186:0xddb575));
  for(const s of [-1.68,1.68])m.quad([s-.34,.012,i],[s-.34,.012,i+8],[s+.34,.012,i+8],[s+.34,.012,i],(snow?0xb8d1e5:sand?0xe6b073:0xd4a969));
  m.quad([i,.018,-2.28],[i+8,.018,-2.28],[i+8,.018,2.28],[i,.018,2.28],(snow?0xbbd0df:sand?0xe6b17b:0xe4bb7b));
 }
 for(let j=0;j<34;j++){
   const a=TAU*j/34,rad=134+38*r(),h=15+r()*38;
   m.set(rad*sin(a),-2,rad*cos(a),a);
   const mixCol=pick(snow?[0x516d98,0x7194b0,0x657fa0]:sand?[0x983c2f,0xb64c2a,0x983522]:[0x975c49,0x915844,0x71717a,0xa06046]);
   m.taper(0,0,0,26+13*r(),7+r()*13,h,mixCol,6,.75,.2);
   m.taper(0,h,0,9+8*r(),4+r()*4,2+6*r(),snow?0xf8faff:sand?0xd97748:0x8c924d,6,.75);
 }
 m.set();
 for(let i=0;i<145;i++){
  const a=r()*TAU,d=98+r()*45,x=d*sin(a),z=d*cos(a);
  m.oval(x,-1.35,z,.55+r()*3,.24,r()>.5?(snow?0xcfefff:sand?0xd48947:0x61d3c8):(snow?0xbedcff:sand?0xb15734:0x208fa4),5);
 }
 for(let i=0;i<600;i++){
   const x=r()*162-81,z=r()*162-81;
   if(len(x,z)>82)continue;
   if(i%3===0||Math.abs(x)<4||Math.abs(z)<3){
    const w=r()*.38+.05;
    m.tri([x,.024,z],[x+w,.024,z+w*.2],[x-w*.3,.024,z+w*.75],r()>.4?(snow?0xaac9dc:sand?0x914931:0xb18b5c):(snow?0xffffff:sand?0xffcb79:0xf1cc8a));
    continue;
   }
   const size=r()*.7+.2;
   m.oval(x,.008,z,size*1.8,size*.81,snow?0xb5cddd:sand?0xc97446:pick([0xb1ae56,0xb6af54,0xaea854,0xb4a454]),5);
   for(let j=0;j<6;j++){
    const px=x+r()-.5,pz=z+r()-.5,v=.09+size*r()*.57;
    m.tri([px-.07,.015,pz],[px+.07,.015,pz+.03],[px+(r()-.5)*.65,v,pz+r()*.4],snow?0x88a9b4:sand?0xd79a53:pick([0x838c37,0x8f9637,0xe9c05e,0xc6be52]));
   }
 }
 function shadow(w,d,h,col=shadowTone){
   const x=w*.5,z=d*.5;
   m.quad([-x,.032,z],[x,.032,z],[x-h*.85,.032,z-h*.46],[-x-h*.85,.032,z-h*.46],col);
   m.quad([-x,.033,z],[-x,.033,-z],[-x-h*.85,.033,-z-h*.46],[-x-h*.85,.033,z-h*.46],col);
 }
 for(const o of map.props){
  const {x,z,w,d,h,kind,c}=o;m.set(x,0,z);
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
        m.box(xn,1.86,s*(d*.5+.04),1.29,1.23,.085,0x293d42);
        m.box(xn,1.83,s*(d*.5+.11),.097,1.22,.08,0x9c6b42);
        m.box(xn,1.19,s*(d*.5+.1),1.43,.14,.22,0xe8c697);
        m.box(w*.504*s,1.93,d*.226*q,.13,1.1,1.38,0x274a54);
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
  if(kind==='wall'){m.box(0,h*.5,0,w,h,d,paint[c]);continue}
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
   m.taper(0,14,0,3,3,.5,0x2e4656,12);m.taper(0,14.5,0,1.87,1.87,2.9,0xffbe57,10);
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
 m.set();return m;
}
D.landscape=landscape;
})(globalThis.Drop);
