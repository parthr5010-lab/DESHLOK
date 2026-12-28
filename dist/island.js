/* Copper Bay, in metres. North is positive Z. */
(function (D) {
'use strict';
const PI=Math.PI,TAU=2*PI, sin=Math.sin,cos=Math.cos, atan=Math.atan2;
const clamp=(x,l,r)=>Math.max(l,Math.min(r,x)),len=Math.hypot;
const angle=v=>Math.atan2(sin(v),cos(v));
function rng(seed) {return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
const dist=(a,b)=>len(a.x-b.x,a.z-b.z);
function boxRange(o,x,z){return len(Math.max(Math.abs(x-o.x)-o.w/2,0),Math.max(Math.abs(z-o.z)-o.d/2,0))}
const maps=[
 {name:'Copper Bay',hint:'Coastal village',sub:'Open roads and short flanks',color:'#ffb739',sky:['#2686c4','#54bbdd','#b5e4e5','#ffe3ad'],fog:0xfacF9c},
 {name:'Frost Ridge',hint:'Snow forest',sub:'Pine cover and long sight lines',color:'#87dcff',sky:['#38519c','#779ccf','#e5f8ff','#f2edff'],fog:0xc5e4ff},
 {name:'Red Mesa',hint:'Desert canyon',sub:'Tight alleys and stone cover',color:'#ff8b58',sky:['#4f5c91','#d37b5e','#ffab61','#ffdeb1'],fog:0xffb685}
];
class Island{
 constructor(id=0,squad=false){
   this.id=id;this.info=maps[id];
   this.blocks=[];this.buildings=[];this.props=[];this.pickups=[];
   const rand=rng(714+id*571), b=this.block.bind(this),deco=this.prop.bind(this);
   const house=(x,z,w,d,c,roof=0)=>{
     const h=3.55;
     this.buildings.push({x,z,w,d,c,roof,h});
     // Two openings allow players to cross the building and use it as cover.
     for(const side of [-1,1]){
      b('wall',x+side*(w-.32)/2,z,.32,d,h,c);
      for(const half of [-1,1]){
        const width=(w-2.3)/2;
        b('wall',x+half*(w-width)/2,z+side*(d-.29)/2,width,.29,h,c);
      }
     }
     deco('house',x,z,w,d,h,c,roof);
   };
   if(!id){
   house(-13,-43,10,9,0,1);house(-27,-40,9,8,1,0);house(21,-35,11,9,2,1);
   house(-39,-9,11,8,2,0);house(-50,-7,7.8,7.8,0,1);house(-41,9,10,10,1,1);
   house(39,-9,9,9,1,1);house(54,-7,10,10,2,0);house(52,7,8,8,0,1);
   house(-13,33,11,8,1,1);house(12,37,11,10,0,0);house(25,35,8,7,2,1);house(-24,51,8,7,2,1);
   house(-10,3,9,7,0,0);house(-9,16,8,8,2,1);
   }else{
    const clusters=id===1?[[-17,-48],[-32,-34],[23,-26],[14,-42],[-40,-9],[40,4],[-47,28],[-24,17],[19,22],[-15,46],[17,54],[42,34],[-13,-5]]:
      [[-12,-29],[12,-26],[-26,-28],[24,-28],[-13,-13],[13,-11],[-25,-10],[27,-10],[-41,11],[40,11],[-26,30],[-13,29],[12,33],[27,34],[-39,-26],[39,-30],[4,54]];
    for(const [x,z] of clusters)house(x,z,id===1?10:9,id===1?8:10,Math.floor(rand()*3),id===1?1:0);
   }
   b('lighthouse',-17,66,6,6,14,0);
   b('mast',10,10,5.4,5.4,4,0);
   b('mast',-55,29,4,4,3.6,1);
   const box=(x,z,w,d,h,c,kind='crate')=>{b(kind,x,z,w,d,h,c);};
   const bin=(x,z,dir=0,c=0)=>box(x,z,dir?7.6:3.2,dir?3.2:7.6,3.1,c,'container');
   for(const v of [[8.7,-49,0,0],[12.5,-47,0,1],[-18,-23,1,1],[29,-14,0,0],[17,-7,1,1],[-23,15,0,0],[-28,17,0,2],[23,13,0,0],[32,20,1,1],[23,55,1,0],[-42,37,1,1],[37,-44,1,2],[-42,-31,0,0],[-49,-34,0,1],[57,26,0,1],[51,24,0,0],[-48,-47,1,2],[12,-65,1,1]]) bin(...v);
   for(const [x,z,w,d]of [[-8,-52,7,.62],[3.9,-32,.68,7],[-9,-30,5,.64],[13,-25,6,.6],[-4,-9,7,.7],[6,-4,.64,6],[-18,-3,.7,7],[-34,3,5,.7],[6,21,8,.75],[-18,28,6,.65],[5,52,.65,8],[30,4,.7,6],[32,-25,7,.7],[-29,-30,.7,7],[-21,42,5,.6]]){
     box(x,z,w,d,1.32,0,'barrier');
   }
   for(const [x,z,h]of [[-4,-55,1.35],[-5.65,-55,2.6],[4,-43,1.38],[5.6,-43,1.38],[-5,-22,2.6],[7,-17,1.35],[9,-17,1.35],[-17,-14,1.35],[12,17,2.6],[6,6,1.35],[-15,9,1.35],[-19,10,2.6],[-24,24,1.35],[23,-18,2.6],[37,9,1.35],[-31,-43,1.35],[6,45,2.6],[-14,46,1.35],[26,49,1.35],[50,18,2.6],[-35,38,2.6],[-54,-27,2.6],[36,-49,1.35]]){
    box(x,z,1.58,1.58,h,0);
   }
   for(const [x,z] of [[-11,-60],[16,-57],[-33,-53],[33,-41],[4.9,-28],[-16,-33],[-21,4],[27,4],[-45,25],[42,42],[8,29],[5,60],[-32,55],[-44,-21],[-12,24],[50,-22],[-5,-38],[-39,19]]){
    b('palm',x,z,.62,.62,6.5+rand()*3,Math.floor(rand()*10));
   }
   if(id){
     // Preserve the new settlement first, then lay cover only in clear lanes.
     const obstacles=this.blocks.filter(o=>o.kind!=='wall');
     this.blocks=this.blocks.filter(o=>o.kind==='wall');this.props=this.props.filter(o=>o.kind==='house'||o.kind==='wall');
     const safe=(x,z,w,d)=>len(x,z)<82&&!this.blocks.concat(this.buildings).some(b=>Math.abs(x-b.x)<(w+b.w)/2+1.28&&Math.abs(z-b.z)<(d+b.d)/2+1.35);
     for(const [x,z,kind] of (id===1?[[0,28,'mast'],[-50,6,'mast'],[-12,68,'lighthouse']]:[[0,14,'mast'],[-46,32,'mast'],[37,47,'lighthouse']])){
       b(kind,x,z,5,5,kind==='mast'?4:14,0)
     }
     for(const item of obstacles){
       if(['lighthouse','mast','palm'].includes(item.kind))continue;
       const x=(id===1?-item.x:item.z),z=id===1?item.z+5:item.x;
       if(Math.abs(x)<2.3+item.w/2||!safe(x,z,item.w,item.d))continue;
       b(item.kind,x,z,item.w,item.d,item.h,item.c);
     }
     for(let i=0;i<(id===1?192:99);i++){
      const x=rand()*152-76,z=rand()*158-79;
      if(Math.abs(x)<4||Math.abs(z)<3||!safe(x,z,1.6,1.6))continue;
      if(id===1||i%3===0)b('palm',x,z,.76,.76,5+rand()*5.6,i);
      else b('rock',x,z,3,2.35,1.7+rand()*2.3,i);
     }
   }
   for(let i=0;i<(id?50:160);i++){
    const a=rand()*TAU,r=18+65*Math.sqrt(rand()),x=r*sin(a),z=r*cos(a);
    if(Math.abs(x)<6||Math.abs(z)<4||Math.abs(x+20)<3||!this.open(x,z,4.3))continue;
    if(i%3===0)b('palm',x,z,.65,.65,5.2+rand()*4.3,i);
    else{const w=1.5+rand()*3;b('rock',x,z,w,w*.8,1.1+rand()*1.95,i);}
   }
   for(let i=0;i<31;i++){
     const a=i/31*TAU+rand()*.055;
     const x=sin(a)*81,z=cos(a)*81;
     if(this.open(x,z,1.5))b('palm',x,z,.62,.62,6+rand()*4,i+30);
   }
   this.places=[['RELAY',7,6],['HARBOR',-49,-16],['LIGHTHOUSE',-17,63],['DEPOT',43,21],['OUTPOST',-17,-38]];
   if(id===1)this.places=[['RIDGE',1,25],['CAMP',-40,-9],['BEACON',-12,65],['CABINS',34,30],['MILL',-18,-43]];
   if(id===2)this.places=[['BAZAAR',16,-21],['CANYON',-43,9],['SPIRE',37,47],['RUINS',-15,29],['GATE',0,-55]];
   const add=(x,z,k)=>{const point=this.near(x,z,.84,false);this.pickups.push({...point,k,live:true})};
   add(0,-59,'vest');add(-2,-49,'ammo');add(2,-39,'med');add(0,4,'crate');add(-34,27,'crate');add(38,-33,'crate');
   add(1,-51,'band');add(-1,-44,'boost');add(1,-30,'gun3');add(-2,-22,'gun4');
   const loot=['med','vest','gun2','ammo','band','boost','gun3','gun4','gun5','gun1','gun0','band'];
   this.buildings.forEach((h,i)=>add(h.x,h.z,loot[(i+id*2)%loot.length]));
   for(let i=0;i<44;i++){
     const a=rand()*TAU,r=Math.sqrt(rand())*72,x=r*sin(a),z=r*cos(a);
     if(this.open(x,z,1)&&this.pickups.every(o=>len(o.x-x,o.z-z)>5))add(x,z,loot[i%loot.length]);
   }
   this.spawn=[[0,-68],[.9,-34],[-24,-55],[32,-55],[-40,-21],[47,-20],[-66,1],[67,0],[-22,8],[29,25],[5,16],[-51,41],[45,46],[-12,45],[12,65],[-4,74]].map(([x,z])=>({x,z}));
   // The first four slots are occupied by humans when a full party joins.
   if(squad)this.spawn=[[0,-68],[-5,-64],[5,-64],[2.4,-61],[-62,-8],[-54,-9],[-65,0],[-57,5],[61,-3],[50,-5],[59,4],[64,1],[1,68],[-6,67],[6,62],[0,59]].map(([x,z])=>({x,z}));
   else [this.spawn[1],this.spawn[11]]=[this.spawn[11],this.spawn[1]];
   this.spawn=this.spawn.map(p=>this.near(p.x,p.z,1.22));
   this.pickups=this.pickups.filter(p=>this.spawn.slice(0,4).every(q=>dist(p,q)>1.9));
 }
 near(x,z,margin,avoidHouse=true){
   for(let i=0;i<4000;i++){
     const a=2.399963*i,r=.41*Math.sqrt(i),u=x+r*cos(a),v=z+r*sin(a);
     if(len(u,v)>81||!this.open(u,v,margin))continue;
     if(avoidHouse&&this.buildings.some(h=>boxRange(h,u,v)<margin))continue;
     return {x:u,z:v}
   }
   return {x:0,z:-65}
 }
 block(kind,x,z,w,d,h,c){
   const box={kind,x,z,w,d,h,c,l:x-w/2,r:x+w/2,b:z-d/2,t:z+d/2};
   this.blocks.push(box);this.props.push(box);return box;
 }
 prop(kind,x,z,w,d,h,c,roof){this.props.push({kind,x,z,w,d,h,c,roof})}
 open(x,z,margin){return len(x,z)<84&&this.blocks.every(o=>boxRange(o,x,z)>margin)}
 // Earliest obstruction on a 3D segment, including its height.
 cast(x,y,z,dx,dy,dz,range){
  const ix=1/(Math.abs(dx)<.000001?.000001:dx),iz=1/(Math.abs(dz)<.000001?.000001:dz);
  let limit=range;
  for(const o of this.blocks){
   const ax=(o.l-x)*ix,bx=(o.r-x)*ix;
   let a=Math.max(0,Math.min(ax,bx)),end=Math.min(limit,Math.max(ax,bx));
   if(a>end)continue;
   const az=(o.b-z)*iz,bz=(o.t-z)*iz;
   a=Math.max(a,Math.min(az,bz));end=Math.min(end,Math.max(az,bz));
   if(a>end)continue;
   if(y+a*dy<=o.h)limit=a;
   else if(dy<0&&y+dy*end<o.h)limit=(o.h-y)/dy;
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
  for(const o of this.blocks){
   if(x<o.l-r||x>o.r+r||z<o.b-r||z>o.t+r||u.y>o.h+.01)continue;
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
  const d=len(x,z);
  if(d>84){x*=84/d;z*=84/d}
  const amt=len(u.x-x,u.z-z);u.x=x;u.z=z;u.stride+=amt*2.1;
  return amt;
 }
}
Object.assign(D,{Island,maps,PI,TAU,sin,cos,atan,clamp,len,angle,rng,dist,boxRange});
})(globalThis.Drop={});
