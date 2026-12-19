// Metres, +Z up. A shoulder view and a ridge view are available during play.
// The entry and filmed cuts share the same cast and pose evaluation.
function view(s,t,mode,tall){
 let eye,look,f,offset=0;
 const lead=startX-speed*t;
 const step=(i,side,dx,z,target,horizontal,angle)=>{
   const a=foot(s,troops[i],t);
   eye=[a.x-dx,a.y+side,z+ground(a.x,a.y)];
   look=[a.x+.05,a.y+horizontal,target];f=angle
 };
 if(mode==='entry'){
    step(1,-1.41,3.78,.86,1.42,.27,tall?1.30:2.90)
 }else if(mode==='open'){
    const u=ease(0,2.7,t);
    step(1,-3.1+u*1.62,5.45-1.64*u,.48+.51*u,1.15+.13*u,.58*(1-u),2.91+.29*u)
 }else if(mode==='wall'){
    step(1,-1.94+.67*(t-3.04),2.73,.99+.144*(t-3.04),1.30,.14,3.55)
 }else if(mode==='bow'){
    let b=bowList[8],e=ease(4.65,6.6,t);
    eye=[b.x-.928-.5*e,b.y-.871,1.64+.152*e];
    look=[b.x+.88,b.y+.31,1.49];f=2.70-.43*e;
 }else if(mode==='stumble'){
    step(10,1.82+.57*(t-6.55),4.03,1.02+.55*(t-6.52),1.23-.24*ease(6.8,7.76,t),0,3.19)
 }else if(mode==='wings'){
    const u=ease(8.37,11.57,t);
    eye=[lead-3.77,10.28-u*1.31,1.32+u*1.58];look=[lead+.59,4.41,1.25-u*.23];f=3.22
 }else if(mode==='line'){
    eye=[-3.98,-5.77,1.82+.135*(t-11.12)];look=[lead,-4.2,1.116];f=3.46
 }else if(mode==='last'){
    const u=ease(13.03,15.59,t);
    eye=[.49,-6.94-.43*u,1.22+1.89*u];look=[5.04+1.18*u,-4.46,1.20];f=2.81-.63*u
 }else if(mode==='long'){
    eye=[-6.32,-1.72,3.19+.65*(t-15)];look=[8,-1,.31];f=2.17
 }else if(mode==='ridge'){
    eye=[-8.9,-.04,13.77];look=[6.5,0,.96];f=tall?1.00:1.74
 }else{
    eye=tall?[-6.88,0,3.82]:[-4.89,0,2.79];
    look=tall?[8.21,0,-.31]:[10.96,0,.42];f=tall?1.33:2.66;offset=tall?.052:.002
 }
 // Keep both outside files inside the touch viewport as they approach the stakes.
 if(mode==='watch'||mode==='ridge'){
   let k=ease(3.85,15.14,t);
   if(tall&&mode==='watch'){
     eye[0]-=7.5*k;eye[2]+=3.32*k;
     look[0]-=4*k;look[2]+=.6*k;f-=.23*k
   }else if(!tall&&mode==='watch'){
     eye[0]-=4.02*k;eye[2]+=2.29*k;look[0]-=6*k;f-=.53*k
   }
 }
 return {eye,look,f,offset}
}
function cut(t){
 return t<2.64?'open':t<4.64?'wall':t<6.52?'bow':t<8.47?'stumble':t<11.38?'wings':t<13.10?'line':t<15.45?'last':'long'
}
function frame(M,s,t,w,h,mode='watch',reduced=false){
 let shots=mode==='film',v=view(s,t,shots?cut(t):mode,w<h);
 let {eye,look,f,offset}=v;
 const norm=a=>{let r=Math.hypot(...a);return a.map(x=>x/r)};
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const dir=norm(look.map((x,i)=>x-eye[i])),right=norm(cross(dir,[0,0,1])),up=cross(right,dir);
 if(mode==='watch'||mode==='ridge')f*=Math.min(1,w/h/(w<h?.461:1.50));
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
 const current=[];
 for(const h of troops){
   const r=foot(s,h,t),z=ground(r.x,r.y);
   if(!visible([r.x,r.y,z+1.19],h.bearer?2.81:1.57))continue;
   const origin=[r.x,r.y,z,r.a];
   const bones=march(r.phase,r.guard,r.stumble,r.drop,h.seed,r.pace,h.bearer);
   current[h.i]={r,bones};
   for(let i=0;i<bones.length;i++)poses.set(bones[i],row*1024+i*12);
   add(M.men[h.bearer?3+h.lane:h.lane],origin,[2,row++,h.scale,.939+.064*Math.cos(h.seed)]);
   if(!reduced&&r.pace>.22)add(M.mud,origin,[7,r.phase,h.seed,r.pace]);
   const fade=1-ease(11,60,Math.hypot(eye[0]-r.x,eye[1]-r.y));
   dark.push([[r.x,r.y,z+.023,r.a],[5,.77,.55,.71*fade]]);
 }
 for(let shot of s.shots)for(let b of bowList){
  let a=bolt(s,shot,b,t,current);
  if(a&&visible(a,1.2)){
    add(M.arrow,a.slice(0,4),[4,a[4],a[5]?1.43:.86,0]);
    let u=t-shot.at-.018*(b.i%6);
    if(!reduced&&b.i<6&&shot.block&&u>0&&u<.31)add(M.splinters,a.slice(0,4),[8,u,b.i,0])
  }
 }
 add(M.land,zero,[1,0,0,0]);add(M.bord,zero,[1,0,0,0]);
 for(let [origin,style] of dark)add(M.square,origin,style,true);
 if(!reduced)add(M.drops,zero,[6,0,0,0],true);
 return {draws,poses,uniforms}
}
