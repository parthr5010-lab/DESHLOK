// DESHLOK uses a shared world-space triangle stream on WebGL and Canvas.
// Sample the skinned scene into that stream, without adding a second canvas,
// physics object, clock or renderer. The simulation owns all actor transforms.
(function(D,K){
'use strict';
const path='/models/runner.glb', height=1.75;
const soleEdges=[[-.089,0],[.187,0],[-.094,.014],[.198,.014]];
const sides=[[-1,'Right'],[1,'Left']],required=['Hips','Spine','Chest','Neck','Head'];
for(const [,side] of sides)for(const joint of ['UpperArm','LowerArm','Hand','UpperLeg','LowerLeg','Foot'])required.push(side+joint);
const {clamp,cos,sin,Wardrobe:W}=D;
let rig=null,loading,problem='';
function report(message=''){
 problem=message;
 const notice=globalThis.document?.getElementById('runnerError');
 if(notice){notice.hidden=!message;notice.textContent=message}
 if(message)console.error(message);
}
function load(loader){
 if(loading)return loading;
 loading=new Promise(resolve=>{
  let done=false;
  const fail=e=>{
   if(done)return;
   done=true;clearTimeout(timeout);
   const status=e?.response?.status,why=status===404?'File missing (404)':status?'HTTP '+status:e?.message||'No response';
   report('Runner unavailable · '+path+' · '+why+'. Using the player box.');
   resolve(null);
  };
  const timeout=setTimeout(()=>fail(Error('Load timed out')),15000);
  try{
   if(!K)throw Error('Three.js loader unavailable');
   (loader||new K.GLTFLoader()).load(path,g=>{
    if(done)return;
    try{
     rig=prepare(g);done=true;clearTimeout(timeout);report();resolve(rig);
    }catch(e){fail(e)}
   },undefined,fail);
  }catch(e){fail(e)}
 });
 return loading;
}
function prepare(g){
 const root=g.scene, idle=g.animations.find(clip=>/^idle$/i.test(clip.name));
 if(!idle?.duration)throw Error('Idle animation missing');
 const bones={},parts=[],rest=[];
 for(const name of required){
  const b=root.getObjectByName(name);
  if(!b?.isBone)throw Error('Missing bone '+name);
  bones[name]=b;
  rest.push([b,b.position.clone(),b.quaternion.clone()]);
 }
 const body=root.getObjectByName('RunnerBody'),pack=root.getObjectByName('Backpack');
 if(!body?.isSkinnedMesh||required.some(n=>!body.skeleton.bones.includes(bones[n])))throw Error('Incomplete skin');
 if(!pack?.isMesh||pack.parent!==bones.Spine)throw Error('Backpack missing from Spine');
 root.traverse(mesh=>{
  if(!mesh.isMesh)return;
  mesh.castShadow=true;
  // Keep the saved face, expression, hair and helmet instead of drawing two heads.
  if(mesh.name==='Portrait'){mesh.visible=false;return}
  const {index,attributes}=mesh.geometry, {position,color}=attributes;
  if(!position||!color||!index)throw Error('Incomplete geometry');
  const points=Array.from({length:position.count},()=>[0,0,0]),indices=index.array;
  const colors=new Uint32Array(indices.length/3);
  const srgb=v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,data=color.array;
   const channel=k=>srgb((data[a+k]+data[b+k]+data[c+k])/3);
   colors[i/3]=channel(0)<<16|channel(1)<<8|channel(2);
  }
  parts.push({mesh,indices,colors,points});
 });
 root.updateMatrixWorld(true);
 const box=new K.Box3().setFromObject(root,true), span=box.max.y-box.min.y;
 if(!Number.isFinite(span)||span<=0)throw Error('Invalid height');
 root.scale.setScalar(height/span);
 root.position.y=-box.min.y*root.scale.y;
 root.updateMatrixWorld(true);
 const mixer=new K.AnimationMixer(root),action=mixer.clipAction(idle).play();
 return {root,mixer,action,bones,parts,rest,point:new K.Vector3(),dest:new K.Vector3(),q:new K.Quaternion(),axis:new K.Vector3()};
}
// Aim the segment in its parent's space. Use the existing footfall and
// two-link IK solver to keep the stance, gun grips and crouch in sync.
function aim(r,from,to,target){
 const {dest,axis}=r;
 dest.fromArray(target);
 from.parent.worldToLocal(dest).sub(from.position);
 const length=dest.length();
 from.quaternion.setFromUnitVectors(axis.copy(to.position).normalize(),dest.normalize());
 to.position.setLength(length);
 from.updateWorldMatrix(false,true);
}
function chain(r,s,arm,target,pole){
 const b=r.bones,from=b[s+(arm?'UpperArm':'UpperLeg')],mid=b[s+(arm?'LowerArm':'LowerLeg')],end=b[s+(arm?'Hand':'Foot')];
 const start=from.getWorldPosition(r.point).toArray();
 const bend=W.solve(start,target,arm?.279:.411,arm?.253:.405,pole);
 aim(r,from,mid,bend);aim(r,mid,end,target);
 mid.getWorldQuaternion(r.q);end.quaternion.copy(r.q).invert();
 return end;
}
function pose(r,a,time){
 const b=r.bones,d=a.duck||0,down=!!a.down,fall=a.air===1,dive=a.air===2,armed=a.wep>=0;
 const gait=a.air||down?0:clamp((a.move||0)*2.24,0,1),run=(a.run||0)*gait*(1-d);
 const phase=a.stride||0,walk=cos(phase-.32-run*.55)*gait,side=a.sideStep||0;
 const jump=!a.air&&a.y>0?clamp(a.y*3,0,1):0,flutter=sin(time*5.8);
 const dy=-d*.404-(.017+.021*run)*cos(2*phase-1.31)*gait-.017*gait-(down?.32:0)-.022*clamp((a.hit||0)/.13,0,1);
 const recoil=armed?clamp((a.fire||0)/D.weapons[a.wep].delay,0,1)**5:0;
 const reload=armed&&a.reloading?sin(Math.PI*clamp(a.reloading/D.weapons[a.wep].reload,0,1)):0;
 const lift=clamp((a.pitch||0)*.62,-.46,.42)+recoil*.077-reload*.24;
 // The same buffers can render the preview and multiple players sequentially.
 for(const [bone,pos,rot] of r.rest){bone.position.copy(pos);bone.quaternion.copy(rot)}
 r.mixer.setTime(time);
 // The mixer caches unchanged tracks. Preserve their sampled rotations even
 // when the next draw has exactly the same timestamp (pause or other player).
 for(const [bone,,rot] of r.rest)rot.copy(bone.quaternion);
 b.Hips.position.y+=dy;
 b.Hips.position.x+=.019*sin(phase-.27)*gait;
 b.Spine.rotateX(.046*gait+.105*run+.096*d+(down?.23:0)+.04*jump);
 b.Spine.rotateY(walk*(armed?.039:.145));
 r.root.updateMatrixWorld(true);
 for(const [k,s] of sides){
  const step=W.footfall(phase,k,run),stride=step.stride*gait*(1-.31*d)*(1-jump);
  const pitch=-step.pitch*gait;
  const ankle=dive?[k*(.283+.028*flutter),.192+.032*k*flutter,-.244]:[
    k*(.10+d*.045-.017*gait)+clamp(stride*side*.54,-.066,.066),
    .09+step.lift*gait*(1-.38*d)+(fall?.08+.027*k*flutter:0)+jump*(k>0?.163:.065),
    stride*(a.travel??1)-k*.079*side*gait-d*.04-(fall?.24:0)+jump*k*.148];
  // Rotate about the ankle, then place the lowest sole vertex on the track.
  let low=Infinity;
  for(const [z,h] of soleEdges)
   low=Math.min(low,.09+(h-.09)*cos(pitch)-z*sin(pitch));
  ankle[1]-=low;
  if(gait||d||down||jump||fall||dive||dy){
   const foot=chain(r,s,false,ankle,[k*.13+side*.21,0,1]);
   foot.rotateX(pitch);
  }
  const strike=!armed&&k>0&&a.fire>0?sin(Math.PI*a.fire/.43):0;
  if(!gait&&!armed&&!down&&!strike&&!fall&&!dive&&!jump)continue;
  const target=dive?[k*.70,1.481+.065*k*flutter,-.164]:fall?[k*.41,1.799+.024*k*flutter,.14]:
   down?[k*.217,.14,.345]:armed?[k>0?.249:.217,1.31+dy+lift*(k>0?.24:.58)-(k<0?.084*reload:0),(k>0?.263:.47-.16*reload)-.032*recoil]:
   [k*(.27-.172*strike+.012*gait),dy+.846+.106*Math.abs(walk)+.514*strike+.155*jump+run*(.175-.089*k*walk),
    .045+.166*run-k*walk*(.238+.053*run)+strike*.445];
  const hand=chain(r,s,true,target,[k*.66,-.84,-.61]);
  hand.rotateX(armed||strike?-1.23:-run*.65);
 }
 r.root.updateMatrixWorld(true);
 return {dy,lift,walk,dive};
}
function drawPart(m,r,part,skin){
 const {mesh,points,indices,colors}=part,v=r.point;
 for(let i=0;i<points.length;i++){
  mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld).toArray(points[i]);
 }
 for(let j=0;j<indices.length;j+=3){
  const p=points[indices[j]],b=points[indices[j+1]],c=points[indices[j+2]];
  const x=b[0]-p[0],y=b[1]-p[1],z=b[2]-p[2],u=c[0]-p[0],w=c[1]-p[1],t=c[2]-p[2];
  const X=y*t-z*w,Y=z*u-x*t,Z=x*w-y*u;
  const diffuse=(X*(.36*m.c-.46*m.s)+Y*.79+Z*(.36*m.s+.46*m.c))/(Math.sqrt(X*X+Y*Y+Z*Z)||1);
  const col=colors[j/3];
  m.tri(p,b,c,D.tone(col===0xb87349?skin:col,.82+.24*diffuse));
 }
}
// Measure the retained hairstyle once per variant. Its crown, not the
// centre of the head socket, defines the top of the standing player.
const offsets=new Map();
function crown(c,detail,close){
 const key=[c.gender,c.hair,c.face,detail,close].join('/');
 if(!offsets.has(key)){
  const sample=new D.Mesh(300);
  W.skull(sample,c,W.colors(c),0,detail,0,false,0,close,0,false);
  let top=0;
  for(let i=1;i<sample.count;i+=4)top=Math.max(top,sample.data[i]);
  offsets.set(key,height-top);
 }
 return offsets.get(key);
}
function body(m,a,c,detail,time,close=false){
 if(!rig){
  m.box(0,.875,0,.68,height,.52,0x34465a);
  return {lift:0,dy:0};
 }
 const start=m.count,mat=m.mat,x=m.x,y=m.y,z=m.z,yaw=m._rot(),p=W.colors(c);
 const {dy,lift,walk,dive}=pose(rig,a,time);
 m.mat=15;
 for(const part of rig.parts)drawPart(m,rig,part,p.skin);
 if(a.armor>0){
  m.taper(0,1.027+dy,0,.218,.248,.35,0x303834,12,.76);
  for(let j=0;j<4;j++)m.box((j-1.5)*.086,dy+1.194,.178,.076,.149,.044,0x454942);
 }
 if(a.bag>0)for(let j=0;j<a.bag;j++)m.box((j-(a.bag-1)/2)*.029,1.107+dy,-.351,.02,.014,.009,0xfff8e5);
 W.spare(m,a,dy,detail,true);
 const head=rig.bones.Head,h=head.getWorldPosition(rig.point),q=head.getWorldQuaternion(rig.q);
 const turn=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.x*q.x+q.y*q.y));
 m.mat=0;const standing=!a.air&&!a.move&&!a.duck&&!a.down&&!a.y;
 m.set(x+h.x*m.c+h.z*m.s,y+(standing?dy:h.y-1.50),z+h.z*m.c-h.x*m.s,yaw+turn);
 W.skull(m,c,p,crown(c,detail,close),detail,time,a.hit>.013,a.helmet,close,walk,dive);
 m.set(x,y,z,yaw);m.mat=mat;
 if(dive)W.glide(m,start,time,a.sideStep||0);
 return {dy,lift};
}
// Query only horizontal, walkable surfaces in a small neighbourhood. Reuse
// the shortlist until the next tile or a move of at least four metres.
const surfaces=new WeakMap();
function floor(world,x,z){
 if(!world)return 0;
 const v=world.data;
 let nearby=surfaces.get(world);
 if(!nearby||Math.abs(nearby.x-x)>4||Math.abs(nearby.z-z)>4){
  nearby={x,z,tri:[]};surfaces.set(world,nearby);
  for(let i=0;i<world.count;i+=12){
   if(v[i+1]<-.12||v[i+1]>.045||v[i+1]!==v[i+5]||v[i+1]!==v[i+9])continue;
   if(Math.max(v[i],v[i+4],v[i+8])<x-4||Math.min(v[i],v[i+4],v[i+8])>x+4||
      Math.max(v[i+2],v[i+6],v[i+10])<z-4||Math.min(v[i+2],v[i+6],v[i+10])>z+4)continue;
   nearby.tri.push(i);
  }
 }
 let height=-Infinity;
 for(const i of nearby.tri){
  const ax=v[i]-x,az=v[i+2]-z,bx=v[i+4]-x,bz=v[i+6]-z,cx=v[i+8]-x,cz=v[i+10]-z;
  const a=ax*bz-az*bx,b=bx*cz-bz*cx,c=cx*az-cz*ax;
  if(a+b+c!==0&&((a>=0&&b>=0&&c>=0)||(a<=0&&b<=0&&c<=0)))height=Math.max(height,v[i+1]);
 }
 return height===-Infinity?0:height;
}
D.Runner={load,body,floor,get error(){return problem},get active(){return rig}};
if(globalThis.document)load();
})(globalThis.Drop,globalThis.RunnerKit);
