/* The accelerated and scanline renderers share a world-space triangle list and camera. */
(function(D){
'use strict';
const {PI,TAU,cos,sin,len,clamp}=D;
const tone=(col,t=1)=>Math.min(255,((col>>16)&255)*t)<<16|Math.min(255,((col>>8)&255)*t)<<8|Math.min(255,(col&255)*t);
const mix=D.blendRGB;
const pack=c=>((c>>16)|(c&0xff00)|((c&255)<<16)|0xff000000)>>>0;
class Mesh{
 constructor(n=256){
  this.count=0;this.data=new Float32Array(n*12);this.words=new Uint32Array(this.data.buffer);
  this.set(0,0,0,0);this.tint=0;
 }
 set(x=0,y=0,z=0,a=0){
   this.x=x;this.y=y;this.z=z;this.c=cos(a);this.s=sin(a);return this;
 }
 reset(){this.count=0;this.blob=null;this.tint=0;this.mat=0;this.faceSample=null;if(this.skinSamples)this.skinSamples.length=0;this.set();return this}
 add(x,y,z,col){
   const n=this.count;
   if(n>=this.data.length){
     const next=new Float32Array(n*2);next.set(this.data);this.data=next;this.words=new Uint32Array(next.buffer)
   }
   const f=this.data;
   f[n]=this.x+x*this.c+z*this.s;f[n+1]=this.y+y;f[n+2]=this.z+z*this.c-x*this.s;
   this.words[n+3]=(col&0xffffff)|((this.mat||0)<<24);this.count=n+4;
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
 // Round tapered limbs, fabric cuffs and small cylindrical parts.
 sleeve(a,b,r,R,col,n=9){
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],h=len(x,y,z)||1,k=len(x,z);
   const u=k>1e-5?z/k:1,w=k>1e-5?-x/k:0,v=y*w/h,t=(z*u-x*w)/h,j=-y*u/h;
   let start,end;
   for(let i=0;i<=n;i++){
    const c=cos(TAU*i/n),s=sin(TAU*i/n),dx=c*u+s*v,dy=s*t,dz=c*w+s*j;
    const A=[a[0]+dx*r,a[1]+dy*r,a[2]+dz*r],B=[b[0]+dx*R,b[1]+dy*R,b[2]+dz*R];
    if(i){
     this.quad(start,end,B,A,tone(col,.87+.22*(dx*this.c+dz*this.s)+.24*dy));
     this.tri(a,A,start,col);this.tri(b,end,B,tone(col,.82));
    }
    start=A;end=B;
   }
 }
 oval(x,y,z,rx,rz,col,n=10){
  let last=[x+rx,y,z];
  for(let i=1;i<=n;i++){const a=i*TAU/n,v=[x+cos(a)*rx,y,z+sin(a)*rz];this.tri([x,y,z],last,v,col);last=v;}
 }
}
// Keep the orientation tied to the layout viewport. Android may resize or
// pan the visual viewport independently when the map search has focus.
function landscapeFrame(layoutW,layoutH,v){
 if(!(layoutW>0&&layoutH>0)||v&&(!v.width||!v.height))return null;
 const width=Math.min(layoutW,Math.round(v?.width||layoutW));
 const height=Math.min(layoutH,Math.round(v?.height||layoutH));
 const turned=layoutW<layoutH;
 const w=turned?height:width,h=turned?Math.min(width,Math.floor(height*.82)):Math.min(height,w);
 if(w<2||h<2)return null;
 const left=Math.round(v?.offsetLeft||0)+(turned?Math.round((width+h)*.5):0);
 return {turned,w,h,left,top:Math.round(v?.offsetTop||0)};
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
// Seamless octave noise. Index it in metres so the ground stays put while
// the camera turns, zooms or changes from the aircraft to a ground view.
let field;
function terrainField(){
 if(field)return field;
 const random=D.rng(88192),sums=new Float32Array(512*512);
 for(const [n,weight] of [[4,.35],[8,.29],[16,.20],[32,.14],[64,.105],[128,.083],[256,.065],[512,.048]]){
  const grid=Float32Array.from({length:n*n},()=>random()-.5),mask=n-1;
  for(let j=0;j<512;j++){
   const z=j*n/512,a=(z|0)*n,b=(((z|0)+1)&mask)*n,v=z%1,V=v*v*(3-2*v);
   for(let i=0;i<512;i++){
    const x=i*n/512,l=x|0,r=(l+1)&mask,u=x%1,U=u*u*(3-2*u);
    sums[j*512+i]+=weight*((grid[a+l]*(1-U)+grid[a+r]*U)*(1-V)+(grid[b+l]*(1-U)+grid[b+r]*U)*V);
   }
  }
 }
 field=new Uint8Array(sums.length);
 for(let i=0;i<sums.length;i++)field[i]=clamp(128+sums[i]*326,0,255);
 return field;
}
// Deterministic tiled texture set for the road, plaster and backlit shop signs.
function surfaces(){
 const r=D.rng(634),canvas=document.createElement('canvas');
 canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d'),out=[];
 for(let tex=0;tex<2;tex++){
  const pixels=ctx.createImageData(512,512);
  for(let i=0;i<512*512;i++){
   let n=148+r()*80+12*sin(i%512*.11)*sin(Math.floor(i/512)*.04);
   if(r()<.016)n*=.47;
   for(let q=0;q<3;q++)pixels.data[i*4+q]=n;pixels.data[i*4+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  if(tex===0){
   function crack(x,y,a,n,w){
    ctx.beginPath();ctx.moveTo(x,y);ctx.strokeStyle='#18222baa';ctx.lineWidth=w;
    for(let k=0;k<n;k++){a+=r()-.5;x+=cos(a)*(4+r()*5);y+=sin(a)*7;ctx.lineTo(x,y)}
    ctx.stroke();
    if(w>.6){crack(x,y,a+.86,n*.73,w*.65);crack(x,y,a-.63,n*.85,w*.62)}
   }
   for(let i=0;i<11;i++)crack(r()*512,r()*512,TAU*r(),8+r()*15,1.6);
  }else{
   for(let i=0;i<180;i++){
    const x=r()*512,y=r()*512;
    for(let j=0;j<54;j++){ctx.fillStyle=r()<.5?'#51392336':'#7d4b2029';ctx.fillRect(x+(r()-.5)*24,y+(r()-.5)*18,r()*6,r()*6)}
   }
   for(let j=0;j<18;j++)ctx.fillRect(r()*512,0,r()*3,200*r());
  }
  out.push(ctx.getImageData(0,0,512,512));
 }
 ctx.fillStyle='#0e1831';ctx.fillRect(0,0,512,512);ctx.textAlign='center';
 ctx.scale(1,3.5);ctx.font='bold 102px sans-serif';ctx.fillStyle='#ffeab1';ctx.shadowColor='#ff337b';ctx.shadowBlur=24;
 ctx.fillText('NOVA',256,113);ctx.strokeStyle='#ff3c74';ctx.lineWidth=6;ctx.strokeRect(9,7,494,132);
 out.push(ctx.getImageData(0,0,512,512));
 return out;
}
// 2:1 procedural night environment, radiance encoded with a shared multiplier.
function skyHDR(){
 const out=new Uint8Array(1024*512*4),r=D.rng(25);
 for(let j=0;j<512;j++)for(let i=0;i<1024;i++){
  const u=i/1024,v=j/512,k=(j*1024+i)*4;
  const h=Math.max(0,1-2.3*Math.abs(v-.5)),d=len((u-.564)*1.9,v-.646);
  const stars=v>.53&&r()>.998?1.1+r()*3:0;
  const glow=stars+(d<.016?5.8:.29*Math.exp(-d*22)+.085*Math.exp(-d*5));
  const vapour=.022*(1+sin(26*u+sin(49*v))+cos(105*v+sin(45*u)))*h*h;
  const c=[.012+.05*h+glow*.8+vapour,.03+.15*h+glow*.92+vapour,.088+.22*h+glow+vapour];
  const m=Math.ceil(Math.max(...c)*255/8)/255;
  for(let q=0;q<3;q++)out[k+q]=Math.max(0,Math.round(255*c[q]/(m*8)));out[k+3]=Math.round(m*255);
 }
 return out;
}
function createGpu(gl){
 const inst=gl.getExtension('ANGLE_instanced_arrays'),deriv=gl.getExtension('OES_standard_derivatives');
 const vs=`attribute vec3 a;attribute vec4 rgb,offset;
 uniform vec3 eye,rt,up,fwd;uniform vec2 focus;uniform float mirror,alt;
 varying vec3 pos,albedo,local;varying float mat,depth;
 void main(){
  local=a;pos=a*vec3(offset.w,1.,offset.w)+offset.xyz;
  vec3 p=pos*vec3(1.,mirror,1.)-eye;float z=dot(p,fwd);
  float n=clamp(alt*.065,.08,3.4);
  gl_Position=vec4(dot(p,rt)*focus.x,dot(p,up)*focus.y,z*(1.+n*.00016)-2.*n,z);
  depth=z;albedo=rgb.rgb;mat=floor(rgb.a*255.+.5);
 }`;
 const fs=(deriv?'#extension GL_OES_standard_derivatives : enable\n':'')+`precision highp float;
 varying vec3 pos,albedo,local;varying float mat,depth;
 uniform vec3 eye,mist;uniform vec2 size;uniform float mirror,night,alt,moving;uniform vec4 blob;
 uniform sampler2D asphalt,wall,signage,reflected,environment,field,atlas;
 vec3 sky(vec3 d){
  vec2 uv=vec2(atan(d.x,d.z)*.159155+.5,asin(clamp(d.y,-1.,1.))*.31831+.5);
  vec4 h=texture2D(environment,uv);return h.rgb*h.a*8.;
 }
 void main(){
  float material=floor(mat+.5);
  vec3 V=normalize(eye-pos);
  vec3 N=`+(deriv?'normalize(cross(dFdx(pos),dFdy(pos)))':'vec3(0.,1.,0.)')+`;
  if(dot(V,N)<0.)N=-N;
  vec3 color=albedo;
  if(material>=20.&&material<26.){
   // Face vertices reuse RGB for UV and the blend into the temples.
   float code=material-20.,female=step(2.5,code),skin=mod(code,3.);
   vec3 base=skin<.5?vec3(.627,.384,.259):skin<1.5?vec3(.776,.518,.337):vec3(.467,.275,.204);
   vec3 face=texture2D(atlas,vec2((albedo.r+female)*.5,albedo.g)).rgb;
   color=mix(base,face*(skin<.5?.86:skin<1.5?1.:.68),albedo.b);
   vec3 key=normalize(vec3(-.38,.72,.6));
   color*=.83+.23*max(0.,dot(N,key));
   color+=vec3(.084,.062,.044)*pow(max(0.,dot(N,normalize(key+V))),22.)*albedo.b;
  }
  bool road=material==1.,paint=material==3.,chrome=material==4.;
  if(material>=64.&&material<80.){
   float tile=material-64.;
   vec2 grid=albedo.rg*63.75,cell=floor(grid),uv=fract(grid);
   float pattern=mod(cell.x+3.*cell.y+tile,7.);
   if(tile<12.&&tile!=8.&&pattern==5.&&cell.x>0.)
    tile=tile==2.?13.:(tile==1.||tile==10.?14.:(tile==7.?15.:12.));
   if(mod(cell.x+cell.y,2.)>.5)uv.x=1.-uv.x;
   vec2 origin=vec2(mod(tile,4.),floor(tile/4.));
   color=texture2D(signage,(origin+.026+.948*uv)*.25).rgb*albedo.b;
   color*=.79+.21*smoothstep(0.,.82,pos.y);
   if(tile<12.&&pattern<2.&&uv.y>.23&&uv.y<.72&&uv.x>.29&&uv.x<.71)
    color+=night*vec3(.84,.48,.19)*(1.-smoothstep(.19,.44,color.r));
  }
  if(material>=11.&&material<=13.){
   vec2 uv=fract(vec2(abs(N.x)>.52?pos.z:pos.x,-pos.y)/vec2(material==12.?7.:9.,material==13.?3.3:6.5))*.492+.004;
   uv+=vec2(material==12.?.5:0.,material==13.?.5:0.);
   color=mix(color,texture2D(atlas,uv).rgb*(.55+.61*color),.9);
  }
  if(material==2.){
   vec2 face=vec2(abs(N.x)>.5?pos.z:pos.x,pos.y);
   color*=.38+.72*texture2D(wall,face*.27).rgb;
   color*=.77+.23*smoothstep(.05,1.1,pos.y);
  }
  float grain=road?texture2D(asphalt,pos.xz*.12).r:1.;
  if(road)color*=grain*(.84+.28*texture2D(field,pos.xz*.037).r);
  if(material==7.||material==8.||material==9.){
   vec2 p=pos.xz;
   float broad=texture2D(field,p/1248.).r-.5;
   float mid=texture2D(field,vec2(p.x+p.y,p.y-p.x)/246.).r-.5;
   if(material==8.){
    float waves=texture2D(field,p/vec2(142.,19.)).r;
    float glint=pow(max(0.,dot(reflect(-V,N),normalize(vec3(.44,.32,.84)))),18.);
    color=color*(.91+.27*mid+.17*waves+.3*broad)+vec3(.85,.96,1.)*glint*waves;
   }else{
    float small=texture2D(field,p/30.).r-.5;
    float grit=texture2D(field,p/2.24).r-.5;
    float n=broad*.95+mid*.53+small*.31+grit*.46;
    color*=1.+n*vec3(1.37,.87,.65);
    if(material==7.&&color.g>color.b&&color.g>color.r*.9)color.r+=.09*n;
   }
  }
  if(mirror<0.&&pos.y<.16)discard;
  float NoV=clamp(dot(N,V),.01,1.);
  vec3 lighting=vec3(.23,.39,.56)*(moving>.5?1.61:1.)+.16*max(0.,dot(N,normalize(vec3(.36,.47,.8))));
  color*=mix(vec3(1.),lighting,night);
  if(material==16.){
   color+=vec3(.081,.072,.067)*pow(1.-NoV,2.)*(.4+.6*max(0.,N.y));
  }
  if(material==15.){
   float rim=pow(1.-NoV,2.);
   float diffusion=clamp(dot(N,normalize(vec3(-.4,.79,.57)))*.56+.6,.2,1.);
   color*=.73+.38*diffusion;
   color+=rim*mix(vec3(.073,.06,.047),vec3(.034,.058,.086),night);
  }
  if(road||paint||chrome){
   // GGX specular, Schlick Fresnel and Smith visibility.
   vec3 L=normalize(vec3(.36,.47,.8)),H=normalize(V+L);
   float rough=chrome?.16:paint?.32:mix(.82,.26,night)*grain;
   float a2=pow(rough,4.),NoH=max(0.,dot(H,N)),NoL=max(0.,dot(N,L));
   float k=(rough+1.)*(rough+1.)*.125;
   float D=a2/max(.0001,3.14159*pow(NoH*NoH*(a2-1.)+1.,2.));
   float G=(NoV/(NoV*(1.-k)+k))*(NoL/(NoL*(1.-k)+k));
   float F=mix(chrome?.79:.045,1.,pow(1.-clamp(dot(H,V),0.,1.),5.));
   color+=vec3(.81,.91,1.)*(D*G*F/max(.08,4.*NoV));
   if(night>.001){
    color+=sky(reflect(-V,N))*night*(chrome?.75:paint?.30:.15);
    if(road&&mirror>0.){
     vec2 uv=gl_FragCoord.xy/size;
     float puddle=texture2D(field,pos.xz/11.).r;
     vec2 drift=vec2(.0018,.013)*(grain-.71)+vec2(0.,.005)*(puddle-.5);
     vec3 image=texture2D(reflected,uv+drift).rgb*.5;
     image+=texture2D(reflected,uv+drift+vec2(.001,.006)).rgb*.25;
     image+=texture2D(reflected,uv+drift-vec2(.001,.006)).rgb*.25;
     color+=image*mix(.21,.65,pow(1.-NoV,2.))*grain*night*(.45+puddle);
    }
   }
  }
  if(material==5.||material==6.)color=albedo*(night>.5?1.75:1.02);
  if(material==10.){
    vec2 uv=vec2(local.z/2.9+.5,.5-(local.y-2.58)/.71);
    color=texture2D(signage,uv).rgb*(night>.5?1.65:1.);
  }
  float haze=clamp((depth-32.)/mix(530.,4600.,clamp(alt/315.,0.,1.)),0.,.97);
  if(material==9.)haze=min(.82,haze);
  if(material!=5.&&material!=6.&&material!=10.)color*=mix(vec3(1.),vec3(1.17,.89,.76),4.*night*(1.-night));
  if(moving<.5&&blob.w>0.&&abs(pos.y-blob.z)<.04){
   vec2 delta=(pos.xz-blob.xy)*vec2(2.,2.65);
   color*=1.-blob.w*(1.-smoothstep(0.,1.,dot(delta,delta)));
  }
  gl_FragColor=vec4(mix(color,mist,haze),1.-moving);
 }`;
 const quad='attribute vec2 a;varying vec2 uv;void main(){uv=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
 const post=`precision highp float;varying vec2 uv;
 uniform sampler2D scene;uniform vec2 size;uniform float night,blur;
 void main(){
  vec4 px=texture2D(scene,uv);
  // Show the same cloud, sun and moon layer on both renderers.
  if(px.a>.32&&px.a<.68)discard;
  vec3 col=px.rgb,bloom=vec3(0.);
  if(night>.5)for(int j=0;j<12;j++){
   float i=float(j);vec2 o=vec2(cos(i*2.4),sin(i*2.4))*(1.5+i*.99)/size;
   vec3 s=texture2D(scene,uv+o).rgb;
   bloom+=s*max(0.,max(s.r,max(s.g,s.b))-.71)*.58;
  }
  if(blur>0.&&px.a>.7){
   vec2 off=(.5-uv)*blur;
   float total=1.;
   for(int j=1;j<6;j++){
    vec4 q=texture2D(scene,uv+off*float(j));
    if(q.a>.7){col+=q.rgb;total+=1.;}
   }col/=total;
  }
  gl_FragColor=vec4(col+bloom*night,1.);
 }`;
 function program(vs,fs,names){
  const p=gl.createProgram();
  for(const [type,src]of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
   gl.attachShader(p,shader);
  }
  ['a','rgb','offset'].forEach((key,i)=>gl.bindAttribLocation(p,i,key));
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={p};for(const k of names.split(' '))u[k]=gl.getUniformLocation(p,k);return u;
 }
 const common='size focus rt fwd up night environment ';
 const U=program(vs,fs,common+'eye mist mirror alt moving blob asphalt wall signage reflected field atlas'),P=program(quad,post,common+'blur scene');
 const textures=[];
 function tex(n,source){
  const t=textures[n]=gl.createTexture();gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
  if(n>2&&n<6)for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE);
  if(n===6){
   gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,512,512,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,source);
   gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  }else if(n===3)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,512,0,gl.RGBA,gl.UNSIGNED_BYTE,source);
  else if(source)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
  return t;
 }
 surfaces().forEach((s,i)=>tex(i,s));tex(3,skyHDR());tex(6,terrainField());
 const blank=document.createElement('canvas');blank.width=blank.height=1;
 blank.getContext('2d').fillStyle='#b9ad99';blank.getContext('2d').fillRect(0,0,1,1);tex(7,blank);
 const atlasImage=new Image();
 atlasImage.onload=()=>{
  if(gl.isContextLost())return;
  gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,textures[7]);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlasImage);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 };
 atlasImage.src='textures.webp';
 // Unit two is shared with legacy signs. Start with a neutral texel while decoding.
 const facades=gl.createTexture();
 function bindWalls(){
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,facades);
 }
 bindWalls();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,blank);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const buildings=new Image();
 buildings.onload=()=>{
  if(gl.isContextLost())return;
  bindWalls();gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,buildings);
  gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 };
 buildings.src='facades.webp';
 // Static scenery and dynamic characters use unit seven on separate passes.
 // This leaves the WebGL 1 sampler budget unchanged on mobile.
 let faces=null;
 function bindFaces(){
  gl.activeTexture(gl.TEXTURE7);
  if(faces){gl.bindTexture(gl.TEXTURE_2D,faces);return}
  faces=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,faces);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,D.Wardrobe.portrait);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 }
 function target(n){
   const f=gl.createFramebuffer(),d=gl.createRenderbuffer(),t=tex(n);
   gl.bindFramebuffer(gl.FRAMEBUFFER,f);
   gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
   // Packed depth/stencil gives mobile WebGL a higher precision depth
   // buffer for the long sight lines between towns. Fall back if needed.
   gl.bindRenderbuffer(gl.RENDERBUFFER,d);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,d);
   let w,h,packed=true;
   return (width,height)=>{
    if(w!==width||h!==height){
     w=width;h=height;
     gl.activeTexture(gl.TEXTURE0+n);gl.bindTexture(gl.TEXTURE_2D,t);
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
     gl.bindRenderbuffer(gl.RENDERBUFFER,d);
     gl.renderbufferStorage(gl.RENDERBUFFER,packed?gl.DEPTH_STENCIL:gl.DEPTH_COMPONENT16,w,h);
     gl.bindFramebuffer(gl.FRAMEBUFFER,f);
     if(packed&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){
      packed=false;
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_STENCIL_ATTACHMENT,gl.RENDERBUFFER,null);
      gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);
     }
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,w,h);
   };
 }
 const mirror=target(4),scene=target(5),fixed=gl.createBuffer(),actors=gl.createBuffer(),stalls=gl.createBuffer(),offsets=gl.createBuffer(),screen=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
 let loaded=null;
 function draw(m,buf,upload,n=0){
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);
  if(upload)gl.bufferData(gl.ARRAY_BUFFER,m.data.subarray(0,m.count),buf===actors?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);
  gl.vertexAttribPointer(0,3,gl.FLOAT,false,16,0);gl.vertexAttribPointer(1,4,gl.UNSIGNED_BYTE,true,16,12);
  if(n&&inst)inst.drawArraysInstancedANGLE(gl.TRIANGLES,0,m.count/4,n);
  else gl.drawArrays(gl.TRIANGLES,0,m.count/4);
 }
 return (c,world,dynamic)=>{
  const {width:w,height:h}=gl.canvas,dirty=world!==loaded;
  function use(u){
   gl.useProgram(u.p);gl.uniform3f(u.rt,c.rx,0,c.rz);gl.uniform3f(u.up,c.ux,c.uy,c.uz);gl.uniform3f(u.fwd,c.fx,c.fy,c.fz);
   gl.uniform2f(u.focus,c.focal/c.ox,c.focal/c.oy);gl.uniform2f(u.size,w,h);
   gl.uniform1f(u.night,c.dark??Number(c.night));gl.uniform1i(u.environment,3);
  }
  use(U);
  const shadow=dynamic.blob;
  if(shadow)gl.uniform4f(U.blob,shadow[0],shadow[1],shadow[2],shadow[3]);
  else gl.uniform4f(U.blob,0,0,0,0);
  gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,world.indian?facades:textures[2]);
  gl.uniform3f(U.eye,c.x,c.y,c.z);gl.uniform3f(U.mist,(c.fog>>16)/255,((c.fog>>8)&255)/255,(c.fog&255)/255);
  gl.uniform1f(U.alt,c.alt);gl.uniform1i(U.field,6);gl.uniform1i(U.atlas,7);gl.uniform1i(U.asphalt,0);gl.uniform1i(U.wall,1);gl.uniform1i(U.signage,2);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);
  let sent=false;
  function terrain(pass){
   const init=dirty&&!sent;sent=true;
   gl.uniform1f(U.mirror,pass);gl.uniform1f(U.moving,0);
   gl.uniform1i(U.reflected,pass<0?0:4);
   gl.clearColor(0,0,0,pass<0?0:.5);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.vertexAttrib4f(2,0,0,0,1);draw(world,fixed,init);
   const loc=world.instances;
   if(loc?.length){
    if(inst){
     gl.bindBuffer(gl.ARRAY_BUFFER,offsets);
     if(init)gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(loc),gl.STATIC_DRAW);
     gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.FLOAT,false,0,0);inst.vertexAttribDivisorANGLE(2,1);
     draw(world.instanceMesh,stalls,init,loc.length/4);inst.vertexAttribDivisorANGLE(2,0);gl.disableVertexAttribArray(2);
    }else for(let j=0;j<loc.length;j+=4){
     gl.vertexAttrib4f(2,...loc.slice(j,j+4));draw(world.instanceMesh,stalls,init&&!j);
    }
    gl.vertexAttrib4f(2,0,0,0,1);
   }
  }
  const wet=c.reflect!==false&&c.night&&c.alt<65;
  mirror(wet?Math.ceil(w/2):1,wet?Math.ceil(h/2):1);
  if(wet)terrain(-1);else{gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT)}
  scene(w,h);terrain(1);loaded=world;
  const skin=dynamic.skinUV&&D.Wardrobe?.portrait;
  if(skin)bindFaces();
  gl.uniform1f(U.moving,1);draw(dynamic,actors,true);
  if(skin)gl.bindTexture(gl.TEXTURE_2D,textures[7]);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.disable(gl.DEPTH_TEST);gl.disableVertexAttribArray(1);
  gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);use(P);
  if(c.lean)gl.uniform1f(P.night,0);
  gl.uniform1i(P.scene,5);gl.uniform1f(P.blur,c.speed||0);
  gl.bindBuffer(gl.ARRAY_BUFFER,screen);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);
 };
}
let cpuAtlas,atlasPending,cpuWalls;
function loadAtlas(){
 if(atlasPending||typeof Image==='undefined')return;
 atlasPending=new Image();atlasPending.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.drawImage(atlasPending,0,0,1024,1024);
  cpuAtlas=new Uint32Array(ctx.getImageData(0,0,1024,1024).data.buffer);
 };
 atlasPending.src='textures.webp';
 const walls=new Image();
 walls.onload=()=>{
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');ctx.drawImage(walls,0,0,1024,1024);
  cpuWalls=new Uint32Array(ctx.getImageData(0,0,1024,1024).data.buffer);
 };
 walls.src='facades.webp';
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
     const l=Math.max(0,Math.ceil(Math.min(q,x)-1e-6)),r=Math.min(w,Math.ceil(Math.max(q,x)-1e-6));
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
  const mist=pack(c.fog||0xfacf9c)&0xffffff,dark=c.dark??Number(c.night);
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
    const mat=words[i+3]>>>24;
    let col=words[i+3]&0xffffff;
    if((mat<64||mat>=80)&&dark>0&&mat!==5&&mat!==6&&mat!==10){
      const tint=m.terrain?mix(tone(col,.51),0x563617,.33):mix(tone(col,.92),0x905521,.12);
      col=mix(col,tint,dark);
    }
    col|=0xff000000;
    if(mat>=64&&mat<80){col=(col&0xffffff)|(mat<<24)}
    else if(mat===14&&m.faceSample){
      col=(col&0xffffff)|(244<<24);
    }else if(mat>=32&&mat<48&&m.skinSamples?.[mat-32]){
      col=(col&0xffffff)|((170+mat-32)<<24);
    }else if(mat===15&&c.studio){
      col=(col&0xffffff)|(245<<24);
    }else if(m.terrain&&(mat===1||mat===2||mat===7||mat===8||mat===9||mat>=11&&mat<=13)){
      col=(col&0xffffff)|((230+mat)<<24);
    }else{
      const haze=clamp(((z0+z1+z2)/3-32)/(530+4070*clamp(c.alt/315,0,1)),0,.97);
      if(haze>0)col=0xff000000|mix(col&0xffffff,mist,haze);
    }
    if(z0<.08||z1<.08||z2<.08){this.clip([[x0,y0,z0],[x1,y1,z1],[x2,y2,z2]],col);continue}
    const a0=1/z0,a1=1/z1,a2=1/z2;
    this.triangle(w+x0*a0,h+y0*a0,a0,w+x1*a1,h+y1*a1,a1,w+x2*a2,h+y2*a2,a2,col);
  }
 }
 // Recover the world-space hit from reciprocal depth. Only shade visible
 // surfaces, including the ground right at the camera and the far coast.
 materials(c,model){
  const w=this.w,h=this.h,pix=this.color,dep=this.depth,noise=terrainField();
  const f=c.focal*h/c.h,range=1/(530+4070*clamp(c.alt/315,0,1)),mist=pack(c.fog)&0xffffff;
  const red=mist&255,green=(mist>>8)&255,blue=mist>>16;
  const lookup=(x,z)=>noise[((Math.floor(z)&511)<<9)+(Math.floor(x)&511)]-128;
  for(let y=0,i=0;y<h;y++){
   const v=(h*.5-y)/f,ax=c.fx+c.ux*v,az=c.fz+c.uz*v,ay=c.fy+c.uy*v;
   for(let x=0;x<w;x++,i++){
    let b=pix[i];const tag=b>>>24;
    if(tag===0||tag===255)continue;
    const d=1/dep[i],u=(x-w*.5)/f,X=c.x+(ax+u*c.rx)*d,Z=c.z+(az+u*c.rz)*d;
    const haze=clamp((d-32)*range,0,tag===239?.82:.97);
    let n=0,contrast=1;
    if(tag>=64&&tag<80){
      const panel=this.panels?.[b&0xffffff],dark=c.dark??Number(c.night);
      b=0x99acbb;
      if(cpuWalls&&panel){
       const U=(X-panel.x)*panel.u+(Z-panel.z)*panel.v,V=(panel.hi-c.y-ay*d)*panel.sy;
       const col=Math.floor(U),row=Math.floor(V);
       let tile=tag-64;
       if(tile<12&&tile!==8&&(col+row*3+tile)%7===5&&col>0)tile=tile===2?13:tile===1||tile===10?14:tile===7?15:12;
       const sx=(tile%4)*256+6+Math.floor(((col+row)&1?1-U+col:U-col)*243);
       const sy=(tile>>2)*256+6+Math.floor((V-row)*243);
       b=cpuWalls[sy*1024+sx]&0xffffff;
       n=panel.shade*(1-dark*.58)-1;
      }
    }
    if(tag>=170&&tag<186&&model.skinSamples?.[tag-170]){
      const skin=model.skinSamples[tag-170](X,c.y+ay*d,Z);
      pix[i]=pack(tone(skin,1-.32*(c.dark??Number(c.night))));continue;
    }
    if(tag===244&&model.faceSample){
      pix[i]=pack(model.faceSample(X,c.y+ay*d,Z));continue;
    }
    if(tag===245){
      // Project a fine weave in model space so fabric stays attached as it turns.
      const Y=c.y+ay*d,U=X*model.c-Z*model.s,V=X*model.s+Z*model.c;
      n=.00068*lookup((U+V)*280,Y*330)+.021*sin((U-V+Y)*1430);
      if(x&&x<w-1&&y&&y<h-1){
       const dx=(dep[i-1]-dep[i+1])*d*f*.5,dy=(dep[i-w]-dep[i+w])*d*f*.5;
       const inv=1/Math.sqrt(dx*dx+dy*dy+1);
       const l=clamp((.46-.56*dx+.58*dy)*inv,-1,1);
       const rim=(1-inv)**3;
       n+=.28*l+.23*rim-.048;
       if(inv<.04)n-=.16;
      }
    }else if(tag>=241&&tag<=243){
      if(cpuAtlas){
       const Y=c.y+ay*d,U=Math.floor((X+Z)*(tag===242?73:57))&511,V=Math.floor(-Y*(tag===243?155:79))&511;
       const pixel=cpuAtlas[(V+(tag===243?512:0))*1024+U+(tag===242?512:0)]&0xffffff;
       b=mix(b&0xffffff,tone(pixel,1-(c.dark||0)*.56),.82);
      }
    }else if(tag===237||tag===239){
      n=(lookup(X*.41,Z*.41)*.95+lookup((X+Z)*2.08,(Z-X)*2.08)*.53)/255;
      if(d<135)n+=lookup(X*17,Z*17)*.0012*(1-d/135);
      if(d<36)n+=lookup(X*228,Z*228)*.0019*(1-d/36);
      contrast=1.42;
    }else if(tag===238){
      n=(lookup(X*.42,Z*.42)+lookup(X*3.61,Z*26.95)*.79)*.00145;
    }else if(tag===231){
      n=lookup(X*18.9,Z*18.9)*.0016-.11;
      if(d<48)n+=lookup(X*261,Z*261)*.0023*(1-d/48);
    }else if(tag===232){
      const Y=c.y+ay*d;
      n=.0017*lookup((X+Z)*23,Y*21)+.0011*lookup((X+Z)*213,Y*198)-.12*clamp(1-Y,0,1);
    }
    const R=clamp((b&255)*(1+n*contrast)*(1-haze)+red*haze,0,255);
    const G=clamp(((b>>8)&255)*(1+n)*(1-haze)+green*haze,0,255);
    const B=clamp(((b>>16)&255)*(1+.81*n)*(1-haze)+blue*haze,0,255);
    pix[i]=(tag===231&&this.wet?0xfe000000:0xff000000)|(B<<16)|(G<<8)|R;
   }
  }
 }
 // Reflect the windows, lamps and facades in a quarter-resolution buffer
 // on devices without WebGL. An alpha tag limits compositing to road pixels.
 rainMirror(c,world){
  if(this.last!==world){
    this.last=world;
    const m=new Mesh(256);
    for(let i=0;i<world.count;i+=12){
     const k=world.words[i+3]>>>24;
     if(k!==2&&k!==5&&k!==6&&k!==10&&(k<64||k>=80))continue;
     if(m.count+12>m.words.length){
       const a=new Uint32Array(m.words.length*2);a.set(m.words);m.words=a;m.data=new Float32Array(a.buffer);
     }
     m.words.set(world.words.subarray(i,i+12),m.count);m.count+=12;
    }
    this.facades=m;
  }
  const w=this.w,h=this.h,W=Math.ceil(w/4),H=Math.ceil(h/4);
  const r=this.reflection||(this.reflection=new Scanline(document.createElement('canvas')));
  if(r.w!==W||r.h!==H)r.resize(W,H);
  r.color.fill(0);r.depth.fill(0);
  const reflected={...c,y:.046-c.y,uy:-c.uy,fy:-c.fy};
  r.panels=world.panels;
  r.draw(reflected,this.facades);
  if(r.panels)r.materials(reflected,this.facades);
  const pix=this.color,buf=r.color;
  for(let i=0;i<pix.length;i++){
    const b=pix[i];
    if((b>>>24)!==254)continue;
    const x=i%w,y=i/w|0;
    const fleck=Math.imul(i^(i>>>5),15485867)>>>24;
    const u=x>>2,v=clamp((y+(fleck>>5)-3)>>2,0,H-1),q=v*W+u;
    // Diffuse the reflected facades at puddle edges, keeping strip lights bright.
    const a=buf[q],l=buf[q+(x%4<2?-1:1)]||0,t=buf[q+W]||0,k=buf[q-W]||0;
    const shine=(.17+fleck*.00091)*(c.dark??1);
    const n=(fleck>>6)+2;
    const red=Math.min(255,(b&255)+n+((a&255)*.46+(l&255)*.18+((t&255)+(k&255))*.18)*shine);
    const green=Math.min(255,((b>>8)&255)+n+(((a>>8)&255)*.46+((l>>8)&255)*.18+(((t>>8)&255)+((k>>8)&255))*.18)*shine);
    const blue=Math.min(255,((b>>16)&255)+n+(((a>>16)&255)*.46+((l>>16)&255)*.18+(((t>>16)&255)+((k>>16)&255))*.18)*shine);
    pix[i]=0xff000000|(blue<<16)|(green<<8)|red;
  }
 }
 // Depth-test the radial falloff against the visible track. It never
 // darkens a wall in front of the runner, even on the Canvas renderer.
 shadow(c,[x,z,y,strength]){
  const p=project(c,x,y,z);
  if(!p)return;
  const w=this.w,h=this.h,f=c.focal*h/c.h,ox=p.x*w/c.w,oy=p.y*h/c.h;
  const radius=Math.ceil(.55*(f+Math.abs(ox-w/2)+Math.abs(oy-h/2))/Math.max(.08,p.d-.51));
  for(let j=Math.max(0,Math.floor(oy-radius));j<Math.min(h,oy+radius);j++){
   const v=(h*.5-j)/f;
   for(let i=Math.max(0,Math.floor(ox-radius));i<Math.min(w,ox+radius);i++){
    const index=j*w+i,d=1/this.depth[index],u=(i-w*.5)/f;
    if(!Number.isFinite(d)||Math.abs(c.y+(c.fy+c.uy*v)*d-y)>.04)continue;
    const dx=c.x+(c.fx+c.ux*v+c.rx*u)*d-x,dz=c.z+(c.fz+c.uz*v+c.rz*u)*d-z;
    const t=dx*dx*4+dz*dz*7.0225;
    if(t<1)this.color[index]=0xff000000|tone(this.color[index],1-strength*(1-t*t*(3-2*t)));
   }
  }
 }
 render(c,a,b){
  if(a.terrain)loadAtlas();
  this.panels=a.panels;
  this.wet=c.reflect!==false&&c.night&&c.alt<42;
  this.color.fill(0);this.depth.fill(0);this.draw(c,a);this.draw(c,b);this.materials(c,b);
  if(b.blob)this.shadow(c,b.blob);
  if(this.wet)this.rainMirror(c,a);
  else if(this.last){this.last=this.facades=null;this.reflection.panels=null}
  this.ctx.putImageData(this.image,0,0);
 }
}
// Cap the internal render target independently of the canvas and touch coordinates.
function graphics(p={}){
 if(!p||typeof p!=='object')p={};
 const detail=['low','medium','high','ultra','custom'].includes(p.detail)?p.detail:'auto';
 const custom=detail==='custom',frameCap=p.frameCap===30?30:60;
 const resolution=[50,70,85,100].includes(p.resolution)?p.resolution:85;
 const ratio=custom?resolution/100:({low:.63,medium:.82,high:1,ultra:1,auto:1})[detail];
 return {detail,frameCap,ratio,resolution,mirrors:p.mirrors!==false,adaptive:p.adaptive!==false,
  auto:detail==='auto'||custom&&p.adaptive!==false,reflect:custom?p.mirrors!==false:detail!=='low',
  pixels:detail==='ultra'?2073600:1350000,fpp:p.fpp===true};
}
class Surface{
 constructor(canvas){
   this.mobileAuto=!!globalThis.matchMedia?.('(pointer:coarse)').matches||globalThis.navigator?.maxTouchPoints>1;
   let gpu;
   try{
    const gl=canvas.getContext('webgl',{alpha:true,antialias:!this.mobileAuto,depth:true,powerPreference:'high-performance'});
    if(gl)gpu=createGpu(gl);
   }catch(e){console.warn('Graphics fallback',String(e));const alt=canvas.cloneNode(false);canvas.replaceWith(alt);canvas=alt;}
   this.canvas=canvas;this.gpu=gpu;this.ratio=1;this.frames=0;this.window=0;
   if(!gpu)this.cpu=new Scanline(canvas);
   this.configure();
 }
 configure(config){
  const p=this.settings=graphics(config);
  if(this.cpu&&p.detail==='auto'){
   p.ratio=.74;
  }else if(this.mobileAuto&&p.detail==='auto'){
   p.pixels=825000;
   if(p.auto)p.ratio=.9;
  }
  this.ratio=p.ratio;this.fps=0;this.frames=0;this.window=0;
  if(this.width)this.size(this.width,this.height);
 }
 camera(c){
  const p=this.settings;
  c.mobileAuto=this.mobileAuto&&p.detail==='auto';
  c.scoped=c.scoped||c.view<.9;
  c.lean=p.detail==='low'||p.auto&&this.ratio<.67;
  c.reflect=p.reflect&&!(p.detail==='auto'&&c.lean);
  c.fine=p.detail==='ultra';
  return c;
 }
 // Use a long average and a dead band so crowded sectors do not cause resize thrashing.
 adapt(dt){
  if(dt<=0||dt>.28)return;
  this.frames++;this.window+=dt;
  if(this.window<(this.mobileAuto?1.1:1.5))return;
  this.fps=Math.round(this.frames/this.window);
  const p=this.settings;
  const low=p.frameCap===30?25:40,high=p.frameCap===30?29:55;
  const scale=p.auto?clamp(this.ratio+(this.fps<low?-.09:this.fps>=high?.04:0),.45,p.ratio):this.ratio;
  this.window=this.frames=0;
  if(scale===this.ratio)return;
  this.ratio=scale;this.size(this.width,this.height);
 }
 size(w,h){
  this.width=w;this.height=h;
  const k=this.ratio*(this.gpu?Math.min(globalThis.devicePixelRatio||1,this.settings.detail==='ultra'?2:1.55,Math.sqrt(this.settings.pixels/(w*h))):Math.min(1.28,Math.sqrt((this.settings.detail==='ultra'?740000:530000)/(w*h))));
  const W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));
  if(this.canvas.width===W&&this.canvas.height===H&&(!this.cpu||this.cpu.image))return;
  this.canvas.width=W;this.canvas.height=H;
  if(this.cpu)this.cpu.resize(this.canvas.width,this.canvas.height);
 }
 send(c,w,d){if(this.gpu)this.gpu(c,w,d);else this.cpu.render(c,w,d)}
}
Object.assign(D,{graphics,Mesh,tone,mix,Surface,Scanline,landscapeFrame,setCamera,project});
})(globalThis.Drop);
