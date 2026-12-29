const assert=require('node:assert/strict');
require('../dist/locations.js');
const rows=global.Battlefields;
assert.equal(new Set(rows.map(s=>s.code)).size,36);
assert.equal(new Set(rows.map(s=>s.id)).size,rows.length);
assert(rows.every(r=>r.district?.length));
assert.equal(new Set(rows.filter(r=>r.code==='GJ').map(r=>r.district)).size,34);
assert(rows.find(r=>r.id==='ahmedabad-kankaria-lake'));
let roads=0,buildings=0;
for(const s of rows){
 const d=require('../dist/maps/'+s.id+'.json');
 assert.equal(s.id,d.id);assert.equal(d.b.length,s.buildings);assert(s.roads>0&&s.roads===d.roads.length);
 assert(d.heights.length===1089&&d.heights.every(Number.isFinite));
 assert.equal(Buffer.from(d.sat[0],'base64').readUInt16BE(),65535-39);
 assert(d.sat.slice(1).every(x=>x>=0&&x<=1));
 for(const a of [...d.roads.map(r=>r[3]),...d.b.map(b=>b[1]),...d.green,...d.water,...d.coast,...d.sea,...d.rails]){
   assert(a.length>=4&&a.length%2===0&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1000),s.id)
 }
 if(d.id==='ahmedabad-atal-bridge'){
  assert(d.roads.some(r=>r[1]&&r[2].includes('Atal')&&r[3][0]<-135&&r[3].at(-2)>155));
  assert(d.roads.some(r=>r[2].includes('Riverfront'))&&d.water.length)
 }
 if(s.id==='ahmedabad-kankaria-lake'){
  assert.equal(s.district,'Ahmedabad');
  assert(d.water.some(p=>p.length>=100));
  assert(d.roads.some(a=>a[2]==='Kankaria Lake Front Walkway')&&d.roads.some(a=>a[2]==='BRTS Route'));
 }
 roads+=s.roads; buildings+=s.buildings;
}
console.log(rows.length,'sectors passed',roads,'road sections',buildings,'footprints');
