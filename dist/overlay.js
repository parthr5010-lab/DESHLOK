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
const M=x=>256+x*2.67,N=z=>256-z*2.67;
let noteTime=0,logs=[],lastMap=-1,wasBig=false,skyStamp;
function reset(map){
 logs=[];noteTime=0;lastMap=-1;$('note').hidden=true;$('map').classList.remove('big');
 const c=base.getContext('2d');c.fillStyle='#166374';c.fillRect(0,0,512,512);
 arc(c,256,256,242,'#dab679',true);arc(c,256,256,228,['#8b935f','#bad2e8','#b97648'][map.id],true);
 line(c,256,38,256,474,'#cdb079',17);line(c,39,256,473,256,'#d0b57a',11);
 for(const h of map.props){
  if(h.kind==='wall')continue;
  c.fillStyle=h.kind==='house'?'#704436':h.kind==='palm'?'#577249':h.kind==='container'?'#3a5754':'#665842';
  if(h.kind==='palm')arc(c,M(h.x),N(h.z),6,c.fillStyle,true);
  else c.fillRect(M(h.x-h.w/2),N(h.z+h.d/2),h.w*2.67,h.d*2.67);
 }
 for(let i=1;i<=7;i++){
  const p=i*64;line(c,p,0,p,512,'#edf8ff30');line(c,0,p,512,p,'#edf8ff30');
 }
}
function minimap(g,t){
 const c=radar,big=$('map').classList.contains('big'),m=g.me,z=g.zone;
 if(big===wasBig&&Math.abs(t-lastMap)<.066)return;
 lastMap=t;wasBig=big;
 c.drawImage(base,0,0);
 c.beginPath();c.rect(0,0,512,512);c.arc(M(z.x),N(z.z),2.67*z.r,0,TAU,true);c.fillStyle='#0370d59a';c.fill('evenodd');
 arc(c,M(z.x),N(z.z),z.r*2.67,'#89faff',false,big?3:7);
 if(big){
  c.textAlign='center';c.font='700 18px Space, sans-serif';c.lineWidth=4;c.strokeStyle='#132535a6';c.fillStyle='white';
  for(const [n,x,z] of g.map.places){c.strokeText(tr(n),M(x),N(z));c.fillText(tr(n),M(x),N(z))}
 }
 for(const o of g.map.pickups){
   if(!o.live||!o.items)continue;
   if(o.k!=='crate'&&!big&&(o.k!=='pack'||dist(o,m)>20))continue;
   const side=big?o.k==='crate'?14:9:17;
   c.fillStyle=o.k==='crate'?'#ff5835':o.k==='pack'?'#59ff95':'#ffd15e';
   c.strokeStyle='#1b2a38';c.lineWidth=big?1.5:3;
   c.fillRect(M(o.x)-side/2,N(o.z)-side/2,side,side);
   c.strokeRect(M(o.x)-side/2,N(o.z)-side/2,side,side);
 }
 for(const a of g.actors){
   if(a!==m&&a.alive&&a.team===m.team){
    arc(c,M(a.x),N(a.z),big?8:12,'#023957',true);arc(c,M(a.x),N(a.z),big?6:9,'#6bebff',true);
   }else if(a.team!==m.team&&a.alive&&a.seen>0&&dist(a,m)<55){
    arc(c,M(a.x),N(a.z),big?7:12,'#731e18',true);
    arc(c,M(a.x),N(a.z),big?5:9,'#ff5332',true);
   }
 }
 c.save();c.translate(M(g.view.x),N(g.view.z));c.rotate(g.view.yaw);c.scale(big?.66:1,big?.66:1);
 c.beginPath();c.moveTo(0,0);c.lineTo(-46,-72);c.lineTo(46,-72);c.closePath();c.fillStyle='#ffeb993b';c.fill();
 c.beginPath();c.moveTo(0,-32);c.lineTo(19,19);c.lineTo(0,11);c.lineTo(-19,19);c.closePath();
 c.fillStyle='#ffe05e';c.strokeStyle='#192738';c.lineWidth=6;c.stroke();c.fill();c.restore();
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
 const stamp=cam.map+'-'+Math.round(hz)+'/'+Math.round(yaw*focal*.5)+'/'+Math.round(focal);
 if(skyStamp===stamp)return;
 skyStamp=stamp;const c=sky;
 const grad=c.createLinearGradient(0,hz-focal*.86,0,hz+focal*.05);
 const colors=D.maps[cam.map].sky;
 [0,.41,.75,1].forEach((k,i)=>grad.addColorStop(k,colors[i]));
 c.fillStyle=grad;c.fillRect(0,0,w,h);
 const sx=w*.5+angle(.53-yaw)*focal,sy=hz-focal*.39;
 if(sx>-focal&&sx<w+focal){
  const halo=c.createRadialGradient(sx,sy,0,sx,sy,focal*.47);halo.addColorStop(0,'#fffacb');halo.addColorStop(.15,'#ffe09fbc');halo.addColorStop(1,'#ffd47800');
  c.fillStyle=halo;c.fillRect(0,0,w,h);arc(c,sx,sy,focal*.045,'#fff9d8',true);
 }
 for(let i=0;i<27;i++){
  const x=w*.5+angle(i/27*TAU-yaw)*focal,y=hz-(.2+.22*(1+sin(i*41)))*focal;
  if(x<-focal*.3||x>w+focal*.3)continue;
  c.beginPath();
  for(const [a,b]of [[-1,0],[-.58,-.11],[-.29,-.09],[-.07,-.22],[.16,-.22],[.41,-.1],[.67,-.1],[1,0]])c.lineTo(x+a*focal*.126,y+b*focal*.126);
  c.closePath();c.fillStyle='#fff5e24b';c.fill();
 }
}
function compass(g,w,h){
 const tiny=w<620,small=w<981||h<600;
 const c=fx,x=w/2,top=small?10:16,unit=tiny?Math.max(1.68,Math.min(2.15,(w/2-117)/30)):small?2.1:3.8;
 const deg=g.view.yaw*180/PI,limit=tiny?(w<374?20:28):49;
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
 c.clearRect(0,0,w,h);
 if(g.danger>0||g.red>0){
   const fade=c.createRadialGradient(x,y,.23*Math.min(w,h),x,y,.55*Math.max(w,h));
   fade.addColorStop(0,'#10263c00');fade.addColorStop(1,g.red?'rgba(255,48,31,'+Math.min(.79,g.red*3)+')':'#008aff99');
   c.fillStyle=fade;c.fillRect(0,0,w,h);
 }
 if(g.state==='live'&&g.me.alive){
  const zoom=g.zoom>.45;
  if(!zoom&&g.wep===3)arc(c,x,y,Math.min(34,cam.focal*.074),'#fff9',false,1.7);
  if(zoom){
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
 if(g.squad){
  const c=fx;c.save();c.textAlign='center';c.font='700 12px Space,sans-serif';c.shadowColor='#092636';c.shadowBlur=3;
  for(const a of g.actors){
   if(a===g.view||a.team!==g.me.team||!a.alive)continue;
   const p=D.project(cam,a.x,a.y+2.24-.5*a.duck,a.z);
   if(!p||p.d<1.8||p.d>90)continue;
   arc(c,p.x,p.y,4.3,'#6af5ff',true);
   if(p.d<36){c.fillStyle='#caffff';c.fillText(a.name,p.x,p.y-9)}
  }
  c.restore();
 }
 if(g.state==='live'&&g.me.alive){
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
 compass(g,w,h);minimap(g,g.clock+4.4-g.drop);
}
function status(g,dt){
 const m=g.me,landing=g.state==='landing';
 $('landing').hidden=!landing;$('ground').hidden=landing||!m.alive;$('stick').toggleAttribute('inert',!m.alive);
 $('stick').style.visibility=m.alive?'visible':'hidden';
 $('watch').hidden=!!m.alive;if(!m.alive)label('watch',tr('Spectating · {0}',g.view.name));
 const sb=$('squadbar');sb.hidden=!g.squad;
 if(g.squad){
   const rows=g.actors.filter(a=>a!==m&&a.team===m.team).map(a=>'<div><em>'+ (a.i+1) +'</em>'+a.name+'<span>'+(a.alive?Math.ceil(a.hp):tr('OUT'))+'</span><i style="width:'+Math.ceil(a.hp)+'%"></i></div>').join('');
   if(sb.dataset.state!==rows){sb.dataset.state=rows;sb.innerHTML=rows}
 }
 label('left',g.left);label('kills',m.frags);
 if(landing)label('alt',Math.ceil(m.y)+' '+tr('m')+'  ·  '+g.map.info.name);
 else{
  const hp=Math.ceil(m.hp),armor=Math.ceil(m.armor);
  label('hp',hp);label('vest',armor);label('meds',m.stock[0]);label('bands',m.stock[1]);label('boosts',m.boost>0?Math.ceil(m.boost)+tr('s'):m.stock[2]);
  $('boostbtn').classList.toggle('active',m.boost>0);
  ['heal','bandbtn','boostbtn'].forEach((id,i)=>$(id).classList.toggle('empty',!m.stock[i]&&!(i===2&&m.boost)));
  $('hpbar').style.width=hp+'%';$('hpbar').style.color=hp<30?'#ff553e':'#f9fcff';
  $('armorbar').style.width=armor/60*100+'%';
  $('crouch').classList.toggle('active',m.crouch);
  $('reloadgun').classList.toggle('active',!!m.reloading);
  $('scopebtn').classList.toggle('active',g.ads);
  $('task').hidden=!g.healing&&!g.reloading;
  if(!$('task').hidden)label('task',g.healing?tr(D.aid[m.supply].name)+' '+g.healing.toFixed(1)+tr('s'):tr('Reloading'));
 }
 $('zone').classList.toggle('danger',g.danger>0);
 const text=g.danger>0?Math.ceil(g.danger)+' '+tr('m'):landing?tr('Landing'):tr(g.closing?'Move':'Zone')+' '+time(g.until);
 const s=$('zone').lastElementChild;if(s.textContent!==text)s.textContent=text;
 $('bearing').style.transform='rotate('+(atan(g.zone.x-m.x,g.zone.z-m.z)-m.yaw)+'rad)';
 noteTime-=dt;if(noteTime<=0)$('note').hidden=true;
 logs=logs.filter(l=>l.t>g.clock);label('feed',logs.map(l=>l.text.replace(/^The zone/,tr('The zone'))).join('\n'));
}
function message(e,g){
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
