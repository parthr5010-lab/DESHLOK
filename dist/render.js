/* The accelerated and scanline renderers share a world-space triangle list and camera. */
(function(D){
'use strict';
const {PI,TAU,cos,sin,len,clamp}=D;
const tone=(col,t=1)=>Math.min(255,((col>>16)&255)*t)<<16|Math.min(255,((col>>8)&255)*t)<<8|Math.min(255,(col&255)*t);
const mix=(a,b,u)=>(((a>>16)*(1-u)+(b>>16)*u)<<16)|((((a>>8)&255)*(1-u)+((b>>8)&255)*u)<<8)|((a&255)*(1-u)+(b&255)*u);
const pack=c=>((c>>16)|(c&0xff00)|((c&255)<<16)|0xff000000)>>>0;
class Mesh{
 constructor(n=256){
  this.count=0;this.data=new Float32Array(n*12);this.words=new Uint32Array(this.data.buffer);
  this.set(0,0,0,0);this.tint=0;
 }
 set(x=0,y=0,z=0,a=0){
   this.x=x;this.y=y;this.z=z;this.c=cos(a);this.s=sin(a);return this;
 }
 reset(){this.count=0;this.tint=0;this.set();return this}
 add(x,y,z,col){
   const n=this.count;
   if(n>=this.data.length){
     const next=new Float32Array(n*2);next.set(this.data);this.data=next;this.words=new Uint32Array(next.buffer)
   }
   const f=this.data;
   f[n]=this.x+x*this.c+z*this.s;f[n+1]=this.y+y;f[n+2]=this.z+z*this.c-x*this.s;
   this.words[n+3]=col;this.count=n+4;
 }
 tri(a,b,c,color){
  const col=pack(this.tint?mix(color,0xffe8d4,this.tint):color);
  this.add(a[0],a[1],a[2],col);this.add(b[0],b[1],b[2],col);this.add(c[0],c[1],c[2],col);
 }
 quad(a,b,c,d,col){this.tri(a,b,c,col);this.tri(c,d,a,col)}
 // Positions use the centre of each solid.
 box(x,y,z,w,h,d,col,top=1.14){
   const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2,n=z-d/2,f=z+d/2;
   const A=[l,b,n],B=[r,b,n],C=[r,b,f],E=[l,b,f],F=[l,t,n],G=[r,t,n],H=[r,t,f],I=[l,t,f];
   this.quad(A,B,G,F,tone(col,.93-.098*this.c));
   this.quad(B,C,H,G,tone(col,1.08-.075*this.s));
   this.quad(C,E,I,H,tone(col,.9+.092*this.c));
   this.quad(E,A,F,I,tone(col,.715+.075*this.s));
   this.quad(F,G,H,I,tone(col,top));this.quad(A,B,C,E,tone(col,.57));
 }
 taper(x,y,z,r0,r1,h,col,n=8,depth=1,ang=0){
   const a=[x,y,z],b=[x,y+h,z];
   let v=[x+r0*cos(ang),y,z+r0*sin(ang)*depth],u=[x+r1*cos(ang),y+h,z+r1*sin(ang)*depth];
   for(let i=1;i<=n;i++){
    const p=ang+TAU*i/n,aa=cos(p),bb=sin(p);
    const v2=[x+r0*aa,y,z+r0*bb*depth],u2=[x+r1*aa,y+h,z+r1*bb*depth];
    this.quad(v,v2,u2,u,tone(col,.87+.22*cos(p-PI/n-this._rot()-.45)));
    if(r1>0)this.tri(b,u,u2,tone(col,1.13));
    if(r0>0)this.tri(a,v,v2,tone(col,.63));
    u=u2;v=v2;
   }
 }
 _rot(){return Math.atan2(this.s,this.c)}
 beam(a,b,w,col,d=w){
   let x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
   const h=len(x,y,z)||1;x/=h;y/=h;z/=h;
   const k=len(x,z);
   const ux=k>1e-5?z/k:1,uz=k>1e-5?-x/k:0,vx=y*uz,vy=z*ux-x*uz,vz=-y*ux;
   const pt=(p,i,j)=>[p[0]+(i*w*ux+j*d*vx)*.5,p[1]+j*d*vy*.5,p[2]+(i*w*uz+j*d*vz)*.5];
   const A=pt(a,-1,-1),B=pt(a,1,-1),C=pt(a,1,1),E=pt(a,-1,1),F=pt(b,-1,-1),G=pt(b,1,-1),H=pt(b,1,1),I=pt(b,-1,1);
   this.quad(A,B,G,F,tone(col,.72));this.quad(B,C,H,G,tone(col,.95));this.quad(C,E,I,H,tone(col,1.13));
   this.quad(E,A,F,I,tone(col,.81));this.quad(A,B,C,E,tone(col,.8));this.quad(F,G,H,I,col)
 }
 oval(x,y,z,rx,rz,col,n=10){
  let last=[x+rx,y,z];
  for(let i=1;i<=n;i++){const a=i*TAU/n,v=[x+cos(a)*rx,y,z+sin(a)*rz];this.tri([x,y,z],last,v,col);last=v;}
 }
}
function setCamera(c,w,h){
  c.w=w;c.h=h;c.ox=w/2;c.oy=h/2;
  c.focal=Math.min(h*.5,w*.65)/Math.tan(c.view*.5);
  if(w<h)c.focal=Math.max(c.focal,w*.79);
  return c;
}
function project(c,x,y,z){
   x-=c.x;y-=c.y;z-=c.z;
   const d=x*c.fx+y*c.fy+z*c.fz;
   if(d<.081)return null;
   return {x:c.ox+(x*c.rx+z*c.rz)*c.focal/d,y:c.oy-(x*c.ux+y*c.uy+z*c.uz)*c.focal/d,d};
}
function createGpu(gl){
 const vs='attribute vec3 a;attribute vec4 rgb;uniform vec3 eye,rt,up,fwd;uniform vec3 mist;uniform vec2 focus;varying vec3 v;void main(){vec3 p=a-eye;float z=dot(p,fwd);gl_Position=vec4(dot(p,rt)*focus.x,dot(p,up)*focus.y,z*1.00032-0.16,z);float haze=clamp((z-19.)/164.,0.,.91);v=mix(rgb.rgb,mist,haze);}';
 const fs='precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}';
 const program=gl.createProgram();
 for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));gl.attachShader(program,s);
 }
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);const U={};
 for(const n of ['eye','rt','up','fwd','focus','mist'])U[n]=gl.getUniformLocation(program,n);
 const pos=gl.getAttribLocation(program,'a'),col=gl.getAttribLocation(program,'rgb');
 gl.enableVertexAttribArray(pos);gl.enableVertexAttribArray(col);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
 gl.clearColor(0,0,0,0);
 const fixed=gl.createBuffer(),moving=gl.createBuffer();let loaded=null;
 function drawMesh(m,b,upload){
   gl.bindBuffer(gl.ARRAY_BUFFER,b);
   if(upload)gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.count),b===fixed?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
   gl.vertexAttribPointer(pos,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(col,4,gl.UNSIGNED_BYTE,true,16,12);
   gl.drawArrays(gl.TRIANGLES,0,m.count/4);
 }
 return (c,world,actors)=>{
  gl.viewport(0,0,gl.canvas.width,gl.canvas.height);
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.uniform3f(U.eye,c.x,c.y,c.z);gl.uniform3f(U.rt,c.rx,0,c.rz);gl.uniform3f(U.up,c.ux,c.uy,c.uz);gl.uniform3f(U.fwd,c.fx,c.fy,c.fz);
  const fog=c.fog||0xfacf9c;gl.uniform3f(U.mist,(fog>>16)/255,((fog>>8)&255)/255,(fog&255)/255);
  gl.uniform2f(U.focus,c.focal/c.ox,c.focal/c.oy);
  drawMesh(world,fixed,world!==loaded);loaded=world;drawMesh(actors,moving,true);
 }
}
class Scanline{
 constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.near=.08;}
 resize(w,h){
   this.w=w;this.h=h;this.image=this.ctx.createImageData(w,h);
   this.color=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(w*h)
 }
 triangle(x0,y0,d0,x1,y1,d1,x2,y2,d2,col){
   const w=this.w,h=this.h;
   if((x0<0&&x1<0&&x2<0)||(x0>=w&&x1>=w&&x2>=w)||(y0<0&&y1<0&&y2<0)||(y0>=h&&y1>=h&&y2>=h))return;
   let u;
   if(y0>y1){u=x0;x0=x1;x1=u;u=y0;y0=y1;y1=u;u=d0;d0=d1;d1=u}
   if(y0>y2){u=x0;x0=x2;x2=u;u=y0;y0=y2;y2=u;u=d0;d0=d2;d2=u}
   if(y1>y2){u=x1;x1=x2;x2=u;u=y1;y1=y2;y2=u;u=d1;d1=d2;d2=u}
   const span=y2-y0;
   if(span<.001)return;
   const slope=(x2-x0)/span,dd=(d2-d0)/span;
   const v=x1-x0-slope*(y1-y0);
   if(Math.abs(v)<.00002)return;
   const zx=(d1-d0-dd*(y1-y0))/v;
   const pixels=this.color,depth=this.depth;
   const end=Math.min(h,Math.ceil(y2)),mid=Math.ceil(y1),left=(x1-x0)/(y1-y0||1),right=(x2-x1)/(y2-y1||1);
   for(let y=Math.max(0,Math.ceil(y0));y<end;y++){
     const x=x0+(y-y0)*slope,q=y<mid?x0+(y-y0)*left:x1+(y-y1)*right;
     const l=Math.max(0,Math.ceil(Math.min(q,x))),r=Math.min(w,Math.ceil(Math.max(q,x)));
     if(l>=r)continue;
     let z=d0+(y-y0)*dd+(l-x)*zx;
     for(let i=y*w+l,last=y*w+r;i<last;i++,z+=zx)if(z>=depth[i]){depth[i]=z;pixels[i]=col}
   }
 }
 clip(vs,col){
   const pts=[];let last=vs[2];
   for(const p of vs){
    if((p[2]<.08)!==(last[2]<.08)){
      const t=(.08-last[2])/(p[2]-last[2]);pts.push([last[0]+(p[0]-last[0])*t,last[1]+(p[1]-last[1])*t,.08]);
    }
    if(p[2]>=.08)pts.push(p);
    last=p;
   }
   const w=this.w/2,h=this.h/2;
   for(const p of pts){p[2]=1/p[2];p[0]=w+p[0]*p[2];p[1]=h+p[1]*p[2]}
   for(let j=2;j<pts.length;j++)this.triangle(...pts[0],...pts[j-1],...pts[j],col)
 }
 draw(c,m){
  const mist=pack(c.fog||0xfacf9c)&0xffffff;
  const data=m.data,words=m.words,h=this.h*.5,w=this.w*.5,f=c.focal*this.h/c.h;
  const rx=c.rx*f,rz=c.rz*f,ux=-c.ux*f,uy=-c.uy*f,uz=-c.uz*f,fx=c.fx,fy=c.fy,fz=c.fz;
  for(let i=0;i<m.count;i+=12){
    const a=data[i]-c.x,b=data[i+1]-c.y,d=data[i+2]-c.z;
    const e=data[i+4]-c.x,g=data[i+5]-c.y,k=data[i+6]-c.z;
    const l=data[i+8]-c.x,n=data[i+9]-c.y,p=data[i+10]-c.z;
    const z0=a*fx+b*fy+d*fz,z1=e*fx+g*fy+k*fz,z2=l*fx+n*fy+p*fz;
    if(z0<.08&&z1<.08&&z2<.08)continue;
    const x0=a*rx+d*rz,x1=e*rx+k*rz,x2=l*rx+p*rz;
    if((x0>w*z0&&x1>w*z1&&x2>w*z2)||(x0<-w*z0&&x1<-w*z1&&x2<-w*z2))continue;
    const y0=a*ux+b*uy+d*uz,y1=e*ux+g*uy+k*uz,y2=l*ux+n*uy+p*uz;
    if((y0>h*z0&&y1>h*z1&&y2>h*z2)||(y0<-h*z0&&y1<-h*z1&&y2<-h*z2))continue;
    let col=words[i+3];
    const haze=clamp(((z0+z1+z2)/3-19)/164,0,.91);
    if(haze>0)col=0xff000000|mix(col&0xffffff,mist,haze);
    if(z0<.08||z1<.08||z2<.08){this.clip([[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]],col);continue}
    const a0=1/z0,a1=1/z1,a2=1/z2;
    this.triangle(w+x0*a0,h+y0*a0,a0,w+x1*a1,h+y1*a1,a1,w+x2*a2,h+y2*a2,a2,col);
  }
 }
 render(c,a,b){this.color.fill(0);this.depth.fill(0);this.draw(c,a);this.draw(c,b);this.ctx.putImageData(this.image,0,0)}
}
class Surface{
 constructor(canvas){
   let gpu;
   try{
    const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:true,powerPreference:'high-performance'});
    if(gl)gpu=createGpu(gl);
   }catch(e){const alt=canvas.cloneNode(false);canvas.replaceWith(alt);canvas=alt;}
   this.canvas=canvas;this.gpu=gpu;
   if(!gpu)this.cpu=new Scanline(canvas);
 }
 size(w,h){
  const k=this.gpu?Math.min(devicePixelRatio||1,1.55,Math.sqrt(1960000/(w*h))):Math.min(1.28,Math.sqrt(530000/(w*h)));
  this.canvas.width=Math.round(w*k);this.canvas.height=Math.round(h*k);
  if(this.cpu)this.cpu.resize(this.canvas.width,this.canvas.height);
 }
 send(c,w,d){if(this.gpu)this.gpu(c,w,d);else this.cpu.render(c,w,d)}
}
Object.assign(D,{Mesh,tone,mix,Surface,Scanline,setCamera,project});
})(globalThis.Drop);
