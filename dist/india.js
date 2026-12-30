(function(D){
'use strict';
const {sin,cos,len,clamp}=D, rows=globalThis.Battlefields,table=new Map(rows.map(r=>[r.id,r]));
const loaded=new Map(),pending=new Map();
const teamName=n=>n===4?'Squad':n===2?'Duo':'Solo';
const tile=id=>table.get(id);
function ensure(id){
 if(!tile(id))return Promise.reject(Error('Unknown sector'));
 if(loaded.has(id)){
  const data=loaded.get(id);loaded.delete(id);loaded.set(id,data);
  return Promise.resolve(data);
 }
 if(pending.has(id))return pending.get(id);
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),18500);
 const promise=fetch('maps/'+id+'.json?v='+tile(id).stamp,{signal:abort.signal}).then(res=>{
  if(!res.ok)throw Error('Unavailable sector');return res.json()
 }).then(g=>{
  if(g.id!==id||g.roads.length!==tile(id).roads||g.b.length!==tile(id).buildings)throw Error('Sector mismatch');
  loaded.set(id,g);if(loaded.size>4)loaded.delete(loaded.keys().next().value);
  return g;
 }).finally(()=>{clearTimeout(timer);pending.delete(id)});
 pending.set(id,promise);return promise;
}
function gps(g,x,z){return [g.lat+z/110950,g.lon+x/(111320*cos(g.lat*Math.PI/180))]}
const palettes={river:[0xb89c75,0x598784],metro:[0xa39380,0x607d88],coast:[0xb9ac84,0x638991],hill:[0x8b9061,0x5e8789],green:[0xa2a071,0x486f76],dry:[0xc2a376,0x5f8581]};
function path(ctx,p){
 ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx[i?'lineTo':'moveTo'](p[i],p[i+1])
}
function draw(ctx,g,size=512){
 ctx.save();ctx.scale(size/2000,-size/2000);ctx.translate(1000,-1000);
 ctx.fillStyle=g.eco==='dry'?'#6e5d47':'#344746';ctx.fillRect(-1000,-1000,2000,2000);
 for(const [arr,c]of [[g.green,'#477958'],[g.sea,'#126587'],[g.water,'#14779a']]){
  ctx.fillStyle=c;for(const a of arr){path(ctx,a);ctx.fill()}
 }
 ctx.fillStyle='#84928b';for(const [,a]of g.b){path(ctx,a);ctx.fill()}
 ctx.lineJoin='round';ctx.lineCap='round';
 for(const [w,br,name,a] of g.roads){ctx.lineWidth=Math.max(w,2.4);ctx.strokeStyle=br?'#ffbe59':w>8?'#f5deaf':w<4?'#75867c':'#bdc3ae';path(ctx,a);ctx.stroke()}
 ctx.strokeStyle='#eb985f';ctx.lineWidth=3;ctx.setLineDash([9,7]);for(const a of g.rails){path(ctx,a);ctx.stroke()}
 ctx.restore();
}
function inside(p,x,z){
 let hit=false;
 for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)
 if((p[i+1]>z)!==(p[j+1]>z)&&x<(p[j]-p[i])*(z-p[i+1])/(p[j+1]-p[i+1])+p[i])hit=!hit;
 return hit;
}
function onLine(x,z,s,r){
 const t=clamp(((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.l*s.l),0,1);
 return len(x-s.x-s.dx*t,z-s.z-s.dz*t)<r;
}
function coords(a,fn){for(let i=2;i<a.length;i+=2)fn(a[i-2],a[i-1],a[i],a[i+1])}
function makeMap(map,g){
 if(!g)throw Error('Load a battle sector before spawning');
 const seed=(Math.abs(g.lat*1e6+g.lon*1e6)|0),rand=D.rng(seed);
 Object.assign(map,{geo:g,info:{...D.maps[map.id],name:g.city+' · '+g.poi},places:[[g.poi,0,0]],roads:[],lanterns:[],stalls:[],spawn:[],streets:[],homes:[],trees:[],signs:[],vehicles:[],bridges:[],lakes:g.water.concat(g.sea)});
 const points=new Map(),samples=[];
 for(const [w,bridge,name,p]of g.roads){
  coords(p,(x,z,u,v)=>{
   const dx=u-x,dz=v-z,l=len(dx,dz);if(l<.5)return;
   const atal=name==='Atal Pedestrian Bridge';
   const seg={x,z,dx,dz,l,w:atal?12:w,bridge,name,atal,angle:Math.atan2(dx,dz),cx:x+dx*.5,cz:z+dz*.5};
   map.streets.push(seg);if(bridge)map.bridges.push(seg);
   if(name&&(!points.has(name)||l>points.get(name).l))points.set(name,seg);
   if(l>11&&(w>3||atal))samples.push(seg);
  })
 }
 map.wetAt=(x,z)=>map.lakes.some(a=>inside(a,x,z))&&!map.bridges.some(s=>onLine(x,z,s,s.w*.5+.35));
 if(g.id==='ahmedabad-atal-bridge')map.places=[['Atal Bridge',10,-8],['Sardar Bridge',-95,-580],['Ellis Bridge',-16,664],['Riverfront',-244,80]];
 if(g.id==='ahmedabad-kankaria-lake'){
  // The inlet and walkway follow the mapped shoreline. Garden dressing is illustrative.
  map.places=[['Nagina Wadi',-20,-10],['Lakefront',-230,-224],['BRTS Route',488,-994],['Anupam Bridge',771,120]];
  map.signs.push({x:-19,z:-274,y:2.4,text:'નગીના વાડી • Nagina Wadi',style:'road'});
 }
 for(const s of [...points.values()].sort((a,b)=>b.l-a.l)){
  if(map.places.length>=6)break;
  if(s.name.length>26||Math.max(Math.abs(s.cx),Math.abs(s.cz))>850||map.places.some(([,x,z])=>len(x-s.cx,z-s.cz)<415))continue;
  map.places.push([s.name,s.cx,s.cz]);
 }
 // Roof queries include the centre of large sealed footprints, even far from an edge.
 const roofs=new Map();
 map.roofAt=(x,z)=>roofs.get(map.cell(x,z))?.find(h=>inside(h.p,x,z));
 for(const [height,p]of g.b){
  let x=0,z=0;
  for(let i=0;i<p.length;i+=2){x+=p[i];z+=p[i+1]}
  x*=2/p.length;z*=2/p.length;
  const h=clamp(height||3.25*(1+Math.floor(rand()**2*(g.eco==='metro'?9:g.eco==='dry'?3:5))),2.9,108);
  const home={x,z,h,p,style:rand(),n:map.homes.length,edges:[]};
  map.homes.push(home);
  let lft=x,rgt=x,lo=z,hi=z,area=0;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   lft=Math.min(lft,p[i]);rgt=Math.max(rgt,p[i]);lo=Math.min(lo,p[i+1]);hi=Math.max(hi,p[i+1]);
   area+=p[j]*p[i+1]-p[j+1]*p[i];
  }
  home.winding=area<0?-1:1;
  home.radius=len(Math.max(x-lft,rgt-x),Math.max(z-lo,hi-z));
  for(let i=Math.floor(lft/64);i<=Math.floor(rgt/64);i++)for(let j=Math.floor(lo/64);j<=Math.floor(hi/64);j++){
   const key=i*8192+j;
   if(!roofs.has(key))roofs.set(key,[]);
   roofs.get(key).push(home);
  }
  let doorway=-1,best=7;
  for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){
   const u=p[j],v=p[j+1],dx=p[i]-u,dz=p[i+1]-v,l=len(dx,dz);
   if(!l)continue;
   if(l>best){best=l;doorway=home.edges.length}
   home.edges.push({x:u,z:v,dx,dz,l});
  }
  for(const [i,e]of home.edges.entries()){
   const {x,z,dx,dz,l}=e,door=i===doorway&&home.style<.56&&l>7;
   e.door=door;
   // Broad phase uses the projected bounds. Narrow phase works in the wall's own axes.
   const wall=(a,b,base=0)=>{
    const t=(a+b)*.5,half=l*(b-a)*.5,ax=dx/l,az=dz/l;
    const w=2*(Math.abs(ax)*half+Math.abs(az)*.12),d=2*(Math.abs(az)*half+Math.abs(ax)*.12);
    const cx=x+dx*t,cz=z+dz*t;
    map.index({kind:'wall',x:cx,z:cz,w,d,h,base,ax,az,half,l:cx-w/2,r:cx+w/2,b:cz-d/2,t:cz+d/2});
   };
   if(door){
    home.entry=e;e.a=.5-1.65/l;e.b=1-e.a;
    wall(0,e.a);wall(e.b,1);wall(e.a,e.b,2.55);
   }else wall(0,1);
  }
 }
 // Keep the standing area clear of mapped walls. These props are gameplay dressing.
 const viable=(x,z,d)=>map.open(x,z,d)&&!map.wetAt(x,z)&&!map.roofAt(x,z);
 for(let j=samples.length-1;j>0;j--){let k=Math.floor(rand()*(j+1));[samples[j],samples[k]]=[samples[k],samples[j]]}
 let n=0;
 for(const s of samples){
  if(n>175)break;
  const {cx,cz,w,angle}=s,side=n%2?1:-1,at=d=>[cx+side*cos(angle)*d,cz-side*sin(angle)*d];
  if(n<96&&viable(cx,cz,1.3))map.pickups.push({x:cx,z:cz,k:n%9?'case':'crate',live:true});
  if(s.bridge)continue;
  let [x,z]=at(w/2+.9);
  if(w>5&&viable(x,z,.4)){
   const lamp=map.block('lamp',x,z,.22,.22,5.45,side);map.lanterns.push(lamp);
   if(s.name)map.signs.push({x,y:3.47,z,text:s.name,style:'road'});
  }
  [x,z]=at(w/2+3);
  if(n%3===0&&w>=5&&viable(x,z,2.8)){
   const horizontal=Math.abs(s.dx)>Math.abs(s.dz);
   const car=map.block('car',x,z,horizontal?4.2:1.88,horizontal?1.88:4.2,1.56,n);
   car.a=horizontal?Math.PI/2:0;map.vehicles.push(car);
   const plate=g.code+' '+String(1+n%24).padStart(2,'0')+' DL '+(1000+(seed+n*131)%9000);
   car.plate=plate;
  }else if(n%5===1&&viable(x,z,2.7)){
   const shop=map.block('shop',x,z,4,3,3.3,n);shop.sign=side;map.stalls.push(shop);
   const chai={GJ:'ચા • નાસ્તો',MH:'चहा घर',TN:'தேநீர்',KL:'ചായ',KA:'ಚಹಾ',WB:'চা',PB:'ਚਾਹ',TG:'చాయ్',AP:'చాయ్',OD:'ଚା',AS:'চাহ'};
   map.signs.push({x,y:2.93,z:z-1.59,text:n%2?(chai[g.code]||'चाय • नाश्ता'):'KIRANA  •  STORE',style:'shop'});
  }else if(viable(x,z,.58))map.trees.push([x,z,4+rand()*4]);
  n++;
 }
 for(const p of g.green){
  const x=p[0],z=p[1];
  for(let j=0;j<35&&map.trees.length<490;j++){
   const u=x+rand()*155-77,v=z+rand()*155-77;
   if(inside(p,u,v)&&viable(u,v,.32))map.trees.push([u,v,4+rand()*7]);
  }
 }
 if(g.id==='ahmedabad-kankaria-lake'){
  for(const k of [-1,1]){
   for(let i=0;i<9;i++){
    const x=-19+k*6.9,z=-65-i*22;
    if(!viable(x,z,.5))continue;
    map.lanterns.push(map.block('lamp',x,z,.22,.22,5.45,k));
   }
   for(let j=0;j<6;j++)map.trees.push([-16+k*35,-28+j*14,5+j%3]);
   const x=-20+k*22;
   if(viable(x,12,1))map.pickups.push({x,z:12,k:'case',live:true});
  }
 }
 map.safe=samples.filter(s=>viable(s.cx,s.cz,1.4)).map(s=>({x:s.cx,z:s.cz}));
 // Supplement sparse parking on mapped roads, leaving bridges, doors and crates clear.
 for(const s of samples){
  if(map.vehicles.length>=14)break;
  if(s.bridge||s.atal||s.l<14||s.w<4)continue;
  const x=s.cx,z=s.cz;
  if(!viable(x,z,2.9)||map.vehicles.some(o=>len(x-o.x,z-o.z)<115)||
     map.pickups.some(o=>len(x-o.x,z-o.z)<5))continue;
  const dx=sin(s.angle)*5,dz=cos(s.angle)*5;
  if(!viable(x+dx,z+dz,1.4)||!viable(x-dx,z-dz,1.4))continue;
  const i=map.vehicles.length;
  map.vehicles.push({x,z,a:s.angle,c:i,plate:g.code+' '+String(i+1).padStart(2,'0')+' BR '+(1000+(seed+i*307)%9000)});
 }
 // Car collision and plates belong to each live match, never the cached street grid.
 for(const [key,cell] of map.cells)if(cell.some(o=>o.kind==='car'))map.cells.set(key,cell.filter(o=>o.kind!=='car'));
 map.blocks=map.blocks.filter(o=>o.kind!=='car');map.props=map.props.filter(o=>o.kind!=='car');
 map.spawn=Array.from({length:16},(_,i)=>({x:i,z:0}));
}
D.India={rows,loaded,tile,ensure,gps,draw,makeMap,teamName,palettes,coords,inside,onLine};
})(globalThis.Drop);
