(function(D){
'use strict';
const $=id=>document.getElementById(id),{styles,clean}=D.Wardrobe;
const labels={gender:'Character',face:'Face',hair:'Hairstyle',shirt:'Shirt',jacket:'Jacket',outfit:'Outfit',pants:'Pants',boots:'Shoes',gloves:'Gloves',accessory:'Accessory'};
function dresser(prefs,save){
 let current,angle=Math.PI,zoom=false,renderer,frame,drag,turning=true,tick=0;
 const canvas=$('model'),list=$('pieces'),mesh=new D.Mesh(20000),stage=new D.Mesh(256);
 stage.taper(0,-.056,0,.625,.619,.051,0x283338,48);
 stage.taper(0,-.077,0,.638,.635,.022,0xad753b,48);
 stage.oval(.018,.004,0,.325,.165,0x101619,24);
 function render(t){
  if($('clothes').hidden)return;
  frame=requestAnimationFrame(render);
  const elapsed=Math.min(.15,(t-tick)/1000);
  if(elapsed<((turning||drag) ? .048 : .083))return;tick=t;
  if(turning&&!drag)angle+=elapsed*.37;
  const scale=Math.min(1.6,680/canvas.clientWidth,930/canvas.clientHeight);
  const width=Math.round(canvas.clientWidth*scale),height=Math.round(canvas.clientHeight*scale);
  if(width<2||height<2)return;
  if(!renderer)renderer=new D.Scanline(canvas);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;renderer.resize(width,height)}
  const user={i:0,x:0,y:0,z:0,duck:0,air:0,stride:0,move:0,yaw:angle,pitch:0,wep:-1,armor:0,bag:0};
  mesh.reset().set(0,0,0,angle);D.Wardrobe.body(mesh,user,current,2,t/1000,zoom);
  const cam=D.setCamera({x:0,y:zoom?1.532:.91,z:zoom?-.64:-2.53,fx:0,fy:0,fz:1,rx:1,rz:0,ux:0,uy:1,uz:0,view:.79,alt:0,night:false,dark:0,fog:0x32414a},width,height);
  renderer.render(cam,stage,mesh);
 }
 function spin(on){turning=on;$('rotateModel').setAttribute('aria-pressed',String(on))}
 $('rotateModel').onclick=()=>spin(!turning);
 $('zoomModel').onclick=()=>{zoom=!zoom;angle=Math.PI;spin(false);$('zoomModel').setAttribute('aria-pressed',String(zoom))};
 canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);spin(false)};
 canvas.onpointermove=e=>{
  if(!drag)return;
  angle+=($('stage').classList.contains('sideways')?e.clientY-drag.y:e.clientX-drag.x)*.017;
  drag={x:e.clientX,y:e.clientY};
 };
 canvas.onpointercancel=canvas.onlostpointercapture=canvas.onpointerup=()=>{drag=null};
 const sync=()=>{for(const s of list.querySelectorAll('select'))s.value=current[s.name]};
 $('resetModel').onclick=()=>{current=clean();sync();angle=Math.PI};
 return {
  open(){
   current=clean(prefs.appearance);list.replaceChildren();angle=Math.PI;zoom=false;spin(true);$('zoomModel').setAttribute('aria-pressed','false');
   for(const [key,options] of Object.entries(styles)){
    const row=document.createElement('label'),s=document.createElement('select');
    row.textContent=D.locale.t(labels[key]);s.name=key;options.forEach((label,i)=>s.add(new Option(D.locale.t(label),i)));
    s.value=current[key];s.onchange=()=>{current[key]=Number(s.value);if(['gender','hair','face'].includes(key)){angle=Math.PI;spin(false)}};
    row.appendChild(s);list.appendChild(row)
   }
   cancelAnimationFrame(frame);frame=requestAnimationFrame(render);
  },
  apply(){prefs.appearance=clean(current);save()},
  stop(){cancelAnimationFrame(frame);drag=null}
 }
}
D.dresser=dresser;
})(globalThis.Drop);
