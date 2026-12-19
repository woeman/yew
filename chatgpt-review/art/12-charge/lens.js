// The film uses the same action clock, opening with the spearhead.
function view(s,t,mode,tall){
 const {sin,cos}=Math;
 const wide=tall?.62:1;
 let eye,look,f,offset=0;
 if(mode==='ride'){
   let h=horseList[3],r=riderAt(s,h,t);
   eye=[r.x-5.7+t*.58,r.y-2.10-.21*t,1.22+.23*t];
   look=[r.x+.18,r.y+.14,1.52+ground(r.x,r.y)];f=2.74
 }else if(mode==='archer'){
   let b=bowList[8],p=ease(2,3.82,t);
   eye=[b.x-.52+1.74*p,b.y-2.21-.42*p,1.37+.12*p];
   look=[b.x+.28,b.y,1.33+.066*p]; f=3.61-.7*p
 }else if(mode==='impact'){
   let r=riderAt(s,horseList[3],t);
   eye=[r.x-6.75,r.y-1.22+.7*(t-4.2),.62+.46*(t-3.8)];
   look=[r.x,r.y,1.34];f=3.13-.69*ease(3.7,5.1,t)
 }else if(mode==='cross'){
   let r=riderAt(s,horseList[4],t);
   eye=[r.x-2.76, -6.67+.75*(t-6.6),.83];
   look=[r.x, r.y,1.58];f=3.39
 }else if(mode==='stakes'){
   let r=riderAt(s,horseList[15],t);
   eye=[-.76,8.39,1.28+.33*(t-9.27)];
   look=[r.x,r.y,1.92];f=3.81-2.18*ease(9.5,10.7,t)
 }else if(mode==='line'){
   eye=[-4.39,-1.655,1.69+.23*(t-5.45)];
   look=[3.11,.73,1.66];f=2.84
 }else if(mode==='ridge'){
   let d=Math.min(67,Math.max(5,92-9*t));
   eye=[-10,-7.9,10.25];look=[d*.27,0,0];f=1.98;
 }else if(mode==='wing'){
   let r=riderAt(s,horseList[12],t);
   eye=[r.x-9.18,r.y-2.95,1.33+.61*(t-7.3)];look=[r.x,.13,1.47];f=3.88
 }else if(mode==='end'){
   eye=[-4.96-(t-12)*1.17,-1.28,1.87+.94*(t-12)];look=[10,.1,.48];f=2.59;
 }else{
   eye=[-4.8,-.026,2.54];look=[9.8,0,.44];f=2.73;
   if(tall){eye=[-6.7,0,3.15];look=[8,0,.24];f=2.13;offset=.045}
 }
 return {eye,look,f:f*wide,offset}
}
function cut(t){return t<2.16?'ride':t<3.71?'archer':t<5.56?'impact':t<6.82?'line':t<7.79?'cross':t<9.46?'wing':t<12.15?'stakes':'end'}
function frame(M,s,t,w,h,mode='watch',reduced=false){
 let shots=mode==='film',v=view(s,t,shots?cut(t):mode,w<h);
 let {eye,look,f,offset}=v;
 const norm=a=>{let r=Math.hypot(...a);return a.map(x=>x/r)};
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const dir=norm(look.map((x,i)=>x-eye[i])),right=norm(cross(dir,[0,0,1])),up=cross(right,dir);
 const lens=[f*h/w,f,0,offset],uniforms={eye,right,up,dir,lens,screen:[w,h],clock:[reduced?0:t]};
 const draws=[],dark=[],poses=new Float32Array(256*64*4);
 const add=(id,origin,style,alpha=false)=>draws.push({id,origin,style,alpha});
 const zero=[0,0,0,0];
 function visible(p,r){
   const d=p.map((x,i)=>x-eye[i]),dot=m=>d[0]*m[0]+d[1]*m[1]+d[2]*m[2];
   const z=dot(dir);
   return z>-r&&z<130&&Math.abs(dot(right))*lens[0]<z+r*(lens[0]+1)&&Math.abs(dot(up))*f<z+r*(1+f)+.1*Math.abs(z)
 }
 add(M.square,zero,zero);
 // Opaque fragments closest to the viewer first.
 let row=0;
 for(const b of bowList){
  const z=ground(b.x,b.y);
  if(!visible([b.x,b.y,z+1.22],1.63))continue;
  let a=.024-.005*b.y,base=[b.x,b.y,z,a];
  M.joints(poses.subarray(1024*row,1024*(row+1)),bowTime(s,b,t));
  add(M.bows,base,[3,row++,b.scale,.944+.092*Math.cos(b.i*3)]);
  dark.push([[b.x,b.y,z+.021,a],[5,.91,.64,.8]])
 }
 for(const h of horseList){
  const r=riderAt(s,h,t),z=ground(r.x,r.y);
  if(!visible([r.x,r.y,z+1.2],3.75))continue;
  const origin=[r.x,r.y,z,r.a];
  const bones=gallop(r.clock,r.pace,r.brake,r.seed);
  for(let i=0;i<bones.length;i++)poses.set(bones[i],row*1024+i*12);
  add(M.mounts[r.variant],origin,[2,row++,1,1]);
  if(!reduced)add(M.mud,origin,[7,r.clock,r.seed,r.pace]);
  dark.push([[r.x,r.y,z+.044,r.a],[5,2.36,.93,.92]]);
 }
 for(let shot of s.shots)for(let b of bowList){
   let a=bolt(shot,b,t);
   if(a&&visible(a,1.2))add(M.arrow,a.slice(0,4),[4,a[4],a[5]?1.88:1,0])
 }
 add(M.land,zero,[1,0,0,0]);add(M.bord,zero,[1,0,0,0]);
 for(let [origin,style] of dark)add(M.square,origin,style,true);
 if(!reduced)add(M.drops,zero,[6,0,0,0],true);
 return {draws,poses,uniforms}
}
