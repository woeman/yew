// Z up. The first 14 metres either side of the lane are kept clear for the formation.
function ground(x,y){
 let margin=ease(12,30,Math.abs(y)),rise=Math.exp(-((x-42)**2/540+(y-31)**2/193));
 return (.034*Math.sin(y*1.2+x*.5)+.049*Math.sin(x*.39-y*.55)+.087*Math.cos(y*.49+x*.13))*(.29+.71*ease(0,20,Math.abs(x)))+
   margin*(rise*2.61+.74*Math.cos(.18*x)+.48*Math.sin(.37*y)+.16*Math.cos(x*.39-y*.5))+.6*ease(60,105,x)
}
function earth(G){
 const {tri,quad,tube,random:r,mix}=G;
 let prev;
 for(let j=-58;j<=58;j++){
  let v=[];
  for(let i=-48;i<=143;i++){
   let x=i+Math.max(0,i-108)*2,y=j;
   v.push([x,y,ground(x,y)]);
   if(prev&&v.length>1)quad(prev.at(v.length-2),prev.at(v.length-1),v.at(-1),v.at(-2),'#514132',19)
  }prev=v
 }
 for(let n=0;n<4350;n++){
  let x=r()*119-15,y=(r()-.5)*42;
  if(x>0&&Math.abs(y)<12&&r()<.47)continue;
  let h=.035+r()**2*(Math.abs(y)>12?.55:.18),c=mix(r()<.5?'#a48958':'#6b693f',.52+r()*.58);
  for(let k=0;k<5;k++){
   let u=x+r()*.21,w=y+r()*.21,z=ground(u,w)-.009;
   tri([u,w,z],[u+.012,w+.023,z],[u+h*(.45-r()*.8),w+h*(r()-.4),z+h*(.3+.76*r())],c,12)
  }
 }
 for(let i=0;i<2300;i++){
  let x=r()**2*75-8,y=r()*32-16,z=ground(x,y),k=.015+r()**3*.069;
  let col=mix('#382a1e',.71+.62*r()),p=[x,y,z+k*.65];
  let a=[x-k,y-k,z-.045],b=[x+k,y-.4*k,z-.045],c=[x,y+1.3*k,z-.04];
  tri(a,b,p,col,9);tri(b,c,p,col,9);tri(c,a,p,col,9)
 }
 let link;
 for(let j=-21;j<=21;j++){
  let x=r()*.5-.25,y=j*.687,z=ground(x,y),a=[x,y,z-.13],end=[x+.76+r()*.2,y+.1*(r()-.5),z+.78+r()*.35];
  let tip=end.map((v,i)=>lerp(a[i],v,1.24));
  tube(a,end,.076,.057,mix('#553b26',.75+r()*.5),1,8);
  tube(end,tip,.057,.003,mix('#ba9561',.78+r()*.4),1,8);
  for(let m=0;m<3;m++){
    let p=a.map((v,i)=>lerp(v,end[i],.29+m*.023));
    tube(p,p.map((v,i)=>lerp(v,end[i],.026)),.079,.079,'#8f7651',4,8,false)
  }
  let spool=a.map((v,i)=>lerp(v,end[i],.305));
  if(link)tube(spool,link,.044,.03,'#362519',1,6);link=spool
 }
}
function pointMesh(G){
 const {tube,quad}=G;
 tube([0,0,0],[.815,0,0],.011,.009,'#be955c',1,6);
 tube([.815,0,0],[.89,0,0],.021,.001,'#afb0ad',3,5);
 for(let k of [-1,1]){
  quad([.034,0,0],[.05,0,.035*k],[.163,0,.023*k],[.20,0,0],'#ded2b2',5);
  quad([.034,0,0],[.05,.035*k,0],[.163,.023*k,0],[.20,0,0],'#cfbd98',5)
 }
}
function rain(G){
 let r=G.random;
 for(let n=0;n<2550;n++){
   const x=r(),y=r(),d=.7+17*r()**2;
   G.motion(0,[x,y,d]);G.tri([0,0,0],[.0009,0,0],[-.007,.023+r()*.014,0],'#c5ced1',0)
 }
}
function clods(G){
 let r=G.random;
 for(let [index,start] of [0,.5].entries()){
  for(let j=0;j<24;j++){
    let v=r()*1.15+.21,s=.007+r()*.024;
    G.motion(index,[start,r(),v]);
    G.tri([0,-s,0],[s*.9,s,.49*s],[-s*.36,.31*s,s*2],r()<.31?'#b8aba0':'#433828',9)
  }
 }
}
function infantry(data){
 let [n,m,b,f]=new Uint32Array(data,0,4),dv=new DataView(data),v=new Float32Array(n*14);
 for(let i=0;i<n;i++){
  let p=16+16*i;
  for(let j=0;j<3;j++){
   v[14*i+j]=dv.getInt16(p+j*2,true)/1e4;
   v[14*i+3+j]=dv.getInt8(p+6+j)/127;
   v[14*i+6+j]=dv.getUint8(p+9+j)/255
  }
  v[14*i+9]=dv.getUint8(p+12);v[14*i+10]=dv.getUint8(p+13);
  v[14*i+11]=dv.getUint8(p+14);v[14*i+12]=dv.getUint8(p+15)/255
 }
 const ind=new Uint32Array(data,16+n*16,m),poses=new Float32Array(data,16+n*16+4*m);
 if(poses.length!==f*b*16||b!==85)throw Error('Incorrect archer clip');
 function joints(q,t){
  let a=Math.min(f-1,t*30),l=Math.floor(a),u=a-l,o=l*b*16,p=Math.min(l+1,f-1)*b*16;
  for(let i=0;i<b;i++){
   for(let j=0;j<12;j++){
     let k=i*16+(j%4)*4+(j>>2);
     q[i*12+j]=lerp(poses[o+k],poses[p+k],u)
   }
  }
 }
 return {v,ind,joints}
}
function splinters(G){
 for(let j=0;j<17;j++){
   let v=G.random(),u=G.random(),z=G.random();
   G.motion(0,[-.34-1.97*u,3.4*(v-.5),2.36*z-.77]);
   G.tri([0,0,0],[.026*u,.044*v,.029*z],[0,.008,-.008],j%3?'#c09862':'#f4d493',j%3?1:10)
 }
}
function models(data){
 const meshes=[],archer=infantry(data);
 function add(v,ind){
  if(!ind){ind=new Uint32Array(v.length/14);for(let i=0;i<ind.length;i++)ind[i]=i}
  meshes.push({v,ind});return meshes.length-1
 }
 function build(fn,...args){
  let g=forge();fn(g,...args);return add(g.finish().slice())
 }
 const rectangle=g=>g.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],'#ffffff');
 const square=build(rectangle),land=build(earth),bord=build(g=>{copse(g);host(g)}),bows=add(archer.v,archer.ind),
 men=[0,1,2,3,4,5].map(i=>build(g=>{let v=Math.min(i,3);harness(g,v);visor(g,v);shield(g,i%3);if(v===3)banner(g,i%3)})),arrow=build(pointMesh),drops=build(rain),mud=build(clods);
 const mounts=[0,1,2].map(i=>build(destrier,i));
 return {mounts,splinters:build(splinters),meshes,land,bord,square,bows,men,arrow,drops,mud,joints:archer.joints}
}
