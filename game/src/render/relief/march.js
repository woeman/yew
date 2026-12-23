// French foot. Metres, +X towards the English, +Y left. Positions are absolute
// at rest. Each joint returns a rigid skin transform, row-major 3 by 4.
function marchJoints(){
 const joints=[];
 const bone=(i,parent,name,p)=>{joints[i]={name,parent,p}};
 bone(0,-1,'Hips',[0,0,.94]);
 bone(1,0,'Chest',[0,0,1.04]);
 bone(2,1,'Bascinet',[.015,0,1.50]);
 for(let i=0;i<2;i++){
  const s=i?-1:1,h=3+3*i,a=9+3*i,e=i?'.R':'.L';
  bone(h,0,'Cuisses'+e,[0,s*.108,.92]);
  bone(h+1,h,'Greave'+e,[.05,s*.112,.515]);
  bone(h+2,h+1,'Sabaton'+e,[0,s*.114,.102]);
  bone(a,1,'Rerebrace'+e,[0,s*.22,1.405]);
  bone(a+1,a,'Vambrace'+e,i?[.065,-.307,1.105]:[.08,.303,1.115]);
  bone(a+2,a+1,'Gauntlet'+e,i?[.32,-.34,1.265]:[.34,.162,1.20]);
 }
 bone(15,11,'Shield',joints[11].p.slice());
 bone(16,14,'Grip',joints[14].p.slice());
 return joints
}
// Advance phase by distance / 1.44. Left heel at 0, right heel at 0.5.
// A fallen standard bearer supports the end of his staff on the mud.
export function march(phase,guard=0,stumble=0,drop=0,seed=0,pace=1,bearer=false){
 const {cos,sin,PI,sqrt,max,min,hypot,floor}=Math;
 const spec=marchJoints(),O=spec.map(j=>j.p),B=[];
 const dot=(u,v)=>u[0]*v[0]+u[1]*v[1]+u[2]*v[2],sub=(u,v)=>[u[0]-v[0],u[1]-v[1],u[2]-v[2]],
  add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s],
  unit=u=>{const r=1/(hypot(...u)||1);return [r*u[0],r*u[1],r*u[2]]},
  mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x)),
  ease=(a,b,x)=>{let u=clamp((x-a)/(b-a));return u*u*(3-2*u)};
 function from(m,p){
  const [x,y,z]=p;
  return [m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]]
 }
 function pin(i,m,target){
  const d=sub(target,from(m,O[i]));
  m[3]+=d[0];m[7]+=d[1];m[11]+=d[2];B[i]=m;
  return m
 }
 function pose(i,target,slope,yaw=0,roll=0){
  let a=cos(slope),b=sin(slope),c=cos(yaw),d=sin(yaw),e=cos(roll),f=sin(roll);
  return pin(i,[c*a,-c*b*f-d*e,-c*b*e+d*f,0,d*a,-d*b*f+c*e,-d*b*e-c*f,0,b,a*f,a*e,0],target)
 }
 // Minimal rotation from the rest segment to the solved segment. A rigid
 // rotation also keeps fluting and poleyn rivets circular throughout the bend.
 function aim(i,a,b){
  let u=unit(sub(O[i+1],O[i])),v=unit(sub(b,a)),d=dot(u,v),r=1/(1+d);
  let x=u[1]*v[2]-u[2]*v[1],y=u[2]*v[0]-u[0]*v[2],z=u[0]*v[1]-u[1]*v[0];
  pin(i,[d+x*x*r,x*y*r-z,x*z*r+y,0,y*x*r+z,d+y*y*r,y*z*r-x,0,z*x*r-y,z*y*r+x,d+z*z*r,0],a)
 }
 function solve(i,goal,pole){
  const a=from(B[spec[i].parent],O[i]),delta=sub(goal,a),v=unit(delta);
  const l=hypot(...sub(O[i+1],O[i])),r=hypot(...sub(O[i+2],O[i+1]));
  const reach=min(l+r-.00005,max(Math.abs(l-r)+.00005,hypot(...delta)));
  const close=add(a,v,reach);
  const along=(l*l-r*r+reach*reach)/(2*reach),height=sqrt(max(0,l*l-along*along));
  const elbow=add(add(a,v,along),unit(add(pole,v,-dot(pole,v))),height);
  aim(i,a,elbow);aim(i+1,elbow,close);return close
 }
 const k=2*PI*phase,D=clamp(drop),S=clamp(stumble)*(1-D),G=clamp(guard)*(1-D),walk=clamp(pace)*(1-D);
 const tilt=.047*sin(seed*2.17),cycle=cos(k),sway=sin(k-.24),load=cos(2*k-.78);
 const heel=-.073,toe=.213;
 // Keep the contact point stationary relative to the ground, even when
 // rolling the sabaton from heel to toe. Swing lands with matched tangents.
 function step(left){
  let u=phase+(left?0:.5);u-=floor(u);
  let x=.369-1.44*u,pitch=0,rise=0;
  if(u<.105)pitch=.168*(1-ease(0,.105,u));
  if(u>.441&&u<.592)pitch=-.655*ease(.441,.592,u);
  if(u>=.592){
    const keys=[[.592,0,-.655,0,0,0,0],[.672,.091,-.602,.021,2.68,2.54,.36],
      [.807,.74,-.096,.061,5.73,4.44,-.106],[.936,1.387,.228,.016,1.97,-.38,-.386],[1,1.44,.168,0,0,0,0]];
    let n=1;while(u>keys[n][0])n++;
    const a=keys[n-1],b=keys[n],h=b[0]-a[0],v=(u-a[0])/h,w=1-v;
    const curve=j=>a[j]*w*w*(1+2*v)+b[j]*v*v*(1+2*w)+h*v*w*(a[j+3]*w-b[j+3]*v);
    x+=curve(1);pitch=curve(2);rise=curve(3)
  }
  pitch=pitch*walk+(left?0:-.66*D);
  const pivot=pitch>0?heel:toe;
  let dx=pivot*(1-cos(pitch))-.102*sin(pitch),z=.102*cos(pitch)-pivot*sin(pitch)+rise*walk;
  const rest=left?.067:-.089;
  x=mix(rest,x,walk)+D*((left?.393:-.478)-rest);
  const s=left?1:-1;
  return {p:[x+dx,s*(.116+.041*D),z],pitch}
 }
 const feet=[step(true),step(false)];
 const pelvis=pose(0,[-.015+.012*load*walk+.021*S-.053*D,
   .043*sway*walk+.009*G+.012*D,
   .909-(.018+.028*load)*walk-.111*S-.415*D],
   -.05-.055*S,-.122*cycle*walk,.029*sway*walk+.024*S);
 // Lower the hips at full extension rather than allowing a heel to skate.
 for(let j=0;j<2;j++){
  const i=j?6:3,hip=from(pelvis,O[i]),d=sub(hip,feet[j].p);
  const l=hypot(...sub(O[i+1],O[i]))+hypot(...sub(O[i+2],O[i+1]))-.0028;
  let limit=sqrt(max(0,l*l-d[0]*d[0]-d[1]*d[1]));
  let over=d[2]-limit;
  pelvis[11]-=.5*(over+sqrt(over*over+.000085))
 }
 for(let j=0;j<2;j++){
  let i=j?6:3,p=feet[j],s=j?-1:1;
  let shoe=solve(i,p.p,[1,.063*s,0]);
  pose(i+2,shoe,p.pitch)
 }
 const base=from(pelvis,O[1]);
 const pitch=-.134-.031*load*walk-.093*G-.479*S-.611*D+tilt;
 const yaw=.115*cycle*walk-.127*G+.037*sin(seed+k)*walk-.168*S+.115*D;
 const roll=-.038*sway*walk-.089*S+.13*D-.028*G;
 const chest=pose(1,base,pitch,yaw,roll);
 pose(2,from(chest,O[2]),-.099-.046*load*walk-.176*G-.56*S-1.083*D+tilt,
  .032*cycle*walk+.043*sin(seed+k)-.126*S,.024*sway*walk-.085*S+.191*D);
 const shoulder=from(chest,O[9]);
 let centre=add(shoulder,[.259+.156*G-.074*cycle*walk*(1-G)+.114*S+.14*D,
     .12-.259*G+.061*S+.025*D,
     -.317+.425*G+.029*load*walk-.115*S-.1*D]);
 const hand=solve(9,centre,[-.42,.48,-1]);
 const lift=.024+.47*G+.043*sin(k+.27)*walk-.43*S-.469*D;
 const across=.625-.56*G-.066*cycle*walk+.091*S;
 pose(11,hand,lift,across,roll-.051);
 B[15]=B[11].slice();
 const pair=from(chest,O[12]);
 let grip=add(pair,[.243+.131*cycle*walk+.063*G+.076*S+.136*D,-.121+.025*sway*walk-.07*S,
   -.226+.029*load*walk+.033*G-.08*S+(bearer?.074:-.056)*D]);
 const fist=solve(12,grip,[-.55,-.48,-1]);
 const reach=bearer?-.044-.049*cycle*walk-.121*S-.441*D:
  -.275-.145*cos(k-.38)*walk+.05*sin(seed)+.076*G-.484*S-.671*D;
 pose(14,fist,reach,.064*cycle*walk+.058*S,.078+.047*sway*walk+.19*S);
 B[16]=B[14].slice();
 return B
}
