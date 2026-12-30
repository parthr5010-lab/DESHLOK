// Motion is local to the interface. No timer here may delay a jump, a shot or a room update.
(function(D){
'use strict';
const $=id=>document.getElementById(id);
const intro=$('intro'),brand=GameBrand,reduce=matchMedia('(prefers-reduced-motion: reduce)');
const flight=$('flyover'),lobby=$('lobby'),stage=$('stage');
let reduced=reduce.matches,timer=0,frame=0,restore=null;
try{reduced=reduce.matches||localStorage.getItem('deshlok.motion')==='off'}catch{}
$('studioName').textContent=brand.developer;
$('studioLine').textContent=brand.studio;
$('splashName').textContent=brand.name.slice(0,4);
$('splashTail').textContent=brand.name.slice(4);
$('splashLine').textContent=brand.subtitle;
function animate(el,keys,ms=260,delay=0){
 if(!reduced&&el?.animate)el.animate(keys,{duration:ms,delay,easing:'cubic-bezier(.2,.72,.21,1)',fill:'backwards'});
}
function enterLobby(){
 if(lobby.hidden||lobby.inert||!intro.hidden)return;
 [...lobby.querySelectorAll('.kicker,h1,#subtitle,#homeLights,.options,.actions,#sector,#practice,.record,#tools')].forEach((el,i)=>{
  animate(el,[{opacity:0,translate:'0 11px'},{opacity:1,translate:'0 0'}],335,Math.min(i,6)*38);
 });
}
function skip(){
 if(intro.hidden)return;
 clearTimeout(timer);cancelAnimationFrame(frame);intro.hidden=true;
 flight.width=flight.height=1;
 if(restore){restore.focus({preventScroll:true});restore=null}
 else enterLobby();
}
// Render the live transport mesh, including its rotating propellers, during a bank above the river.
function fly(start){
 const w=Math.min(940,Math.max(480,stage.clientWidth)),h=Math.round(w*.34);
 flight.width=w;flight.height=h;
 const m=new D.Mesh(4600),r=new D.Scanline(flight);
 r.resize(w,h);
 let tick=0;
 function draw(now){
  if(intro.hidden||reduced)return;
  const t=(now-start-1050)/2920;
  if(t>=1)return;
  frame=requestAnimationFrame(draw);
  if(t<0||now-tick<36||document.hidden)return;
  tick=now;
  const u=t*t,bank=-.19+.41*t;
  D.aircraft(m.reset(),{flight:{x:0,y:0,z:0,yaw:1.98+.6*t},skyTime:(now-start)/1000});
  const v=m.data,cs=Math.cos(bank),sn=Math.sin(bank);
  for(let i=0;i<m.count;i+=4){
   const x=v[i],y=v[i+1];
   v[i]=x*cs-y*sn;v[i+1]=y*cs+x*sn;
  }
  const cam=D.setCamera({x:0,y:0,z:-131+94*u,fx:0,fy:0,fz:1,ux:0,uy:1,uz:0,rx:1,rz:0,
   view:.83,alt:0,night:false,dark:0,fog:0xb97e50},w,h);
  // No terrain or post pass for this transparent, short-lived layer.
  r.color.fill(0);r.depth.fill(0);r.draw(cam,m);r.ctx.putImageData(r.image,0,0);
 }
 frame=requestAnimationFrame(draw);
}
function play(replay=false){
 if(!intro.hidden||reduced)return;
 restore=replay?$('replayIntro'):null;
 intro.hidden=false;intro.focus({preventScroll:true});
 timer=setTimeout(skip,4820);
 try{fly(performance.now())}catch{flight.width=1}
}
function sync(){
 stage.classList.toggle('still',reduced);
 $('motionToggle').setAttribute('aria-pressed',String(!reduced));
 $('replayIntro').disabled=reduced;
 if(reduced)skip();
}
$('motionToggle').onclick=()=>{
 reduced=!reduced;sync();
 try{localStorage.setItem('deshlok.motion',reduced?'off':'on')}catch{}
};
reduce.addEventListener?.('change',e=>{if(e.matches){reduced=true;sync()}});
$('replayIntro').onclick=()=>play(true);
intro.onclick=skip;
sync();
function welcome(){
 let shown=false;
 try{shown=sessionStorage.getItem('deshlok.intro')==='18';sessionStorage.setItem('deshlok.intro','18')}catch{}
 if(!shown&&!reduced&&!location.hash)play();
 else enterLobby();
}
function show(m){
 if(m==='home')enterLobby();
 else if(m==='play')animate($('hud'),[{opacity:.55},{opacity:1}],160);
 else animate($(m),[{opacity:.1,translate:'0 14px',scale:'.985'},{opacity:1,translate:'0 0',scale:'1'}]);
}
function mapLoaded(){
 animate($('streetGrid'),[{opacity:.3,scale:'1.07'},{opacity:1,scale:'1'}],380);
 animate($('mapData'),[{opacity:.25,translate:'10px 0'},{opacity:1,translate:'0 0'}]);
}
function loading(on){
 $('training').classList.toggle('preparing',on);
 $('trainNow').setAttribute('aria-busy',String(on));
}
D.motion={welcome,skip,show,mapLoaded,loading};
})(globalThis.Drop);
