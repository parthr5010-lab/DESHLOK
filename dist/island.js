/* Copper Bay, in metres. North is positive Z. */
(function (D) {
'use strict';
const PI=Math.PI,TAU=2*PI, sin=Math.sin,cos=Math.cos, atan=Math.atan2;
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x)),len=Math.hypot;
const angle=v=>Math.atan2(sin(v),cos(v));
function rng(seed) {
 const next=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 next.state=()=>seed>>>0;
 return next;
}
const dist=(a,b)=>len(a.x-b.x,a.z-b.z);
function boxRange(o,x,z){
 if(o.half){
  const dx=x-o.x,dz=z-o.z;
  return len(Math.max(Math.abs(dx*o.ax+dz*o.az)-o.half,0),Math.max(Math.abs(dz*o.ax-dx*o.az)-.12,0));
 }
 return len(Math.max(Math.abs(x-o.x)-o.w/2,0),Math.max(Math.abs(z-o.z)-o.d/2,0))}
const blendRGB=(a,b,t)=>t<=0?a:t>=1?b:(((a>>16)*(1-t)+(b>>16)*t)<<16)|((((a>>8)&255)*(1-t)+((b>>8)&255)*t)<<8)|((a&255)*(1-t)+(b&255)*t);
const maps=[
 {name:'Copper Bay',hint:'Coastal village',sub:'Open roads and short flanks',color:'#ffb739',sky:['#285d91','#569bc8','#b5d6df','#f5e4c5'],fog:0xc7d4d5},
 {name:'Frost Ridge',hint:'Snow forest',sub:'Pine cover and long sight lines',color:'#87dcff',sky:['#38519c','#779ccf','#e5f8ff','#f2edff'],fog:0xc5e4ff},
 {name:'Red Mesa',hint:'Desert canyon',sub:'Tight alleys and stone cover',color:'#ff8b58',sky:['#4f5c91','#d37b5e','#ffab61','#ffdeb1'],fog:0xffb685}
];
class Island{
 constructor(id=0,squad=false,km=2,night=false,geo=null){
   this.id=id;this.info=maps[id];this.km=km===4?4:2;this.night=!!night;
   this.size=this.km*1000;this.edge=this.size/2;
   this.rides=[];this.blocks=[];this.buildings=[];this.props=[];this.pickups=[];this.cells=new Map();
   if(geo){D.India.makeMap(this,geo);return}
   const rand=rng(1274+id*541+this.km),b=this.block.bind(this);
   const names=[
    ['HARBOR','RELAY','OUTPOST','MILL','DEPOT','LIGHTHOUSE','GATE','CAMP','RUINS'],
    ['CABINS','RIDGE','MILL','BEACON','CAMP','RELAY','GATE','OUTPOST','DEPOT'],
    ['GATE','BAZAAR','CANYON','RUINS','SPIRE','CAMP','RELAY','MILL','OUTPOST']][id];
   const gap=this.size*.33;
   this.places=[];this.roads=[];this.stalls=[];this.lanterns=[];
   const house=(x,z,w,d,c,roof)=>{
    const h=3.55;this.buildings.push({x,z,w,d,c,roof,h});
    for(const s of [-1,1]){
     b('wall',x+s*(w-.32)/2,z,.32,d,h,c);
     const width=(w-2.6)/2;
     for(const q of [-1,1])b('wall',x+q*(w-width)/2,z+s*(d-.29)/2,width,.29,h,c);
    }
    this.prop('house',x,z,w,d,h,c,roof);
   };
   // Road grid with a crossroads at every named town, scaled in world metres.
   for(const i of [-1,0,1])for(const vert of [0,1])this.roads.push({v:vert,at:i*gap});
   const type=()=>Math.floor(rand()*3);
   for(const [i,j] of [[-1,-1],[0,0],[1,1],[0,-1],[-1,0],[-1,1],[1,-1],[0,1],[1,0]]){
    const x=i*gap,z=j*gap,n=this.places.length;
    this.places.push([names[n],x,z]);
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const pole=b('lamp',x+sx*6.35,z+sz*7.35,.26,.26,5.45,sx);
      this.lanterns.push(pole);
      for(let k=0;k<6;k++){
       const xx=x+sx*(18+17*(k%3)),zz=z+sz*(18+24*Math.floor(k/3));
       if((k+n+id)%5===0){
        for(const a of [-1,1])b('container',xx+a*3,zz,3.2,7.5,3.1,type());
       }else house(xx,zz,8+rand()*4,7+rand()*3,type(),id===1||rand()<.37?1:0);
       this.pickups.push({x:xx,z:zz,k:'case',live:true});
      }
      b('barrier',x+sx*33,z+sz*8.4,7,.8,1.24,0);
      b('crate',x+sx*12,z+sz*29,1.6,1.6,1.3,0);
      b('crate',x+sx*44,z+sz*31,1.6,1.6,2.6,0);
      for(let k=0;k<5;k++)b('palm',x+sx*(10+13*k),z+sz*56,.72,.72,6+rand()*4,k);
      for(let k=0;k<3;k++)this.pickups.push({x:x+sx*(13+k*14),z:z+sz*10,k:['band','boost','med','vest','ammo'][(k+n+Number(sx===1))%5],live:true});
    }
    for(const sx of [-1,1])for(const dz of [-41,-26,26,41]){
     const p={x:x+sx*8,z:z+dz,sign:sx,style:type()};this.stalls.push(p);
     b('stall',p.x,p.z,2.5,4,2.5,p.style);
    }
    b((n+id)%3?'mast':'lighthouse',x-65,z+23,6,6,12,n%2);
    this.pickups.push({x:x+2,z:z+1,k:'case',live:true},{x:x-10,z:z-10,k:'crate',live:true});
   }
   // Scattered shelters and cover outside the nine dense settlements.
   const free=(x,z,g)=>this.places.every(([,a,c])=>Math.abs(x-a)>72+g||Math.abs(z-c)>64+g)
    &&this.roads.every(o=>Math.abs((o.v?x:z)-o.at)>5+g);
   for(let i=0;i<this.km*this.km*50;i++){
    const x=(rand()-.5)*(this.size-40),z=(rand()-.5)*(this.size-40);
    if(!free(x,z,15)||!this.open(x,z,14)||!this.outside(x,z,14))continue;
    if(i%3)house(x,z,9,8,type(),id===2?0:1);else b('container',x-4,z,3.2,7.5,3.1,type());
    this.pickups.push({x,z:z-7,k:'case',live:true});
   }
   for(let i=0;i<this.km*this.km*(id===1?620:425);i++){
    const x=(rand()-.5)*(this.size-14),z=(rand()-.5)*(this.size-14);
    if(!free(x,z,4)||!this.open(x,z,5)||!this.outside(x,z,4))continue;
    if(rand()<(id===1?.85:id===0?.7:.32))b('palm',x,z,.72,.72,4.5+rand()*7,i);
    else b('rock',x,z,2.4+rand()*5,2.8+rand()*4,1.7+rand()*3.6,i);
   }
   this.spawn=Array.from({length:16},(_,i)=>({x:0,z:0}));
 }
 cell(x,z){return Math.floor(x/64)*8192+Math.floor(z/64)}
 index(o){
   for(let i=Math.floor(o.l/64);i<=Math.floor(o.r/64);i++)for(let j=Math.floor(o.b/64);j<=Math.floor(o.t/64);j++){
     const k=i*8192+j;if(!this.cells.has(k))this.cells.set(k,[]);this.cells.get(k).push(o);
   }
 }
 within(x,z,u,v){
   const fixed=this.fixedWithin(x,z,u,v);
   if(!this.rides.length)return fixed;
   let hits;
   const l=Math.min(x,u),r=Math.max(x,u),b=Math.min(z,v),t=Math.max(z,v);
   for(const c of this.rides)if(c.r>=l&&c.l<=r&&c.t>=b&&c.b<=t)(hits??=fixed.slice()).push(c);
   return hits||fixed;
 }
 fixedWithin(x,z,u,v){
   const a=Math.floor(Math.min(x,u)/64),b=Math.floor(Math.max(x,u)/64),c=Math.floor(Math.min(z,v)/64),d=Math.floor(Math.max(z,v)/64);
   if(a===b&&c===d)return this.cells.get(a*8192+c)||[];
   const result=[];
   for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const list=this.cells.get(i*8192+j);if(list)result.push(...list)}
   return result;
 }
 outside(x,z,margin){return !this.roofAt?.(x,z)&&!this.buildings.some(h=>Math.abs(x-h.x)<h.w/2+margin&&Math.abs(z-h.z)<h.d/2+margin)}
 near(x,z,margin,avoidHouse=true){
   x=clamp(x,2-this.edge,this.edge-2);z=clamp(z,2-this.edge,this.edge-2);
   if(this.geo&&this.wetAt(x,z)&&this.safe.length){
    // Redirect water drops to a mapped crossing or the nearest known dry road.
    const cand=this.safe.filter(p=>this.open(p.x,p.z,margin));
    for(const s of this.bridges){
     const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.l*s.l),0,1);
     const p={x:s.x+t*s.dx,z:s.z+t*s.dz};
     if(this.open(p.x,p.z,margin)&&this.outside(p.x,p.z,margin))cand.push(p)
    }
    if(cand.length)return {...cand.reduce((a,b)=>len(a.x-x,a.z-z)<len(b.x-x,b.z-z)?a:b)};
   }
   for(let i=0;i<4000;i++){
    const a=2.399963*i,r=.42*Math.sqrt(i),u=x+r*cos(a),v=z+r*sin(a);
    if(!this.open(u,v,margin)||this.wetAt?.(u,v)||avoidHouse&&!this.outside(u,v,margin))continue;
    return {x:u,z:v};
   }
   return this.safe?.length?{...this.safe[0]}:{x:0,z:0};
 }
 block(kind,x,z,w,d,h,c){
   const box={kind,x,z,w,d,h,c,l:x-w/2,r:x+w/2,b:z-d/2,t:z+d/2};
   this.index(box);this.blocks.push(box);this.props.push(box);return box;
 }
 prop(kind,x,z,w,d,h,c,roof){this.props.push({kind,x,z,w,d,h,c,roof})}
 open(x,z,margin,skip){return Math.max(Math.abs(x),Math.abs(z))<this.edge-margin&&this.within(x-margin,z-margin,x+margin,z+margin).every(o=>o===skip||o.base>2||boxRange(o,x,z)>margin)}
 // Earliest obstruction on a 3D segment, including its height.
 cast(x,y,z,dx,dy,dz,range,impact,skip){
  const ix=1/(Math.abs(dx)<.000001?.000001:dx),iz=1/(Math.abs(dz)<.000001?.000001:dz);
  let limit=range;
  for(const o of this.within(x,z,x+range*dx,z+range*dz)){
   if(o===skip)continue;
   const ax=(o.l-x)*ix,bx=(o.r-x)*ix;
   let a=Math.max(0,Math.min(ax,bx)),end=Math.min(limit,Math.max(ax,bx));
   if(a>end)continue;
   const az=(o.b-z)*iz,bz=(o.t-z)*iz;
   a=Math.max(a,Math.min(az,bz));end=Math.min(end,Math.max(az,bz));
   if(a>end)continue;
   if(o.half){
    const u=x-o.x,v=z-o.z,along=u*o.ax+v*o.az,across=v*o.ax-u*o.az;
    const du=dx*o.ax+dz*o.az,dv=dz*o.ax-dx*o.az;
    if(Math.abs(du)<1e-8){if(Math.abs(along)>o.half)continue}
    else{
     const lo=(-o.half-along)/du,hi=(o.half-along)/du;
     a=Math.max(a,Math.min(lo,hi));end=Math.min(end,Math.max(lo,hi));
    }
    if(Math.abs(dv)<1e-8){if(Math.abs(across)>.12)continue}
    else{
     const lo=(-.12-across)/dv,hi=(.12-across)/dv;
     a=Math.max(a,Math.min(lo,hi));end=Math.min(end,Math.max(lo,hi));
    }
    if(a>end)continue;
    if(o.base&&y+dy*a<o.base){
     if(dy<=0||y+dy*end<o.base)continue;
     a=(o.base-y)/dy;
    }
   }
   let at;
   if(y+a*dy<=o.h)at=a;
   else if(dy<0&&y+dy*end<o.h)at=(o.h-y)/dy;
   if(at!==undefined&&at<limit){limit=at;if(impact)impact.object=o}
  }
  return limit;
 }
 clear(a,b){
  const x=b.x-a.x,z=b.z-a.z;
  return this.cast(a.x,a.y+1.49-(a.duck||0)*.53,a.z,x,b.y-a.y-.18+(a.duck||0)*.53-(b.duck||0)*.45,z,1)>.998;
 }
 move(u,dx,dz){
  const r=.39;
  let x=u.x+dx,z=u.z+dz;
  for(const o of this.within(x-r,z-r,x+r,z+r)){
   if(x<o.l-r||x>o.r+r||z<o.b-r||z>o.t+r||u.y>o.h+.01)continue;
   if(o.half){
    if(o.base)continue;
    const u=x-o.x,v=z-o.z,A=u*o.ax+v*o.az,B=v*o.ax-u*o.az;
    let a=A-clamp(A,-o.half,o.half),b=B-clamp(B,-.12,.12);
    const d=len(a,b);
    if(d>=r)continue;
    if(d>.000001){a*=r/d-1;b*=r/d-1}
    else b=(B<0?-1:1)*(.12+r)-B;
    x+=a*o.ax-b*o.az;z+=a*o.az+b*o.ax;continue;
   }
   const sx=clamp(x,o.l,o.r),sz=clamp(z,o.b,o.t),xx=x-sx,zz=z-sz;
   const sq=xx*xx+zz*zz;
   if(sq>=r*r)continue;
   if(sq>.000001){
     const s=r/Math.sqrt(sq);x=sx+xx*s;z=sz+zz*s;
   }else{
     const m=Math.min(x-o.l,o.r-x,z-o.b,o.t-z);
     if(m===x-o.l)x=o.l-r;else if(m===o.r-x)x=o.r+r;else if(m===z-o.b)z=o.b-r;else z=o.t+r;
   }
  }
  x=clamp(x,r-this.edge,this.edge-r);z=clamp(z,r-this.edge,this.edge-r);
  const amt=len(u.x-x,u.z-z);u.x=x;u.z=z;u.stride+=amt*2.1;
  return amt;
 }
}
Object.assign(D,{Island,maps,blendRGB,PI,TAU,sin,cos,atan,clamp,len,angle,rng,dist,boxRange});
})(globalThis.Drop={});
