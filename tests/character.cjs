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
