/* The watch. Camera, skin, first ranks and wind share a clock in seconds. */
const vert = `#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 dye;
layout(location=3) in vec3 pair;
uniform mat4 uBones[85];
uniform float uLayer,uTime,uStorm,uBreak;
uniform vec3 uEye,uRight,uUp,uDir;
uniform vec2 uLens;
out vec3 P,N,R;
out vec4 C;
void main(){
 float t=uTime;
 vec3 p=pos,n=norm;
 C=dye; R=p;
 if (uLayer==0.){gl_Position=vec4(p.xy,0.,1.);P=p;N=n;return;}
 if(uLayer==4.){
  ${ranksVertex}
 }else if(uLayer==5.){
  ${dropsVertex}
 }else if(uLayer==2.){
  mat4 bone=uBones[int(pair.x)]*pair.z+uBones[int(pair.y)]*(1.-pair.z);
  p=(bone*vec4(p,1.)).xyz;n=mat3(bone)*norm;
 }else if(uLayer==3.){
  // Streaks and falling leaves in a shallow frustum, with depth testing.
  if(dye.w==6.){
   float a=pair.z+t*pair.y;
   float h=mod(pos.y-t*pair.x,5.);
   vec3 shift=uDir*pos.z+uRight*(mod(pos.x-.54*h+.35*sin(3.*h+pair.z)+.21*sin(t*1.3)+.36*uStorm,7.)-3.5)+uUp*(h-2.5+.076*sin(a));
   p=uEye+shift+uRight*(norm.x*cos(a)-norm.y*sin(a))+uUp*(norm.y*cos(a)+norm.x*sin(a))*(.56+.44*cos(a*1.8));
   C.rgb*=.76+.24*sin(a);
  }else{
   float y=mod(pos.y-t*pair.x,5.)-2.5;
   float gust=.208+.21*uStorm+.036*cos(.9*t+pos.z);
   vec2 uv=vec2(mod(pos.x-gust*y+.19*sin(t*.75+pos.z),6.)-3.,y);
   uv+=vec2(norm.x-gust*norm.y,norm.y);
   p=uEye+uRight*uv.x+uUp*uv.y+uDir*pos.z;
   C.a=norm.z*(.69+.31*uStorm);
  }
 }else if(dye.w==2.){
  p.xy+=vec2(.041,.073)*sin(t*2.2+p.y+sin(3.*p.x+t))*(.32+.23*p.z)*(.67+uStorm);
 }else if(dye.w==7.){
  p.xy+=(p.z-1.1)*vec2(-.026,-.051)*(.41+uStorm)*sin(1.23*t+.32*p.y+.45*p.x);
  p.z+=.019*sin(dot(pos.xy,vec2(.82,1.5))+t)*p.z*uStorm;
 }else if(dye.w==3.){
  p.x+=pair.x*.11*sin(t*4.-3.2*pair.x+p.y*2.);
  p.z+=pair.x*(.051*sin(t*3.+p.x+6.*pair.x)+.042*cos(t*6.2-12.*pair.x));
 }else if(dye.w==4.){
  float a=.31415926*t+pair.z;
  p.z+=abs(pair.x)*(.6*sin(t*8.2+pair.z*17.)+.1)+.24*sin(2.*a);
  p.xy+=vec2(2.8*cos(a),4.1*sin(a));
 }
 vec3 v=p-uEye;
 float d=dot(v,uDir);
 gl_Position=vec4(vec2(dot(v,uRight),dot(v,uUp))*uLens,1.0012*d-.08005,d);
 P=p; N=n;
}`;
const frag=`#version 300 es
precision highp float;
uniform sampler2D uSky;
uniform vec3 uEye;
uniform float uTime,uLayer,uYaw,uHorizon,uStorm,uBreak;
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
 float x=(uv.x-.5)*min(.96,ratio*.51)-uYaw*.25;
 // Only the clouds and distant woods of the oil study are used. Soldiers are geometry.
 float phase=uTime*.31415927;
 float wisp=noise(vec2(x*9.5+.69*sin(phase),y*19.+.18*cos(phase)));
 float sun=x-.062;
 float beam=max(.0,1.-5.*abs(sun-.37*y));
 float path=.31*noise(vec2(sun*19.-3.*y+sin(phase)*.32,4.3*y))+.69*wisp;
 float skyY=.614-1.12*y;
 vec2 tc=vec2(.505+x+.014*sin(phase)*smoothstep(.006,.215,y),clamp(skyY,.003,.615));
 vec3 c=texture(uSky,tc).rgb;
 vec3 cloud=texture(uSky,vec2(.49+x*.79+.044*sin(phase-.48),.093+clamp(.462-y,0.,.44)*.82)).rgb;
 c=mix(c,cloud,.28*smoothstep(.063,.244,y));
 c*=vec3(1.,.989,1.)*(1.02-.28*smoothstep(.06,.42,y))*(.82+.25*path-.125*uStorm);
 c+=vec3(.44,.294,.115)*beam*(.095+uBreak*.83)*exp(-abs(y-.041)*12.)*(.55+path);
 float mist=1.-smoothstep(-.126,.015,y);
 vec3 treeline=texture(uSky,vec2(.505+x,.595+wisp*.009)).rgb;
 vec3 earth=texture(uSky,vec2(.505+x,clamp(.716-y,.715,.99))).rgb;
 vec3 field=mix(earth*.74,treeline*.83, smoothstep(-.115,.02,y));
 field+=.058*wisp+.058*uBreak*beam;
 return mix(c,field,mist)+(.046+.067*uBreak)*wisp*exp(-abs(y+.009)*14.);
}
float ring(vec2 p,float t){
 vec2 id=floor(p);
 float s=hash(id),age=fract(t+s);
 vec2 centre=fract(vec2(s*38.93,s*82.385))*.56+.22;
 float r=length(fract(p)-centre);
 return exp(-abs(r-.20*age)*44.)*(1.-age);
}
void main(){
 vec2 uv=gl_FragCoord.xy/uScreen;
 vec3 c=C.rgb;
 float alpha=1.;
 if(uLayer==0.)c=horizon(uv);
 if(uLayer==3.){outColor=vec4(c,C.w>5.5?.88:C.w);return;}
 vec3 V=normalize(uEye-P),N0=normalize(N);
 if(dot(N0,V)<0.)N0=-N0;
 vec3 L=normalize(vec3(1.,-.54,.83));
 float nl=max(0.,dot(N0,L));
 if(uLayer==4.){
  ${ranksFragment}
 }
 if(uLayer==5.){
  ${dropsFragment}
 }
 if(uLayer==1.){
  float d=length(uEye-P);
  vec2 st=P.xy+vec2(P.z*.18,P.z*.47);
  float m=noise(st*7.);
  float soil=.32*noise(st*29.)+.34*m+.34*noise(st*97.);
  if(C.w>6.5){
    vec2 grain=vec2((P.x+P.y)*47.,P.z*6.);
    c*=.54+.47*noise(grain+noise(grain*.23)*4.)+.27*noise(grain*4.);
    c+=vec3(.13,.131,.142)*pow(nl,5.)*soil;
    c+=vec3(.026,.031,.036)*smoothstep(.2,.73,noise(grain*3.));
  }else{
    c*=(.46+.29*nl+.38*soil)*(.67+.68*soil);
    c=mix(c,vec3(.073,.079,.085),.15*smoothstep(.57,.82,m));
    if(P.z<.06){
     c+=vec3(.26,.25,.238)*pow(max(0.,dot(reflect(-V,N0),L)),14.)*soil;
     c+=vec3(.1,.111,.128)*smoothstep(.64,.84,soil);
    }
  }
  if(abs(C.w-1.)<.4){
   vec2 water=P.xy;
   float ripple=ring(1.96*water,uTime*1.72)+ring(water*3.25,uTime*2.3);
   vec3 clouds=texture(uSky,vec2(.516+.24*V.y,.59-.326*abs(V.z)+.043*(m-.5))).rgb;
   c=clouds*vec3(.54,.59,.64)*(.73+.18*noise(water*vec2(5.,17.)-.31*uTime)+.09*soil);
   c+=vec3(.24,.255,.286)*ripple;
   c+=vec3(.42,.31,.22)*uBreak*pow(max(0.,dot(normalize(-V.xy),vec2(.855,-.518))),29.)*soil;
  }
  if(C.w<1.5)c*=.62+.38*smoothstep(.05,.95,length(P.xy));
  if(C.w>1.5&&C.w<2.5)c*=vec3(1.34,1.09,.84);
  float fog=smoothstep(3.,25.,d)*.77;
  fog+=.17*smoothstep(3.,18.,d)*noise(.61*P.xy+vec2(.15*uTime,.38*uTime))*exp(-P.z*.88);
  if(abs(C.w-4.)<.38)fog*=.55;
  c=mix(c*(.92+.21*uBreak-.075*uStorm),vec3(.442,.477,.516),fog);
  alpha=1.-smoothstep(7.,16.,d);
  if(C.w>1.5||P.z>.46)alpha=1.-smoothstep(12.,32.,d);
 }
 if(uLayer==2.){
  vec2 tex=R.xz+vec2(.43,.78)*R.y;
  float g=noise(124.*tex), f=noise(462.*tex), wet=noise(29.*tex);
  float rim=pow(1.-max(.0,dot(V,N0)),2.6);
  float sky=max(0.,N0.z);
  float edge=smoothstep(-.15,.85,dot(N0,normalize(vec3(.7,-.23,.44))));
  vec3 light=vec3(.474,.46,.451)+vec3(.4,.422,.45)*sky+vec3(.709,.611,.484)*nl;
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
  c*=.967+.066*hash(floor(tex*805.));
  c*=vec3(1.02,1.,.974)*(.931+.111*uBreak-.053*uStorm);
  c+=vec3(.288,.211,.106)*(nl*.29+(.21+rim)*edge)*uBreak;
  if(abs(C.w-3.)<.4){
    float drops=noise(vec2(tex.x*102.,tex.y*54.+uTime*.43));
    c+=vec3(.29,.256,.211)*smoothstep(.785,.91,drops)*(.25+sky);
    c+=vec3(.22,.146,.078)*sky*uBreak;
  }
 }
 c=(c-.29)*1.077+.29;
 c*=1.-.39*dot(uv-.5,uv-.5);
 c+=.012*(hash(gl_FragCoord.xy)-.5);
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
 makeRanks(tri);emit(4,v,i);v.length=i.length=0;
 makeLand(tri);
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
 makeDrops(tri);emit(5,v,i);v.length=i.length=0;
 let seed=1415;function r(){seed=Math.imul(seed,1664525)+1013904223|0;return (seed>>>0)/4294967296}
 for(let k=0;k<10500;k++){
  const x=r()*6,y=r()*5,z=.80+3.88*r(),vel=3.94+1.1*r(),size=.028+.095*r();
  const w=.00049+.00142*r(),a=.061+.27*r();
  for(const [dx,dy,fade] of [[-w,0,a],[w,0,a],[0,size,.008]]){
   i.push(v.length/13);v.push(x,y,z,dx,dy,fade,.757,.822,.86,0,vel,0,0)
  }
 }
 for(let k=0;k<66;k++){
  const x=r()*7,y=r()*5,z=1.55+4.1*r(),vel=.45+.64*r(),size=.012+.029*r(),phase=6.283*r(),spin=r()*3.+1.7;
  for(const [dx,dy] of [[-.48,0],[.02,-.98],[.42,.12],[.42,.12],[0,.71],[-.48,0]]){
   i.push(v.length/13);v.push(x,y,z,dx*size,dy*size,0,.54,.282,.105,6,vel,spin,phase)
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
 const tilt=wide?.059:.0;
 const uDir=[dir[0]*Math.cos(tilt),dir[1]*Math.cos(tilt),-Math.sin(tilt)];
 const uUp=cross(right,uDir);
 const shift=(wide?.412:.416)*distance/fx;
 const uEye=dir.map((x,i)=>shift*right[i]-x*distance);
 uEye[2]=(wide?1.492:1.604)+elevation+.007*Math.sin(t*1.57);
 const {motions,nj,nf}=scene;
 const k=t*nf/20%nf,fr=Math.floor(k),step=nj*16,offset=fr*step,next=(fr+1)%nf*step;
 const uBones=new Float32Array(step);
 for(let i=0;i<step;i++)uBones[i]=motions[offset+i]+(k-fr)*(motions[next+i]-motions[offset+i]);
 const pulse=(a,b)=>Math.exp(-Math.pow((t%20-a)/b,2));
 const storm=.16+.72*pulse(5,1.47)+.74*pulse(14,1.62);
 const gap=.17+.81*pulse(9.14,2.08)+.49*pulse(17.65,1.28);
 return {uTime:[t],uStorm:[storm],uBreak:[gap],uYaw:[yaw],uScreen:[width,height],uHorizon:[.5+fy*Math.tan(tilt)*.5],uEye,uRight:right,uUp,uDir,uLens:[fx,fy],'uBones[0]':uBones};
}
