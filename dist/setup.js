(function(D){
'use strict';
const {t}=D.locale;
const $=id=>document.getElementById(id);
const gunPaths=[
 'M2 13h12l4-4h11V7h21v3h20v2h23v3H68v2H46l2 9h-8l-4-9h-6l-4 8h-5l2-9-7 1-14 5zM35 2h10v4H35z',
 'M12 12h15l2-5h35v4h16v5H63v3h-8v8h-7v-9H37l-2 8h-7v-9H17v4h-5zM32 3h19v3H32z',
 'M1 11h15l5-3h30l8 2h36v3H69v2H47l-2 8h-7l-2-8H25l-3 9h-5l2-9H9l-8 5zM21 1h18l6 2v3H21z',
 'M3 15l21-6h59v4H64v4H43v-2H28l-4 10h-6l2-8-16 7zM45 18h18v2H45zM80 7h4v2h-4z',
 'M1 10h20V6h36v3h13v2h23v4H70v3h-5l5 9h-3l-6-9h-8v9H34V17h-9l-3 9h-6l2-10H9l-8 5zM28 1h18v4H28z',
 'M1 13h15l9-4h31v1h31V8h8v6H56v1H39v6h-6v-6h-5l-5 8h-6l2-8L1 22zM19 2h8v1h12V1h9v6H19zM58 15h3l7 10h-3z'
];
function silhouette(i){
 return '<svg viewBox="0 0 96 29" class="rifle" aria-hidden="true"><path d="'+gunPaths[i]+'"/></svg>';
}
const mapsCache=[];
function preview(i){
 if(mapsCache[i])return mapsCache[i];
 const canvas=document.createElement('canvas'),w=390,h=204;
 canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d'),g=new D.Match(57,true,{map:i});
 const gradient=ctx.createLinearGradient(0,0,0,h*.4);
 D.maps[i].sky.forEach((color,n)=>gradient.addColorStop(n/3,color));ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 const cam=D.setCamera(g.camera(),w,h);cam.x=-1;cam.y=19;cam.z=-73;
 const scene=D.landscape(g.map);
 const cpu=new D.Scanline(document.createElement('canvas'));cpu.canvas.width=w;cpu.canvas.height=h;cpu.resize(w,h);
 cpu.render(cam,scene,new D.Mesh());ctx.drawImage(cpu.canvas,0,0);
 mapsCache[i]=canvas;return canvas;
}
function setup(prefs,apply){
 const tabs=document.querySelectorAll('.tabs button');
 function labels(){
  $('levelname').textContent=D.maps[prefs.map].name;
  $('teamname').textContent=t(prefs.squad?'Squad':'Solo');
  const gun=D.weapons[prefs.gun];
  $('armname').textContent=gun.name+' '+gun.type;
  $('configroom').firstElementChild.textContent=D.maps[prefs.map].name+'  ·  '+t(prefs.squad?'Squad':'Solo')+'  ·  '+gun.name;
 }
 function choose(tab){
  const box=$('choices');box.replaceChildren();box.className=['maps','modes','weapons'][tab];
  tabs.forEach((el,j)=>el.setAttribute('aria-pressed',j===tab));
  const current=[prefs.map,Number(prefs.squad),prefs.gun][tab];
  const items=[D.maps,['Solo','Squad'],D.weapons][tab];
  items.forEach((item,i)=>{
    const b=document.createElement('button');b.className='option';b.setAttribute('aria-pressed',i===current);
    if(tab===0){
     b.appendChild(preview(i));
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
  })
 }
 tabs.forEach((b,i)=>b.onclick=()=>choose(i));
 labels();return {choose,labels};
}
Object.assign(D,{setup,silhouette});
})(globalThis.Drop);
