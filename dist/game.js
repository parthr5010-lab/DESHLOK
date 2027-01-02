(function(D){
'use strict';
const $=id=>document.getElementById(id),all=q=>document.querySelectorAll(q),on=(id,fn)=>$(id).addEventListener('click',fn);
const O=D.overlay;
const stage=$('stage'),{t}=D.locale;
const hosted=!!document.querySelector('meta[name="match-service"]');
const directTip=$('joinHelp').textContent;
function connectionLabels(){
 $('linkMode').hidden=!hosted;
 $('joinHelp').textContent=t(hosted&&$('transport').value==='server'?'Send your code or invite link. Rejoin with the same browser tab after a temporary disconnect.':directTip);
 if(hosted)$('connectionGuide').textContent=t('Find match uses the game server. Private rooms can also use a direct connection. Online matches have no bots.');
}
$('transport').onchange=connectionLabels;
let sideways=false,inv,room=null,languageFrom='home';
let match,renderer,world,mesh,mode='home',previous='home',w,h,mobile,stamp=0,acc=0,loopID=0,backup=0;
const prefs={km:2,voice:true,wins:0,best:0,sound:true,map:0,squad:false,gun:0};
// Some embedded browsers allow session storage but block local storage.
const storeKey=GameBrand.saves;
for(const name of ['localStorage','sessionStorage']){
 try{
   const data=JSON.parse(window[name].getItem(storeKey));
   if(data&&typeof data==='object'){Object.assign(prefs,data);break}
 }catch{}
}
const video=D.graphics(prefs.video);
function setDisplay(){
 const v=prefs.video={detail:$('detail').value,frameCap:Number($('frameCap').value),fpp:$('pointOfView').value==='first',
   resolution:Number($('resolution').value),adaptive:$('adaptive').checked,mirrors:$('mirrors').checked};
 $('graphics').classList.toggle('expanded',v.detail==='custom');
 if(match)match.me.fpp=v.fpp;
 renderer?.configure(v);worldId=null;save();
}
for(const id of ['detail','frameCap','pointOfView','resolution','adaptive','mirrors']){
 const el=$(id);
 if(el.type==='checkbox')el.checked=video[id];
 else el.value=id==='pointOfView'?(video.fpp?'first':'third'):String(video[id]);
 el.onchange=setDisplay;
}
$('graphics').classList.toggle('expanded',video.detail==='custom');
prefs.lighting=D.lightMode(prefs.lighting,prefs.night);
function save(){
 prefs.night=prefs.lighting==='night';
 for(const name of ['localStorage','sessionStorage']){
  try{window[name].setItem(storeKey,JSON.stringify(prefs));return}catch{}
 }
}
function stats(){
 $('voice').setAttribute('aria-pressed',prefs.voice);
 $('voice').setAttribute('aria-label',t(prefs.voice?'Mute voice':'Enable voice'));
 $('wins').textContent=prefs.wins;$('best').textContent=prefs.best;
 for(const b of all('.audio')){
  b.setAttribute('aria-label',t(prefs.sound?'Mute sound':'Enable sound'));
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
// One local sound bank. Each cue is played independently on its game event.
const cues=[[0,3.68],[4,1.93],[6.2,1.57],[7.98,1.75],[9.93,3.11],[13.3,2.01],[15.46,1.68],[17.5,1.32],[19.02,2],[21.33,1.58],[23.23,1.88],[25.42,1.94]];
let recording,liveVoice,loading=null,voiceToken=0,airAudio,airMode=0;
function preload(){
 if(!ac||loading)return;
 loading=(async()=>{
   const el=$('broadcast').getAttribute('src');
   const raw=el.startsWith('data:')?Uint8Array.from(atob(el.split(',')[1]),n=>n.charCodeAt(0)).buffer:await (await fetch(el)).arrayBuffer();
   recording=await ac.decodeAudioData(raw);
 })().catch(()=>{loading=null});
}
function silence(){
 voiceToken++;try{liveVoice?.stop()}catch{}liveVoice=null;
}
async function radio(index){
 if(!prefs.voice||!prefs.sound||!ac||document.hidden)return;
 silence();const key=voiceToken;preload();await loading;
 if(voiceToken!==key||!recording||!prefs.voice||!prefs.sound)return;
 liveVoice=ac.createBufferSource();liveVoice.buffer=recording;
 const vol=ac.createGain();vol.gain.value=1.42;liveVoice.connect(vol);vol.connect(bus);
 const [at,duration]=cues[index];liveVoice.start(0,at,duration);
}
function airSound(mode,speed=0){
 if(!prefs.sound||!ac||!noise||document.hidden)mode=0;
 if(airMode===mode){
  if(mode===5)for(const [i,osc] of airAudio.sources.entries())if(i)
   osc.frequency.setTargetAtTime((38+Math.abs(speed)*3.2)*i,ac.currentTime,.09);
  return;
 }
 airMode=mode;
 if(airAudio){
  const {vol,sources}=airAudio;vol.gain.setTargetAtTime(0,ac.currentTime,.052);
  for(const node of sources)node.stop(ac.currentTime+.28);airAudio=null;
 }
 if(!mode)return;
 const vol=ac.createGain(),sources=[];vol.gain.value=.0001;vol.connect(bus);
 vol.gain.setTargetAtTime(mode===3?.26:mode===2?.33:mode===4?.052:.14,ac.currentTime,.15);
 const wind=ac.createBufferSource(),filter=ac.createBiquadFilter();
 wind.buffer=noise;wind.loop=true;filter.type='lowpass';filter.frequency.value=[0,1140,2420,620,4100,395][mode];
 wind.connect(filter);filter.connect(vol);wind.start();sources.push(wind);
 if(mode===3||mode===5)for(const hz of (mode===5?[38,76,114]:[52,54.8,105,156])){
  const osc=ac.createOscillator(),gain=ac.createGain();osc.frequency.value=hz;
  gain.gain.value=hz<60?.268:.059;osc.connect(gain);gain.connect(vol);osc.start();sources.push(osc);
 }
 airAudio={vol,sources};
}
on('voice',()=>{prefs.voice=!prefs.voice;save();stats();silence();if(prefs.voice&&prefs.sound){enable();radio(2)}});
function callout(e){
 const cue={exit:2,chute:3,land:4,reload:7}[e.type];
 if(e.type==='voice')radio(e.line);
 else if(cue!==undefined)radio(cue);
 else if(e.type==='notice'&&e.text==='Zone closing')radio(5);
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
  gain.gain.exponentialRampToValueAtTime(.0001,t+len);if(Number.isFinite(e.bearing)&&ac.createStereoPanner&&match){
   const pan=ac.createStereoPanner();pan.pan.value=Math.sin(e.bearing-match.view.yaw-(orbit?.yaw||0));gain.connect(pan);pan.connect(bus)
  }else gain.connect(bus);node.start(t);node.stop(t+len+.01);
 }
 const gun=D.weapons[e.gun]?.base??e.gun;
 switch(e.type){
  case "shot":pulse([113,177,140,77,90,54][gun],.8,[.17,.10,.2,.28,.16,.33][gun]);pulse([3500,2700,5200,1390,2600,4800][gun],.82,e.gun===3?.29:.19,true);pulse(590,.38,.32,true,.035);break;
  case 'foot':pulse(370,Math.max(.03,.33-e.d*.011),.12,true);break;
  case 'enemy':pulse(1450,Math.max(.012,.26-e.d*.005),.22,true);break;
  case 'land':case 'hurt':pulse(105,.4,.22);pulse(515,.4,.3,true);break;
  case 'step':pulse(450,.24,.11,true);break;
  case 'heal':case 'reload':pulse(2800,.37,.087,true);pulse(920,.38,.15,true,.16);break;
  case 'frag':pulse(1980,.4,.15,true);pulse(133,.51,.27);break;
  case 'change':case 'pickup':pulse(2950,.25,.095,true);pulse(800,.135,.074);break;
 }
}
function flash(t){
 $('flash').textContent=D.locale.t(t);$('flash').hidden=false;
 clearTimeout(flash.id);flash.id=setTimeout(()=>$('flash').hidden=true,2000);
}
for(const b of all('.audio'))b.onclick=()=>{
 prefs.sound=!prefs.sound;save();stats();
 if(prefs.sound){enable();sound({type:'pickup'})}
 if(bus)bus.gain.value=prefs.sound?.52:0;if(!prefs.sound){silence();airSound(0)}
};
// Start in the dimensions provided by the host. A real tap can expand the browser.
const nativeApp=!!document.querySelector('meta[name="deshlok-native"]');
$('appInfo').hidden=!nativeApp;
const fullAllowed=!nativeApp&&!!document.fullscreenEnabled&&!!document.documentElement.requestFullscreen;
let opening=false;
function syncFull(){
 for(const b of all('.full')){
  b.hidden=!fullAllowed;
  b.setAttribute('aria-label',t(document.fullscreenElement?'Exit full screen':'Full screen'));
  b.querySelector('use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand');
 }
}
function lockLandscape(){
 if(!screen.orientation?.lock||!mobile)return;
 try{screen.orientation.lock('landscape').catch(()=>{})}catch{}
}
async function expand(manual=false){
 if(opening)return;
 if(document.fullscreenElement){lockLandscape();return}
 if(!fullAllowed){lockLandscape();return}
 opening=true;
 try{
   await document.documentElement.requestFullscreen({navigationUI:'hide'});
   lockLandscape();
 }catch{
   lockLandscape();
   if(manual)flash('Full screen unavailable in this browser');
 }finally{opening=false;syncFull();resize()}
}
for(const b of all('.full'))b.onclick=async()=>{
 if(document.fullscreenElement){try{await document.exitFullscreen()}catch{}}
 else expand(true);
};
document.addEventListener('fullscreenchange',()=>{
 syncFull();if(document.fullscreenElement)lockLandscape();scheduleResize();
});
syncFull();
const keys=new Set(),pointers=new Map();
const controls=D.Controls.create(flash),held=new Map();
let orbit=null,lastSeat=-1,lastKnock=false,wheel=0;
const firing=()=>keys.has('KeyF')||Array.from(pointers.values()).some(p=>p.fire);
function endEye(){orbit=null;$('eye').classList.remove('active')}
function startEye(pointer){
 if(orbit||mode!=='play'||inv.opened||$('map').classList.contains('big'))return;
 orbit={pointer,yaw:0,pitch:match.view.air?-.6:-.17,target:match.view.i};
 $('eye').classList.add('active');
}
on('pauseHUD',()=>controls.edit($('shade'),match?.wep));
on('editHUD',()=>controls.edit($('lobby')));
on('prevView',()=>match.watch(-1));on('nextView',()=>match.watch(1));
let stickId=null,jx=0,jz=0,sprint=false;
function resetStick(){
 stickId=null;jx=jz=0;sprint=false;$('stick').classList.remove('running');$('nub').style.transform='none';
}
function clear(){
 keys.clear();pointers.clear();resetStick();endEye();wheel=0;
 for(const id of held.keys())$(id).classList.remove('active');
 held.clear();$('fire').classList.remove('firing');$('carFire').classList.remove('active');
}
let pendingResize=0;
function scheduleResize(){
 if(!pendingResize)pendingResize=requestAnimationFrame(()=>{pendingResize=0;resize()});
}
function resize(force=false){
 const frame=D.landscapeFrame(innerWidth,innerHeight,window.visualViewport);
 if(!frame)return;
 const change=sideways!==frame.turned||frame.w!==w||frame.h!==h;
 sideways=frame.turned;w=frame.w;h=frame.h;
 stage.style.left=frame.left+'px';stage.style.top=frame.top+'px';
 stage.classList.toggle('sideways',sideways);
 stage.style.width=w+'px';stage.style.height=h+'px';
 mobile=sideways||matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0||w<=980||h<540;
 document.body.classList.toggle('mobile',mobile);
 if(match)match.me.touch=mobile;
 if(renderer&&match&&(force===true||change||renderer.width!==w||renderer.height!==h)){
  renderer.size(w,h);O.resize(w,h);if(mode==='play'||mode==='break')draw(0)
 }
 if(change){clear();controls.resize(w,h,sideways)}
}
addEventListener('resize',scheduleResize);
addEventListener('pageshow',scheduleResize);
window.visualViewport?.addEventListener('resize',scheduleResize);
window.visualViewport?.addEventListener('scroll',scheduleResize);
screen.orientation?.addEventListener?.('change',scheduleResize);
resize();
if(matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: standalone)').matches)lockLandscape();
let nextFrame=0,worldId=-1,returnTo='home',onlineResult=false;
prefs.km=2;
prefs.teamSize=[1,2,4].includes(prefs.teamSize)?prefs.teamSize:prefs.squad?4:1;
prefs.squad=prefs.teamSize>1;
if(!D.India.tile(prefs.arena))prefs.arena=D.India.rows[0].id;
prefs.map=D.slot(prefs.map,3);prefs.gun=D.slot(prefs.gun);prefs.squad=!!prefs.squad;
prefs.appearance=D.Wardrobe.clean(prefs.appearance);
const setup=D.setup(prefs,save),dresser=D.dresser(prefs,save);
inv=D.inventory(()=>match,action,()=>$('map').classList.remove('big'));
function running(){return mode==='play'||!!room?.started&&!!match&&['break','help','languages'].includes(mode)}
function show(m){
 controls.close();
 if(mode==='setup'&&m!=='setup'){
  setup.close();scheduleResize();if(document.fullscreenElement)lockLandscape();
 }
 $('calls').hidden=true;
 $('map').classList.remove('big');$('mapinfo').hidden=true;
 if(mode==='clothes')dresser.stop();
 if(mode==='training'&&m!=='training'){
  practiceRequest++;D.motion.loading(false);practiceBusy=false;$('trainNow').disabled=false;
 }
 mode=m;clear();inv?.close();if(m!=='play'){airSound(0);silence()}
 const home=['home','setup','room','training','clothes'].includes(m)||m==='help'&&previous==='home'||m==='languages'&&languageFrom==='home';
 $('lobby').hidden=!home;$('arena').hidden=home;$('lobby').inert=m!=='home';$('arena').inert=m!=='play';$('shade').hidden=m==='home'||m==='play';
 for(const id of ['help','break','score','setup','room','languages','training','clothes'])$(id).hidden=m!==id;
 D.motion.show(m);
 if(!running()){cancelAnimationFrame(loopID);clearInterval(backup);loopID=0}

 if(running()&&!loopID){
  stamp=performance.now();nextFrame=stamp;acc=0;
  loopID=requestAnimationFrame(loop);
  backup=setInterval(()=>{if(running()&&(!document.hidden||room)&&performance.now()-stamp>58)frame()},42);
 }
 if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
 $('shade').scrollTop=0;
}
function pauseLabels(){
 if(!match)return;
 const guest=room&&!room.owner;
 $('pausemap').textContent=match.map.info.name+' · '+match.map.km+' km · '+t(D.India.teamName(match.teamSize));
 D.highlight($('liveLights'),match.lighting,!!guest);
 $('timehelp').textContent=guest?t('The host controls the time of day.'):match.lighting==='auto'?t('Changes every 30 seconds'):'';
 $('break').dataset.light=match.map.night?'night':'day';
 $('pausedtitle').textContent=t(room?'Match menu':'Paused');
 $('onlinewarn').hidden=!room;
 $('break').querySelector('.leave').textContent=t(room?.owner&&!room.remote?'End room for all':'Leave match');
}
// Changing the clock never replaces the match, the inventory or a marked point.
for(const button of all('#liveLights button'))button.onclick=()=>{
 if(!match||mode!=='break'||room&&!room.owner)return;
 const next=button.dataset.light;
 if(next!==match.lighting){
  match.setLighting(next);
  prefs.lighting=next;save();setup.labels();
  pauseLabels();draw(0);
  if(room?.remote)room.action('light',next);else if(room)room.transmit(match,[]);
 }
};
function language(){
 languageFrom=mode;
 show('languages');
}
for(const b of all('.language'))b.onclick=language;
on('closeLang',()=>show(languageFrom));
for(const b of all('#langopts button'))b.onclick=()=>{
 D.locale.set(b.dataset.lang);
 stats();syncFull();setup.labels();connectionLabels();pauseLabels();
 if(match)O.localize();
 show(languageFrom);
 if(match)draw(0);
};
function start(opts,me,seed,practice=false){
 if(!opts.arena||!practice&&(!room||!room.started))return;
 opts={...opts,training:practice===true};
 $('ping').hidden=!room?.remote;$('ping').textContent='';
 $('comms').hidden=!room?.remote||opts.teamSize<2;$('calls').hidden=true;
 $('practiceFlag').hidden=!practice;
 $('practiceFlag').textContent=practice?t(opts.teamSize===4?'Bot squad':'Bot training')+' · '+t(['Easy','Medium','Hard'][opts.difficulty]):'';
 enable();
 if(!renderer){
  renderer=new D.Surface($('world'));mesh=new D.Mesh(15000);
  renderer.canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();pause();flash('Graphics paused')});
  renderer.canvas.addEventListener('webglcontextrestored',()=>{renderer=new D.Surface($('world'));renderer.configure(prefs.video);worldId=null;resize()});
 }
 renderer.configure(prefs.video);
 match=new D.Match(seed,mobile,{...opts,me});match.me.fpp=renderer.settings.fpp;lastSeat=-1;
 if(room)room.game=match;
 worldId=null;world=null;
 O.reset(match.map);$('task').hidden=true;
 $('arena').setAttribute('aria-label',match.map.info.name);
 pauseLabels();
 $('land').hidden=false;
 show('play');resize(true);radio(0);
}
function finish(){
 const win=match.place===1,team=match.squad;
 if(!match.training){
  if(win)prefs.wins++;
  prefs.best=Math.max(prefs.best,match.me.frags);prefs.matches=(prefs.matches||0)+1;
  prefs.xp=(prefs.xp||0)+25+match.me.frags*20+(win?100:0);
  save();stats()
 }
 $('outcome').textContent=t(win?(team?'Last squad standing':'Last one standing'):(team?'Squad rank':'Match complete'));
 $('rank').textContent=win?t('Victory'):'#'+match.place+' / '+Math.ceil(match.actors.length/match.teamSize);
 $('cause').textContent=win?t(team?'Your squad took {0}.':'You survived {0}.',match.map.info.name):(team?t('Your squad was eliminated.'):t('Eliminated by {0}',t(match.me.killer)));
 $('kstat').textContent=match.me.frags;$('dstat').textContent=Math.round(match.damage);
 $('tstat').textContent=O.time(match.clock);
 onlineResult=!!room;
 $('again').innerHTML=onlineResult?t('Multiplayer'):'<svg><use href="#chute"/></svg>'+t('Play again');
 if(room){const done=room;room=null;done.cb.lost=()=>{};setTimeout(()=>done.close(),650)}
 show('score');radio(win?10:11);
}
function pause(){if(mode==='play'){pauseLabels();show('break')}}
function resume(){if(mode==='break'){if(mobile)expand();enable();show('play')}}
function help(){if(mode==='play')pause();previous=mode;show('help')}
function closeHelp(){show(previous)}
function map(){if(mode==='play'){clear();inv.close();$('map').classList.toggle('big')}}
function configure(tab){
 if(mode!=='room'&&mode!=='home')return;
 returnTo=mode;show('setup');setup.choose(tab);
 if(mobile&&tab===0)expand();
}
let connectionNumber=0;
function cancel(){
 connectionNumber++;$('soloSquad').hidden=true;$('shareURL').hidden=true;$('shareURL').value='';$('roomtitle').textContent=t('Private room');
 room?.close();room=null;$('roomhome').hidden=false;$('waiting').hidden=true;$('connection').textContent='';
}
function home(){cancel();match=null;show('home');stats()}
function multi(){cancel();match=null;show('room');connectionLabels()}
$('callMenu').onclick=()=>{$('calls').hidden=!$('calls').hidden};
all('#calls button').forEach((b,i)=>b.onclick=()=>{if(room?.remote&&mode==='play')room.action('call',i);$('calls').hidden=true});
const shareURL=$('shareURL');
shareURL.onclick=()=>shareURL.select();
on('invite',async()=>{
 if(!room||!room.code||room.quick)return;
 const url=new URL(location.pathname,location.origin);
 url.hash=(room.remote?'room=':'direct=')+room.code;
 const sender=room;
 shareURL.value=url.href;shareURL.hidden=false;
 try{
  await navigator.clipboard.writeText(url.href);
  if(room===sender)flash('Invite link copied')
 }catch{
  if(room!==sender)return;
  shareURL.focus();shareURL.select();
  let copied=false;try{copied=document.execCommand('copy')}catch{}
  flash(copied?'Invite link copied':'Select the link to copy it.')
 }
});
async function enter(owner,quick=false,resuming=false){
 if(!navigator.onLine&&!resuming){
  $('connection').textContent=t('You are offline. Try bot training or reconnect.');return;
 }
 const number=++connectionNumber;
 const code=$('code').value.replace(/[ -]/g,'').trim().toUpperCase();
 if(!owner&&!/^[A-HJ-NP-Z2-9]{7}$/.test(code)){
  $('connection').textContent=t('Enter the seven characters from the host.');return;
 }
 if(!resuming&&(!owner||quick))expand();
 enable();$('roomhome').hidden=true;$('waiting').hidden=false;
 $('roomtitle').textContent=t(quick?'Find match':'Private room');$('needplayers').textContent='';
 $('launch').hidden=!owner||quick;$('launch').disabled=true;$('copy').hidden=!owner||quick;$('players').replaceChildren();
 $('roommap').textContent=owner?D.mapTitle(prefs):t('Joining {0}',code);
 if(owner){
  $('connection').textContent=t('Loading battleground…');
  try{await D.India.ensure(prefs.arena)}catch{
   if(number===connectionNumber){cancel();$('connection').textContent='Map unavailable. Choose another sector or retry.'}return;
  }
 }
 if(number!==connectionNumber)return;
 const useServer=hosted&&(resuming||quick||$('transport').value==='server');
 const RoomType=useServer?D.Online:D.Room;
 $('invite').hidden=true;
 const r=new RoomType(owner,{...prefs,touch:mobile,code,quick,resuming},{
   status:msg=>{if(room===r)$('connection').textContent=t(msg)},
   lost:msg=>{if(room!==r)return;multi();$('connection').textContent=t(msg)},
   roster:(opts,id)=>{
    if(room!==r)return;
    $('launch').hidden=!r.owner||r.quick;$('copy').hidden=!r.owner||r.quick||!r.code;
    $('copy').firstElementChild.textContent=r.code;
    $('roomtitle').textContent=t(r.quick?'Find match':'Private room');
    $('invite').hidden=!r.owner||r.quick||!r.code;
    const count=opts.guns.length,needed=Math.max(opts.teamSize*2,Math.ceil(count/opts.teamSize)*opts.teamSize);
    $('launch').disabled=opts.ready!==count||count!==needed;
    $('soloSquad').hidden=!(r.owner&&count===1&&opts.teamSize===4&&opts.arena===prefs.arena);
    $('roommap').textContent=D.mapTitle(opts);
    $('needplayers').textContent=t('{0} ready · Need {1} for complete teams',opts.ready,needed);
    if(quick&&r.owner)$('connection').textContent=t('Waiting for other players…');
    const list=$('players');list.replaceChildren();
    for(let i=0;i<needed;i++){
     const el=document.createElement('div');
     if(i<opts.guns.length){
      el.textContent=String.fromCharCode(65+Math.floor(i/opts.teamSize))+' · '+D.playerNames[i]+(i===id?' · '+t('You'):'')+(!i?' · '+t('Host'):'');
      const sub=document.createElement('small');sub.textContent=t('Fists');el.appendChild(sub);
      if(i===id)el.className='you';
     }else{el.className='empty';el.textContent=t('Open slot')}
     list.appendChild(el);
    }
   },
   begin:(opts,id,seed)=>{if(room===r)start(opts,id,seed)}
 });
 room=r;$('copy').firstElementChild.textContent=r.code;$('copy').hidden=!owner||quick||!r.code;if(owner&&!r.remote)r.roster();
 try{r.start()}catch{r.fail('Unable to open a room in this browser.')}
}
for(const [i,id]of ['level','team'].entries())on(id,()=>configure(i));
on('arm',()=>{show('clothes');dresser.open()});
on('wear',()=>{dresser.apply();setup.labels();show('home')});
on('closeModel',()=>show('home'));
let practiceBusy=false,practiceSize=1,practiceRequest=0;
function practiceMode(n){
 practiceSize=n===4?4:1;
 for(const b of all('#trainingMode button'))b.setAttribute('aria-pressed',Number(b.dataset.size)===practiceSize);
 $('botRoster').textContent=t(practiceSize===4?'You + 3 allies · 50 enemy bots · Unranked':'Solo practice against 11 bots. No online wins or rankings.');
}
for(const b of all('#trainingMode button'))b.onclick=()=>practiceMode(Number(b.dataset.size));
function difficulty(n){
 prefs.difficulty=n;save();
 for(const b of all('#difficulty button'))b.setAttribute('aria-pressed',Number(b.dataset.diff)===n)
}
for(const b of all('#difficulty button'))b.onclick=()=>difficulty(Number(b.dataset.diff));
function trainingPanel(size){
 home();show('training');const r=D.India.tile(prefs.arena);
 practiceMode(size);
 $('tsector').textContent=r.city+' · '+r.poi+' · 2 × 2 km';
 $('trainingStatus').textContent=t('Start with fists. Find a crate to gear up.');
 difficulty([0,1,2].includes(prefs.difficulty)?prefs.difficulty:1);
}
on('practice',()=>trainingPanel(prefs.teamSize));on('closeTraining',home);
on('soloSquad',()=>{
 if(mode==='room'&&room?.owner&&!room.started&&!$('soloSquad').hidden)trainingPanel(4);
});
on('trainNow',async()=>{
 if(practiceBusy||mode!=='training')return;
 const id=prefs.arena,request=++practiceRequest;
 D.motion.loading(true);practiceBusy=true;$('trainNow').disabled=true;$('trainingStatus').textContent=t('Loading battleground…');enable();expand();
 try{
  // Paint the loading state before decoding a large local sector.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  await D.India.ensure(id);
  if(request!==practiceRequest||mode!=='training')return;
  const opts={arena:id,map:prefs.map,teamSize:practiceSize,guns:Array(12).fill(0),difficulty:prefs.difficulty,lighting:prefs.lighting,looks:[prefs.appearance]};
  start(opts,0,crypto.getRandomValues(new Uint32Array(1))[0],true);
 }catch(e){if(request!==practiceRequest)return;console.error('Training start',e);$('trainingStatus').textContent=t('Map unavailable. Retry.')}
 finally{if(request===practiceRequest){D.motion.loading(false);practiceBusy=false;$('trainNow').disabled=false}}
});
on('ride',()=>{if(match.me.ride<0)action('ride')});
on('exitCar',()=>{if(match.me.ride>=0)action('ride')});
on('carReload',()=>action('reload'));
on('revive',()=>action('revive'));
on('equip',()=>{if(mode==='setup'&&setup.confirm())show(returnTo)});
on('exitsetup',()=>{if(mode==='setup')show(returnTo)});
on('sector',()=>configure(0));on('friends',multi);on('configroom',()=>configure(0));on('exitroom',home);on('create',()=>enter(true));on('cancelroom',cancel);
$('joinform').onsubmit=e=>{e.preventDefault();enter(false)};
on('launch',()=>{expand();enable();room?.launch()});
on('copy',async()=>{
 if(!room)return;
 try{await navigator.clipboard.writeText(room.code);flash('Room code copied')}
 catch{
  const sel=getSelection();sel.selectAllChildren($('copy').firstElementChild);
  flash(document.execCommand('copy')?'Room code copied':'Select and copy the room code')
 }
});
function quickMatch(){
 if(!navigator.onLine&&prefs.teamSize===4){trainingPanel(4);return}
 multi();enter(true,true);
}
const invitation=/^#(direct|room)=([A-HJ-NP-Z2-9]{7})$/.exec(location.hash);
function resumeSeat(){
 const code=hosted&&D.Online.lastRoom();
 if(!code||room||invitation&&(invitation[1]!=='room'||code!==invitation[2]))return false;
 D.motion.skip();$('code').value=code;$('transport').value='server';
 multi();enter(false,false,true);return true;
}
if(!resumeSeat()&&invitation){
 D.motion.skip();
 $('code').value=invitation[2];$('transport').value=invitation[1]==='direct'?'direct':'server';
 multi();
}
connectionLabels();
on('play',quickMatch);on('again',()=>onlineResult?multi():trainingPanel(practiceSize));on('guide',help);on('how',help);on('gotit',closeHelp);on('exithelp',closeHelp);
on('pause',pause);on('lightkey',pause);on('resume',resume);on('markdrop',map);on('closemap',map);
on('map',e=>{
 const b=$('map');
 if(!b.classList.contains('big')||!e.detail){map();return}
 const r=b.getBoundingClientRect();
 const u=sideways?(e.clientY-r.top)/r.height:(e.clientX-r.left)/r.width;
 const v=sideways?(r.right-e.clientX)/r.width:(e.clientY-r.top)/r.height;
 const a=match.map,x=(u-.5)*a.size,z=(.5-v)*a.size;
 const site=a.places.find(([,px,pz])=>Math.hypot(px-x,pz-z)<a.size*.016);
 const car=a.rides.filter(o=>o.hp&&o.fuel&&o.driver<0&&Math.hypot(o.x-x,o.z-z)<a.size*.018)
  .sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))[0];
 action('mark',car&&(!site||Math.hypot(car.x-x,car.z-z)<Math.hypot(site[1]-x,site[2]-z))?[car.x,car.z]:site?[site[1],site[2]]:[x,z]);map();
});
function cycle(){
 if(!match||match.me.air||mode!=='play')return;
 const a=match.me,choices=a.scopes.filter(s=>s<=D.maxZoom(match.gun));
 action('optic',choices[(choices.indexOf(a.lens[a.wep])+1)%choices.length]);
}
on('mag',cycle);
for(const b of all('.leave'))b.onclick=home;
function action(cmd,k){
 if(mode!=='play'||!match)return;
 if(orbit&&['shoot','aim'].includes(cmd))return;
 if(['shoot','aim','jump','crouch','ride'].includes(cmd))inv.close();
 if(cmd==='land'){cmd='exit';$('map').classList.remove('big')}
 if(match.me.air&&cmd==='jump')cmd='exit';
 if(room&&(room.remote||!room.owner))room.action(cmd,k);
 else D.act(match,cmd,k);
}
for(const [el,fn] of Object.entries({land:'land',jump:'jump',heal:'heal',reloadgun:'reload',crouch:'crouch',scopebtn:'aim',bandbtn:'heal',boostbtn:'heal'}))
 on(el,()=>action(fn,el==='bandbtn'?1:el==='boostbtn'?2:undefined));
function aim(e){
 const drag=pointers.get(e.pointerId);
 if(!drag||mode!=='play')return;
 const sx=e.clientX-drag.x,sy=e.clientY-drag.y;
 const dx=sideways?sy:sx,dy=sideways?-sx:sy;
 drag.x=e.clientX;drag.y=e.clientY;
 const scale=drag.touch?2.38/Math.max(352,h):.00285;
 if(orbit){
  if(orbit.pointer===e.pointerId||orbit.pointer==='key')
   D.Controls.rotate(orbit,dx*scale*2.65,-dy*scale*.9,controls.prefs);
  return;
 }
 if(drag.eye)return;
 const speed=D.Controls.aimScale(controls.prefs,match.me,firing());
 match.look(dx*scale*speed.x,-dy*scale*.77*speed.y);
}
function press(e,isFire){
 if(mode!=='play')return;
 if(e.target===$('look')&&inv.opened){inv.close();return}
 if(e.target===$('look')&&$('map').classList.contains('big')){map();return}
 if(e.button===2)action('aim');
 if(e.button!==0&&e.button!==2)return;
 e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
 const touch=e.pointerType!=='mouse'||mobile;
 const fire=!orbit&&(isFire||(!touch&&e.button===0));
 pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,touch,fire});
 if(fire&&match.state==='live'){
  action('shoot');$('fire').classList.add('firing');$('carFire').classList.add('active');
 }
}
$('eye').onpointerdown=e=>{
 if(e.button!==0||orbit)return;
 startEye(e.pointerId);if(!orbit)return;
 e.preventDefault();$('eye').setPointerCapture(e.pointerId);
 pointers.set(e.pointerId,{eye:true,x:e.clientX,y:e.clientY,touch:true});
};
$('eye').onpointermove=aim;
for(const button of all('#pedals button'))button.onpointerdown=e=>{
 if(e.button!==0||mode!=='play'||held.has(button.id)||match.map.rides[match.me.ride]?.driver!==match.index)return;
 e.preventDefault();button.setPointerCapture(e.pointerId);
 held.set(button.id,e.pointerId);button.classList.add('active');
};
function up(e){
 if(e.pointerId===orbit?.pointer)endEye();
 for(const [id,pointer] of held)if(pointer===e.pointerId){held.delete(id);$(id).classList.remove('active')}
 pointers.delete(e.pointerId);if(e.pointerId===stickId)resetStick();
 if(![...pointers.values()].some(p=>p.fire)){$('fire').classList.remove('firing');$('carFire').classList.remove('active')}
}
for(const id of ['fire','fireleft','carFire','look']){
 $(id).onpointerdown=e=>press(e,id!=='look');$(id).onpointermove=aim;
}
function steer(e){
 if(e.pointerId!==stickId)return;
 const r=$('stick').getBoundingClientRect(),radius=r.width*.46;
 const sx=(e.clientX-r.left-r.width/2)/radius,sy=(e.clientY-r.top-r.height/2)/radius;
 const x=sideways?sy:sx,z=sideways?sx:-sy;
 const size=Math.hypot(x,z),scale=Math.max(1,size);
 jx=x/scale;jz=z/scale;sprint=size>.93;$('stick').classList.toggle('running',sprint);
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
 if(e.metaKey||e.ctrlKey||e.altKey||e.target instanceof HTMLSelectElement&&e.code!=='Escape')return;
 const k=e.code;
 if(controls.open){if(k==='Escape')controls.close();return}
 if(mode==='languages'&&k==='Escape'){show(languageFrom);return}
 if(!$('intro').hidden){e.preventDefault();D.motion.skip();return}
 if(mode==='play'&&k==='Enter'&&match.me.air){
  e.preventDefault();if(!e.repeat)action('land');return;
 }
 if(e.target instanceof HTMLButtonElement&&(k==='Enter'||(mode!=='play'&&k==='Space')))return;
 if(['training','clothes'].includes(mode)&&k==='Escape'){home();return}
 if(mode==='home'&&k==='Enter'){quickMatch();return}
 if(mode==='setup'&&k==='Escape'){e.preventDefault();if(!setup.collapse(true))show(returnTo);return}
 if(mode==='room'&&k==='Escape'){home();return}
 if(mode==='help'&&k==='Escape'){closeHelp();return}
 if(!['break','play'].includes(mode))return;
 if(k==='KeyP'||k==='Escape'){
  if(e.repeat)return;
  e.preventDefault();
  if(mode==='play'&&inv.opened&&k==='Escape')inv.close();
  else if(mode==='play'&&$('map').classList.contains('big'))map();
  else mode==='play'?pause():resume();
  return;
 }
 if(mode!=='play')return;
 if(k==='Space'||k.startsWith('Arrow'))e.preventDefault();
 keys.add(k);if(e.repeat)return;
 if(k==='KeyZ'){startEye('key');return}
 if(k==='BracketLeft'||k==='BracketRight'){match.watch(k==='BracketLeft'?-1:1);return}
 if(k==='Space'&&match.me.ride>=0)return;
 const cmd={KeyJ:'ride',KeyT:'revive',KeyQ:'aim',KeyE:'heal',KeyR:'reload',KeyC:'crouch',Space:'jump'}[k];
 if(cmd)action(cmd);if(k==='KeyB')action('heal',1);if(k==='KeyV')action('heal',2);
 if(k==='Digit1'||k==='Digit2')inv.equip(k==='Digit1'?0:1);
 if(k==='KeyG')inv.crate();if(k==='KeyI')inv.bag();
 if(k==='KeyH')help();
 if(k==='KeyM')map();if(k==='KeyX')cycle();
 if(k==='KeyF'&&match.state==='live')action('shoot');
 if(k==='KeyN'){const el=$('pointOfView');el.value=match.me.fpp?'third':'first';setDisplay()}
});
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='KeyZ'&&orbit?.pointer==='key')endEye()});
// Android can blur for a landscape lock, a keyboard or the fullscreen animation.
// Pause practice only on an actual background transition, or desktop focus loss.
addEventListener('blur',()=>{clear();if(!room&&!opening&&!mobile)pause()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){silence();airSound(0);if(!room)pause();else clear()}});
function draw(dt){
 const g=match;
 if(g.me.ride!==lastSeat||!!g.me.down!==lastKnock){clear();lastSeat=g.me.ride;lastKnock=!!g.me.down}
 controls.seating(g.me.ride>=0);
 if(orbit&&orbit.target!==g.view.i)endEye();
 const c=renderer.camera(D.setCamera(g.camera(orbit),w,h));
 const car=g.map.rides[g.view.ride];
 c.speed=c.lean?0:car?Math.max(0,Math.abs(car.speed)-12)*.00046:g.view.air===3?.0028:g.view.air===2&&g.view.vy<-30?.006:0;
 const key=D.sceneKey(g.map,c);
 if(worldId!==key){world=D.landscape(g.map,c,!!renderer.gpu);worldId=key}
 if(D.Runner&&g.view.human&&!g.view.air&&g.view.ride<0&&g.view.look?.model===0)
  c.track=D.Runner.floor(world,g.view.x,g.view.z);
 O.skybox(c);mesh.skinUV=!!renderer.gpu;D.actors(mesh,g,c,g.skyTime);renderer.send(c,world,mesh);O.sights(g,c);O.status(g,dt,c.yaw);inv.update(g);
}
function frame(){
 const now=performance.now(),dt=Math.min(.48,(now-stamp)/1000);
 if(dt<.006||!running()||now+.6<nextFrame)return;
 const interval=1000/renderer.settings.frameCap;
 nextFrame=now-Math.min(interval*.45,Math.max(0,now-nextFrame))+interval;
 stamp=now;
 if(mode==='play'&&!document.hidden){
  renderer.adapt(dt);
  const fps=renderer.fps?renderer.fps+' FPS':'';
  if($('fps').textContent!==fps)$('fps').textContent=fps;
 }
 const priorLight=match.lighting,priorDark=match.map.night;
 const key=k=>Number(keys.has(k));
 const input={fpp:match.me.fpp,x:jx+key('KeyD')-key('KeyA'),z:jz+key('KeyW')-key('KeyS'),turn:key('ArrowRight')-key('ArrowLeft'),
  tilt:key('ArrowUp')-key('ArrowDown'),fire:!orbit&&firing(),
  sprint:sprint||keys.has('ShiftLeft')||keys.has('ShiftRight')};
 if(match.training)match.practiceKick=controls.prefs.kick;
 if(match.me.ride>=0){
  const drive=D.Controls.drive(keys,held,controls.prefs,jx,jz);
  const rate=dt*(drive.x?6*controls.prefs.steer/100:12);
  wheel+=D.clamp(drive.x-wheel,-rate,rate);
  Object.assign(input,drive,{x:wheel});
 }
 if(orbit){
  D.Controls.rotate(orbit,input.turn*dt*3.6,input.tilt*dt*1.5,controls.prefs);
  input.turn=input.tilt=0;
 }else if(input.turn||input.tilt){
  const speed=D.Controls.aimScale(controls.prefs,match.me,input.fire);
  input.turn*=speed.x;input.tilt*=speed.y;
 }
 const guest=room&&(room.remote||!room.owner);
 if(room?.remote){
  const label=room.reconnecting?t('Reconnecting…'):(room.ping||0)+' ms';
  if($('ping').textContent!==label)$('ping').textContent=label;
 }
 acc+=dt;
 while(acc>=1/60){
  if(guest){
   if(match.state!=='over'){match.skyTime+=1/60;match.syncLight();match.drive(1/60,input,true);match.fade(1/60)}
  }else match.step(1/60,input,room?.inputs);
  acc-=1/60;
 }
 if(guest)room.sendInput(input);
 else if(room)room.transmit(match,match.events);
 for(const e of match.events)if(e.to===match.index||e.to===-1){O.message(e,match);if(mode==='play'){sound(e);callout(e)}}
 match.events.length=0;
 if(mode==='play'){const car=match.map.rides[match.view.ride];airSound(car?5:match.me.air||(match.map.night?4:0),car?.speed)}
 if(mode==='play'||match.state==='over')draw(dt);
 else if(mode==='break'&&room&&(priorDark!==match.map.night||priorLight!==match.lighting||$('break').dataset.light!==(match.map.night?'night':'day')||$('liveLights').querySelector('[aria-pressed=true]')?.dataset.light!==match.lighting)){
  pauseLabels();draw(0);
 }
 if(match.state==='over')finish();
}
function loop(){if(!running())return;frame();if(running())loopID=requestAnimationFrame(loop)}
addEventListener('pagehide',()=>room?.close(!room.remote));
addEventListener('pageshow',e=>{
 if(!e.persisted||!room?.remote||!room.dead)return;
 home();resumeSeat()
});
// Allow Android Back to use the same paths as touch and keyboard controls.
window.deshlokBack=()=>{
 if(controls.open){controls.close();return true}
 if(!$('intro').hidden){D.motion.skip();return true}
 if(mode==='home')return false;
 if(mode==='languages')show(languageFrom);
 else if(mode==='setup'){if(!setup.collapse(true))show(returnTo)}
 else if(mode==='help')closeHelp();
 else if(mode==='break')resume();
 else if(mode==='play'){
  if(!$('calls').hidden)$('calls').hidden=true;
  else if(inv.opened)inv.close();
  else if($('map').classList.contains('big'))map();
  else pause();
 }else home();
 return true;
};
let installPrompt;
addEventListener('beforeinstallprompt',event=>{
 if(nativeApp||matchMedia('(display-mode: standalone)').matches)return;
 event.preventDefault();installPrompt=event;$('installApp').hidden=false;
});
on('installApp',async()=>{
 if(!installPrompt)return;
 const event=installPrompt;installPrompt=null;$('installApp').hidden=true;
 try{await event.prompt();await event.userChoice}catch{flash('Install unavailable')}
});
addEventListener('appinstalled',()=>{installPrompt=null;$('installApp').hidden=true});
if(mode==='home')D.motion.welcome();
})(globalThis.Drop);
