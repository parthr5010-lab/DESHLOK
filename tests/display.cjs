const assert=require('node:assert/strict');
for(const file of ['locations','island','india','vehicles','match','render','wardrobe','scenery','cities','actors','network'])require('../dist/'+file+'.js');
const D=global.Drop;
assert.equal(D.graphics(null).detail,'auto');
assert.equal(D.graphics({frameCap:99}).frameCap,60);
const surface=Object.assign(Object.create(D.Surface.prototype),{gpu:true,canvas:{}});
surface.configure();surface.size(1920,1080);
let previous=0;
for(const detail of ['low','medium','high','ultra']){
 surface.configure({detail});
 const W=surface.canvas.width;
 assert(W>previous&&W<=1920);previous=W;
 for(let i=0;i<70;i++)surface.adapt(.072);
 assert.equal(surface.canvas.width,W);
 assert.equal(surface.camera({}).reflect,detail!=='low');
}
surface.configure({detail:'custom',resolution:70,frameCap:30,adaptive:true,mirrors:false});
assert.equal(surface.settings.frameCap,30);
for(let i=0;i<350;i++)surface.adapt(.09);
assert.equal(surface.ratio,.45);
assert.equal(surface.camera({}).reflect,false);
for(let i=0;i<710;i++)surface.adapt(1/30);
assert.equal(surface.ratio,.7);
const geometry=require('../dist/maps/ahmedabad-kankaria-lake.json');
const g=new D.Match(33,false,{guns:[0,0],teamSize:1,geometry,arena:geometry.id});
const a=g.me;a.fpp=true;assert(!g.camera().first);
const mesh=new D.Mesh(4096);
Object.assign(a,{air:0,x:-20,y:0,z:-10,move:1,yaw:.35,stride:.6});
for(const pitch of [-.87,.01,.75])for(let i=-1;i<D.weapons.length;i++){
 a.pitch=pitch;a.wep=i;a.fire=i<0?.22:D.weapons[i].delay*.95;
 const cam=D.setCamera(g.camera(),844,390);
 assert(cam.first&&!cam.show&&cam.x===a.x&&cam.z===a.z);
 D.actors(mesh,g,cam,0);
 assert(mesh.data.subarray(0,mesh.count).every(Number.isFinite));
 const n=mesh.count;a.zoom=1;
 D.actors(mesh,g,D.setCamera(g.camera(),844,390),0);
 assert(n>mesh.count,'hands should lower when scoped');a.zoom=0;
}
a.wep=-1;a.fire=0;a.ride=0;assert(!g.camera().first);a.ride=-1;
a.down=5;assert(!g.camera().first);a.down=0;
const peer=new D.Match(33,true,{guns:[0,0],teamSize:1,geometry,arena:geometry.id});
peer.me.fpp=true;a.fpp=false;
D.restore(peer,D.snapshot(g,0,[]));assert(peer.camera().first);
assert(g.camera().show);
console.log('Four graphics presets, adaptive custom cap, FPP and TPP with fists, all weapons, scope and snapshot passed');

const phone=D.landscapeFrame(390,844);
assert.deepEqual(phone,{turned:true,w:844,h:390,left:390,top:0});
assert.equal(D.landscapeFrame(390,844,{width:0,height:0}),null);
for(const [width,height,visible] of [[390,844],[844,390],[720,320],[1920,1080],
 [390,844,{width:390,height:347,offsetTop:28}],[844,390,{width:844,height:225}]]){
 const rect=D.landscapeFrame(width,height,visible);
 assert(rect.w>rect.h);
 assert.equal(rect.turned,width<height);
 assert.equal(rect.top,visible?.offsetTop||0);
 const c=D.setCamera(g.camera(),rect.w,rect.h);
 const center=D.project(c,c.x+8*c.fx,c.y+8*c.fy,c.z+8*c.fz);
 assert(Math.abs(center.x-rect.w/2)<1e-6&&Math.abs(center.y-rect.h/2)<1e-6);
}
const cam=D.setCamera(g.camera(),phone.w,phone.h);
const other={...a,i:1,team:1,human:false,look:D.Wardrobe.uniform(1)};
g.actors=[a,other];g.map.pickups=[];g.map.rides=[];
function drawAt(x,y,z){
 Object.assign(other,{x,y,z});
 const state=JSON.stringify(g.actors);
 D.actors(mesh,g,cam,g.skyTime);
 assert.equal(JSON.stringify(g.actors),state);
 return mesh.count;
}
const behind=drawAt(cam.x-25*cam.fx,cam.y-25*cam.fy,cam.z-25*cam.fz);
assert.equal(drawAt(cam.x+40*cam.rx,cam.y,cam.z+40*cam.rz),behind);
assert(drawAt(cam.x+7*cam.fx,cam.y+7*cam.fy,cam.z+7*cam.fz)>behind);
g.skyTime+=.05;
drawAt(other.x+.12,other.y,other.z);
console.log('Landscape, keyboard, rotation, HUD centre, bot culling and pose isolation passed');
const mobileSurface=Object.assign(Object.create(D.Surface.prototype),{gpu:true,canvas:{},mobileAuto:true});
global.devicePixelRatio=2.5;
mobileSurface.configure();mobileSurface.size(844,390);
assert(mobileSurface.canvas.width*mobileSurface.canvas.height<=826000);
const mobileWidth=mobileSurface.canvas.width;
for(let i=0;i<90;i++)mobileSurface.adapt(1/23);
assert(mobileSurface.canvas.width<mobileWidth&&mobileSurface.camera({view:1.19}).lean);
mobileSurface.configure({detail:'ultra'});assert(mobileSurface.canvas.width>mobileWidth);
delete global.devicePixelRatio;
console.log('Touch auto resolution, downscaling and manual override passed');
