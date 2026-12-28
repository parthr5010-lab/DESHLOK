(function(D){
'use strict';
const {t}=D.locale;
const $=id=>document.getElementById(id);
let serial=0;
function silhouette(i){
 const g=D.weapons[i],isSniper=['SR','DMR'].includes(g.type),compact=g.type==='SMG',scope=isSniper||i===7;
 const end=[157,132,179,159,170,184,162,146,126,140,184,186][i],start=182-end;
 const base=[99,92,90,84,95,86,105,77,81,72,86,87][i];
 const stock=[0,1,0,2,1,0,2,3,1,3,2,0][i];
 const body=['#b59160','#698c98','#bd8c58','#824528','#738361','#8391a3','#bc6240','#7a8a54','#576370','#5b8c86','#a66336','#c2d1d8'][i];
 const id='gunpaint'+(++serial),tint='url(#'+id+')';
 const dark='#18212e',bolt='#b9c2c7',metal='#495668',rim='#9da6ac';
 const box=(x,y,w,h,c,r=.6)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
 const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
 let s='<svg class="rifle" aria-hidden="true" viewBox="0 0 206 66"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#edf3ed"/><stop offset=".15" stop-color="'+body+'"/><stop offset=".61" stop-color="'+body+'"/><stop offset="1" stop-color="#25303a"/></linearGradient></defs>';
 s+='<g transform="translate('+(103-end/2)+' 3)" stroke="#0b1921" stroke-width=".6">';
 s+=box(73,23,end-76,5,metal)+box(end-15,21.6,15,7.6,dark)+box(75,23.8,end-80,.7,bolt);
 for(let j=0;j<5;j++)s+=box(end-13+j*2.4,22,1.6,6.2,metal);
 if(stock===0)s+=path('M3 22 L40 22 L49 26 L35 30 L25 30 L8 40 L3 39Z',tint)+path('M11 28h12L11 35Z',dark)+box(9,19,24,5,metal);
 if(stock===1)s+=box(4,22,39,4,metal)+box(5,31,34,2,metal)+path('M7 32h24l10-10h-8z',dark);
 if(stock===2)s+=path('M3 23 L36 21 L56 27 L36 38 Q27 29 8 41 L4 40Z',tint);
 if(stock===3)s+=path('M2 21 L46 20 L64 34 L42 39 L11 34 L6 41Z',tint);
 s+=box(2,21,5,20,dark)+path('M39 32 L53 32 L49 41 L45 53 L35 50 L41 39Z',metal);
 for(let j=0;j<4;j++)s+=box(39-j,41+j*2.5,8,1,dark);
 s+=box(48,31,15,10,dark,3)+box(50,32,11,7,metal,3)+box(54,33,2,4,dark);
 if(i===4)s+=box(64,30,28,18,body,3)+box(71,30,14,18,dark);
 else if(i!==3){
   const x=stock===3?22:64;
   if(compact)s+=box(x,31,10,i===9?15:27,metal)+box(x,53,11,3,dark);
   else if(isSniper)s+=box(64,32,16,10,metal)+box(65,39,14,3,dark);
   else s+=path('M'+x+' 30 h16 q-1 13 7 23 l-13 5 q-8-9-10-28',dark)+path('M'+(x+4)+' 34 h8 l6 18 -6 2Z',metal);
 }
 s+=box(37,19,core(base),15,tint,2)+box(43,23,24,4,dark)+box(46,23.5,16,2,rim)+box(55,27.5,5,3,dark);
 function core(v){return Math.min(56,v-32)}
 s+=box(base-17,20,end-base-(isSniper?23:8),12,tint);
 if(i===3)s+=box(89,29,45,7,body)+box(79,34,63,2,metal);
 for(let x=base-12;x<end-(isSniper?45:29);x+=6)s+=box(x,23,4,4,dark);
 s+=box(38,17,base-36,2,metal);
 for(let x=40;x<base;x+=4)s+=box(x,16,2,1.8,dark);
 if(scope){
    s+=box(50,8,41,6,metal)+box(43,6,12,10,dark)+box(44,6,3,10,body)+box(56,12,5,6,dark)+box(76,12,5,6,dark)+box(64,3,8,7,dark)+path('M78 8L89 4H99V16H89L78 14Z',metal)+box(96,4,4,12,dark)+box(99,5,1.5,10,'#9bf7ff');
 }else s+=box(53,10,14,6,dark)+box(55,11,8,3,metal)+box(end-26,14,2.8,9,dark);
 s+=box(36,18,2,16,metal)+box(80,20,1,11,dark)+box(47,29,4,2,g.color);
 if(i===4)s+=path('M50 16V7H83V16H80V10H54V16Z',dark);
 return s+'</g></svg>';
}
const mapsCache=[];
function preview(i,night){
 const key=i+3*Number(night);
 if(mapsCache[key])return mapsCache[key];
 const canvas=document.createElement('canvas'),w=390,h=204;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),g=new D.Match(57,true,{map:i,night});
 const gradient=ctx.createLinearGradient(0,0,0,h*.4);
 (night?['#061120','#0c233d','#173759','#2f5468']:D.maps[i].sky).forEach((color,n)=>gradient.addColorStop(n/3,color));ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 const eye=g.me;Object.assign(eye,{air:0,x:-1,z:-48,y:0,yaw:.32,pitch:-.27});
 const cam=D.setCamera(g.camera(),w,h);cam.x=-7;cam.y=19;cam.z=-58;cam.alt=0;
 const scene=D.landscape(g.map,{x:0,y:12,z:0,preview:true});
 const cpu=new D.Scanline(document.createElement('canvas'));cpu.canvas.width=w;cpu.canvas.height=h;cpu.resize(w,h);
 cpu.render(cam,scene,new D.Mesh());ctx.drawImage(cpu.canvas,0,0);
 mapsCache[key]=canvas;return canvas;
}
function lightTitle(mode){
 return t(mode==='auto'?'Auto':mode==='night'?'Rainy night':'Day');
}
function mapTitle(opts){
 return [D.maps[opts.map].name,opts.km+' km',t(opts.squad?'Squad':'Solo'),lightTitle(D.lightMode(opts.lighting,opts.night))].join(' · ');
}
function highlight(group,mode,locked=false){
 for(const b of group.querySelectorAll('[data-light]')){
  b.setAttribute('aria-pressed',String(b.dataset.light===mode));
  b.disabled=locked;
 }
}
function mapImage(i,mode){
 if(mode!=='auto')return preview(i,mode==='night');
 if(mapsCache[i+6])return mapsCache[i+6];
 const day=preview(i,false),night=preview(i,true);
 const c=document.createElement('canvas');c.width=day.width;c.height=day.height;
 const ctx=c.getContext('2d');ctx.drawImage(day,0,0);
 ctx.beginPath();ctx.moveTo(224,0);ctx.lineTo(390,0);ctx.lineTo(390,204);ctx.lineTo(154,204);ctx.clip();ctx.drawImage(night,0,0);
 return mapsCache[i+6]=c;
}
function setup(prefs,apply){
 const sizes=[...document.querySelectorAll('#sizes button')];
 sizes.forEach((b,i)=>b.onclick=()=>{prefs.km=i?4:2;labels();apply()});
 const controls=document.querySelectorAll('#lights button,#homeLights button');
 for(const b of controls)b.onclick=()=>{
  if(b.dataset.light===prefs.lighting)return;
  prefs.lighting=b.dataset.light;labels();apply();
  if(b.closest('#lights')){
   // Keep the three map buttons and their current selection stable during a tap.
   [...$('choices').children].forEach((el,i)=>el.firstElementChild.replaceWith(mapImage(i,prefs.lighting)));
  }
 };
 const tabs=document.querySelectorAll('.tabs button');
 function labels(){
  sizes.forEach((b,i)=>b.setAttribute('aria-pressed',prefs.km===(i?4:2)));
  highlight($('homeLights'),prefs.lighting);highlight($('lights'),prefs.lighting);
  $('lobby').dataset.light=prefs.lighting;
  $('maplabel').textContent=t('Map')+' · '+prefs.km+' km';
  $('levelname').textContent=D.maps[prefs.map].name;
  $('teamname').textContent=t(prefs.squad?'Squad':'Solo');
  const gun=D.weapons[prefs.gun];
  $('armname').textContent=gun.name+' '+gun.type;
  $('configroom').firstElementChild.textContent=mapTitle(prefs)+' · '+gun.name;
 }
 function choose(tab){
  $('settings').hidden=tab!==0;$('categories').hidden=tab!==2;
  const box=$('choices');box.replaceChildren();box.className=['maps','modes','weapons'][tab];
  tabs.forEach((el,j)=>el.setAttribute('aria-pressed',j===tab));
  const current=[prefs.map,Number(prefs.squad),prefs.gun][tab];
  const categories=[['AR'],['SMG'],['SR'],['DMR','LMG','SG']];
  const buttons=Array.from($('categories').children);
  let active=categories.findIndex(c=>c.includes(D.weapons[prefs.gun].type));
  const filter=category=>{
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===category));
    Array.from(box.children).forEach((b,n)=>b.hidden=!categories[category].includes(D.weapons[n].type));
  };
  buttons.forEach((b,i)=>b.onclick=()=>filter(i));
  const items=[D.maps,['Solo','Squad'],D.weapons][tab];
  items.forEach((item,i)=>{
    const b=document.createElement('button');b.className='option';b.setAttribute('aria-pressed',i===current);
    if(tab===0){
     b.appendChild(mapImage(i,prefs.lighting));
     b.insertAdjacentHTML('beforeend','<div><small>'+t(item.hint)+'</small><strong>'+item.name+'</strong><p>'+t(item.sub)+'</p></div>');
    }else if(tab===1){
     const hero='<svg><use href="#man"/></svg>';
     b.innerHTML='<span class="teamicon">'+hero.repeat(i?4:1)+'</span><div><strong>'+t(item)+'</strong><p>'+t(i?'Four teams of four. Friends join your squad.':'Every player for themselves. Last survivor wins.')+'</p></div>';
    }else{
     b.style.setProperty('--paint',item.color);
     b.innerHTML='<div class="gunart">'+silhouette(i)+'</div><div><strong>'+item.name+' <em>'+item.type+'</em></strong><p>'+t(item.desc)+'</p><small>'+item.damage+' '+t('DMG')+'  ·  '+item.cap+' '+t('RDS')+'  ·  '+item.range+' '+t('M')+'</small></div>';
    }
    b.onclick=()=>{
      if(tab===0)prefs.map=i;else if(tab===1)prefs.squad=i===1;else prefs.gun=i;
      labels();apply();for(const el of box.children)el.setAttribute('aria-pressed',el===b)
    };
    box.appendChild(b);
  });if(tab===2)filter(active);
 }
 tabs.forEach((b,i)=>b.onclick=()=>choose(i));
 labels();return {choose,labels};
}
Object.assign(D,{setup,silhouette,lightTitle,mapTitle,highlight});
})(globalThis.Drop);
