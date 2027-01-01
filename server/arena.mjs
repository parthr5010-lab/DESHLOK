// Stateless HTTPS match authority. D1 holds only active room state. The same
// movement, inventory and damage code runs in local training and on the server.
const Sim=globalThis.Drop;
const knownActions=new Set(['ride','exit','mark','shoot','aim','crouch','swap','jump','take','discard','heal','optic','reload','revive','plate','light','call']);
const input=(n,max=1)=>Number.isFinite(n)?Sim.clamp(n,-max,max):0;
const codePattern=/^[A-HJ-NP-Z2-9]{7}$/;
const makeCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(7)),b=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%32]).join('');
const sampleSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0];
const snapshotFields=['actors','clock','skyTime','started','zone','zones','phase','until','closing','nextDrop','endTime','traces','floating','state','left','lighting','lightStart'];
const dataHeaders={'Content-Type':'application/json','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:dataHeaders});
const reject=(message,status=400)=>json({error:message},status);
const MAX_IDLE=24000;
const ROOM_CAP=16;
const mapCache=new Map();
const bounded=(v,n)=>Number.isSafeInteger(v)&&v>=0&&v<n;
async function identity(s){
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
 return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');
}
function config(room){
 const list=room.seats;
 return {arena:room.arena,teamSize:room.team,map:room.map,lighting:room.lighting,quick:!!room.quick,
  ready:list.filter(s=>s.ready).length,km:2,squad:room.team>1,guns:list.map(()=>0),
  looks:list.map(s=>s.look),touches:list.map(s=>s.touch)};
}
function seat(identity,p,now){
 return {identity,look:Sim.Wardrobe.clean(p.appearance),touch:!!p.touch,at:now,ready:false,
  controls:{},actions:0,lastInput:0,lastCall:0,seen:0,pending:[],left:false};
}
async function build(room,readMap){
 let map=mapCache.get(room.arena);
 if(!map){
  const geo=await readMap(room.arena);
  if(!geo||geo.id!==room.arena)throw Error('Map unavailable');
  map=new Sim.Island(geo.eco==='dry'?2:0,false,2,false,geo);
  // Cache only static geometry. Never share a pickup, clock or actor across matches.
  if(mapCache.size>=2)mapCache.delete(mapCache.keys().next().value);
  mapCache.set(room.arena,map);
 }
 const game=new Sim.Match(room.seed,false,{...config(room),geometry:map.geo,template:map});
 if(room.world){
  const w=room.world;
  for(const k of snapshotFields)if(k in w)game[k]=w[k];
  for(const a of game.actors)a.ride??=-1;
  Sim.Cars.unpack(game,w.cars);
  game.me=game.actors[0];game.r=Sim.rng(w.random);game.syncLight();
  for(const [i,o] of w.items)game.map.pickups[i]=o;
 }
 return game;
}
function saveWorld(room,g){
 const w={cars:Sim.Cars.pack(g),random:g.r.state(),items:[]};
 for(const k of snapshotFields)w[k]=g[k];
 for(const [i,o]of g.map.pickups.entries())if(o.extra||o.changed||!o.live)w.items.push([i,o]);
 room.world=w;
 for(const e of g.events)for(const [i,s] of room.seats.entries()){
  if(!s.left&&(e.to===-1||e.to===i)){
   s.pending.push([++s.seen,e]);
   if(s.pending.length>28)s.pending.shift();
  }
 }
}
function play(room,g,id,p,now){
 const player=room.seats[id];
 const elapsed=Math.max(0,Math.min(3000,now-room.tick));
 const steps=Math.floor(elapsed*30/1000),stalled=now-room.tick>3000;
 // Simulate the beginning of the gap while the last input was still valid.
 // Skipping ahead first discarded even a short tap on slow links.
 const controls=room.seats.map(s=>s.controls);
 for(const [i,s] of room.seats.entries()){
  if(now-s.at>MAX_IDLE||i===id&&p.op==='leave')s.left=true;
  const a=g.actors[i];
  if(s.left&&a.alive){a.air=0;g.hurt(a,10000,null,true)}
 }
 for(let j=0;j<steps&&g.state!=='over';j++){
  room.tick+=1000/30;
  for(let n=0;n<controls.length;n++)if(room.tick-room.seats[n].lastInput>475)controls[n]={};
  g.step(1/30,controls[0],controls);
 }
 if(stalled)room.tick=now;
 if(g.state==='over'||player.left||!g.actors[id].alive)return;
 if(!bounded(p.seq,Number.MAX_SAFE_INTEGER)||p.seq<=player.actions)return;
 player.actions=p.seq;
 const m=g.actors[id],c=p.keys||{};
 m.fpp=c.fpp===true;
 player.controls={x:input(c.x),z:input(c.z),sprint:c.sprint===true,fire:c.fire===true,brake:c.brake===true};
 player.lastInput=now;
 if(m.ride<0&&Number.isFinite(c.yaw))m.yaw=Sim.angle(input(c.yaw,Math.PI));
 if(m.ride<0&&Number.isFinite(c.pitch))m.pitch=Sim.clamp(c.pitch,-.93,.77);
 if(m.ride>=0)Sim.Cars.aim(g,m,c.yaw,c.pitch);
 if(!Array.isArray(p.actions))return;
 // Clients never supply their coordinates, loot quantities, HP, team or a clock.
 for(const cmd of p.actions.slice(0,6)){
  if(!Array.isArray(cmd)||!knownActions.has(cmd[0]))continue;
  const [name,k]=cmd;
  if(name==='light'){if(id===0&&['auto','day','night'].includes(k))g.setLighting(k);continue}
  if(name==='call'){
   if(!bounded(k,4)||now-player.lastCall<1200)continue;
   player.lastCall=now;
   for(const peer of g.actors)if(peer.team===m.team&&peer.alive)
    g.event('notice',{text:m.name,detail:['On my way','Need supplies','Enemy spotted','Regroup'][k]},peer.i);
   continue;
  }
  if(name==='mark'&&(!Array.isArray(k)||k.length!==2||!k.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000)))continue;
  g.with(id,()=>Sim.act(g,name,k));
 }
}
function roomView(r,id,game){
 const seat=r.seats[id],o=config(r),answer={code:r.code,id,opts:o,active:!!game};
 if(game){

  answer.seq=seat.actions;answer.ack=seat.seen;answer.seed=r.seed;
  answer.frame=Sim.snapshot(game,id,seat.pending.map(e=>e[1]));
 }
 return answer;
}
// A private lobby has fixed membership during launch. Joining or marking a seat
// ready is a single conditional write, including when eight phones tap together.
// Expired seats and other transitions use the general revision-checked path.
async function lobbyWrite(query,p,who,now){
 const guard=`code=? AND expires>? AND json_extract(body,'$.quick')=0
  AND json_type(body,'$.world') IS NULL
  AND NOT EXISTS (SELECT 1 FROM json_each(body,'$.seats') WHERE json_extract(value,'$.at')<?)`;
 let row;
 if(p.op==='join'){
  row=await query(`UPDATE match_rooms SET
   body=json_insert(body,'$.seats[#]',json(?)),revision=revision+1,expires=?
   WHERE ${guard} AND json_array_length(body,'$.seats')<?
   AND NOT EXISTS (SELECT 1 FROM json_each(body,'$.seats') WHERE json_extract(value,'$.identity')=?)
   RETURNING body`,JSON.stringify(seat(who,p,now)),now+45000,p.code,now,now-MAX_IDLE,ROOM_CAP,who).first();
 }else if(p.op==='sync'&&typeof p.arena==='string'){
  row=await query(`UPDATE match_rooms SET
   body=(SELECT json_set(match_rooms.body,'$.seats['||key||'].ready',json('true'),
    '$.seats['||key||'].at',?) FROM json_each(match_rooms.body,'$.seats')
    WHERE json_extract(value,'$.identity')=?),
   revision=revision+1,expires=?
   WHERE ${guard} AND json_extract(body,'$.arena')=?
   AND EXISTS (SELECT 1 FROM json_each(body,'$.seats') WHERE json_extract(value,'$.identity')=?)
   RETURNING body`,now,who,now+45000,p.code,now,now-MAX_IDLE,p.arena,who).first();
 }
 if(!row)return null;
 const room=JSON.parse(row.body);
 return json(roomView(room,room.seats.findIndex(s=>s.identity===who),null));
}
// Append authenticated commands atomically. The next successful checkpoint
// processes a whole prefix, preserving arrivals during the simulation step.
// Competing writers reuse the committed result instead of replaying actions.
async function liveInput(query,p,who,now,readMap){
 const entry={who,at:now,op:p.op,seq:p.seq,ack:p.ack,keys:p.keys,actions:p.actions};
 let row=await query(`UPDATE match_rooms SET body=json_insert(
  json_insert(body,'$.inbox',json('[]')),'$.inbox[#]',json(?))
  WHERE code=? AND expires>? AND json_type(body,'$.world')='object'
  AND coalesce(json_array_length(body,'$.inbox'),0)<48
  AND EXISTS (SELECT 1 FROM json_each(body,'$.seats')
   WHERE json_extract(value,'$.identity')=? AND json_extract(value,'$.at')>=?
   AND json_extract(value,'$.left')=0)
  RETURNING body,revision`,JSON.stringify(entry),p.code,now,who,now-MAX_IDLE).first();
 if(!row)return null;
 let ticket;
 for(let retry=0;retry<=ROOM_CAP;retry++){
  const room=JSON.parse(row.body),id=room.seats.findIndex(s=>s.identity===who);
  const pending=room.inbox||[],done=room.processed||0;
  if(id<0)return reject('Your seat expired.',403);
  ticket??=done+pending.length;
  const game=await build(room,readMap);
  if(done>=ticket){
   if(p.op==='leave')return json({left:true});
   if(room.seats[id].left)return reject('Your seat expired.',403);
   return json(roomView(room,id,game));
  }
  let at=room.tick;
  for(const rec of pending){
   const index=room.seats.findIndex(s=>s.identity===rec.who);
   const me=room.seats[index];
   if(!me||me.left)continue;
   at=Math.max(at,rec.at);
   play(room,game,index,rec,at);
   me.at=at;
   if(bounded(rec.ack,me.seen+1))me.pending=me.pending.filter(e=>e[0]>rec.ack);
  }
  saveWorld(room,game);
  room.processed=done+pending.length;
  delete room.inbox;
  const update=await query(`UPDATE match_rooms SET body=json_set(?,'$.inbox',
    json((SELECT json_group_array(json(value)) FROM json_each(match_rooms.body,'$.inbox') WHERE key>=?))),
    revision=revision+1,expires=? WHERE code=? AND revision=?`,
    JSON.stringify(room),pending.length,at+(game.state==='over'?25000:45000),room.code,row.revision).run();
  if(update.meta.changes){
   if(p.op==='leave')return json({left:true});
   if(room.seats[id].left)return reject('Your seat expired.',403);
   return json(roomView(room,id,game));
  }
  row=await query('SELECT body,revision FROM match_rooms WHERE code=?',p.code).first();
  if(!row)return reject('Your seat expired.',403);
 }
 return reject('Retrying room sync.',503);
}
async function handleRoom(db,p,token,readMap,clock){
 if(!['create','join','find','sync','launch','leave'].includes(p.op))return reject('Unknown request.');
 const opening=p.op==='create'||p.op==='find';
 if(opening&&(!Sim.India.tile(p.arena)||![1,2,4].includes(p.team)))return reject('Choose a map and team size.');
 if(!opening&&(typeof p.code!=='string'||!codePattern.test(p.code)))return reject('Invalid room code.');
 const who=await identity(token),query=(sql,...v)=>db.prepare(sql).bind(...v);
 const queue=p.op==='find'?p.arena+'#'+p.team:null;
 if(opening){
  await query('DELETE FROM match_rooms WHERE code IN (SELECT code FROM match_rooms WHERE expires<=? ORDER BY expires LIMIT 64)',clock()).run();
 }
 if(!opening){
  const now=clock();
  if(p.op==='join'||p.op==='sync'&&!p.active){
   const response=await lobbyWrite(query,p,who,now);
   if(response)return response;
  }
  if(p.op==='sync'||p.op==='leave'){
   const response=await liveInput(query,p,who,now,readMap);
   if(response)return response;
  }
 }
 for(let retry=0;retry<=ROOM_CAP;retry++){
  const now=clock();
  const row=queue?await query('SELECT * FROM match_rooms WHERE queue_key=?',queue).first():
    opening?null:await query('SELECT * FROM match_rooms WHERE code=?',p.code).first();
  if(!row||row.expires<=now){
   if(!opening)return reject('Room not found. Check the code with the host.',404);
   const code=makeCode();
   const r={code,quick:!!queue,arena:p.arena,team:p.team,map:Sim.India.tile(p.arena).eco==='dry'?2:0,
    lighting:Sim.lightMode(p.lighting),seed:sampleSeed(),seats:[seat(who,p,now)]};
   const insert=await query('INSERT OR IGNORE INTO match_rooms(code,queue_key,body,expires) SELECT ?,?,?,? WHERE (SELECT count(*) FROM match_rooms)<512' ,code,queue,JSON.stringify(r),now+45000).run();
   if(insert.meta.changes)return json(roomView(r,0,null));
   if(!queue)return reject('Room capacity reached. Retry shortly.',429);
   if(row&&row.expires<=now)await query('DELETE FROM match_rooms WHERE code=? AND revision=? AND expires<=?',row.code,row.revision,now).run();
   continue;
  }
  const r=JSON.parse(row.body),cap=r.quick?2*r.team:ROOM_CAP;
  if(r.world){
   const id=r.seats.findIndex(s=>s.identity===who);
   if(id<0&&p.op==='join')return reject('This room is full or in a match.',409);
   if(id<0||r.seats[id].left||now-r.seats[id].at>MAX_IDLE)return reject('Your seat expired.',403);
   if(p.op==='launch'&&id!==0)return reject('Only the host can start.',403);
   // Launch may have won a race with the lobby update above.
   if(p.op==='sync'||p.op==='leave')return (await liveInput(query,p,who,now,readMap))||reject('Retrying room sync.',503);
   return json(roomView(r,id,await build(r,readMap)));
  }
  const waitingCount=r.seats.length;
  {
   // Preserve a single waiting queue for the same sector. Once a full queue has
   // been sealed a later group may already be waiting under the original key.
   if(r.quick&&!row.queue_key&&r.seats.some(s=>now-s.at>MAX_IDLE||p.op==='leave'&&s.identity===who)){
    const del=await query('DELETE FROM match_rooms WHERE code=? AND revision=?',row.code,row.revision).run();
    if(!del.meta.changes)continue;
    return reject('Team incomplete. Find another match.',409);
   }
   r.seats=r.seats.filter(s=>now-s.at<=MAX_IDLE);
  }
  let id=r.seats.findIndex(s=>s.identity===who);
  if(id<0){
   if(p.op!=='join'&&p.op!=='find')return reject('Your seat expired.',403);
   if(r.world||r.seats.length>=cap||p.op==='join'&&r.quick)return reject('This room is full or in a match.',409);
   id=r.seats.length;r.seats.push(seat(who,p,now));
  }
  const me=r.seats[id];
  if(me.left)return reject('Your seat expired.',403);
  if(r.world&&now-me.at>MAX_IDLE)return reject('Your seat expired.',403);
  if(p.op==='launch'&&id!==0)return reject('Only the host can start.',403);
  // Avoid rewriting a full lobby for every idle heartbeat.
  if(p.op==='sync'&&me.ready&&now-me.at<4500&&r.seats.length===waitingCount)
   return json(roomView(r,id,null));
  if(p.op==='sync'&&p.arena===r.arena)me.ready=true;
  const count=r.seats.length;
  const start=count>=r.team*2&&count%r.team===0&&r.seats.every(s=>s.ready)&&(r.quick||p.op==='launch');
  if(p.op==='launch'&&!start)return reject('Wait for complete teams.',409);
  if(p.op==='leave'){
   r.seats.splice(id,1);
   if(!r.seats.length){
    if((await query('DELETE FROM match_rooms WHERE code=? AND revision=?',row.code,row.revision).run()).meta.changes)return json({left:true});
    continue;
   }
  }
  let game;
  if(start){r.tick=now;r.seats.forEach(s=>{s.at=now})}
  if(start){
   game=await build(r,readMap);
   play(r,game,id,p,now);saveWorld(r,game);
  }
  me.at=now;
  if(bounded(p.ack,me.seen+1))me.pending=me.pending.filter(e=>e[0]>p.ack);
  const free=r.quick&&!r.world&&r.seats.length<cap?r.arena+'#'+r.team:null;
  const expiry=now+(game?.state==='over'?25000:45000);
  // Optimistic revision check prevents simultaneous joins or moves from overwriting each other.
  const result=await query('UPDATE match_rooms SET body=?,queue_key=?,revision=revision+1,expires=? WHERE code=? AND revision=?',JSON.stringify(r),free,expiry,row.code,row.revision).run();
  if(result.meta.changes)return json(p.op==='leave'?{left:true}:roomView(r,id,game));
 }
 return reject('Retrying room sync.',503);
}
export async function arena(request,db,readMap,clock=Date.now){
 if(request.method!=='POST')return reject('POST required.',405);
 const origin=request.headers.get('origin');
 if(origin&&origin!==new URL(request.url).origin||request.headers.get('sec-fetch-site')==='cross-site')return reject('Same origin required.',403);
 const token=request.headers.get('x-deshlok-seat')||'';
 if(!/^[a-f0-9]{32}$/.test(token)||!request.headers.get('content-type')?.startsWith('application/json'))return reject('Invalid session.',401);
 if(Number(request.headers.get('content-length'))>3072)return reject('Request too large.',413);
 const raw=await request.text();
 if(raw.length>3072)return reject('Request too large.',413);
 let p;try{p=JSON.parse(raw)}catch{return reject('Invalid payload.')}
 if(!p||typeof p!=='object'||Array.isArray(p))return reject('Invalid payload.');
 return handleRoom(db,p,token,readMap,clock);
}
