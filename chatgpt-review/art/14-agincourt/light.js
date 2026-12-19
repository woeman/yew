// One draw per character. Three RGBA texels per affine joint and one texture row per actor.
const vert=`#version 300 es
precision highp float;
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 dye;
layout(location=3) in vec4 rig;
uniform highp sampler2D joints;
uniform vec3 eye,right,up,dir;
uniform vec4 lens,origin,style;
uniform float clock;
out vec3 P,N,C,R;
out float mat;
mat3x4 bone(int n){
 ivec2 p=ivec2(3*n,int(style.y));
 return mat3x4(texelFetch(joints,p,0),texelFetch(joints,p+ivec2(1,0),0),texelFetch(joints,p+ivec2(2,0),0));
}
void main(){
 int group=int(style.x);
 vec3 p=pos,n=normal;
 C=dye.rgb;mat=dye.a;R=pos;P=p;N=n;
 if(group==0){gl_Position=vec4(p.xy,.999999,1.);return;}
 float a=origin.w,t=clock;
 if(group==1){
  float b=floor(rig.x);
  if(b>0.){
   float wind=sin(p.x*.71+sin(.74*p.y)+2.72*t)+.27*sin(p.y*1.4+p.z+.9*t);
   p.y+=wind*(.011*p.z+.028*(b-1.));p.x-=.036*wind*b;
  }
 }else if(group==2||group==3){
   mat3x4 m=bone(int(rig.x));
   if(group==3)m=m*rig.z+bone(int(rig.y))*(1.-rig.z);
   if(group==2&&(dye.w==14.||dye.w==15.)){
     float x=max(0.,.321-pos.x),z=pos.z-2.73;
     float breeze=x*6.74+z*1.79-t*6.06+origin.y*.41;
     p.y+=x*(.18*sin(breeze)+.074*sin(1.87*breeze));
     p.z+=x*(.116*sin(breeze*.81+z)-.032);
     n=normalize(vec3(.53+.56*cos(breeze),1.,.22*sin(breeze)));
     C*=.91+.26*cos(breeze*.84);
     mat=dye.w==15.?10.:5.;
   }
   p=(vec4(p,1.)*m)*style.z;
   n=vec4(n,0.)*m;C*=style.w;
 }else if(group==4){
   float h=style.y;p.x-=.88;p.xz=mat2(cos(h),sin(h),-sin(h),cos(h))*p.xz;
   p.yz*=style.z;
 }else if(group==5){
   p.xy*=style.yz;
 }else if(group==6){
   float d=rig.w;
   float y=fract(rig.z-t*(.65+1.8/d));
   vec2 xy=2.*(vec2(fract(rig.y-y*.179+t*.005),y)+pos.xy)-1.;
   gl_Position=vec4(xy,1.00031-.084/d,1.);
   R=vec3(pos.xy,rig.y);return;
 }else if(group==7){
   float k=floor(rig.x);
   float f=fract(style.y-rig.y);
   float q=rig.z,velocity=rig.w;
   p*=style.w*.67;
   p+=vec3(.303-f*(1.44+velocity),(k<.5?.114:-.114)+f*(q-.5)*1.81,.014+f*(velocity*.77-3.9*f));
   if(f>.32||style.w<.1)p.z=-1.;
 }else if(group==8){
   float q=style.y; p+=q*rig.yzw;p.z-=4.905*q*q;
   p.x-=.063;
 }
 if(group!=1){
  mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
  n.xy=turn*n.xy;p.xy=turn*p.xy;p+=origin.xyz;
 }
 N=n;P=p;
 vec3 v=p-eye;float z=dot(v,dir);
 gl_Position=vec4(dot(v,right)*lens.x+lens.z*z,dot(v,up)*lens.y+lens.w*z,1.00049*z-.08402,z);
}`;
const frag=`#version 300 es
precision highp float;
uniform sampler2D dirt,clouds;
uniform vec3 eye,right,up,dir;
uniform vec4 lens,style;
uniform float clock;
uniform vec2 screen;
in vec3 P,N,C,R;
in float mat;
out vec4 pixel;
float dust(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1072,.113,.1031));v+=dot(v,v.yzx+21.82);return fract((v.x+v.y)*v.z);
}
vec3 sky(vec3 d){
 float u=atan(d.y,d.x);
 float x=.5-.312*sin(u)+.044*cos(2.*u)+.0023*clock;
 float y=clamp(.651-.735*d.z,.01,.67);
 vec3 sky=texture(clouds,vec2(x,y)).rgb;
 float ray=pow(max(dot(d,normalize(vec3(1.,.165,.147))),0.),32.);
 return sky*vec3(.99,1.025,1.04)+vec3(.22,.147,.071)*ray;
}
void main(){
 vec2 uv=gl_FragCoord.xy/screen;
 int g=int(style.x);
 float t=clock;
 if(g==5){
   float d=dot(R.xy,R.xy);
   pixel=vec4(.042,.029,.023,style.w*max(0.,1.-d)*max(0.,1.-d));return;
 }
 if(g==6){
   pixel=vec4(C,(.049+R.z*.16)*smoothstep(.0,.003,R.y));return;
 }
 float grain=dust(gl_FragCoord.xy);
 vec3 c;
 float focal=length(uv*2.-1.);
 vec3 L=normalize(vec3(.77,.28,.52));
 if(g==0){
  vec2 a=(uv*2.-1.-lens.zw)/lens.xy;
  vec3 v=normalize(dir+right*a.x+up*a.y);
  c=sky(v);
 }else{
  vec3 V=normalize(eye-P),n=normalize(N);
  if(dot(n,V)<0.)n=-n;
  float d=length(eye-P);
  int m=int(mat+.5);
  float rim=pow(1.-clamp(dot(n,V),0.,1.),3.);
  vec3 H=normalize(V+L);
  if(m==19){
    vec2 v=P.xy;
    vec3 soil=texture(dirt,v*.109).rgb;
    vec3 bit=texture(dirt,v.yx*.533).rgb;
    vec3 crack=texture(dirt,v*.046+soil.rr*.003).rgb;
    float big=texture(dirt,v*.012).b;
    float grit=soil.b*.54+.21*bit.b+.25*crack.b;
    float road=1.-smoothstep(10.,18.,abs(v.y));
    float pool=1.-smoothstep(.342,.42,.41*crack.b+.38*soil.b+.21*big);
    float streak=pow(.5+.5*sin(v.y*6.1+.49*sin(v.x+v.y)+3.*crack.g),6.);
    float wet=max(pool,(1.-smoothstep(.20,.48,grit))*.67)*(.29+.71*road);
    vec2 slope=(soil.rg-.5)*1.9+(bit.rg-.5)*.94+(crack.rg-.5)*.57;
    n=normalize(vec3(mix(slope,.034*slope+.01*sin(v*23.+t*4.),pool),1.));
    vec3 ref=reflect(-V,n);
    float edge=pow(1.-max(0.,min(1.,dot(n,V))),2.);
    float mirror=(.25+edge*.72)*wet;
    vec3 earth=mix(vec3(.213,.185,.104),vec3(.288,.203,.149),road);
    earth*=.32+1.2*grit+.46*big-.17*streak;
    c=earth*(.51+.55*max(0.,dot(n,L))+.22*bit.b);
    c+=vec3(.25,.22,.19)*pow(max(0.,dot(n,H)),26.)*(.19+.35*grit);
    c=mix(c,sky(ref)*.87,mirror);
    c+=vec3(.76,.68,.51)*wet*pow(max(0.,dot(n,H)),90.);
  }else{
    vec2 p=R.xy+R.z*vec2(.49,1.13);
    vec3 fleck=texture(dirt,p*.71).rgb;
    float brush=texture(dirt,p*.187).b;
    float metal=m==3||m==2?1.:0.;
    float fabric=m==5?1.:0.;
    n=normalize(n+(fleck-.5)*(.06+.05*fabric));
    vec3 reflected=reflect(-V,n);
    float diffuse=max(0.,dot(n,L)),shine=pow(max(0.,dot(n,H)),m==3?35.:19.);
    vec3 albedo=C*(.64+.37*fleck.b+.40*brush);
    if(m==1)albedo*=.73+.59*texture(dirt,R.xz*vec2(8.,.38)+R.y*.46).b;
    if(g==3&&m==5)albedo*=1.22;
    if(g==2||g==3)albedo*=mix(.48,1.,smoothstep(.025,.66,R.z+fleck.r*.16));
    c=albedo*(vec3(.47,.52,.57)+.29*n.z+vec3(.696,.622,.52)*diffuse);
    c+=vec3(.31,.32,.31)*rim*(.48+.66*diffuse)+shine*vec3(.13,.117,.095)*(.24+metal*3.4);
    if(m==2||m==3){
      float skyLight=smoothstep(-.1,.19,reflected.z);
      vec3 tint=m==3?vec3(.59,.677,.755):vec3(.85,.55,.24);
      c=c*.54+tint*(.033+skyLight*(.54-.32*reflected.z)+.137*rim);
      c*=.78+.23*brush+.25*fleck.b;
      c+=vec3(.37,.289,.185)*pow(max(.0,dot(reflected,L)),24.);
    }
    if(g==4)c+=vec3(.35,.315,.243)*(style.z>1.1?1.:.10);
    if(m==10)c+=vec3(.23,.152,.048);
    if(g==2){
      float shadow=1.-smoothstep(.1,1.95,R.z);
      float grit=texture(dirt,R.xz*vec2(.83,1.87)+R.y*.31).b;
      c*=.90+.23*grit;
      c=mix(c,vec3(.175,.116,.079)*(.39+grit),.82*(1.-smoothstep(.13,.665,R.z+.4*(grit-.5))));
      c+=vec3(.18,.131,.065)*pow(max(0.,dot(n,H)),15.)*metal;
      c+=vec3(.065,.054,.047)*pow(max(0.,n.z),4.)*metal;
    }
    if(m==13||m==12)c*=.81;
  }
  float air=texture(dirt,P.xy*.012+vec2(.009*t,.013*P.z)).b;
  float groundMist=1.-smoothstep(-.17,1.65+air*1.27,P.z);
  float fog=1.-exp(-d*(.012+.004*air+groundMist*.012));
  float light=pow(max(0.,dot(-V,normalize(vec3(1.,.18,.1)))),7.);
  vec3 haze=mix(vec3(.422,.468,.515),vec3(.64,.614,.57),light);
  c=mix(c,haze,clamp(fog-.051,0.,.985));
 }
 c=vec3(.97,1.001,1.04)*c;
 c=mix(c,vec3(dot(c,vec3(.28,.59,.13))),.094);
 c=(c-.26)*1.145+.249;
 c+=vec3(.075,.036,.005)*smoothstep(.47,.93,c.r);
 c*=1.-.346*smoothstep(.38,1.46,focal);
 c+=(grain-.5)*.023;
 pixel=vec4(c,1.);
}`;
