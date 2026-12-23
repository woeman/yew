// Archer rest mesh and joint clips from the Agincourt quiver. Metres, +Z up.
import { lerp } from './math.js';
export function pointMesh(G){
 const {tube,quad}=G;
 tube([0,0,0],[.815,0,0],.011,.009,'#be955c',1,6);
 tube([.815,0,0],[.89,0,0],.021,.001,'#afb0ad',3,5);
 for(let k of [-1,1]){
  quad([.034,0,0],[.05,0,.035*k],[.163,0,.023*k],[.20,0,0],'#ded2b2',5);
  quad([.034,0,0],[.05,.035*k,0],[.163,.023*k,0],[.20,0,0],'#cfbd98',5)
 }
}
export function infantry(data){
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
