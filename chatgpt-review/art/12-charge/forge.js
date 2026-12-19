// All dimensions in metres. +Z is up. Positions carry a material and a local motion reference.
function forge(){
 let buffer=new Float32Array(14*24000),n=0,mode=0,pivot=[0,0,0],gain=1,seed=25101415;
 const {sin,cos,PI,sqrt,hypot,max,min,floor}=Math,tau=2*PI;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const rgb=new Map(),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
 unit=a=>{let k=1/(hypot(...a)||1);return a.map(x=>x*k)};
 function color(s){
  if(rgb.has(s))return rgb.get(s);
  let k=parseInt(s.replace('#',''),16),q=[k>>16,(k>>8)&255,k&255].map(x=>x/255);
  rgb.set(s,q);return q
 }
 function mix(s,f){return '#'+color(s).map(x=>max(0,min(255,Math.round(x*f*255))).toString(16).padStart(2,'0')).join('')}
 function pt(p,N,C,m){
  if(n+14>buffer.length){let copy=new Float32Array(n+14*120000);copy.set(buffer);buffer=copy}
  buffer[n++]=p[0];buffer[n++]=p[1];buffer[n++]=p[2];buffer[n++]=N[0];buffer[n++]=N[1];buffer[n++]=N[2];
  buffer[n++]=C[0];buffer[n++]=C[1];buffer[n++]=C[2];buffer[n++]=m;
  buffer[n++]=mode+gain/100;buffer[n++]=pivot[0];buffer[n++]=pivot[1];buffer[n++]=pivot[2]
 }
 function tri(a,b,c,s,m=0){
  let f=cross(sub(b,a),sub(c,a)),d=hypot(...f);if(d<1e-13)return;
  let N=f.map(x=>x/d),C=color(s);pt(a,N,C,m);pt(b,N,C,m);pt(c,N,C,m)
 }
 function quad(a,b,c,d,s,m=0){tri(a,b,c,s,m);tri(c,d,a,s,m)}
 function box(o,D,s,m=0,yaw=0){
  const pts=[],[x,y,z]=o,[a,b,h]=D.map(x=>x*.5),co=cos(yaw),si=sin(yaw);
  for(let H of [-h,h])for(let [i,j] of [[-a,-b],[a,-b],[a,b],[-a,b]])pts.push([x+co*i-si*j,y+si*i+co*j,z+H]);
  for(let i=0;i<4;i++){let j=(i+1)%4;quad(pts[i],pts[j],pts[j+4],pts[i+4],s,m)}
  quad(pts[0],pts[3],pts[2],pts[1],s,m);quad(pts[4],pts[5],pts[6],pts[7],s,m)
 }
 function tube(a,b,r,R,s,m=0,K=8,caps=true){
  const d=unit(sub(b,a)),u=unit(cross(d,Math.abs(d[2])>.92?[0,1,0]:[0,0,1])),v=cross(d,u);
  let A,B;
  for(let k=0;k<=K;k++){
   let t=k*tau/K,f=cos(t),g=sin(t),vec=u.map((x,i)=>x*f+v[i]*g),p=a.map((x,i)=>x+r*vec[i]),q=b.map((x,i)=>x+R*vec[i]);
   if(k){if(r)tri(A,p,q,s,m);if(R)tri(q,B,A,s,m);if(caps&&r)tri(a,p,A,s,m);if(caps&&R)tri(b,B,q,s,m)}
   A=p;B=q
  }
 }
 function ball(o,D,s,m=0,K=10,J=6,yaw=0){
  const [x,y,z]=o,[a,b,h]=D,co=cos(yaw),si=sin(yaw),C=color(s),rot=(q,r)=>[co*q-si*r,si*q+co*r];
  let prev;
  for(let j=0;j<=J;j++){
   let row=[],p=PI*(j/J-.5),f=cos(p),g=sin(p);
   for(let k=0;k<K;k++){
    const t=tau*k/K,q=f*cos(t),r=f*sin(t),[X,Y]=rot(q*a,r*b);
    row.push([[x+X,y+Y,z+g*h],unit([...rot(q/a,r/b),g/h])])
   }
   if(j)for(let i=0;i<K;i++){
    let k=(i+1)%K;const put=q=>pt(q[0],q[1],C,m);
    if(j>1){put(prev[i]);put(prev[k]);put(row[k])}
    if(j<J){put(row[k]);put(row[i]);put(prev[i])}
   }
   prev=row
  }
 }
 const motion=(k,p=[0,0,0],s=1)=>{mode=k;pivot=p;gain=s};
 const finish=()=>buffer.subarray(0,n);
 return {tri,quad,box,tube,ball,mix,random,motion,finish,ground};
}
