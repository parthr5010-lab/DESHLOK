const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
for(const f of ['locations','island','india','vehicles','match','render','wardrobe','actors','vendor/rig','runner'])require('../dist/'+f+'.js');
const D=globalThis.Drop,K=globalThis.RunnerKit,R=D.Runner;
const path='/models/runner.glb',bytes=fs.readFileSync('dist'+path),look=D.Wardrobe.clean();
const player={x:8,z:13,y:0,i:0,yaw:.74,stride:0,move:0,air:0,wep:-1,pitch:0,duck:0,bag:0,look,human:true,alive:true,ride:-1};
const mesh=new D.Mesh(7500);
function bounds(m){
 let lo=Infinity,hi=-Infinity;
 for(let i=0;i<m.count;i+=4){
  assert(Number.isFinite(m.data[i]+m.data[i+1]+m.data[i+2]));
  lo=Math.min(lo,m.data[i+1]);hi=Math.max(hi,m.data[i+1]);
 }
 return [lo,hi];
}
function close(a,b,t=1e-5){assert(Math.abs(a-b)<t,[a,b].join(' vs '))}
async function test(){
 const old={hair:2,pants:3,boots:2,gender:1,gloves:0};
 assert.equal(look.model,0);
 const custom=D.Wardrobe.clean({...D.Wardrobe.clean(old),model:1});
 for(const k in old)assert.equal(custom[k],old[k]);
 assert.equal(D.Wardrobe.uniform(2).model,1);
 // Use the real loader and binary parser with the exact URL in a local fetch.
 const orig=globalThis.fetch,Req=globalThis.Request;
 let calls=0;
 globalThis.ProgressEvent??=class extends Event{constructor(type,init){super(type);Object.assign(this,init)}};
 globalThis.Request=class extends Req{constructor(url,init){super(new URL(url,'https://game.invalid/'),init)}};
 globalThis.fetch=async req=>{
  assert.equal(req.url,'https://game.invalid'+path);calls++;
  return new Response(bytes,{headers:{'Content-Type':'model/gltf-binary'}});
 };
 const r=await R.load();
 assert.equal(await R.load(),r);assert.equal(calls,1);
 globalThis.fetch=orig;globalThis.Request=Req;
 assert(r&&r.mixer instanceof K.AnimationMixer&&r.action.isRunning());
 assert.equal(r.action.getClip().name,'Idle');
 assert.equal(Object.keys(r.bones).length,17);
 const pack=r.root.getObjectByName('Backpack');
 assert.equal(pack.parent,r.bones.Spine);
 let meshes=0;
 r.root.traverse(m=>{if(m.isMesh){meshes++;assert(m.castShadow)}});
 assert.equal(meshes,3);
 const box=new K.Box3().setFromObject(r.root,true);
 close(box.min.y,0);close(box.max.y,1.75);
 const draw=(t,a=player,c=look,detail=1)=>{
  R.body(mesh.reset().set(a.x,a.y,a.z,a.yaw),a,c,detail,t);
  return bounds(mesh);
 };
 const unchanged=JSON.stringify(player);
 draw(0);
 const before=pack.matrixWorld.clone(),local=pack.matrix.clone();
 for(const gender of [0,1])for(const hair of [0,1,2])for(const detail of [0,1,2]){
  const [lo,hi]=draw(1,player,{...look,gender,hair},detail);
  close(lo,0);close(hi,1.75);
 }
 assert(!before.equals(pack.matrixWorld));assert(local.equals(pack.matrix));
 assert.equal(JSON.stringify(player),unchanged);
 draw(1);const ref=mesh.words.slice(0,mesh.count);
 for(const opts of [{air:1,y:50},{air:2,y:140},{fire:.16},{duck:1,down:1},
   {wep:2,slots:[2,3],armor:30,helmet:1,bag:2,reloading:.6},{move:1,run:1,stride:1.05,travel:-1}]){
  draw(1,{...player,...opts});assert(mesh.count>6000*12);
 }
 draw(1);assert.deepEqual(mesh.words.slice(0,mesh.count),ref,'Pose leaked between actors');
 for(const run of [0,1])for(let i=0;i<32;i++){
  const [lo]=draw(i/10,{...player,run,move:1,stride:i*Math.PI/16});
  assert(lo>=-.0002,'shoe below track '+lo);
  if(!run)close(lo,0,.0002);
 }
 assert(draw(1,{...player,duck:1})[1]<1.4);
 const world=new D.Mesh();
 for(const [y,size] of [[-.1,100],[0,85],[.034,2],[3,5]]){
  world.set(8,0,13).quad([-size,y,-size],[size,y,-size],[size,y,size],[-size,y,size],0xffffff);
 }
 close(R.floor(world,8,13),.034);close(R.floor(world,11,16),0);close(R.floor(world,98,13),-.1);
 const g={me:player,view:player,actors:[player],map:{rides:[],pickups:[],edge:10},zone:{r:15},skyTime:1,traces:[]};
 const cam={x:9,y:1,z:10,track:.034,show:true};
 D.actors(mesh,g,cam,1);
 assert.deepEqual(mesh.blob,[8,13,.034,.58]);
 const [lo,hi]=bounds(mesh);close(lo,.034);close(hi,1.784);
 assert.equal(JSON.stringify(player),unchanged);
 D.actors(mesh,g,{...cam,show:false},1);assert.equal(mesh.count,0);
 assert.equal(mesh.reset().blob,null);
 // The Canvas shadow fades radially and skips raised surfaces.
 const cpu=new D.Scanline({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})})});
 cpu.resize(160,100);cpu.color.fill(0xffffffff);cpu.depth.fill(.5);
 const overhead=D.setCamera({x:0,y:2,z:0,fx:0,fy:-1,fz:0,ux:0,uy:0,uz:1,rx:1,rz:0,view:Math.PI/2},160,100);
 const mid=50*160+80;
 cpu.depth[mid-1]=1;
 cpu.shadow(overhead,[0,0,0,.6]);
 assert(cpu.color[mid]<cpu.color[mid+7]&&cpu.color[mid+7]<cpu.color[mid+15]);
 assert.equal(cpu.color[mid-1],0xffffffff);assert.equal(cpu.color[mid+15],0xffffffff);
 for(const invalid of [false,true]){
  const isolated={Drop:{...D},RunnerKit:K,console:{error(){}},setTimeout,clearTimeout};
  vm.runInNewContext(fs.readFileSync('dist/runner.js','utf8'),isolated);
  const broken=isolated.Drop.Runner, notice={hidden:true};
  isolated.document={getElementById:id=>{assert.equal(id,'runnerError');return notice}};
  await broken.load({load(url,ok,p,fail){
   assert.equal(url,path);
   if(invalid)ok({scene:r.root,animations:[]});else fail({response:{status:404}});
  }});
  assert.equal(broken.active,null);assert(!notice.hidden);
  assert(notice.textContent.includes(path));assert.match(notice.textContent,invalid?/Idle/:/404/);
  broken.body(mesh.reset(),player,look,1,0);assert.equal(mesh.count,12*12);
  assert.deepEqual(bounds(mesh),[0,1.75]);
 }
 console.log('Runner GLB, 17 joints, idle, IK, clothing, shadows, terrain, placement, 404 and invalid model fallback passed');
}
test().catch(e=>{console.error(e);process.exitCode=1});
