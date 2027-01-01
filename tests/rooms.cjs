// In-process transport for deterministic client/host protocol tests. Live WebRTC needs separate browser sessions.
const assert=require('node:assert/strict');
for(const f of ['brand','locations','island','india','vehicles','match','render','wardrobe','network'])require('../dist/'+f+'.js');
const D=global.Drop,arena=Battlefields[0].id,g=require('../dist/maps/'+arena+'.json');
D.India.loaded.set(arena,g);
const cb=()=>({status(){},lost(e){throw Error(e)},roster(opts,id){this.rosterId=id;this.n=opts.ready},begin(o,i,seed){this.room.game=new D.Match(seed,false,{...o,me:i})}});
function unit(owner,teamSize,quick){
 const c=cb();
 return c.room=new D.Room(owner,{gun:0,teamSize,quick,arena,map:0,squad:teamSize!==1,lighting:'auto',touch:false},c)
}
async function match(teamSize,count,quick){
 const host=unit(true,teamSize,quick),clients=[];
 host.roster();host.launch();assert(!host.started);
 for(let j=1;j<count;j++){
  const c=unit(false,teamSize,quick);clients.push(c);
  const h=host.admit({t:'knock',v:8,gun:j%12},p=>c.client(structuredClone(p)),String(j));
  c.up=p=>host.receive(h,structuredClone(p));
  host.launch();assert(!host.started);
  await new Promise(res=>setImmediate(res));
  if(j+1<2*teamSize){host.launch();assert(!host.started)}
 }
 if(quick)assert(host.started);else host.launch();
 const hg=host.game;assert.equal(hg.left,count);assert.equal(hg.teams,count/teamSize);
 assert(hg.actors.every(a=>a.human));assert.equal(hg.actors.length,count);
 for(const [j,c]of clients.entries()){assert.equal(c.id,j+1);assert.equal(c.game.me.team,Math.floor(c.id/teamSize));assert.equal(c.game.map.geo.id,arena)}
 clients[0].control={brake:true,z:1};clients[0].action();
 assert.equal(host.inputs[1].brake,true);
 clients[0].control={brake:'yes'};clients[0].action();
 assert.equal(host.inputs[1].brake,false);
 clients[0].control={};
 hg.mark([10,-8]);hg.exit();clients[0].action('exit');assert.equal(hg.actors[1].air,2);
 for(let j=0;j<4600;j++)hg.step(1/60,{},host.inputs);
 assert(hg.actors.every(a=>!a.air));
 host.lastFrame=-100;host.transmit(hg,hg.events);
 assert.equal(clients[0].game.me.air,0);assert.equal(clients[0].game.map.pickups.length,hg.map.pickups.length);
 assert.equal(clients.at(-1).game.skyTime,Math.round(hg.skyTime*1000)/1000);
 const victim=host.peers.at(-1);host.remove(victim);assert.equal(hg.left,count-1);assert(!hg.actors.at(-1).alive);
 for(let i=count-2;i>=teamSize;i--)hg.hurt(hg.actors[i],1000,hg.me);
 assert.equal(hg.state,'over');assert.equal(hg.me.place,1);
 host.transmit(hg,[]);assert(clients.slice(0,-1).every(c=>c.game.state==='over'));
 console.log(quick?'Matchmaking':'Private',teamSize+'-player teams,',count,'clients passed');
}
(async()=>{for(const n of [1,2,4]){await match(n,n*2,true);await match(n,n*2,false)}await match(4,16,false)})().catch(e=>{console.error(e);process.exitCode=1});
