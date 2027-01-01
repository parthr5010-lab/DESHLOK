/* The room owner runs the simulation. Friends send their own controls only. */
(function(D){
'use strict';
const {clamp,angle,slot}=D;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',prefix='deshlok-in-v8-';
const code=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>alphabet[n%32]).join('');
const finite=(n,limit=1)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,-limit,limit):0;
const round=n=>Math.round(n*1000)/1000;
const shared=['x','y','z','yaw','pitch','stride','move','fire','seen','hit','hp','armor','wep','frags','place','vy','zoom','duck','air','helmet','bag','down','rescue','partner','ride'];
const privateKeys=['slots','loaded','reserve','ads','reloading','kick','source','red','reward','danger','stock','supply','healing','boost','damage','pip','killer','crouch','plates','bag','lens','scopes','pin','target','guide','leg'];
function snapshot(g,index,events){
 const m=g.actors[index];
 return {t:'world',clock:round(g.clock),skyTime:round(g.skyTime),lighting:g.lighting,lightStart:round(g.lightStart),started:g.started,zone:g.zone,closing:g.closing,until:g.until,state:g.state,
  cars:D.Cars.pack(g),actors:g.actors.map(a=>shared.map(k=>round(a[k]))),kit:privateKeys.map(k=>m[k]),
  pickups:g.map.pickups.map(p=>+p.live).join(''),bags:g.map.pickups.filter(p=>p.extra).map(p=>[round(p.x),round(p.z),p.owner,p.k]),
  changes:g.map.pickups.flatMap((o,i)=>o.live&&o.changed?[[i,o.items]]:[]),
  traces:g.traces.slice(-16),floating:g.floating.filter(p=>p.owner===index),events};
}
function restore(g,p){
 if(!Array.isArray(p.actors)||p.actors.length!==g.actors.length||!Array.isArray(p.kit)||!Array.isArray(p.events)||!['live','landing','over'].includes(p.state))throw Error('Bad frame');
 const m=g.me,prev={ride:m.ride,offset:m.rideYaw||0,air:m.air,yaw:m.yaw,pitch:m.pitch,x:m.x,z:m.z};
 for(const key of ['clock','skyTime','started','zone','closing','until','state','traces','floating'])g[key]=p[key];
 if(p.lighting!==undefined)g.setLighting(p.lighting,p.lightStart);
 else g.syncLight();
 g.left=0;
 g.actors.forEach((a,n)=>{
   const values=p.actors[n];
   shared.forEach((k,i)=>a[k]=finite(values[i],5000));
   if(values.length<shared.length)a.ride=-1;
   if(!Number.isInteger(a.ride)||a.ride< -1||a.ride>=g.map.rides.length)throw Error('Unknown car');
   a.wep=a.wep===-1?-1:slot(a.wep);a.alive=a.hp>0;if(a.alive)g.left++;
 });
 D.Cars.unpack(g,p.cars);
 if(m.alive&&m.ride>=0&&m.ride===prev.ride)D.Cars.aim(g,m,g.map.rides[m.ride].a+prev.offset,prev.pitch);
 if(m.alive&&m.air===prev.air&&m.ride<0&&prev.ride<0){
   // Smooth network corrections while keeping the local view under the player's thumb.
   if(Math.hypot(m.x-prev.x,m.z-prev.z)<2.7){m.x+=.56*(prev.x-m.x);m.z+=.56*(prev.z-m.z)}
   m.yaw=prev.yaw;m.pitch=prev.pitch;
 }
 privateKeys.forEach((k,i)=>m[k]=p.kit[i]);
 const n=p.pickups.length-p.bags.length;
 if(!Array.isArray(p.changes)||p.bags.length>8192||n!==g.map.pickups.filter(o=>!o.extra).length)throw Error('Bad crate list');
 for(const [i,[x,z,owner,k]] of p.bags.entries())if(!g.map.pickups[n+i])g.map.pickups.push({x:finite(x,g.map.edge),z:finite(z,g.map.edge),owner:slot(owner,16),k:['case','crate'].includes(k)?k:'pack',extra:true,items:{}});
 for(const [i,o] of g.map.pickups.entries())o.live=p.pickups[i]==='1';
 for(const [id,items] of p.changes){
   const o=g.map.pickups[id];if(!Number.isInteger(id)||!o?.items)throw Error('Unknown crate');
   const safe={};
   for(const key of Object.keys(items)){
    const qty=items[key];
    if(!D.lootTypes.includes(key)||!Number.isSafeInteger(qty)||qty<=0||qty>100000)throw Error('Bad supply');
    safe[key]=qty;
   }
   o.items=safe;
 }
 for(const e of p.events.slice(0,70))g.events.push(e);
}
function act(g,cmd,k){
 if(!g.me.alive||g.me.down||g.me.rescue)return;
 if(cmd==='ride')return D.Cars.toggle(g);
 if(g.me.ride>=0&&!['mark','shoot','reload'].includes(cmd))return;
 if(cmd==='exit')g.exit();
 else if(cmd==='mark')g.mark(k);
 else if(cmd==='optic')g.optic(k);
 else if(cmd==='discard')g.discard(k);
 else if(g.me.air)return;
 else if(cmd==='take')g.take(k);
 else if(cmd==='heal')g.heal(slot(k,3));
 else if(cmd==='swap')g.swap(slot(k)===k?k:undefined);
 else if(['jump','aim','reload','shoot','crouch','plate','revive'].includes(cmd))g[cmd]();
}
class Room{
 constructor(owner,opts,cb){
  this.owner=owner;this.opts=opts;this.cb=cb;this.quick=!!opts.quick;
  this.capacity=this.quick?opts.teamSize*2:16;
  this.code=this.quick?'queue-'+opts.arena+'-'+opts.teamSize:owner?code():opts.code;
  this.token=code()+code();this.id=owner?0:-1;this.peers=[];this.inputs=[];this.frames=[];
  this.started=false;this.dead=false;this.open=false;this.lastFrame=0;this.lastTx=0;this.lastSeen=performance.now();this.clock=0;
 }
 start(){
  this.cb.status(this.owner?'Opening room…':'Looking for room…');
  // Keep one room seat in this browser profile. Other players join from their own devices.
  const connect=()=>{if(!this.dead)this.connect()};
  if(navigator.locks?.request){
   navigator.locks.request(GameBrand.seat,{ifAvailable:true},lock=>{
    if(this.dead)return;
    if(!lock)return this.fail('This device already has a room open. Use a different device.');
    return new Promise(done=>{this.release=done;connect()});
   }).catch(()=>{if(!this.peer)connect()});
  }else connect();
  if(!this.dead)this.heart=setInterval(()=>this.beat(),1000);
 }
 connect(){
  if(this.dead||this.started)return;
  if(!window.Peer||!window.RTCPeerConnection)return this.unavailable();
  try{
   const peer=this.peer=new Peer(this.owner?prefix+this.code:prefix+'guest-'+this.token,{secure:true,debug:0});
   peer.on('open',()=>{
    if(this.dead||this.started)return;
    this.open=true;
    if(this.owner){this.cb.status(this.quick?'Waiting for other players…':'Room ready · Send the code to friends');this.roster()}
    else if(this.id<0){
     this.cb.status('Contacting the host…');
     const link=peer.connect(prefix+this.code,{reliable:true,serialization:'json',metadata:{v:8}});
     this.bind(link);
    }
   });
   peer.on('connection',link=>{if(!this.owner||this.started||this.peers.length>=this.capacity-1||link.metadata?.v!==8)link.close();else this.bind(link)});
   peer.on('error',e=>{
     if(this.dead||this.started||peer!==this.peer||(!this.owner&&this.id>=0))return;
     if(this.owner&&e.type==='peer-unavailable')return;
     if(this.owner&&this.quick&&e.type==='unavailable-id'){
       this.owner=false;this.id=-1;this.open=false;this.lastSeen=performance.now();
       peer.destroy();this.cb.status('Finding opponents…');this.connect();return;
     }
     if(e.type==='unavailable-id')this.fail('Room code in use. Create another room.');
     else if(e.type==='peer-unavailable')this.fail('Room not found. Check the code with the host.');
     else this.unavailable();
   });
   peer.on('disconnected',()=>{this.open=false;if(peer===this.peer&&this.owner&&!this.started&&!this.dead)this.unavailable()});
  }catch{this.unavailable()}
 }
 unavailable(){
  this.fail('Could not connect. Check your network and retry.');
 }
 bind(link){
  let player;
  const rtc=link.peerConnection;
  if(this.owner){
   this.cb.status('A friend is connecting…');
   setTimeout(()=>{if(!this.dead&&!this.started&&!player&&!link.open){link.close();this.cb.status('Direct connection timed out. Try connecting both devices to the same Wi-Fi.')}},24500)
  }
  else this.cb.status('Establishing direct connection…');
  rtc?.addEventListener('iceconnectionstatechange',()=>{
   if(this.dead||this.started)return;
   if(rtc.iceConnectionState==='checking')this.cb.status('Matching networks…');
   if(rtc.iceConnectionState==='failed')this.cb.status('Could not connect these networks.');
  });
  const send=data=>{
   if(!link.open||!link.dataChannel)return;
   if(link.dataChannel.bufferedAmount>180000&&data.t==='world'&&data.state!=='over')return;
   try{link.send(data)}catch{link.close()}
  };
  link.on('open',()=>{
   if(this.dead||this.started||(!this.owner&&this.id>=0))return link.close();
   this.cb.status(this.owner?'Room ready · Send the code to friends':'Getting player list…');
   if(!this.owner){this.up=send;this.server=link;send({t:'knock',v:8,appearance:this.opts.appearance,gun:this.opts.gun,touch:this.opts.touch})}
  });
  link.on('data',p=>{
   if(this.dead||!p||typeof p!=='object')return;
   if(this.owner){
    if(!player&&p.t==='knock')player=this.admit(p,send,link.peer);
    else if(player)this.receive(player,p);
   }else if(link===this.server)this.client(p);
  });
  const lost=()=>{if(this.dead)return;if(this.owner&&player)this.remove(player);else if(!this.owner&&link===this.server)this.fail('The host disconnected.')};
  link.on('close',lost);link.on('error',lost);
 }
 admit(p,send,uid){
   if(this.started||this.peers.length>=this.capacity-1||p.v!==8){send({t:'bye',reason:'This room is full or in a match.'});return}
   if(this.peers.some(h=>h.uid===uid))return;
   const h={uid,send,ready:false,id:0,appearance:D.Wardrobe.clean(p.appearance),gun:slot(p.gun),touch:!!p.touch,queue:[],last:performance.now(),lastInput:0};
   this.peers.push(h);this.roster();return h;
 }
 config(){
  const lighting=D.lightMode(this.opts.lighting,this.opts.night);
  return {looks:[D.Wardrobe.clean(this.opts.appearance),...this.peers.map(h=>h.appearance)],arena:this.opts.arena,teamSize:this.opts.teamSize,ready:1+this.peers.filter(p=>p.ready).length,quick:this.quick,km:2,lighting,night:lighting==='night',map:this.opts.map,squad:this.opts.squad,guns:[this.opts.gun,...this.peers.map(h=>h.gun)],touches:[this.opts.touch,...this.peers.map(h=>h.touch)]}
 }
 roster(){
  const opts=this.config();
  this.peers.forEach((h,i)=>{h.id=i+1;h.send({t:'roster',opts,id:h.id})});
  this.cb.roster(opts,0);
  if(this.quick&&opts.ready===this.capacity)this.launch();
 }
 launch(){
   if(!this.owner||this.started||!this.peers.length)return;
   const opts=this.config();
   if(opts.ready!==opts.guns.length||opts.ready<opts.teamSize*2||opts.ready%opts.teamSize||!D.India.loaded.has(opts.arena))return;
   const seed=crypto.getRandomValues(new Uint32Array(1))[0];
   this.started=true;
   if(this.quick&&this.peer&&!this.peer.disconnected)this.peer.disconnect();
   for(const h of this.peers)h.send({t:'start',opts,id:h.id,seed});
   this.cb.begin(opts,0,seed);
 }
 receive(h,p){
   h.last=performance.now();
   if(!this.peers.includes(h))return;
   if(!this.started&&p.t==='ready'&&p.arena===this.opts.arena&&!h.ready){h.ready=true;this.roster();return}
   if(p.t==='leave'){this.remove(h);return}
   if(!this.started||p.t!=='keys'||!this.game||!this.peers.includes(h))return;
   const g=this.game,a=g.actors[h.id];if(!a.alive)return;
   a.fpp=p.fpp===true;
   const c=this.inputs[h.id]={x:finite(p.x),z:finite(p.z),fire:!!p.fire,sprint:!!p.sprint,brake:p.brake===true};
   if(a.ride<0){a.yaw=angle(finite(p.yaw,3.15));a.pitch=finite(p.pitch,.93)}
   else D.Cars.aim(g,a,p.yaw,p.pitch);
   h.lastInput=h.last;
   if(p.action&&h.last-(h.lastAction||0)>25){
     h.lastAction=h.last;g.with(h.id,()=>act(g,p.action,p.k));
   }
 }
 client(p){
  this.lastSeen=performance.now();
  if(p.t==='bye')return this.fail(p.reason||'Room closed.');
  if((p.t==='roster'||p.t==='start')&&!this.started){
    const o=p.opts;
    if(!o||!D.India.tile(o.arena)||![1,2,4].includes(o.teamSize)||!Array.isArray(o.guns)||o.guns.length<2||o.guns.length>16||!o.guns.every(n=>slot(n)===n)||!Number.isInteger(p.id)||p.id<=0||p.id>=o.guns.length||slot(o.map,3)!==o.map)return this.fail('Room version mismatch.');
    o.lighting=D.lightMode(o.lighting,o.night);
    this.id=p.id;
    if(p.t==='roster'){
     if(this.quick&&(o.arena!==this.opts.arena||o.teamSize!==this.opts.teamSize))return this.fail('Room version mismatch.');
     this.cb.roster(o,p.id);
     this.cb.status(D.India.loaded.has(o.arena)?'Connected · Waiting for host':'Loading battleground…');
     if(this.loading!==o.arena){
      this.loading=o.arena;
      D.India.ensure(o.arena).then(()=>{
       if(!this.dead&&!this.started&&this.loading===o.arena){
        this.cb.status('Connected · Waiting for host');
        this.up?.({t:'ready',arena:o.arena});
       }
      }).catch(()=>this.fail('Map could not load. Retry this room.'));
     }
    }
    else{
     if(!D.India.loaded.has(o.arena)||o.guns.length<o.teamSize*2||o.guns.length%o.teamSize)return this.fail('Incomplete teams or map.');
     this.started=true;this.cb.begin(o,p.id,p.seed>>>0)
    }
   }else if(p.t==='world'&&this.started&&this.game){
    try{restore(this.game,p)}catch{this.fail('Room data interrupted. Try a new room.')}
   }
 }
 action(action,k){
  const a=this.game.me;
  if(!this.owner&&this.up&&a.alive)this.up({t:'keys',...this.control,fpp:a.fpp,yaw:a.yaw,pitch:a.pitch,action,k});
 }
 sendInput(input){
   this.control=input;
   const t=performance.now();if(t-this.lastTx<37)return;
   this.lastTx=t;this.action();
 }
 transmit(g,events){
   const now=performance.now(),due=now-this.lastFrame>=59||g.state==='over';
   for(const h of this.peers){
     h.queue.push(...events.filter(e=>e.to===h.id||e.to===-1));
     if(due)h.send(snapshot(g,h.id,h.queue.splice(0)));
     if(now-h.lastInput>500)this.inputs[h.id]={};
   }
   if(due)this.lastFrame=now;
 }
 remove(h){
  if(!this.peers.includes(h))return;
  this.peers.splice(this.peers.indexOf(h),1);
  if(!this.started)this.roster();
  else if(this.game){
    const a=this.game.actors[h.id];a.ads=false;a.air=0;a.healing=a.reloading=0;this.inputs[h.id]={};
    if(a.alive)this.game.hurt(a,10000,null,true);
    this.game.event('notice',{text:a.name+' left',detail:'Player disconnected'},-1);
  }
 }
 beat(){
  if(this.dead)return;
  const time=performance.now();
  if(this.owner){
   if(!this.open&&++this.clock===12&&!this.started)this.unavailable();
   for(const h of [...this.peers]){if(time-h.last>16000)this.remove(h);else h.send({t:'pulse'})}
  }else{
   if(time-this.lastSeen>(this.started?18000:24000))return this.fail(this.started?'The host disconnected.':'Direct connection timed out. Try connecting both devices to the same Wi-Fi.');
   if(this.up)this.up({t:'pulse'});
  }
 }
 fail(msg){if(!this.dead){this.close();this.cb.lost(msg)}}
 close(){
  if(this.dead)return;
  this.dead=true;clearInterval(this.heart);
  if(this.owner){for(const h of this.peers)h.send({t:'bye',reason:'The host closed the room.'})}
  else this.up?.({t:'leave'});
  this.release?.();this.release=null;
  const p=this.peer;setTimeout(()=>p?.destroy(),300);
 }
}
Object.assign(D,{Room,act,snapshot,restore});
})(globalThis.Drop);
