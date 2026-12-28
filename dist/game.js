(function(D){
'use strict';
const $=id=>document.getElementById(id),all=q=>document.querySelectorAll(q),on=(id,fn)=>$(id).addEventListener('click',fn);
const O=D.overlay;
let seat;try{seat=window.frameElement?.getAttribute('data-dropline-seat')}catch{}
const splitSeat=seat==='0'||seat==='1';
if(splitSeat)document.body.classList.add('duoscreen');
const originalPage=splitSeat?null:'<!doctype html>'+document.documentElement.outerHTML;
let match,renderer,world,mesh,mode='home',previous='home',w,h,mobile,stamp=0,acc=0,loopID=0,backup=0;
const prefs={wins:0,best:0,sound:true,map:0,squad:false,gun:0};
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
  case "shot":pulse([113,177,140,77,90,54][e.gun],.8,[.17,.10,.2,.28,.16,.33][e.gun]);pulse([3500,2700,5200,1390,2600,4800][e.gun],.82,e.gun===3?.29:.19,true);pulse(590,.38,.32,true,.035);break;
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
 mobile=splitSeat||matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||w<=950;
 document.body.classList.toggle('mobile',mobile);
 if(match)match.me.touch=mobile;
 if(renderer){renderer.size(w,h);O.resize(w,h);if(match&&mode!=='home')draw(0)}
 clear();
}
addEventListener('resize',resize);resize();
let room=null,worldId=-1,returnTo='home',onlineResult=false;
prefs.map=D.slot(prefs.map,3);prefs.gun=D.slot(prefs.gun);prefs.squad=!!prefs.squad;
const setup=D.setup(prefs,save);
function running(){return mode==='play'||!!room?.started&&!!match&&['break','help'].includes(mode)}
function show(m){
 mode=m;clear();
 const home=['home','setup','room'].includes(m)||m==='help'&&previous==='home';
 $('lobby').hidden=!home;$('arena').hidden=home;$('lobby').inert=m!=='home';$('arena').inert=m!=='play';$('shade').hidden=m==='home'||m==='play';
 for(const id of ['help','break','score','setup','room'])$(id).hidden=m!==id;
 if(!running()){cancelAnimationFrame(loopID);clearInterval(backup);loopID=0}
 if(m==='play')$('map').classList.remove('big');
 if(running()&&!loopID){
  stamp=performance.now();acc=0;
  loopID=requestAnimationFrame(loop);
  backup=setInterval(()=>{if(running()&&(!document.hidden||room)&&performance.now()-stamp>58)frame()},42);
 }
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 $('shade').scrollTop=0;
}
function start(opts={map:prefs.map,squad:prefs.squad,guns:[prefs.gun]},me=0,seed=(Math.random()*4294967296)>>>0){
 enable();
 if(!renderer){
  renderer=new D.Surface($('world'));mesh=new D.Mesh(15000);
  renderer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();flash('Graphics paused')});
  renderer.canvas.addEventListener('webglcontextrestored',()=>{renderer=new D.Surface($('world'));resize()});
 }
 match=new D.Match(seed,mobile,{...opts,me});
 if(room)room.game=match;
 if(worldId!==match.map.id){world=D.landscape(match.map);worldId=match.map.id}
 O.reset(match.map);$('task').hidden=true;
 $('arena').setAttribute('aria-label',match.map.info.name);
 $('pausemap').textContent=match.map.info.name+' · '+(match.squad?'Squad':'Solo');
 $('pausedtitle').textContent=room?'Match menu':'Paused';
 $('onlinewarn').hidden=!room;
 $('onlinewarn').textContent=splitSeat?'Split screen continues while this menu is open.':'Online play continues while this menu is open.';
 $('break').querySelector('.leave').textContent=splitSeat?'End split screen':room?.owner?'End room for all':'Leave match';
 $('land').hidden=!!room;
 resize();draw(0);show('play');
}
function finish(){
 const win=match.place===1,team=match.squad;
 if(splitSeat){
   try{const prev=JSON.parse(localStorage.getItem('dropline.1'));if(prev)prefs.best=Math.max(prefs.best,prev.best||0)}catch{}
 }
 if(win)prefs.wins++;
 prefs.best=Math.max(prefs.best,match.me.frags);save();stats();
 $('outcome').textContent=win?(team?'Last squad standing':'Last one standing'):(team?'Squad rank':'Match complete');
 $('rank').textContent=win?'Victory':'#'+match.place+' / '+(team?4:16);
 $('cause').textContent=win?(team?'Your squad took ':'You survived ')+match.map.info.name+'.':(team?'Your squad was eliminated.':'Eliminated by '+match.me.killer);
 $('kstat').textContent=match.me.frags;$('dstat').textContent=Math.round(match.damage);
 $('tstat').textContent=O.time(match.clock);
 onlineResult=!!room;
 $('again').innerHTML=onlineResult?'Multiplayer':'<svg><use href="#chute"/></svg>Play again';
 if(splitSeat)$('again').textContent='Play again';
 if(room){const done=room;room=null;done.cb.lost=()=>{};setTimeout(()=>done.close(),650)}
 show('score');
}
function pause(){if(mode==='play')show('break')}
function resume(){if(mode==='break'){enable();show('play')}}
function help(){if(mode==='play')pause();previous=mode;show('help')}
function closeHelp(){show(previous)}
function map(){if(mode==='play')$('map').classList.toggle('big')}
function configure(tab){
 returnTo=mode==='room'?'room':'home';show('setup');setup.choose(tab);
}
function cancel(){
 room?.close();room=null;$('roomhome').hidden=false;$('waiting').hidden=true;$('connection').textContent='';
}
function home(){if(splitSeat)return parent.postMessage('leave', '*');cancel();match=null;show('home');stats()}
function multi(){cancel();match=null;show('room')}
let panes=[];
function leaveSplit(){
 for(const frame of panes)frame.remove();
 panes=[];$('two-up')?.remove();document.body.classList.remove('intwo');
 try{Object.assign(prefs,JSON.parse(localStorage.getItem('dropline.1'))||{})}catch{}
 setup.labels();home();
}
function split(){
 if(splitSeat)return;
 cancel();show('home');$('lobby').inert=true;
 const wrap=document.createElement('div');wrap.id='two-up';document.body.appendChild(wrap);
 document.body.classList.add('intwo');
 for(let i=0;i<2;i++){
  const frame=document.createElement('iframe');
  frame.setAttribute('data-dropline-seat',i);frame.title='Player '+(i+1);
  frame.srcdoc=originalPage;
  panes.push(frame);wrap.appendChild(frame);
 }
 const quit=document.createElement('button');
 quit.innerHTML='<svg><use href="#close"/></svg>';quit.setAttribute('aria-label','End split screen');
 quit.onclick=leaveSplit;wrap.appendChild(quit);
}
on('splitplay',split);
addEventListener('message',event=>{
 if(splitSeat){
  if(event.source!==parent)return;
  if(event.data?.kind==='start'&&!room){
   const opts=event.data.opts;
   const r=new D.Room(seat==='0',opts,{status(){},lost(){},roster(){},begin(){}});
   room=r;r.started=true;r.id=Number(seat);r.open=true;
   const send=body=>parent.postMessage({kind:'pass',body},'*');
   if(r.owner)r.peers=[{id:1,uid:'guest',send,queue:[],lastInput:0}];
   else r.up=send;
   start(opts,Number(seat),event.data.seed);
  }else if(event.data?.kind==='pass'&&room){
   if(room.owner)room.receive(room.peers[0],event.data.body);
   else room.client(event.data.body)
  }
  return;
 }
 const index=panes.findIndex(el=>el.contentWindow===event.source);if(index<0)return;
 if(event.data==='again'){leaveSplit();split();return}
 if(event.data==='leave'){leaveSplit();return}
 if(event.data==='ready'){
   panes[index].ready=true;
   if(panes.length===2&&panes.every(el=>el.ready)){
    const opts={map:prefs.map,squad:prefs.squad,guns:[prefs.gun,prefs.gun===1?0:1],touches:[true,true]};
    const seed=(Math.random()*4294967296)>>>0;
    for(const f of panes)f.contentWindow.postMessage({kind:'start',opts,seed},'*')
   }
 }else if(event.data?.kind==='pass')panes[1-index].contentWindow.postMessage(event.data,'*');
});
if(splitSeat)parent.postMessage('ready','*');
function enter(owner){
 const code=$('code').value.replace(/[ -]/g,'').trim().toUpperCase();
 if(!owner&&!/^[A-HJ-NP-Z2-9]{7}$/.test(code)){
  $('connection').textContent='Enter the seven characters from the host.';return;
 }
 enable();$('roomhome').hidden=true;$('waiting').hidden=false;
 $('launch').hidden=!owner;$('launch').disabled=true;$('copy').hidden=!owner;$('players').replaceChildren();
 $('roommap').textContent=owner?D.maps[prefs.map].name+' · '+(prefs.squad?'Squad':'Solo'):'Joining '+code;
 const r=new D.Room(owner,{...prefs,touch:mobile,code},{
   status:t=>{if(room===r)$('connection').textContent=t},
   lost:msg=>{if(room!==r)return;multi();$('connection').textContent=msg},
   roster:(opts,id)=>{
    if(room!==r)return;
    $('launch').disabled=opts.guns.length<2;
    $('roommap').textContent=D.maps[opts.map].name+' · '+(opts.squad?'Squad':'Solo')+' · '+opts.guns.length+'/4 joined';
    const list=$('players');list.replaceChildren();
    for(let i=0;i<4;i++){
     const el=document.createElement('div');
     if(i<opts.guns.length){
      el.textContent=['Ace','Blaze','Echo','Storm'][i]+(i===id?' · You':'')+(!i?' · Host':'');
      const sub=document.createElement('small');sub.textContent=D.weapons[opts.guns[i]].name;el.appendChild(sub);
      if(i===id)el.className='you';
     }else{el.className='empty';el.textContent='Open slot'}
     list.appendChild(el);
    }
   },
   begin:(opts,id,seed)=>{if(room===r)start(opts,id,seed)}
 });
 room=r;$('copy').firstElementChild.textContent=r.code;if(owner)r.roster();
 try{r.start()}catch{r.fail('Unable to open a room in this browser.')}
}
for(const [i,id]of ['level','team','arm'].entries())on(id,()=>configure(i));
for(const id of ['equip','exitsetup'])on(id,()=>show(returnTo));
on('friends',multi);on('configroom',()=>configure(0));on('exitroom',home);on('create',()=>enter(true));on('cancelroom',cancel);
$('joinform').onsubmit=e=>{e.preventDefault();enter(false)};
on('launch',()=>{enable();room?.launch()});
on('copy',async()=>{
 if(!room)return;
 try{await navigator.clipboard.writeText(room.code);flash('Room code copied')}
 catch{
  const sel=getSelection();sel.selectAllChildren($('copy').firstElementChild);
  flash(document.execCommand('copy')?'Room code copied':'Select and copy the room code')
 }
});
on('play',()=>start());on('again',()=>splitSeat?parent.postMessage('again','*'):onlineResult?multi():start());on('guide',help);on('how',help);on('gotit',closeHelp);on('exithelp',closeHelp);
on('pause',pause);on('resume',resume);on('map',map);
for(const b of all('.leave'))b.onclick=home;
function action(cmd,k){
 if(mode!=='play'||!match)return;
 if(cmd==='land'){if(!room)match.land();return}
 if(room&&!room.owner)room.action(cmd,k);
 else D.act(match,cmd,k);
}
for(const [el,fn] of Object.entries({land:'land',jump:'jump',heal:'heal',reloadgun:'reload',swapgun:'swap',scopebtn:'aim',bandbtn:'heal',boostbtn:'heal'}))
 on(el,()=>action(fn,el==='bandbtn'?1:el==='boostbtn'?2:undefined));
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
 if(e.button===2)action('aim');
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 const touch=e.pointerType!=='mouse'||mobile;
 const fire=isFire||(!touch&&e.button===0);
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touch,fire});
 if(fire&&match.state==='live'){
  action('shoot');$('fire').classList.add('firing');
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
 if(e.metaKey||e.ctrlKey||e.altKey)return;if(panes.length){if(e.code==='Escape')leaveSplit();return}
 const k=e.code;
 if(e.target instanceof HTMLButtonElement&&(k==='Enter'||(mode!=='play'&&k==='Space')))return;
 if(mode==='home'&&k==='Enter'){start();return}
 if(mode==='setup'&&k==='Escape'){show(returnTo);return}
 if(mode==='room'&&k==='Escape'){home();return}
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
 if(cmd)action(cmd);if(k==='KeyB')action('heal',1);if(k==='KeyV')action('heal',2);
 if(k==='KeyH')help();
 if(k==='KeyM')map();
 if(k==='KeyF'&&match.state==='live')action('shoot');
 if(k==='Enter')action('land');
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',()=>{if(!room)pause();else clear()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(!room)pause();else clear()}});
function draw(dt){
 const g=match,c=D.setCamera(g.camera(),w,h);
 O.skybox(c);D.actors(mesh,g,c,g.clock+4.4-g.drop);renderer.send(c,world,mesh);O.sights(g,c);O.status(g,dt);
}
function frame(){
 const now=performance.now(),dt=Math.min(.48,(now-stamp)/1000);
 if(dt<.006||!running())return;stamp=now;
 const key=k=>Number(keys.has(k));
 const input={x:jx+key('KeyD')-key('KeyA'),z:jz+key('KeyW')-key('KeyS'),turn:key('ArrowRight')-key('ArrowLeft'),
  tilt:key('ArrowUp')-key('ArrowDown'),fire:keys.has('KeyF')||[...pointers.values()].some(p=>p.fire),
  sprint:sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')};
 const guest=room&&!room.owner;
 acc+=dt;
 while(acc>=1/60){
  if(guest){
   if(match.state!=='over'){match.drive(1/60,input,true);match.fade(1/60)}
  }else match.step(1/60,input,room?.inputs);
  acc-=1/60;
 }
 if(guest)room.sendInput(input);
 else if(room)room.transmit(match,match.events);
 for(const e of match.events)if(e.to===match.index||e.to===-1){O.message(e,match);sound(e)}
 match.events.length=0;
 if(mode==='play'||match.state==='over')draw(dt);
 if(match.state==='over')finish();
}
function loop(){if(!running())return;frame();if(running())loopID=requestAnimationFrame(loop)}
addEventListener('pagehide',()=>room?.close());
})(globalThis.Drop);
