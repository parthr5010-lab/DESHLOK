const assert=require('node:assert/strict');
for(const f of ['island','render','match','wardrobe'])require('../dist/'+f+'.js');
const D=global.Drop,M=D.Wardrobe,m=new D.Mesh(800);
const base={i:0,air:0,stride:.8,move:0,pitch:0,wep:-1,helmet:0,bag:0,armor:0};
function model(look,actor={},level=2){
 const a={...base,...actor};const fixed=JSON.stringify(a);
 m.reset().set(0,0,0,Math.PI);
 M.body(m,a,M.clean(look),level,1.48,level===2);
 assert.equal(JSON.stringify(a),fixed);assert.equal(m.mat,0);assert.equal(m.count%12,0);
 let h=-1,x=0;
 for(let i=0;i<m.count;i+=4){
  assert(Number.isFinite(m.data[i]+m.data[i+1]+m.data[i+2]));
  h=Math.max(h,m.data[i+1]);x=Math.max(x,Math.abs(m.data[i]))
 }
 assert(h<2&&h>.8&&x<.9);
 return {h,x,n:m.count/12};
}
for(const gender of [0,1]){
 for(const hair of [0,1,2]){
  const c={gender,hair,accessory:1};
  const standing=model(c);
  assert(standing.h>1.7&&standing.n<33000);
  const moving=model(c,{move:1});assert.notEqual(moving.h,standing.h);
  assert(model(c,{duck:1}).h<standing.h-.29);
  assert(model(c,{down:22,duck:1}).h<1.14);
  const close=model(c,{hit:.11,move:.9,wep:3,bag:2,helmet:1,armor:30},1);
  assert(close.n<standing.n&&close.n<5700);
  assert(model(c,{air:1},0).n<close.n);
 }
}
const elbow=M.solve([0,0,0],[0,-.4,0],.3,.25,[0,0,-1]);
assert(Math.abs(Math.hypot(...elbow)-.3)<1e-6);
assert(Math.abs(Math.hypot(elbow[0],elbow[1]+.4,elbow[2])-.25)<1e-6);
console.log('Both character rigs, three hairstyles, movement, flinch, crouch, equipment, IK and LOD checks passed');

// Exercise the two live face paths without needing a DOM, a GPU or network files.
const vm=require('node:vm'),fs=require('node:fs');
const pixels=new Uint8ClampedArray(1024*512*4);
for(let i=0;i<pixels.length;i+=4)pixels[i+((i/4)%1024>=512?1:0)]=155;
const scene={...D};
vm.runInNewContext(fs.readFileSync(require.resolve('../dist/wardrobe.js'),'utf8'),{
 Drop:scene,Image:class { set src(value){assert.equal(value,'faces.webp');this.onload()} },
 document:{createElement:()=>({getContext:()=>({drawImage(){},getImageData:()=>({data:pixels})})})}
});
const W=scene.Wardrobe;
function material(id){
 for(let i=3;i<m.count;i+=4)if((m.words[i]>>>24)===id)return true;
 return false;
}
const neutral={...base,i:0,stride:0,x:0,y:0,z:0};
for(const skinUV of [false,true]){
 m.reset();m.skinUV=skinUV;
 for(const gender of [0,1]){
  m.set(gender,0,0,0);
  W.body(m,neutral,W.clean({gender,face:1}),1,1);
  assert(material(skinUV?21+gender*3:32+gender));
 }
 if(!skinUV){
  const sample=m.skinSamples.map((fn,i)=>fn(i,1.658,.131));
  assert.notEqual(sample[0],sample[1],'different faces in the same frame');
 }
 m.reset();assert(!m.skinSamples?.length);
}
for(const gender of [0,1])for(const hair of [0,1,2]){
 const look=W.clean({gender,hair}),height=[];
 for(const air of [2,1,0]){
  const subject={...neutral,air,y:air?100:0,move:1,sideStep:1,travel:0,stride:1};
  m.reset().set(4,subject.y,2,.37);
  W.body(m,Object.freeze(subject),look,1,3.8);
  assert(material(21+gender*3)&&material(16),'face and hair carried through the drop');
  let high=-Infinity,low=Infinity;
  for(let j=1;j<m.count;j+=4){
   high=Math.max(high,m.data[j]);low=Math.min(low,m.data[j]);
  }
  height.push(high-low);
  assert.equal(m.mat,0);assert(m.count/12<5700);
 }
 assert(height[0]<1&&height[1]>1.55&&height[2]>1.65);
}
console.log('GPU face attributes, separate scanline textures, flight, parachute and landing rigs passed');
const strideFrames=run=>Array.from({length:120},(_,i)=>M.footfall(i*Math.PI/60,1,run));
const walkCycle=strideFrames(0),runCycle=strideFrames(1);
assert(walkCycle.filter(x=>!x.lift).length>60&&runCycle.filter(x=>!x.lift).length<60);
assert(Math.max(...runCycle.map(x=>x.lift))>2*Math.max(...walkCycle.map(x=>x.lift)));
for(let j=0;j<120;j++){
 const other=M.footfall(j*Math.PI/60,-1,0);
 assert(Math.abs(other.stride-walkCycle[(j+60)%120].stride)<1e-6);
 assert(!(other.lift>.0001&&walkCycle[j].lift>.0001));
}
const rig={wep:0,move:1,bag:3,slots:[0,2],run:1};
assert(model({},rig,1).n>model({},{...rig,slots:[0]},1).n);
console.log('Alternating planted feet, sprint recovery and secondary gear passed');
