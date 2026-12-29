(function(D){
'use strict';
const {t}=D.locale;
const $=id=>document.getElementById(id);
const labels={helmet:'Helmet',med:'Medkit',band:'Bandage',boost:'Energy drink',vest:'Armor'};
const icons={helmet:'armor',med:'med',band:'bandage',boost:'energy',vest:'armor'};
const colors={med:'#92f6bd',band:'#ffe9bb',boost:'#ffcf48',vest:'#81e7ff'};
function boxName(g,o){
 if(o.k==='pack')return t(g.actors[o.owner].team===g.me.team?'Squad crate':'Enemy crate');
 return t(o.k==='crate'?'Airdrop':'Supply crate');
}
function itemInfo(k,qty,m,bag){
 const n=Number(k.replace(/^\D+/,'')),gun=D.weapons[n];
 if(k.startsWith('bag'))return [t('Backpack')+' Lv.'+n,n>m.bag?t('Upgrade'):t('Equipped'),'<svg><use href="#packicon"/></svg>','#ffbf42'];
 if(k.startsWith('scope'))return [n+'× '+t('Scope'),m.scopes.includes(n)?t('Equipped'):t('Pick up'),'<svg><use href="#scope"/></svg>','#7adeff'];
 if(k.startsWith('gun')){
  const note=bag?t(m.wep===n?'In hand':'Equip')+' · '+m.loaded[n]+' / '+m.reserve[n]:
   m.slots.includes(n)?t('Spare')+' · '+(qty-1)+' '+t('rds'):m.slots.length<2?t('Pick up'):t('Swap')+' '+D.weapons[m.wep].name;
  return [gun.name+' '+gun.type,note,D.silhouette(n),gun.color];
 }
 const ammo=k.startsWith('ammo');
 const name=ammo?gun.name+' '+t('ammo'):t(labels[k]);
 const pic='<svg><use href="#'+(ammo?'rounds':icons[k])+'"/></svg>';
 return [name,(bag?t(ammo?'Drop mag':k==='vest'?'Repair':'Use')+' · ':'')+'× '+qty,pic,ammo?'#ffcf76':colors[k]];
}
function inventory(getGame,act,unmap){
 let discard=false,panel=null,signature='',prevGame,quick=[],activeIndex=0,near=[],lastPrompt='';
 const inv=$('inventory'),list=$('items'),open=$('openloot');
 const isBag=()=>panel==='bag';
 function close(){
  discard=false;panel=null;signature='';inv.hidden=true;
 }
 function valid(){const g=getGame();return g?.me.alive&&g.me.ride<0&&!g.me.air&&g.state==='live'}
 function show(target){
  if(!target||!valid())return;
  unmap();panel=target;signature='';list.scrollTop=0;update(getGame());
 }
 function bag(){if(isBag())close();else show('bag')}
 function crate(){if(panel&&!isBag())close();else show(near[0])}
 function take(key){
  const g=getGame();
  if(!valid()||!panel||isBag())return;
  const index=g.map.pickups.indexOf(panel);
  if(index<0||!g.canLoot(panel))return close();
  act('take',[index,key]);
  if(key==='all')close();
 }
 function choose(k){
  if(!valid()||!panel)return;
  if(!isBag())return take(k);
  if((discard||k.startsWith('ammo'))&&!k.startsWith('gun')){act('discard',k);return}
  if(k.startsWith('gun'))act('swap',Number(k.slice(3)));
  else if(k==='vest')act('plate');
  else act('heal',D.aid.findIndex(a=>a.id===k));
  close();
 }
 function equip(i){
  if(!valid()||quick[i]===undefined)return;
  if(getGame().me.wep!==quick[i])act('swap',quick[i]);
  close();
 }
 function drawSlots(g){
  const m=g.me;
  if(prevGame!==g){prevGame=g;quick=m.slots.slice(0,2);close()}
  quick=m.slots.slice(0,2);
  activeIndex=quick.indexOf(m.wep);
  for(let i=0;i<2;i++){
    const n=quick[i],button=$('slot'+i),gun=D.weapons[n],active=n===m.wep;
    button.hidden=!gun;if(!gun)continue;
    const stamp=[D.locale.lang,n,active,m.loaded[n],m.reserve[n]].join(',');
    if(button.dataset.display===stamp)continue;
    button.dataset.display=stamp;
    button.setAttribute('aria-pressed',active);
    button.setAttribute('aria-label',t('Equip')+' '+gun.name+' '+gun.type+' · '+m.loaded[n]+' / '+m.reserve[n]);
    button.children[0].textContent=gun.name;
    button.children[1].innerHTML=D.silhouette(n);
    button.children[2].innerHTML=Number(m.loaded[n])+'<small> / '+Number(m.reserve[n])+'</small>';
    button.classList.toggle('dry',!m.loaded[n]);
  }
 }
 function update(g){
  if(g.state!=='live'||g.me.air||g.me.ride>=0||!g.me.alive){near=[];close();open.hidden=true;return}
  drawSlots(g);
  near=g.nearby();
  if(panel&&!isBag()&&!near.includes(panel))close();
  const m=g.me,first=near[0];
  open.hidden=!first||!!panel||m.ads||m.zoom>.18;
  if(!open.hidden){
   const title=boxName(g,first)+' · '+Math.ceil(D.dist(m,first))+' '+t('m');
   if(lastPrompt!==title){open.querySelector('small').textContent=title;lastPrompt=title}
   open.classList.toggle('fallen',first.k==='pack');
  }
  if($('bag').getAttribute('aria-pressed')!==String(isBag()))$('bag').setAttribute('aria-pressed',isBag());
  if(!panel)return;
  const own=isBag();
  const entries=own?[...m.slots.map(n=>['gun'+n,1]),...D.aid.map((a,i)=>[a.id,m.stock[i]]),['vest',m.plates],...m.reserve.flatMap((v,i)=>v?[['ammo'+i,v]]:[])].filter(x=>x[1]):Object.entries(panel.items);
  const stamp=JSON.stringify([discard,m.bag,D.load(m),m.scopes,own?'bag':g.map.pickups.indexOf(panel),entries,near.length,m.slots,m.wep,own?m.loaded:null,own?m.reserve:null]);
  if(stamp===signature)return;
  signature=stamp;
  inv.hidden=false;$('takeall').hidden=own;$('nextbox').hidden=own||near.length<2;
  inv.querySelector('header use').setAttribute('href',own?'#packicon':'#caseicon');
  $('invname').textContent=own?t('Backpack'):boxName(g,panel);
  $('invmeta').textContent=(!own&&panel.k==='pack'?g.actors[panel.owner].name+' · ':'')+'Lv.'+m.bag+' · '+D.load(m)+' / '+D.capacity(m);
  $('loadbar').firstElementChild.style.width=D.load(m)/D.capacity(m)*100+'%';
  $('dropitems').hidden=!own;$('dropitems').textContent=t(discard?'Use':'Drop');$('dropitems').classList.toggle('on',discard);
  const scroll=list.scrollTop;
  list.replaceChildren();
  for(const [k,qty] of entries){
   const [name,detail,image,color]=itemInfo(k,qty,m,own);
   const b=document.createElement('button');
   b.className='item';b.disabled=k==='helmet'&&!!m.helmet||!qty||own&&discard&&k.startsWith('gun')||k.startsWith('bag')&&Number(k.slice(3))<=m.bag||k.startsWith('scope')&&m.scopes.includes(Number(k.slice(5)));b.style.setProperty('--tint',color);
   b.classList.toggle('inhand',own&&k==='gun'+m.wep);
   b.innerHTML='<span>'+image+'</span><div><strong></strong><small></small></div>';
   b.querySelector('strong').textContent=name;b.querySelector('small').textContent=discard&&!k.startsWith('gun')?t('Drop')+' · '+qty:detail;
   b.onclick=()=>choose(k);list.appendChild(b);
  }
  list.scrollTop=scroll;
 }
 $('dropitems').onclick=()=>{discard=!discard;signature=''};
 $('bag').onclick=bag;$('openloot').onclick=crate;
 $('takeall').onclick=()=>take('all');$('closebag').onclick=close;
 $('nextbox').onclick=()=>show(near[(near.indexOf(panel)+1)%near.length]);
 for(let i=0;i<2;i++)$('slot'+i).onclick=()=>equip(i);
 return {update,close,bag,crate,equip,get opened(){return !!panel}};
}
Object.assign(D,{inventory,boxName});
})(globalThis.Drop);
