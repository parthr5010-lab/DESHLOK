// Exercise only assets that ship in the APK, without an HTTP server or browser cache.
import {strict as assert} from 'node:assert';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const tmp=mkdtempSync(join(tmpdir(),'deshlok-'));
const root=join(tmp,'game'), require=createRequire(import.meta.url);
const read=file=>readFileSync(join(root,file),'utf8');
try{
 execFileSync(process.execPath,['android/bundle.mjs',tmp]);
 assert(!existsSync(join(root,'server')));
 for(const file of ['models/runner.glb','runner.js','vendor/rig.js','vendor/three-license.txt']){
  assert.deepEqual(readFileSync(join(root,file)),readFileSync(join('dist',file)));
 }
 const html=read('index.html'),manifest=JSON.parse(read('game.webmanifest'));
 assert.match(html,/name="deshlok-native" content="android"/);
 assert.match(html,/name="match-service" content="https"/);
 assert.equal(manifest.orientation,'landscape');
 for(const icon of manifest.icons){
  const bytes=readFileSync(join(root,icon.src));
  if(icon.type==='image/png')assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes);
 }
 for(const n of ['brand','locations','island','india','vehicles','match','render','wardrobe','training','scenery','cities','actors'])require(join(root,n+'.js'));
 const D=globalThis.Drop;
 assert.equal(readdirSync(join(root,'maps')).length,D.India.rows.length);
 globalThis.fetch=async url=>{
  const file=String(url).split('?')[0];
  assert.match(file,/^maps\/[a-z0-9-]+\.json$/);
  return new Response(read(file));
 };
 for(const row of D.India.rows)await D.India.ensure(row.id);
 assert(D.India.loaded.size<=4);
 const geo=await D.India.ensure('ahmedabad-kankaria-lake');
 const g=new D.Match(4,false,{geometry:geo,arena:geo.id,guns:Array(12).fill(0),teamSize:1,training:true,difficulty:1});
 assert.equal(g.me.air,3);
 g.mark([-20,-10]);g.exit();
 for(let i=0;i<3300&&g.me.air;i++)g.step(1/60);
 assert.equal(g.me.air,0);assert.equal(g.me.wep,-1);

 // Run two real scanline renders. Catch a transparent canvas or a static flyover.
 let frame,close,pixels;
 const store=new Map(),nodes=new Map();
 const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>pixels=Buffer.from(im.data)};
 const getElementById=id=>{
  assert(html.includes('id="'+id+'"'),id);
  if(!nodes.has(id))nodes.set(id,{hidden:id==='intro',clientWidth:844,focus(){},setAttribute(){},
   classList:{toggle(){}},getContext:()=>ctx,querySelectorAll:()=>[]});
  return nodes.get(id);
 };
 const storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 runInNewContext(read('motion.js'),{Drop:D,GameBrand:globalThis.GameBrand,document:{getElementById},
  performance:{now:()=>0},sessionStorage:storage,localStorage:storage,location:{hash:''},matchMedia:()=>({matches:false}),
  requestAnimationFrame:f=>{frame=f;return 1},cancelAnimationFrame:()=>frame=null,
  setTimeout:f=>{close=f;return 1},clearTimeout:()=>close=null});
 D.motion.welcome();
 frame(1800);const early=pixels;
 assert(early.some(x=>x!==0));
 frame(2900);assert(!early.equals(pixels));
 close();assert(getElementById('intro').hidden&&!frame);
 D.motion.welcome();assert(!frame);
 getElementById('replayIntro').onclick();assert(frame);
 getElementById('motionToggle').onclick();assert(!frame&&!close&&getElementById('replayIntro').disabled);
 assert.equal(store.get('deshlok.motion'),'off');
 console.log('Android staging, '+D.India.rows.length+' offline maps, training landing, flyover frames and reduced motion passed');
}finally{rmSync(tmp,{recursive:true,force:true})}
