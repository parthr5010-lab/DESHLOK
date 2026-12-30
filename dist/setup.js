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
function lightTitle(mode){
 return t(mode==='auto'?'Auto':mode==='night'?'Rainy night':'Day');
}
function mapTitle(opts){
 return [D.India.tile(opts.arena).poi,t(D.India.teamName(opts.teamSize)),lightTitle(D.lightMode(opts.lighting,opts.night))].join(' · ');
}
function highlight(group,mode,locked=false){
 for(const b of group.querySelectorAll('[data-light]')){
  b.setAttribute('aria-pressed',String(b.dataset.light===mode));
  b.disabled=locked;
 }
}
function setup(prefs,apply){
 const {rows,tile,draw,ensure,teamName}=D.India;
 const tabs=document.querySelectorAll('.tabs button'),brand=GameBrand;
 const current=()=>tile(prefs.arena);
 const title=document.querySelector('.hero h1');
 title.setAttribute('aria-label',brand.name);
 title.append(brand.name.slice(0,4),Object.assign(document.createElement('span'),{textContent:brand.name.slice(4)}));
 $('studio').lastElementChild.textContent=brand.developer;
 $('subtitle').textContent=brand.subtitle;
 $('byline').textContent=[brand.name,brand.local,brand.tagline,brand.developer,brand.origin,brand.identity].join(' · ');
 const intro=$('intro');
 intro.querySelector('strong').textContent=brand.developer+' Presents';
 intro.querySelector('span').textContent=brand.studio;
 const skip=()=>{intro.hidden=true};
 try{
  if(!sessionStorage.getItem('deshlok.intro')&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   sessionStorage.setItem('deshlok.intro','1');intro.hidden=false;intro.onclick=skip;setTimeout(skip,1800);
  }
 }catch{}
 for(const b of document.querySelectorAll('#homeLights button'))b.onclick=()=>{
  prefs.lighting=b.dataset.light;labels();apply();
 };
 let turn=0,pending=null,opened=null;
 function labels(){
  highlight($('homeLights'),prefs.lighting);$('lobby').dataset.light=prefs.lighting;
  $('maplabel').textContent=t('Map')+' · 2 km';$('teamname').textContent=t(teamName(prefs.teamSize));
  const row=current(),gun=D.weapons[prefs.gun];
  $('levelname').textContent=row.city;$('placeTag').textContent=row.poi;
  $('stateTag').textContent=row.state+'  /  '+row.code;
  $('coordTag').textContent=row.lat.toFixed(4)+'° N  '+row.lon.toFixed(4)+'° E';
  $('armname').textContent=t(D.Wardrobe.styles.outfit[prefs.appearance.outfit]);
  $('configroom').firstElementChild.textContent=mapTitle(prefs)+' · '+t('Fists');
  const canvas=$('sector').querySelector('canvas');
  ensure(row.id).then(d=>{if(current()===row)draw(canvas.getContext('2d'),d,164)}).catch(()=>{if(current()===row)$('coordTag').textContent='Map unavailable · Retry'});
 }
 function select(row){
  pending=null;
  const ticket=++turn,ctx=$('streetGrid').getContext('2d');$('mapData').style.visibility='';
  $('equip').disabled=true;
  $('mapError').textContent=t('Loading battleground…');$('mapError').hidden=false;
  $('regionLabel').textContent=row.state+' · '+row.district+' · 2 × 2 km';
  $('locationName').textContent=row.city+' / '+row.poi;
  $('ll').textContent=row.lat.toFixed(5)+'° N  '+row.lon.toFixed(5)+'° E';
  $('coverage').textContent=t('{0} road sections · {1} buildings',row.roads,row.buildings)+' · '+row.stamp+' '+String.fromCharCode(10)+(row.buildings<150?t('Sparse building data.')+' ':row.mapped>row.buildings?t('Some buildings omitted.')+' ':'')+t('Partial coverage. Estimated heights and façades. Flat play area.');
  $('osmLink').href='maps/'+row.id+'.json';
  $('earthPreview').hidden=true;
  ctx.clearRect(0,0,640,640);
  for(const b of $('towns').children)b.setAttribute('aria-pressed',b.dataset.id===row.id);
  ensure(row.id).then(g=>{
   if(turn!==ticket)return;
   pending={arena:row.id,map:g.eco==='dry'?2:0};
   draw(ctx,g,640);
   ctx.strokeStyle='#f7eabc42';ctx.lineWidth=1;
   for(let i=0;i<=640;i+=160){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,640);ctx.moveTo(0,i);ctx.lineTo(640,i);ctx.stroke()}
   ctx.strokeStyle='#ffc83d';ctx.lineWidth=4;ctx.beginPath();ctx.arc(320,320,13,0,Math.PI*2);ctx.stroke();
   $('mapError').hidden=true;$('equip').disabled=false;
   if(!g.sat)return;
   const img=new Image();img.onload=()=>{
    if(turn!==ticket)return;
    const c=$('modis').getContext('2d');c.drawImage(img,0,0);
    c.beginPath();c.arc(g.sat[1]*256,g.sat[2]*256,12,0,Math.PI*2);
    c.lineWidth=9;c.strokeStyle='#141c1e';c.stroke();c.lineWidth=5;c.strokeStyle='#ffca52';c.stroke();$('earthPreview').hidden=false;
   };img.src='data:image/jpeg;base64,'+g.sat[0];
  }).catch(()=>{if(turn===ticket)$('mapError').textContent=t('Map unavailable · Select again')});
 }
 const region=$('region'),district=$('district'),search=$('searchSector'),options=$('areaOptions');
 function collapse(focus=false){
  if(!opened)return false;
  const button=opened;opened=null;button.setAttribute('aria-expanded','false');
  options.hidden=true;options.replaceChildren();
  if(focus)button.focus({preventScroll:true});
  return true;
 }
 function caption(button,value){
  button.value=value;
  const text=value||t(button===region?'All of India':'All districts');
  button.replaceChildren(Object.assign(document.createElement('span'),{textContent:text}));
  button.title=text;
 }
 function toggle(button){
  const was=opened===button;collapse();if(was)return;
  opened=button;button.setAttribute('aria-expanded','true');
  const states=button===region;
  const pool=rows.filter(r=>states||!region.value||r.state===region.value);
  options.setAttribute('aria-label',button.getAttribute('aria-label'));
  for(const name of ['',...new Set(pool.map(r=>states?r.state:r.district).sort())]){
   const item=document.createElement('button');item.type='button';
   item.textContent=name||t(states?'All of India':'All districts');
   item.setAttribute('aria-pressed',button.value===name);
   item.onclick=()=>{
    if(opened!==button)return;
    caption(button,name);if(states)caption(district,'');
    collapse(true);search.value='';refilter();
   };
   options.appendChild(item);
  }
  options.hidden=false;options.scrollTop=0;
  const selected=options.querySelector('[aria-pressed=true]');
  if(selected){options.scrollTop=Math.max(0,selected.offsetTop-8);selected.focus({preventScroll:true})}
 }
 for(const b of [region,district])b.onclick=()=>toggle(b);
 $('setup').addEventListener('pointerdown',e=>{
  if(opened&&!options.contains(e.target)&&!e.target.closest('.areaFilters'))collapse();
 });
 search.onfocus=()=>collapse();
 options.onkeydown=e=>{
  const shift={ArrowDown:2,ArrowUp:-2,ArrowRight:1,ArrowLeft:-1}[e.key];
  if(!shift)return;
  const buttons=[...options.children],i=buttons.indexOf(e.target);
  buttons[(i+shift+buttons.length)%buttons.length].focus();e.preventDefault();
 };
 function filter(){
  const q=search.value.trim().toLowerCase(),list=$('towns');list.replaceChildren();
  for(const r of rows){
   if(region.value&&r.state!==region.value||district.value&&r.district!==district.value)continue;
   const keywords=[r.state,r.city,r.district,r.poi,r.code,r.poi==='Village'?'village':null,
    r.id==='ahmedabad-kankaria-lake'?'Kankaria BRTS Nagina Wadi કાંકરિયા कांकरिया':r.id==='ahmedabad-atal-bridge'?'Sabarmati Riverfront અટલ':r.id==='ahmedabad-university-road'?'BRTS':''].join(' ').toLowerCase();
   if(!q.split(/\s+/).every(word=>keywords.includes(word)))continue;
   const b=document.createElement('button');b.dataset.id=r.id;b.type='button';
   b.append(Object.assign(document.createElement('strong'),{textContent:r.city}),Object.assign(document.createElement('small'),{textContent:r.poi+' · '+r.code}));
   b.setAttribute('aria-pressed',r.id===(pending?.arena||prefs.arena));b.onclick=()=>{collapse();search.blur();select(r)};list.append(b)
  }
  if(!list.childElementCount)list.textContent=t('No matching sector');
  list.scrollTop=0;
 }
 function refilter(){
  filter();
  const list=$('towns');
  const first=list.querySelector('[aria-pressed=true]')||list.firstElementChild;
  if(first)select(tile(first.dataset.id));
  else{
   turn++;pending=null;$('equip').disabled=true;$('mapError').hidden=false;$('mapError').textContent=t('No matching sector');
   $('streetGrid').getContext('2d').clearRect(0,0,640,640);$('mapData').style.visibility='hidden';
  }
 }
 search.onkeydown=e=>{
  if(e.key==='Enter'){e.preventDefault();search.blur()}
 };
 search.oninput=refilter;
 function choose(tab){
  collapse();turn++;$('equip').textContent=t('Done');$('equip').disabled=false;$('settings').hidden=tab!==0;$('categories').hidden=tab!==2;
  const box=$('choices');box.replaceChildren();box.hidden=tab===0;box.className=['maps','modes','weapons'][tab];
  tabs.forEach((el,j)=>el.setAttribute('aria-pressed',j===tab));
  if(tab===0){
   pending=null;caption(region,'');caption(district,'');
   search.value='';filter();select(current());
   const active=$('towns').querySelector('[aria-pressed=true]');if(active)$('towns').scrollTop=active.offsetTop-$('towns').offsetTop;
   return;
  }
  const currentIndex=tab===1?[1,2,4].indexOf(prefs.teamSize):prefs.gun;
  const categories=[['AR'],['SMG'],['SR'],['DMR','LMG','SG']];
  const buttons=Array.from($('categories').children);
  let active=categories.findIndex(c=>c.includes(D.weapons[prefs.gun].type));
  const gunFilter=category=>{
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===category));
    Array.from(box.children).forEach((b,n)=>b.hidden=!categories[category].includes(D.weapons[n].type));
  };
  buttons.forEach((b,i)=>b.onclick=()=>gunFilter(i));
  const items=tab===1?['Solo','Duo','Squad']:D.weapons;
  items.forEach((item,i)=>{
    const b=document.createElement('button');b.className='option';b.setAttribute('aria-pressed',i===currentIndex);
    if(tab===1){
     const hero='<svg><use href="#man"/></svg>';
     b.innerHTML='<span class="teamicon">'+hero.repeat([1,2,4][i])+'</span><div><strong>'+t(item)+'</strong><p>'+t(['Every player for themselves. Last survivor wins.','Two players per team','Four players per team'][i])+'</p></div>';
    }else{
     b.style.setProperty('--paint',item.color);
     b.innerHTML='<div class="gunart">'+silhouette(i)+'</div><div><strong>'+item.name+' <em>'+item.type+'</em></strong><p>'+t(item.desc)+'</p><small>'+item.damage+' '+t('DMG')+'  ·  '+item.cap+' '+t('RDS')+'  ·  '+item.range+' '+t('M')+'</small></div>';
    }
    b.onclick=()=>{
      if(tab===1){prefs.teamSize=[1,2,4][i];prefs.squad=i>0}else {prefs.gun=i;$('equip').textContent=item.name+' · '+t('Done')}
      labels();apply();for(const el of box.children)el.setAttribute('aria-pressed',el===b)
    };
    box.appendChild(b);
  });if(tab===2)gunFilter(active);
 }
 tabs.forEach((b,i)=>b.onclick=()=>choose(i));
 function confirm(){
  if($('equip').disabled)return false;
  if(pending){Object.assign(prefs,pending);apply();labels()}
  return true;
 }
 labels();return {choose,labels,collapse,confirm,close(){turn++;collapse();pending=null;search.blur()}};
}
Object.assign(D,{setup,silhouette,lightTitle,mapTitle,highlight});
})(globalThis.Drop);
