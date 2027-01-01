// Each profile stores button centres relative to the same landscape playfield.
(function(D){
'use strict';
const {clamp,angle}=D;
const foot={
 stick:['Move',14,70,2.04],fireleft:['Left fire',6,47],fire:['Fire',83.5,70,1.45],
 eye:['Free look',72,24,.95],scopebtn:['Aim',94.5,54],mag:['Scope',86,54],
 jump:['Jump',94.5,71],crouch:['Crouch',94.5,88],reloadgun:['Reload',83.5,90],
 bag:['Backpack',5.5,90],heal:['Medkit',19,92,.82],bandbtn:['Bandage',25,92,.82],
 boostbtn:['Energy drink',31,92,.82],ride:['Drive',76,43,1.85,.92],
 revive:['Revive',49,62,1.85,.92],openloot:['Open crate',56,34,3.2,1.04]
};
const car={
 stick:['Move',17,64,1.88],steerL:['Steer left',7,83,1.2],steerR:['Steer right',27,83,1.2],
 gas:['Accelerate',93,60,1.24],reverse:['Reverse',93,82,1.24],brake:['Brake',80,83,1.3],
 eye:foot.eye,exitCar:['Exit car',25,38,2.18,.92],carFire:['Fire',79,59,1.38],carReload:['Reload',66,57]
};
const layouts={foot,car},axes={x:'Horizontal',y:'Vertical',eye:'Free look',shot:'Firing',steer:'Steering'};
const scopes=[1,2,4,6,8];
const bounded=(v,min=25,max=200,base=100)=>Number.isFinite(v)?clamp(v,min,max):base;
function clean(data){
 const out={foot:{},car:{},pull:[],kick:[]};
 for(const key of [...Object.keys(axes),...scopes])out[key]=bounded(data?.[key]);
 for(const k of ['pull','kick'])out[k]=D.weapons.map((_,i)=>bounded(data?.[k]?.[i]));
 for(const mode in layouts)for(const id in layouts[mode]){
  const [,x,y]=layouts[mode][id],a=data?.[mode]?.[id];
  out[mode][id]={x:bounded(a?.x,0,100,x),y:bounded(a?.y,0,100,y),
   size:bounded(a?.size,70,165),opacity:bounded(a?.opacity,25,100)};
 }
 return out;
}
function project(layout,id,p,w,h){
 const [,,,sx=1,sy=sx]=layouts[layout][id],unit=clamp(Math.min(h*.129,w*.065),38,66)*p.size/100;
 const width=Math.min(w*.42,Math.max(31,unit*sx)),height=Math.min(h*.55,Math.max(31,unit*sy));
 const x=clamp(p.x*w/100,width/2+5,w-width/2-5),y=clamp(p.y*h/100,height/2+5,h-height/2-5);
 return {x,y,width,height};
}
function aimScale(p,m,shooting){
 const scope=m.lens[m.wep]||1,zoom=m.zoom;
 const lens=(1+(p[scope]/100-1)*zoom)/(1+(scope-1)*zoom*.82);
 const s=lens*(shooting?p.shot/100:1);
 return {x:s*p.x/100,y:s*p.y/100*(shooting&&m.wep>=0?p.pull[m.wep]/100:1)};
}
function rotate(orbit,x,y,p){
 orbit.yaw=angle(orbit.yaw+x*p.eye/100);
 orbit.pitch=clamp(orbit.pitch+y*p.eye/100,-1.22,.38);
}
function drive(keys,held,p,x,z){
 const has=id=>Number(held.has(id));
 const steering=x+has('steerR')-has('steerL')+Number(keys.has('KeyD'))-Number(keys.has('KeyA'));
 return {x:clamp(steering*p.steer/100,-1,1),z:clamp(z+has('gas')-has('reverse')+Number(keys.has('KeyW'))-Number(keys.has('KeyS')),-1,1),
  brake:held.has('brake')||keys.has('Space')};
}
function create(notify){
 const $=id=>document.getElementById(id),{t}=D.locale,desk=$('controlDesk'),preview=$('touchPreview');
 const storeKey=GameBrand.controls;
 let config=clean(),editing,tab,id,drag,origin,w=0,h=0,turned,driver=false,scale=1;
 for(const name of ['localStorage','sessionStorage']){
  try{const s=window[name].getItem(storeKey);if(s){config=clean(JSON.parse(s));break}}catch{}
 }
 function position(el,key,layout,p,ratio){
  const b=project(layout,key,p,w,h),style=el.style;
  style.left=b.x/w*100+'%';style.top=b.y/h*100+'%';
  style.width=b.width*ratio+'px';style.height=b.height*ratio+'px';
  style.setProperty('--diam',Math.min(b.width,b.height)*ratio+'px');
  style.setProperty('--alpha',p.opacity/100);
 }
 function apply(){
  for(const mode of ['foot','car'])for(const key in layouts[mode]){
   if(key in foot&&key in car&&driver!==(mode==='car'))continue;
   const btn=$(key);
   btn.classList.add('placed');position(btn,key,mode,config[mode][key],1);
  }
 }
 function fit(){
  if(!editing||tab==='sense')return;
  const host=$('layoutArea');
  scale=Math.min(host.clientWidth/w,host.clientHeight/h);
  preview.style.width=w*scale+'px';preview.style.height=h*scale+'px';
  for(const el of preview.querySelectorAll('button'))position(el,el.dataset.key,tab,editing[tab][el.dataset.key],scale);
 }
 function select(next){
  id=next;$('pickHUD').value=id;
  for(const el of preview.querySelectorAll('button'))el.setAttribute('aria-pressed',el.dataset.key===id);
  for(const field of ['size','opacity']){
   const el=$(field+'HUD');el.value=editing[tab][id][field];el.previousElementSibling.value=el.value+'%';
   el.oninput=()=>{el.previousElementSibling.value=el.value+'%';editing[tab][id][field]=+el.value;fit()};
  }
 }
 function layout(){
  const pick=$('pickHUD');pick.replaceChildren();
  for(const el of preview.querySelectorAll('button'))el.remove();
  for(const key in layouts[tab]){
   const label=t(layouts[tab][key][0]),el=document.createElement('button');
   pick.add(new Option(label,key));el.dataset.key=key;el.setAttribute('aria-label',label);
   const svg=$(key).querySelector('svg');
   if(key==='stick')el.className='miniStick';
   else if(svg&&key!=='openloot'){
    el.append(svg.cloneNode(true));el.firstChild.removeAttribute('id');
   }else el.textContent=key==='mag'?'2×':label;
   el.onclick=()=>select(key);
   el.onpointerdown=e=>{
    if(drag)return;
    e.preventDefault();select(key);el.setPointerCapture(e.pointerId);
    const r=el.getBoundingClientRect();
    drag={pointer:e.pointerId,x:e.clientX-r.left-r.width/2,y:e.clientY-r.top-r.height/2};
   };
   el.onpointermove=e=>{
    if(e.pointerId!==drag?.pointer)return;
    const r=preview.getBoundingClientRect(),x=(e.clientX-r.left-drag.x)/r.width,y=(e.clientY-r.top-drag.y)/r.height;
    const p=editing[tab][key];p.x=clamp((turned?y:x)*100,0,100);p.y=clamp((turned?1-x:y)*100,0,100);
    position(el,key,tab,p,scale);
   };
   el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(drag?.pointer===e.pointerId)drag=null};
   preview.append(el);
  }
  select(tab==='foot'?'fire':'gas');fit();
 }
 function range(group,label,obj,key){
  const line=document.createElement('label'),caption=document.createElement('span'),result=document.createElement('output'),r=document.createElement('input');
  caption.textContent=label;r.type='range';r.min=25;r.max=200;r.step=5;r.value=obj[key];r.setAttribute('aria-label',label);
  r.oninput=()=>{obj[key]=+r.value;result.value=r.value+'%'};result.value=r.value+'%';
  line.append(caption,result,r);$(group).append(line);
 }
 function gun(){
  const i=+$('pickGun').value;
  $('gunSense').replaceChildren();
  range('gunSense',t('Pull sensitivity'),editing.pull,i);
  range('gunSense',t('Kick in training'),editing.kick,i);
 }
 function panel(key){
  drag=null;tab=key;
  for(const btn of desk.querySelectorAll('[data-tab]'))btn.setAttribute('aria-pressed',btn.dataset.tab===tab);
  $('layoutPane').hidden=key==='sense';$('sensePane').hidden=key!=='sense';
  if(key!=='sense')return layout();
  $('generalSense').replaceChildren();$('scopeSense').replaceChildren();
  for(const k in axes)range('generalSense',t(axes[k]),editing,k);
  for(const n of scopes)range('scopeSense',n+'×',editing,n);
  gun();
 }
 function close(save=false){
  if(!editing)return;
  if(save){
   config=clean(editing);apply();
   let saved=false;
   for(const name of ['localStorage','sessionStorage']){
    try{window[name].setItem(storeKey,JSON.stringify(config));saved=true;break}catch{}
   }
   notify(saved?'Controls saved':'Controls active for this match only');
  }
  desk.hidden=true;drag=editing=null;origin.inert=false;
 }
 for(const [i,w] of D.weapons.entries())$('pickGun').add(new Option(w.name+' · '+w.type,i));
 $('pickGun').onchange=gun;
 for(const btn of desk.querySelectorAll('[data-tab]'))btn.onclick=()=>panel(btn.dataset.tab);
 $('pickHUD').onchange=e=>select(e.target.value);
 $('clearHUD').onclick=()=>{
  const defaults=clean();
  if(tab==='sense')editing={...defaults,foot:editing.foot,car:editing.car};
  else editing[tab]=defaults[tab];
  panel(tab);
 };
 $('saveHUD').onclick=()=>close(true);$('cancelHUD').onclick=()=>close();
 return {get prefs(){return config},get open(){return !!editing},close,
  edit(root,weapon=-1){
   if(editing)return;
   origin=root;origin.inert=true;editing=clean(config);
   $('pickGun').value=Math.max(0,weapon);desk.hidden=false;
   panel(driver&&root.id==='shade'?'car':'foot');$('cancelHUD').focus({preventScroll:true});
  },
  resize(width,height,sideways){w=width;h=height;turned=sideways;drag=null;apply();fit()},
  seating(inCar){if(inCar!==driver){driver=inCar;apply()}}
 };
}
D.Controls={create,clean,project,rotate,drive,aimScale,layouts};
})(globalThis.Drop);
