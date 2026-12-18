function makePavilion(){
 const G=forge();
 for(const make of [campaignTrail,lights,heirlooms,maritime,armies,towns,coast,pavilion]){
   G.motion(0);make(G)
 }
 const vertices=G.finish(),tex=varnish(vertices);
 return {vertices,tex};
}
const hallVert=`#version 300 es
precision highp float;
layout(location=0) in vec3 point;
layout(location=1) in vec3 norm;
layout(location=2) in vec4 dye;
layout(location=3) in vec4 action;
uniform vec3 eye,right,up,dir;
uniform vec4 lens;
uniform float clock,march;
out vec3 P,N,C;
out float mat,seed;
void main(){
 vec3 p=point,base=action.yzw,local=p-base;
 float t=clock,mode=floor(action.x),gain=fract(action.x)*100.;
 float phase=base.x*13.+base.y*5.;
 N=norm;C=dye.rgb;mat=dye.a;seed=base.x;
 if(mode==1.){
  float f=min(.27,length(local.xy));
  p.xy+=vec2(.12,.17)*sin(4.1*t+phase+local.z*14.+f*74.)*f*gain;
 }else if(mode==2.||mode==6.){
  float roll=.041*sin(1.48*t+phase),pitch=.023*cos(1.93*t+phase);
  p+=vec3(-roll*local.z,-pitch*local.z,.0036*sin(1.78*t+phase)+local.x*roll+local.y*pitch);
  if(mode==6.)p.xy+=vec2(.0031,.0026)*sin(p.x*65.+t*3.44+phase)*smoothstep(.044,.145,local.z);
 }else if(mode==3.){
  p.xy+=vec2(.018,.034)*min(1.,abs(local.z))*sin(p.z*2.6+p.x*.77+t*1.71)*gain;
 }else if(mode==4.){
  float h=max(0.,local.z);
  p.x+=h*h*5.*(sin(t*8.1+phase)+.52*sin(14.*t+phase*2.));p.y+=h*.11*cos(t*6.+phase);
  p.z+=h*(.12*sin(t*11.+phase)+.07*cos(t*5.2));
 }else if(mode==5.){
  float a=clock*-.52;mat2 b=mat2(cos(a),sin(a),-sin(a),cos(a));p.xz=base.xz+b*local.xz;N.xz=b*N.xz;
 }else if(mode==7.){
  p.z=mod(base.z-(2.6+gain)*t+1.,5.)+local.z-1.;p.x+=.18*(p.z-base.z);
 }else if(mode==8.&&march<base.x){gl_Position=vec4(2.,2.,2.,1.);P=p;return;}
 P=p;vec3 v=p-eye;float z=dot(v,dir);
 gl_Position=vec4(dot(v,right)*lens.x+lens.z*z,dot(v,up)*lens.y+lens.w*z,z*1.00191-.06006,z);
}`;
const hallFrag=`#version 300 es
precision highp float;
uniform sampler2D marks;
uniform vec3 eye;
uniform float clock,march;
uniform vec2 screen;
in vec3 P,N,C;
in float mat,seed;
out vec4 result;
float noise(vec2 p){return texture(marks,p*.00130208333).b;}
float rough(vec2 p){return .52*noise(p)+.31*noise(2.17*p+71.7)+.17*noise(p*5.3);}
float sq(float x){return x*x;}
float wetSpec(vec3 n,vec3 v,vec3 l,float power){return pow(max(0.,dot(n,normalize(v+l))),power);}
const vec3 A=vec3(-.71,1.12,.437),B=vec3(-.555,1.16,.314),D=vec3(-.625,.957,.179);
float flick(float t,float s){return .97+.074*sin(t*7.32+s)+.05*cos(t*12.91+3.2*s)+.055*sin(t*3.172+s);}
vec3 glow(vec3 F,vec3 v,float s){
 vec3 d=eye-F;float z=dot(d,v);if(z<.0||z>length(P-eye)+.068)return vec3(0.);
 float h=max(.00001,dot(d,d)-z*z);
 float amount=.014/(.17+h*27.)+.89/(1.+h*4300.)+.42/(1.+h*860.);
 return amount*vec3(1.,.43,.096)*s;
}
void main(){
 vec3 n=normalize(N),v=normalize(eye-P);if(dot(n,v)<0.)n=-n;
 float t=clock;
 int m=int(mat+.5);
 vec2 uv=gl_FragCoord.xy/screen;
 vec2 a=P.xy+P.z*vec2(.43,1.17);
 float grit=noise(a*1150.),brush=rough(a*97.);
 float f=flick(t,0.),g=flick(t,2.39),h=flick(t,4.38);
 vec3 sun=vec3(.0,2.95,1.21)-P;
 vec3 col=C;
 float shine=.0,polish=.0;
 if(m==1){
  vec2 p=(abs(P.x)>1.04||P.z>.2?vec2(P.y+P.x*.38+P.z,P.x-P.z*.3):P.xy);
  float ring=rough(p*vec2(6.,51.)+4.*rough(p*vec2(4.,8.)));
  float grain=noise(vec2(16.*p.x,380.*p.y+6.*ring));
  col*=.62+.63*ring+.5*grain;shine=.16;polish=.3;
 }else if(m==2||m==3){
  shine=m==2?.84:.96;polish=.83;
  vec3 ref=reflect(-v,n);
  float sky=exp(-3.5*abs(ref.x)-2.7*abs(ref.z-.2))*smoothstep(-.4,.9,ref.y);
  col*=(.65+.52*brush+.15*grit);
  col+=vec3(.26,.373,.47)*sky;
 }else if(m==4){
  shine=.27;polish=.38;col*=.77+.39*brush;
 }else if(m==5){
  col*=.72+.38*brush+.18*noise(P.xz*vec2(108.,337.));shine=.057;polish=.11;
 }else if(m==6||m==7){col*=.7+.51*brush;shine=.048;
 }else if(m==8||m==15){
  vec2 b=P.xy*vec2(23.1,82.1);
  float u=noise(b+vec2(t*1.4,sin(t*.51)*2.2)),w=noise(1.86*b-vec2(t*1.73,t*.97));
  float wave=rough(b*vec2(.54,.72)+vec2(sin(t*.55),.66*t));
  n=normalize(vec3(.21*(u-wave),.51*(w-.5)+.38*(wave-.5),1.));
  shine=m==8?.36:.175;polish=.51;
  col*=.38+.73*wave;
  if(m==8)col+=vec3(.028,.054,.071)*smoothstep(.38,.74,wave)+.25*smoothstep(.792,.933,u*.48+w*.52);
 }else if(m==9){
  vec2 pq=P.xy+vec2(.012,.009)*rough(P.xy*13.);
  vec2 cell=floor(vec2(pq.x*9.+pq.y*3.,pq.y*11.-pq.x*3.));
  float crop=noise(cell*11.7);
  col=mix(vec3(.318,.318,.146),vec3(.725,.51,.247),crop);
  float furrow=abs(sin((crop>.53?P.x*3.+P.y:P.y*3.-P.x)*141.+1.4*rough(P.xy*29.)));
  col*=.72+.29*brush+.18*furrow;
  col+=vec3(.091,.074,.025)*smoothstep(.52,.71,rough(P.xy*12.));
 }else if(m==13){
  float foliage=rough(a*262.+N.xy*1.8);
  col*=.21+1.03*foliage+.18*grit;
  col+=vec3(.235,.157,.044)*smoothstep(.594,.918,foliage);
  n=normalize(n*.72+vec3(0.,0.,.3));shine=.055;
 }else if(m==14||m==10){shine=.29;polish=.38;}
 vec2 x=P.xy/3.6+.5;
 float ao=1.,shade=1.,cool=1.;
 if(abs(P.x)<1.15&&abs(P.y)<1.51&&P.z>=-.012&&P.z<.56){
  float dark=.0,area=.0,back=.0;
  vec2 sh=x+P.z*vec2(1.21,-1.35)/3.6,sh2=x+P.z*vec2(-.38,-1.18)/3.6;
  for(int j=0;j<5;j++){
   vec2 off=vec2(cos(float(j)*2.5133),sin(float(j)*2.5133));
   dark+=smoothstep(.004,.015,texture(marks,sh+off*.0017).r*.53125-P.z);
   back+=smoothstep(.004,.019,texture(marks,sh2+off*.00188).a*.53125-P.z);
   area+=smoothstep(.003,.026,texture(marks,x+off*.0034).g*.53125-P.z);
  }
  ao=1.-.148*area;shade=1.-.153*dark;cool=1.-.098*back;
 }
 vec3 l=normalize(A-P),l2=normalize(sun);
 float dist2=dot(A-P,A-P);
 float lambert=max(.0,dot(n,l)),fill=max(.0,dot(n,l2));
 float pool=1.14/(.23+dist2*.87);
 float key=(.435*pool+.49)*(.11+.89*lambert)*shade*(f*.47+g*.29+h*.24);
 float sky=(.052+fill*.463)*cool;
 vec3 spec=vec3(.0);
 vec3 lamp=vec3(1.,.657,.298);
 vec3 rim=vec3(.42,.618,.815);
 if(shine>0.){
  vec3 nr=normalize(n+(vec3(grit,brush,.49)-.5)*.091);
  float power=19.+116.*polish;
  float flame=wetSpec(nr,v,l,power)*f+.61*wetSpec(nr,v,normalize(B-P),power)*g+.54*wetSpec(nr,v,normalize(D-P),power)*h;
  spec=shine*(lamp*flame*(.68+pool*1.21)*shade+rim*wetSpec(nr,v,l2,power*.53)*cool*1.51);
  spec+=shine*pow(1.-abs(dot(n,v)),3.)*(rim*.28+lamp*key*.37);
 }
 vec3 rgb=col*(vec3(.195,.164,.121)+lamp*key+rim*sky)*ao+spec;
 if(m==14)rgb+=vec3(.44,.225,.045)*max(.0,1.-3.9*length(P-A))*f;
 if(m==15&&P.y>2.42){
  rgb=mix(rgb,vec3(.105,.169,.211)*(.76+grit*.48),.58);
  rgb+=vec3(.24,.339,.46)*wetSpec(n,v,normalize(vec3(-.2,9.,1.4)-P),54.)*(brush+.15);
 }
 if(m==16)rgb=C*(.67+.66*rough(P.xz*1.3));
 if(m==17)rgb=C*vec3(.386,.533,.753)*(.38+.65*max(.0,dot(n,normalize(vec3(-1.,0.,1.4)))));
 if(m==18)rgb=C*.59;
 if(m==11)rgb=C*(P.y>3.?.91:1.39);
 if(m==11&&P.y>3.){
   float q=rough(P.xz*3.);
   rgb*=.07+.62*exp(-3.72*abs(P.z+.673))*(.56+.5*q)*h;
   rgb+=vec3(.73,.32,.063)*pow(max(.0,sin(P.x*15.+.28*sin(t*3.3))),12.)*exp(-12.*abs(P.z+.672))*f;
 }
 if(m==17)rgb*=.72+.15*brush;
 if(m==5&&max(abs(P.x),P.y)>1.75){
  float grime=rough(P.xz*5.+P.y*.8);
  float pool=exp(-1.65*length(P-A));
  float pleat=.61+.26*sin(27.*P.x+P.z*4.+P.y*5.)+.13*brush;
  rgb*=vec3(.257,.195,.179)*(.45+.86*grime)*pleat;
  rgb+=C*vec3(1.,.55,.24)*pool*f*.69;
 }
 if(m==1){
   rgb*=.58+.23*brush;
   if(P.z<-.05||P.y>1.8)rgb*=.45;
 }
 if(m==2&&P.y>1.68)rgb*=.35;
 if(m==15&&P.y<2.5)rgb*=.17+.15*rough(P.xy*5.);
 if(m==8)rgb*=vec3(.715,.846,.941);
 if(m==9)rgb*=.83+.13*brush;
 if(m==13)rgb*=.955;
 
 if(m==19)rgb=C*(1.15+.45*exp(-sq((seed-fract(t*.27))/.102)));
 if(P.y>2.91)rgb=mix(rgb,vec3(.223,.318,.429),min(.56,.049*(P.y-2.92)));
 rgb*=.81+.142*grit+.147*brush;
 if(P.y>2.84)rgb*=.632;
 if(P.y<2.84)rgb*=1.01-.37*smoothstep(.76,1.91,abs(P.x));
 
 if(P.y<1.59&&abs(P.x)<1.24&&P.z>-.2){
  vec3 bounce=normalize(vec3(.36,-.26,1.));
  float k=.216+.12*max(0.,dot(n,bounce));
  rgb+=col*vec3(1.03,.875,.716)*k*(.62+.38*ao);
 }else if(P.y<2.84)rgb*=1.29;
 rgb+=glow(A,v,f)+glow(B,v,g)+glow(D,v,h);
 rgb=(rgb*(1.33*rgb+.233))/(rgb*(1.16*rgb+.68)+.17);
 rgb*=1.-.82*dot(uv-.5,uv-.5);
 rgb=pow(max(rgb,vec3(.0)),vec3(1.048,1.082,1.095))+.014;
 float tooth=noise(gl_FragCoord.xy);
 rgb+=.023*(tooth-.5)+.019*(brush-.5);
 
 result=vec4(rgb,1.);
}`;
