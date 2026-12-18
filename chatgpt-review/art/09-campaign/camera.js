function pavilionCamera(w,h,t,move=1,wideOffset=true,trail=-1,shot=false){
 const wide=w>=h||h<470,ratio=w/h;
 const {sin,cos,min,max,PI}=Math;
 const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
 const lerp=(a,b,k)=>a+(b-a)*k;
 let x=.015,y=-.05,z=.04,d=3.11,a=0,pitch=wide?1.025:.965;
 let fy=wide?min(2.318,ratio*2.03):min(1.935,ratio*4.23),tx=wide&&wideOffset?.32:.5,ty=wide?.492:.471;
 if(shot){
  // A low establishing view, a miniature study, then a moving crane shot.
  if(t<5.5){
   const k=ease(t/6.3);x=lerp(-.17,.025,k);y=.432;z=.248;
   a=lerp(-.296,.156,k);d=lerp(wide?3.33:3.16,wide?2.72:2.856,k);
   pitch=lerp(.211,.33,k);fy=wide?2.58:1.52;tx=.5;ty=.498
  }else if(t<10.5){
   const k=ease((t-5.5)/5);x=lerp(-.335,.228,k);y=lerp(.494,.025,k);z=.079;
   a=lerp(.238,-.36,k);d=lerp(wide?1.08:1.48,wide?.859:1.15,k);pitch=lerp(.493,.344,k);fy=wide?2.23:1.68;tx=.5;ty=.508
  }else move=ease((t-10.5)/4.74)
 }
 if(move<1){
  const b=ease(move);
  a=-.252*(1-b);pitch=lerp(.263,pitch,b);z=lerp(.191,z,b);x=lerp(-.134,x,b);y=lerp(.343,y,b);
  d=lerp(wide?2.551:2.719,d,b);fy=lerp(wide?2.46:1.43,fy,b);tx=lerp(.5,tx,b)
 }
 const dir=[sin(a)*cos(pitch),cos(a)*cos(pitch),-sin(pitch)],right=[cos(a),-sin(a),0];
 const up=[sin(a)*sin(pitch),cos(a)*sin(pitch),cos(pitch)],eye=[x,y,z].map((q,i)=>q-dir[i]*d);
 return {eye,dir,right,up,lens:[fy/ratio,fy,2*tx-1,1-2*ty],screen:[w,h],clock:[t],march:[trail]}
}
function projectedPlaces(camera){
 const {eye,dir,right,up,lens,screen}=camera;
 const anchors={calais:[.145,.56,.057],agincourt:[.31,-.047,.04],crecy:[-.212,-.24,.048],march:[.269,-.561,.056],harfleur:[-.359,-.787,.061]};
 const points={};
 for(const [name,p] of Object.entries(anchors)){
  const v=p.map((s,i)=>s-eye[i]);
  const dot=q=>v[0]*q[0]+v[1]*q[1]+v[2]*q[2];
  points[name]=[screen[0]*.5*(1+lens[2]+dot(right)*lens[0]/dot(dir)),screen[1]*.5*(1-lens[3]-dot(up)*lens[1]/dot(dir))]
 }
 return points
}
