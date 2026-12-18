/* The watch. Camera, skin, first ranks and wind share a clock in seconds. */
const vert = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 dye;
layout(location=3) in vec3 pair;
uniform mat4 uBones[85];
uniform float uLayer,uTime;
uniform vec3 uEye,uRight,uUp,uDir;
uniform vec2 uLens;
out vec3 P,N,R;
out vec4 C;
void main(){
 float t=uTime;
 vec3 p=pos,n=norm;
 C=dye; R=p;
 if (uLayer==0.){gl_Position=vec4(p.xy,0.,1.);P=p;N=n;return;}
 if(uLayer==2.){
  mat4 bone=uBones[int(pair.x)]*pair.z+uBones[int(pair.y)]*(1.-pair.z);
  p=(bone*vec4(p,1.)).xyz;n=mat3(bone)*norm;
 }else if(uLayer==3.){
  // A separate frustum of falling rain, specified in metres.
  float y=mod(pos.y-t*pair.x,5.)-2.5;
  vec2 uv=vec2(mod(pos.x-.29*y,6.)-3.,y)+norm.xy;
  p=uEye+uRight*uv.x+uUp*uv.y+uDir*pos.z;
 }else if(dye.w==2.){
  p.xy+=vec2(.038,.019)*sin(t*2.2+p.y+sin(3.*p.x+t))*(.32+.23*p.z);
 }else if(dye.w==3.){
  p.x+=pair.x*.11*sin(t*4.-3.2*pair.x+p.y*2.);
  p.z+=pair.x*(.051*sin(t*3.+p.x+6.*pair.x)+.042*cos(t*6.2-12.*pair.x));
 }else if(dye.w==4.){
  float a=.196*t+pair.z;
  p.z+=abs(pair.x)*(.6*sin(t*8.2+pair.z*17.)+.1)+.24*sin(2.*a);
  p.xy+=vec2(2.8*cos(a),4.1*sin(a));
 }
 vec3 v=p-uEye;
 float d=dot(v,uDir);
 gl_Position=vec4(vec2(dot(v,uRight),dot(v,uUp))*uLens,1.002*d-.08008,d);
 P=p; N=n;
}`;
const frag=`#version 300 es
precision highp float;
uniform sampler2D uSky;
uniform vec3 uEye;
uniform float uTime,uLayer,uYaw,uHorizon;
uniform vec2 uScreen;
in vec3 P,N,R; in vec4 C;
out vec4 outColor;
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
vec3 horizon(vec2 uv){
 float ratio=uScreen.x/uScreen.y;
 float y=uv.y-uHorizon;
 float x=(uv.x-.5)*min(.94,ratio*.48)-uYaw*.17;
 vec2 tc=vec2(.521+x,.666-y*(y>0.?1.13:.78));
 vec3 c=texture(uSky,tc).rgb;
 c*=1.-.33*smoothstep(.09,.44,y);
 c*=.97+.035*noise(vec2(9.*x+.064*uTime,6.*y));
 return c;
}
void main(){
 vec2 uv=gl_FragCoord.xy/uScreen;
 vec3 c=C.rgb;
 float alpha=1.;
 if(uLayer==0.)c=horizon(uv);
 if(uLayer==3.){outColor=vec4(c,.30);return;}
 vec3 V=normalize(uEye-P),N0=normalize(N);
 if(dot(N0,V)<0.)N0=-N0;
 vec3 L=normalize(vec3(1.,-.54,.83));
 float nl=max(0.,dot(N0,L));
 if(uLayer==1.){
  float d=length(uEye-P);
  float soil=noise(P.xy*4.)+.58*noise(P.xy*37.);
  c*=(.54+.24*nl+.21*soil)*(.72+.41*noise(P.xz*24.+P.y*30.));
  if(abs(C.w-1.)<.4){
   float dim=.43+.19*noise(P.xy*vec2(5.,14.)-uTime*.32);
   c=mix(c,vec3(.30,.312,.35),.46)*dim+vec3(.03,.037,.046);
   c+=vec3(.05)*pow(max(0.,sin(R.x*79.+soil*12.-uTime*4.1)),8.);
  }
  if(C.w<1.5)c*=.63+.37*smoothstep(.05,.96,length(P.xy));
  float fog=smoothstep(3.,28.,d)*.81;
  if(C.w==4.)fog*=.55;
  c=mix(c,vec3(.441,.47,.50),fog);
  if(C.w>2.5&&C.w<3.5) c*=.89;
  alpha=1.-smoothstep(5.,15.,d);
  if(C.w>1.5||P.z>.46)alpha=1.-smoothstep(9.,28.,d);
 }
 if(uLayer==2.){
  vec2 tex=R.xz+vec2(.43,.78)*R.y;
  float g=noise(124.*tex), f=noise(462.*tex), wet=noise(29.*tex);
  float rim=pow(1.-max(.0,dot(V,N0)),2.6);
  float sky=max(0.,N0.z);
  float edge=smoothstep(-.15,.85,dot(N0,normalize(vec3(.7,-.23,.44))));
  vec3 light=vec3(.49,.505,.52)+vec3(.4,.422,.45)*sky+vec3(.685,.528,.364)*nl;
  if(abs(C.w-3.)<.4){
   vec3 r=reflect(-V,N0);r.z+=.108*(g-.5);
   float gloss=pow(max(0.,dot(r,L)),25.);
   c=c*(.44+.79*sky+.19*g)+vec3(.186,.221,.252)*smoothstep(-.1,.35,r.z)+gloss*vec3(.8,.77,.69);
   c+=vec3(.18)*exp(-abs(r.z-.101)*24.);
   c*=.48+.31*f;
   c+=vec3(.28)*smoothstep(.82,.98,g);
  }else{
   float a=1.;
   if(C.w>.5&&C.w<2.5){
    a=.6+.26*wet+.28*g+.24*f;
    a*=1.-.26*smoothstep(.66,.86,noise(187.*tex)+.15*wet-.13*f);
    if(abs(C.w-1.)<.4)a*=.73+.27*smoothstep(.53,1.56,R.z);
    if(abs(C.w-2.)<.4)a*=.97;
   }else a=.88+.17*f+.07*wet;
   c*=a*light;
   c+=vec3(.064,.066,.071)*sky*wet;
   c+=.3*pow(f,14.)*(.36+sky);
  }
  c+=rim*(vec3(.12,.128,.15)+vec3(.61,.445,.27)*edge);
  c+=vec3(.166,.112,.069)*pow(edge,4.);
  c*=.955+.07*hash(floor(tex*805.));
 }
 c=(c-.29)*1.059+.29;
 outColor=vec4(c,alpha);
}`;
function unit(p){const l=Math.hypot(...p)||1;return p.map(x=>x/l)}
function sub(p,q){return p.map((x,i)=>x-q[i])}
function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function meshes(buffer){
 const h=new Uint32Array(buffer,0,4),[nv,ni,nj,nf]=h;
 const a=new DataView(buffer),hero=new Float32Array(13*nv);
 for(let i=0;i<nv;++i){
  let b=16+16*i,j=13*i;
  for(let k=0;k<3;k++){
   hero[j+k]=a.getInt16(b+k*2,true)/12500;
   hero[j+3+k]=a.getInt8(b+6+k)/127;
   hero[j+6+k]=a.getUint8(b+9+k)/255;
  }
  hero[j+9]=a.getUint8(b+12);hero[j+10]=a.getUint8(b+13);hero[j+11]=a.getUint8(b+14);hero[j+12]=a.getUint8(b+15)/255;
 }
 const start=16+nv*16,ix=new Uint32Array(buffer,start,ni);
 const motions=new Float32Array(buffer,start+4*ni,nf*nj*16);
 const layers=[];
 function emit(layer,v,i){layers.push({layer,vertices:new Float32Array(v),indices:new Uint32Array(i)})}
 const v=[],i=[];
 function tri(a,b,c,rgb,kind=0,extra=null){
  const n=unit(cross(sub(b,a),sub(c,a)));
  let k=0;
  for(const p of [a,b,c]){
   i.push(v.length/13);
   v.push(...p,...n,(rgb>>16&255)/255,(rgb>>8&255)/255,(rgb&255)/255,kind,...(extra?extra[k++]:[0,0,0]));
  }
 }
 tri([-1,-1,0],[3,-1,0],[-1,3,0],0);
 emit(0,v,i);v.length=i.length=0;
 makeLand(tri);
 // Small French pennons in cloth strips. The only markings are on the flags.
 for(let m=0;m<10;m++){
  const x=17+Math.sin(m*1.98)*3,y=-24+3.36*m;
  const top=2.04+.21*Math.cos(m*1.34);
  const a=[x,y,0],b=[x,y+.046,0],c=[x,y+.046,top],d=[x,y,top];
  tri(a,b,c,0x33281e);tri(c,d,a,0x473928);
  const corner=(s,t)=>[x+.031*s,y+.054*s,top-.042*t-.057*s/12];
  for(let s=0;s<12;s++)for(let t=0;t<9;t++){
   if(s>10&&Math.abs(t-4)<3)continue;
   const gold=((t===2&&(s===2||s===7))||(t===6&&s===4));
   let rgb=gold?0xc49f55:0x1c3046;
   const u=corner(s,t),w=corner(s,t+1),r=corner(s+1,t),z=corner(s+1,t+1),l=[s/12,0,0],h=[(s+1)/12,0,0];
   tri(u,w,r,rgb,3,[l,l,h]);tri(r,w,z,rgb,3,[h,l,h])
  }
 }
 for(let j=0;j<6;j++){
  let x=12.1+Math.sin(j*4.3)*1.9,y=-6.4-j*.8,h=2.97+j*.235;
  const pt=(u,r,z)=>[x+.36*r,y+.36*u,h+.39*z];
  for(let s of [-1,1]){
   const q=j*.59,d=[0,0,q],e=[.083,0,q],f=[.18,0,q];
   let a=pt(0,.15,0),b=pt(0,-.17,0),c=pt(.25*s,.08,.078),w=pt(.25*s,-.041,.075),t=pt(.49*s,.16,.042);
   tri(a,b,c,0x0e1012,4,[d,d,e]);tri(c,w,b,0x0e1012,4,[e,e,d]);tri(c,w,t,0x0e1012,4,[e,e,f]);
  }
 }
 emit(1,v,i);v.length=i.length=0;
 emit(2,hero,ix);
 let seed=1415;function r(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 for(let k=0;k<3200;k++){
  const x=r()*6,y=r()*5,z=.48+4.2*r(),vel=3.34+1.23*r(),size=.026+.068*r();
  for(let [dx,dy] of [[-.00052,0],[.00052,0],[-size*.29,size]]){
   i.push(v.length/13);v.push(x,y,z,dx,dy,0,.765,.804,.84,0,vel,0,0)
  }
 }
 emit(3,v,i);
 return {layers,motions,nj,nf}
}
function uniforms(scene,width,height,t,yaw=0,elevation=0,zoom=1){
 const ratio=width/height,wide=ratio>=1;
 const theta=-.545+yaw+.014*Math.sin(.78*t);
 const dir=[Math.cos(theta),Math.sin(theta),0],right=[dir[1],-dir[0],0];
 const scale=Math.min(1,ratio/.451);
 const distance=(wide?2.22:2.34/scale)*zoom, fy=2.54,fx=fy/ratio;
 const tilt=wide?.098:.016;
 const uDir=[dir[0]*Math.cos(tilt),dir[1]*Math.cos(tilt),-Math.sin(tilt)];
 const uUp=cross(right,uDir);
 const shift=(wide?.412:.365)*distance/fx;
 const uEye=dir.map((x,i)=>shift*right[i]-x*distance);
 uEye[2]=(wide?1.496:1.586)+elevation+.007*Math.sin(t*1.57);
 const {motions,nj,nf}=scene;
 const k=t*nf/8%nf,fr=Math.floor(k),step=nj*16,offset=fr*step,next=(fr+1)%nf*step;
 const uBones=new Float32Array(step);
 for(let i=0;i<step;i++)uBones[i]=motions[offset+i]+(k-fr)*(motions[next+i]-motions[offset+i]);
 return {uTime:[t],uYaw:[yaw],uScreen:[width,height],uHorizon:[.5+fy*Math.tan(tilt)*.5],uEye,uRight:right,uUp,uDir,uLens:[fx,fy],'uBones[0]':uBones};
}
