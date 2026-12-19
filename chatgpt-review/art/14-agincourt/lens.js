// Cinematic positions track the same live riders, banners and front ranks that take the hits.
function view(s,t,mode,tall){
 let eye,look,f,offset=0;
 const lead=startX-speed*t;
 const step=(i,side,dx,z,target,horizontal,angle)=>{
   const a=foot(s,troops[i],t);
   eye=[a.x-dx,a.y+side,z+ground(a.x,a.y)];
   look=[a.x+.05,a.y+horizontal,target];f=angle
 };
 if(mode==='entry'){
    step(1,-2.54,4.54,.83,1.32,.09,tall?1.55:2.83)
 }else if(mode==='mass'){
    const u=ease(-.24,2.13,t);
    eye=[12.2+4.2*u,-7.9+2.9*u,11.65-6.45*u];look=[39.2-2.3*u,1,1.22];f=2.87+.33*u
 }else if(mode==='spearhead'){
    let r=riderAt(s,horseList[0],t),p=ease(1.92,4.34,t);
    eye=[r.x-6.66+.47*p,10.94,.72+1.13*p+ground(r.x,r.y)];
    look=[r.x+.03,r.y+1.68,1.58+.49*p];f=3.04-.54*p
 }else if(mode==='bow'){
    let b=bowList[10],e=ease(4.05,5.65,t);
    eye=[b.x-.91-.33*e,b.y-1.34,1.63+.18*e];
    look=[b.x+.74,b.y-.03,1.43];f=3.19-.66*e;
 }else if(mode==='collision'){
    let r=riderAt(s,horseList[6],t),p=ease(5.3,7.44,t);
    eye=[r.x-7.38+1.36*p,r.y+2.54+1.16*p,.82+2.02*p];
    look=[r.x+.18,r.y-.88,1.46+.66*p];f=3.17-.61*p
 }else if(mode==='wall'){
    let q=ease(7.34,9.8,t);
    step(16,-2.14+1.94*q,3.6-.96*q,.76+.51*q,1.26,.27,3.19)
 }else if(mode==='volley'){
    const p=ease(9.8,11.5,t);
    eye=[-7.7+.67*p,-8.2+1.84*p,2.31+2.08*p];
    look=[4.4,4.7,.82];f=2.49-.64*p
 }else if(mode==='blue'){
    const p=ease(11.48,13.6,t);
    step(1,3.29-.58*p,4.34+.62*p,.92+1.61*p,1.24-.32*p,.01,3.37-.36*p)
 }else if(mode==='rain'){
    const p=ease(13.53,15.88,t);
    eye=[lead-3.31,12.1-1.3*p,6.24+3*p];look=[lead+.97,-.2,1.14];f=1.94+.35*p
 }else if(mode==='last'){
    const u=ease(15.92,17.96,t);
    eye=[-3.08,.04,1.47+.66*u];look=[lead,0,1.31];f=3.21-.18*u;
 }else if(mode==='red'){
    const u=ease(17.89,20.3,t);
    eye=[1.43,-2.53-.78*u,1.11+1.63*u];look=[5.78+.73*u,.38,1.28-.4*u];f=2.73-.62*u;
 }else if(mode==='end'){
    let u=ease(19.74,24.7,t);
    eye=[-7.5-5.51*u,-2.38,3.69+8.54*u];look=[8.55,.41,.48];f=2.05-.52*u
 }else if(mode==='ridge'){
    eye=[-12.08,-.04,19.7];look=[12.54,0,.96];f=tall?.91:1.72
 }else{
    // Widen early to keep both wings clear as they cross the field, then follow the foot.
    let a=ease(4.25,8.65,t),b=ease(8.33,11.84,t),k=ease(11.8,20.85,t);
    eye=tall?[-7.92-7.72*a+6.34*b-6.44*k,0,4.26+4.37*a-3.95*b+3.88*k]:[-5.58-3.64*a+3.7*b-4.55*k,0,2.85+3.2*a-3.2*b+3.12*k];
    look=tall?[10.7-6.3*k,0,-.32+.91*k]:[11.56-6*k,0,.38];f=tall?1.39-.60*a+.53*b-.23*k:2.61-1.07*a+1.12*b-.63*k;offset=tall?.054:.004
 }
 if(tall&&mode!=='watch'&&mode!=='ridge'&&mode!=='entry')f*=.61;
 return {eye,look,f,offset}
}
function cut(t){
 return t<1.92?'mass':t<4.13?'spearhead':t<5.53?'bow':t<7.37?'collision':t<9.8?'wall':t<11.57?'volley':t<13.68?'blue':t<15.91?'rain':t<17.91?'last':t<20.42?'red':'end'
}
function frame(M,s,t,w,h,mode='watch',reduced=false){
 let shots=mode==='film',v=view(s,t,shots?cut(t):mode,w<h);
 let {eye,look,f,offset}=v;
 const norm=a=>{let r=Math.hypot(...a);return a.map(x=>x/r)};
 const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
 const dir=norm(look.map((x,i)=>x-eye[i])),right=norm(cross(dir,[0,0,1])),up=cross(right,dir);
 if(mode==='watch'||mode==='ridge')f*=Math.min(1,w/h/(w<h?.461:1.50));
 const lens=[f*h/w,f,0,offset],uniforms={eye,right,up,dir,lens,screen:[w,h],clock:[reduced?0:t]};
 const draws=[],dark=[],poses=new Float32Array(256*96*4);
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
  let a=.025-.018*b.y,base=[b.x,b.y,z,a];
  M.joints(poses.subarray(1024*row,1024*(row+1)),bowTime(s,b,t));
  add(M.bows,base,[3,row++,b.scale,.944+.092*Math.cos(b.i*3)]);
  dark.push([[b.x,b.y,z+.021,a],[5,.91,.64,.8]])
 }
 for(const h of horseList){
  const r=riderAt(s,h,t),z=ground(r.x,r.y);
  if(Math.abs(r.y)>19.4||r.x>103||!visible([r.x,r.y,z+1.2],3.75))continue;
  const origin=[r.x,r.y,z,r.a];
  const bones=gallop(r.clock,r.pace,r.brake,r.seed);
  for(let i=0;i<bones.length;i++)poses.set(bones[i],row*1024+i*12);
  add(M.mounts[r.variant],origin,[2,row++,1,1]);
  if(!reduced)add(M.mud,origin,[7,r.clock,r.seed,r.pace]);
  dark.push([[r.x,r.y,z+.044,r.a],[5,2.36,.93,.92]]);
 }
 const current=[];
 for(const h of troops){
   const r=foot(s,h,t),z=ground(r.x,r.y);
   if(!visible([r.x,r.y,z+1.19],h.bearer?2.81:1.57))continue;
   const origin=[r.x,r.y,z,r.a];
   const bones=march(r.phase,r.guard,r.stumble,r.drop,h.seed,r.pace,h.bearer);
   current[h.i]={r,bones};
   for(let i=0;i<bones.length;i++)poses.set(bones[i],row*1024+i*12);
   add(M.men[h.bearer?1+h.lane:h.lane-2],origin,[2,row++,h.scale,.939+.064*Math.cos(h.seed)]);
   if(!reduced&&r.pace>.22)add(M.mud,origin,[7,r.phase,h.seed,r.pace]);
   const fade=1-ease(11,60,Math.hypot(eye[0]-r.x,eye[1]-r.y));
   dark.push([[r.x,r.y,z+.023,r.a],[5,.77,.55,.71*fade]]);
 }
 for(let shot of s.shots)for(let b of bowList){
  let a=bolt(s,shot,b,t,current);
  if(a&&visible(a,1.2)){
    add(M.arrow,a.slice(0,4),[4,a[4],a[5]?1.77:.91,0]);
    let u=t-shot.at-.018*(b.i%6);
    if(!reduced&&b.i<6&&shot.block&&u>0&&u<.31)add(M.splinters,a.slice(0,4),[8,u,b.i,0])
  }
 }
 add(M.land,zero,[1,0,0,0]);add(M.bord,zero,[1,0,0,0]);
 for(let [origin,style] of dark)add(M.square,origin,style,true);
 if(!reduced)add(M.drops,zero,[6,0,0,0],true);
 return {draws,poses,uniforms}
}
