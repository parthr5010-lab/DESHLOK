(function(D){
'use strict';
// A tab-scoped, random guest seat. Room invitations contain only the public room code.
const storage='deshlok.online.seat',checkpoint='deshlok.online.room';
function forget(code){
 try{if(JSON.parse(sessionStorage.getItem(checkpoint))?.code===code)sessionStorage.removeItem(checkpoint)}catch{}
}
function identifier(){
 let value;
 try{value=sessionStorage.getItem(storage)}catch{}
 if(!/^[0-9a-f]{32}$/.test(value)){
  value=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  try{sessionStorage.setItem(storage,value)}catch{}
 }
 return value;
}
class Online{
 static lastRoom(){
  try{
   const s=JSON.parse(sessionStorage.getItem(checkpoint));
   if(s&&/^[A-HJ-NP-Z2-9]{7}$/.test(s.code)&&/^[0-9a-f]{32}$/.test(sessionStorage.getItem(storage))&&
      Number.isFinite(s.at)&&Date.now()-s.at>=0&&Date.now()-s.at<24000)return s.code;
   sessionStorage.removeItem(checkpoint);
  }catch{}
  return '';
 }
 remember(){
  if(this.id<0||!this.code||this.dead||this.complete)return;
  const at=Date.now();
  if(this.storedAt&&at-this.storedAt<1000)return;
  try{sessionStorage.setItem(checkpoint,JSON.stringify({code:this.code,at}));this.storedAt=at}catch{}
 }
 constructor(owner,opts,cb){
  this.opts=opts;this.cb=cb;this.owner=owner;this.quick=!!opts.quick;this.remote=true;
  this.code=owner?'':opts.code;this.token=identifier();this.id=-1;
  this.actions=[];this.keys={};this.seq=0;this.ack=0;this.started=false;this.dead=false;
  this.headers={'Content-Type':'application/json','X-Deshlok-Seat':this.token};
 }
 start(){
  const open=()=>{
   if(this.dead)return;
   this.cb.status(this.opts.resuming?'Rejoining match…':this.owner?'Opening room…':'Looking for room…');
   this.exchange(this.opts.resuming?'sync':this.quick?'find':this.owner?'create':'join');
  };
  if(!navigator.locks?.request)return open();
  navigator.locks.request(GameBrand.seat,{ifAvailable:true},lock=>{
   if(this.dead)return;
   if(!lock)return this.fail('This device already has a room open. Use a different device.');
   return new Promise(done=>{this.release=done;this.ownsLock=true;open()});
  }).catch(()=>{if(!this.dead)this.fail('Unable to open a room in this browser.')});
 }
 launch(){
  if(this.dead||this.started||!this.owner||this.quick)return;
  this.launchRequested=true;this.wake();
 }
 wake(){if(!this.busy&&!this.dead){clearTimeout(this.timer);this.timer=setTimeout(()=>this.exchange(),0)}}
 action(name,k){if(this.started&&this.actions.length<12){this.actions.push([name,k]);this.wake()}}
 sendInput(input){this.keys=input}
 async exchange(op){
  if(this.busy||this.dead)return;
  this.busy=true;
  const t=performance.now(),o=this.opts,m=this.game?.me;
  if(!this.packet){
   op=op||(this.launchRequested?'launch':'sync');
   this.launchRequested=false;
   const active=!!m;
   this.packet={op,active,code:this.code,arena:this.loaded||(this.opts.resuming?undefined:o.arena),seq:++this.seq,ack:this.ack,
    ...(active?{actions:this.actions.splice(0,6),keys:{...this.keys,fpp:m.fpp,yaw:m.yaw,pitch:m.pitch}}:
    {appearance:o.appearance,touch:o.touch,team:o.teamSize,lighting:o.lighting})};
  }
  let delay=880;
  try{
   const response=await fetch('/api/room',{method:'POST',headers:this.headers,body:JSON.stringify(this.packet),signal:AbortSignal.timeout(10000),cache:'no-store'});
   if(this.dead)return;
   if(response.status>=500||response.status===429)throw Error('server busy');
   const answer=await response.json();
   const op=this.packet.op;this.packet=null;
   if(response.status===409&&op==='launch'){this.cb.status('Wait for complete teams.');return}
   if(!response.ok||!answer.opts||!answer.code)return this.fail(answer.error||'Room version mismatch.');
   const {opts,id,code}=answer;
   this.ping=Math.round(performance.now()-t);
   this.badAt=null;this.reconnecting=false;
   this.id=id;this.owner=id===0;this.code=code;this.quick=opts.quick;
   this.seq=Math.max(this.seq,answer.seq||0);
   this.remember();
   if(!this.started){
    const key=[opts.arena,id,opts.guns.length,opts.ready,opts.lighting].join('/');
    if(key!==this.lastDisplay){this.lastDisplay=key;this.cb.roster(opts,id)}
    if(this.loaded!==opts.arena){
     this.cb.status('Loading battleground…');
     try{await D.India.ensure(opts.arena)}catch{return this.fail('Map could not load. Retry this room.')}
     if(this.dead)return;
     this.loaded=opts.arena;delay=0;
    }
    if(!answer.active){
     this.cb.status(this.quick?'Waiting for other players…':this.owner?'Room ready · Send the code to friends':'Connected · Waiting for host');
     return;
    }
    this.started=true;
    this.cb.begin(opts,id,answer.seed);
   }
   if(!this.game||!answer.frame)return this.fail('Room data interrupted. Try a new room.');
   try{D.restore(this.game,answer.frame)}catch{return this.fail('Room data interrupted. Try a new room.')}
   this.ack=answer.ack;
   if(this.game.state==='over'){this.complete=true;forget(this.code);return}
   delay=Math.max(16,(document.hidden?750:this.game.me.alive?120:220)-this.ping);
  }catch(err){
   if(this.dead)return;
   this.badAt??=t;this.reconnecting=true;
   if(!this.started)this.cb.status('Reconnecting…');
   if((!this.code&&this.owner)||performance.now()-this.badAt>18500)return this.fail('Could not connect. Check your network and retry.');
   delay=240+Math.random()*360;
  }finally{
   this.busy=false;
   if(!this.dead&&!this.complete)this.timer=setTimeout(()=>this.exchange(),this.launchRequested?0:delay);
  }
 }
 fail(message){if(this.dead)return;
  if(this.opts.resuming&&this.id<0&&this.ownsLock)forget(this.code);
  this.close();this.cb.lost(message)}
 close(leaving=true){
  if(this.dead)return;
  if(leaving&&this.id>=0)forget(this.code);
  this.dead=true;clearTimeout(this.timer);this.release?.();
  if(leaving&&this.id>=0&&this.code&&!this.complete)
   fetch('/api/room',{method:'POST',headers:this.headers,body:JSON.stringify({op:'leave',code:this.code}),keepalive:true}).catch(()=>{});
 }
}
D.Online=Online;
})(globalThis.Drop);
