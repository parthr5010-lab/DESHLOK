(function(D){
'use strict';
const $=id=>document.getElementById(id),all=q=>document.querySelectorAll(q),on=(id,fn)=>$(id).addEventListener('click',fn);
const O=D.overlay;
let match,renderer,world,mesh,mode='home',previous='home',w,h,mobile,stamp=0,acc=0,loopID=0,backup=0;
const prefs={wins:0,best:0,sound:true};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('dropline.1'))||{})}catch{}
function save(){try{localStorage.setItem('dropline.1',JSON.stringify(prefs))}catch{}}
function stats(){
 $('wins').textContent=prefs.wins;$('best').textContent=prefs.best;
 for(const b of all('.audio')){
  b.setAttribute('aria-label',prefs.sound?'Mute sound':'Enable sound');
  b.querySelector('use').setAttribute('href',prefs.sound?'#audio':'#mute');
 }
}
stats();
// Brief non-musical sound effects made from filtered noise and transient pulses.
let ac,noise,bus;
function enable(){
 if(!prefs.sound)return;
 try{
  if(!ac){
   ac=new (window.AudioContext||window.webkitAudioContext)();
   bus=ac.createGain();bus.gain.value=.52;bus.connect(ac.destination);
   noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.4),ac.sampleRate);
   const data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=2*Math.random()-1;
  }
  if(ac.state==='suspended')ac.resume().catch(()=>{});
 }catch{}
}
function sound(e){
 if(!prefs.sound||!ac||!bus||!noise||ac.state!=='running')return;
 function pulse(freq,vol,len,rattle=false,delay=0){
  const t=ac.currentTime+delay,node=rattle?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain();
  if(rattle){
    node.buffer=noise;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=freq;
    node.connect(f);f.connect(gain);
  }else{
   node.type='triangle';node.frequency.setValueAtTime(freq,t);node.frequency.exponentialRampToValueAtTime(Math.max(20,freq*.23),t+len);node.connect(gain);
  }
  gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(vol,t+.002);
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);gain.connect(bus);node.start(t);node.stop(t+len+.01);
 }
 switch(e.type){
  case 'shot':pulse(e.gun===1?177:113,.8,.17);pulse(e.gun===2?5200:3500,.82,.19,true);pulse(590,.38,.32,true,.035);break;
  case 'enemy':pulse(1450,Math.max(.012,.26-e.d*.005),.22,true);break;
  case 'land':case 'hurt':pulse(105,.4,.22);pulse(515,.4,.3,true);break;
  case 'step':pulse(450,.24,.11,true);break;
  case 'heal':case 'reload':pulse(2800,.37,.087,true);pulse(920,.38,.15,true,.16);break;
  case 'frag':pulse(1980,.4,.15,true);pulse(133,.51,.27);break;
  case 'change':case 'pickup':pulse(2950,.25,.095,true);pulse(800,.135,.074);break;
 }
}
function flash(t){
 $('flash').textContent=t;$('flash').hidden=false;
 clearTimeout(flash.id);flash.id=setTimeout(()=>$('flash').hidden=true,2000);
}
for(const b of all('.audio'))b.onclick=()=>{
 prefs.sound=!prefs.sound;save();stats();
 if(prefs.sound){enable();sound({type:'pickup'})}
 if(bus)bus.gain.value=prefs.sound?.52:0;
};
for(const b of all('.full')){
 if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)b.hidden=true;
 b.onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else{
    await document.documentElement.requestFullscreen();
    if(mobile&&screen.orientation?.lock)screen.orientation.lock('landscape').catch(()=>{});
   }
  }catch{flash('Full screen unavailable in this browser')}
 };
}
document.addEventListener('fullscreenchange',()=>{
 for(const b of all('.full')){
  b.setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');
  b.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand');
 }
 resize();
});
const keys=new Set(),pointers=new Map();
let stickId=null,jx=0,jz=0,sprint=false;
function resetStick(){
 stickId=null;jx=jz=0;sprint=false;$('nub').style.transform='none';
}
function clear(){
 keys.clear();pointers.clear();resetStick();$('fire').classList.remove('firing');
}
function resize(){
 w=innerWidth;h=innerHeight;
 mobile=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||w<=950;
 document.body.classList.toggle('mobile',mobile);
 if(match)match.touch=mobile;
 if(renderer){renderer.size(w,h);O.resize(w,h);if(match&&mode!=='home')draw(0)}
 clear();
}
addEventListener('resize',resize);resize();
function show(m){
 mode=m;clear();
 const home=m==='home'||m==='help'&&previous==='home';
 $('lobby').hidden=!home;$('arena').hidden=home;$('lobby').inert=m!=='home';$('arena').inert=m!=='play';$('shade').hidden=m==='home'||m==='play';
 for(const id of ['help','break','score'])$(id).hidden=m!==id;
 if(m!=='play'){cancelAnimationFrame(loopID);clearInterval(backup)}
 if(m==='play'){
  $('map').classList.remove('big');stamp=performance.now();acc=0;
  loopID=requestAnimationFrame(loop);
  backup=setInterval(()=>{if(mode==='play'&&!document.hidden&&performance.now()-stamp>58)frame()},42);
 }
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
}
function start(){
 enable();
 if(!renderer){
  renderer=new D.Surface($('world'));mesh=new D.Mesh(15000);
  renderer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();flash('Graphics paused')});
  renderer.canvas.addEventListener('webglcontextrestored',()=>{renderer=new D.Surface($('world'));resize()});
 }
 match=new D.Match((Math.random()*4294967296)>>>0,mobile);
 if(!world)world=D.landscape(match.map);
 O.reset(match.map);$('task').hidden=true;
 resize();draw(0);show('play');
}
function finish(e){
 const win=match.place===1;
 if(win)prefs.wins++;
 prefs.best=Math.max(prefs.best,match.me.frags);save();stats();
 $('outcome').textContent=win?'Last one standing':'Match complete';
 $('rank').textContent=win?'Victory':'#'+match.place+' / 16';
 $('cause').textContent=win?'You survived Copper Bay.':'Eliminated by '+e.who;
 $('kstat').textContent=match.me.frags;$('dstat').textContent=Math.round(match.damage);
 $('tstat').textContent=O.time(match.clock);show('score');
}
function pause(){if(mode==='play')show('break')}
function resume(){if(mode==='break'){enable();show('play')}}
function help(){if(mode==='play')pause();previous=mode;show('help')}
function closeHelp(){show(previous)}
function map(){if(mode==='play')$('map').classList.toggle('big')}
on('play',start);on('again',start);on('guide',help);on('how',help);on('gotit',closeHelp);on('exithelp',closeHelp);
on('pause',pause);on('resume',resume);on('map',map);
for(const b of all('.leave'))b.onclick=()=>{show('home');match=null;stats()};
for(const [el,fn] of Object.entries({land:'land',jump:'jump',heal:'heal',reloadgun:'reload',swapgun:'swap',scopebtn:'aim'}))
 on(el,()=>{if(mode==='play')match[fn]()});
function aim(e){
 const drag=pointers.get(e.pointerId);
 if(!drag||mode!=='play')return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
 drag.x=e.clientX;drag.y=e.clientY;
 const scale=(1-.56*match.zoom)*(drag.touch?2.38/Math.max(352,Math.min(w,h)):.00285);
 match.look(dx*scale,-dy*scale*.77);
}
function press(e,isFire){
 if(mode!=='play')return;
 if(e.target===$('look')&&$('map').classList.contains('big')){map();return}
 if(e.button===2)match.aim();
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 const touch=e.pointerType!=='mouse'||mobile;
 const fire=isFire||(!touch&&e.button===0);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touch,fire});
 if(fire&&match.state==='live'){
  match.shoot();$('fire').classList.add('firing');
 }
}
function up(e){
 pointers.delete(e.pointerId);if(e.pointerId===stickId)resetStick();
 if(![...pointers.values()].some(p=>p.fire))$('fire').classList.remove('firing');
}
for(const id of ['fire','look']){
 $(id).onpointerdown=e=>press(e,id==='fire');$(id).onpointermove=aim;
}
function steer(e){
 if(e.pointerId!==stickId)return;
 const r=$('stick').getBoundingClientRect(),radius=r.width*.46;
 const x=(e.clientX-r.left-r.width/2)/radius,z=(r.top+r.height/2-e.clientY)/radius;
 const size=Math.hypot(x,z),scale=Math.max(1,size);
 jx=x/scale;jz=z/scale;sprint=size>.93;
 $('nub').style.transform='translate('+jx*radius*.71+'px,'+-jz*radius*.71+'px)';
}
$('stick').onpointerdown=e=>{
 if(stickId!==null||mode!=='play')return;
 e.preventDefault();stickId=e.pointerId;e.currentTarget.setPointerCapture(stickId);steer(e);
};
$('stick').onpointermove=steer;
for(const e of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(e,up,true);
document.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 const k=e.code;
 if(e.target instanceof HTMLButtonElement&&(k==='Enter'||(mode!=='play'&&k==='Space')))return;
 if(mode==='home'&&k==='Enter'){start();return}
 if(mode==='help'&&k==='Escape'){closeHelp();return}
 if(!['break','play'].includes(mode))return;
 if(k==='KeyP'||k==='Escape'){
  if(e.repeat)return;
  e.preventDefault();
  if(mode==='play'&&$('map').classList.contains('big'))map();
  else mode==='play'?pause():resume();
  return;
 }
 if(mode!=='play')return;
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 const cmd={KeyQ:'aim',KeyE:'heal',KeyR:'reload',Digit1:'swap',Digit2:'swap',Space:'jump'}[k];
 if(cmd)match[cmd]();
 if(k==='KeyH')help();
 if(k==='KeyM')map();
 if(k==='KeyF'&&match.state==='live')match.shoot();
 if(k==='Enter')match.land();
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
function draw(dt){
 const g=match,c=D.setCamera(g.camera(),w,h);
 O.skybox(c);D.actors(mesh,g,c,g.clock+4.4-g.drop);renderer.send(c,world,mesh);O.sights(g,c);O.status(g,dt);
}
function frame(){
 const now=performance.now(),dt=Math.min(.48,(now-stamp)/1000);
 if(dt<.006||mode!=='play')return;stamp=now;
 const key=k=>Number(keys.has(k));
 const input={x:jx+key('KeyD')-key('KeyA'),z:jz+key('KeyW')-key('KeyS'),turn:key('ArrowRight')-key('ArrowLeft'),
  tilt:key('ArrowUp')-key('ArrowDown'),fire:keys.has('KeyF')||[...pointers.values()].some(p=>p.fire),
  sprint:sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')};
 acc+=dt;while(acc>=1/60){match.step(1/60,input);acc-=1/60}
 let end=null;
 for(const e of match.events){
  O.message(e,match);sound(e);if(e.type==='end')end=e;
 }
 match.events.length=0;
 draw(dt);if(end)finish(end);
}
function loop(){if(mode!=='play')return;frame();if(mode==='play')loopID=requestAnimationFrame(loop)}
})(globalThis.Drop);
