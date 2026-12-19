// Build the portable French lancer from the same mesh and poses used on the field.
// Run with Node 20+ alongside forge.js and destrier.js. No external packages.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['forge.js','destrier.js'].map(name=>fs.readFileSync(path.join(__dirname,name),'utf8')).join('\n');
const {forge,destrier,gallop,yewLimb}=eval('(()=>{function ground(){return 0}\n'+source+'\nreturn {forge,destrier,gallop,yewLimb}})()');
const {sqrt,cos,sin,PI,hypot,abs,max,min}=Math;
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const yup=([x,y,z])=>[x,z,-y];
const mul=(m,v)=>[0,3,6].map(i=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]);
const times=(m,n)=>Array.from({length:9},(_,i)=>{
 const j=i%3,k=i-j;return m[k]*n[j]+m[k+1]*n[j+3]+m[k+2]*n[j+6]
});
const trans=m=>[m[0],m[3],m[6],m[1],m[4],m[7],m[2],m[5],m[8]];
const convert=[1,0,0,0,0,1,0,-1,0];
const rot=m=>[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]];
const loc=(m,p)=>mul(rot(m),p).map((x,i)=>x+m[4*i+3]);
function quat([a,b,c,d,e,f,g,h,i]){
 const s=a+e+i;
 let v;
 if(s>0)v=[h-f,c-g,d-b,1+s];
 else if(a>e&&a>i)v=[1+a-e-i,b+d,c+g,h-f];
 else if(e>i)v=[b+d,1+e-a-i,h+f,c-g];
 else v=[c+g,h+f,1+i-a-e,d-b];
 return v.map(x=>x/hypot(...v));
}
const joints=[];
function joint(index,parent,name,p){joints[index]={parent,name,p}}
joint(0,-1,'Barrel',[-.58,0,1.18]);
for(let j=0;j<4;j++){
 const fore=j>1,L=yewLimb(fore,j%2?.19:-.19);
 const labels=fore?['Shoulder','Forearm','Cannon','Hoof']:['Thigh','Gaskin','Cannon','Hoof'];
 for(let k=0;k<4;k++)joint(1+j*4+k,k?j*4+k:0,(fore?'Fore.':'Hind.')+labels[k]+(j%2?'.L':'.R'),L[k]);
}
joint(17,0,'Neck',[.58,0,1.37]);
joint(18,17,'Head',[1.11,0,1.94]);
for(let i=0;i<4;i++)joint(19+i,i?18+i:0,'Tail.'+i,[-.916-i*.182,0,1.42-i*.15]);
joint(23,0,'Rider',[-.057,0,1.616]);
joint(24,23,'Lance',[.307,-.353,1.966]);
for(let i=0;i<=8;i++)joint(25+i,24,'Pennon.'+i,[2.813-1.163*i/8,-.353,2.085-.497*i/8]);
for(let i=0;i<2;i++){
 const side=i?'.L':'.R';
 joint(34+i,18,'Bit'+side,[1.41,(2*i-1)*.139,1.588]);
 joint(46+i,23,'Rein'+side,[.429,.173,1.945]);
}
joint(36,23,'Bascinet',[.164,0,2.198]);
for(let i=0;i<4;i++)joint(37+i,0,'Caparison.'+(i>1?'Fore':'Hind')+(i%2?'.L':'.R'),[i>1?.59:-.65,(i%2?1:-1)*.36,1.28]);
for(let i=0;i<5;i++)joint(41+i,17,'Mane.'+i,[.74+i*.074,0,1.69+.091*i]);
const gltf={
 asset:{version:'2.0',generator:'YEW / The First Charge'},scene:0,
 scenes:[{name:'French lancer',nodes:[0,1]}],
 nodes:[{name:'Destrier',mesh:0,skin:0},...joints.map(({name,p,parent},k)=>{
   const n={name,translation:yup(parent<0?p:sub(p,joints[parent].p))};
   const children=joints.flatMap(({parent},i)=>parent===k?[1+i]:[]);
   if(children.length)n.children=children;
   return n
 })],
 materials:[['Wool, hide and hair',0,.78],['Steel and gilt',.54,.355]].map(([name,metallicFactor,roughnessFactor])=>({
   name,pbrMetallicRoughness:{metallicFactor,roughnessFactor},doubleSided:true
 })),
 animations:[],accessors:[],bufferViews:[],meshes:[{name:'Blue and gold',primitives:[]}]
};
let byteLength=0;
const blocks=[];
function accessor(array,type,normalized=false,range=false,target){
 const n={SCALAR:1,VEC3:3,VEC4:4,MAT4:16}[type],count=array.length/n;
 const componentType={Float32Array:5126,Uint16Array:5123,Uint8Array:5121}[array.constructor.name];
 assert(Number.isInteger(count)&&count>0&&array.every(Number.isFinite));
 const view={buffer:0,byteOffset:byteLength,byteLength:array.byteLength};
 if(target)view.target=target;
 const info={bufferView:gltf.bufferViews.push(view)-1,type,componentType,count};
 if(normalized)info.normalized=true;
 if(range){
   info.min=Array(n).fill(Infinity);info.max=Array(n).fill(-Infinity);
   array.forEach((x,i)=>{let j=i%n;info.min[j]=min(info.min[j],x);info.max[j]=max(info.max[j],x)});
 }
 const d=Buffer.from(array.buffer),pad=(-d.length)&3;
 blocks.push(d,Buffer.alloc(pad));byteLength+=d.length+pad;
 return gltf.accessors.push(info)-1
}
const binds=joints.flatMap(({p})=>[1,0,0,0,0,1,0,0,0,0,1,0,...yup(p).map(x=>-x),1]);
gltf.skins=[{name:'Horse and rider',joints:joints.map((_,i)=>i+1),skeleton:1,inverseBindMatrices:accessor(new Float32Array(binds),'MAT4')}];
const G=forge();destrier(G,0);const data=G.finish();
const linear=x=>Math.round(65535*(x<.04045?x/12.92:((x+.055)/1.055)**2.4));
// Each original rein uses a rotation plus a rank-one adjustment along its axis.
// Two rigid controls blended along that axis reproduce the adjustment, avoiding
// non-TRS animation or scaling the bridle when the head turns.
function fraction(j,p){
 const base=joints[j].p,u=sub(joints[j+12].p,base);
 return dot(sub(p,base),u)/dot(u,u)
}
const margins=[-.25,1.25];
let vertices=0;
for(let material=0;material<2;material++){
 const P=[],N=[],C=[],J=[],W=[],idx=[],seen=new Map();
 for(let i=0;i<data.length;i+=14){
   if(+[2,3,10].includes(data[i+9])!==material)continue;
   const k=Math.floor(data[i+10]),key=data.subarray(i,i+11).join(',');
   if(seen.has(key)){idx.push(seen.get(key));continue}
   const p=Array.from(data.subarray(i,i+3));
   const rein=k===34||k===35;
   let u=rein?(fraction(k,p)-margins[0])/(margins[1]-margins[0]):0;
   assert(u>=0&&u<=1);
   u=Math.round(u*65535);
   idx.push(seen.size);seen.set(key,seen.size);
   P.push(...yup(p));N.push(...yup(data.subarray(i+3,i+6)));
   C.push(linear(data[i+6]),linear(data[i+7]),linear(data[i+8]),65535);
   J.push(k,rein?k+12:0,0,0);W.push(65535-u,u,0,0)
 }
 assert(seen.size<65535&&idx.length%3===0);vertices+=seen.size;
 const attr=(a,type='VEC3',norm=false,range=false)=>accessor(a,type,norm,range,34962);
 gltf.meshes[0].primitives.push({material,indices:accessor(new Uint16Array(idx),'SCALAR',false,false,34963),attributes:{
  POSITION:attr(new Float32Array(P),'VEC3',false,true),NORMAL:attr(new Float32Array(N)),
  COLOR_0:attr(new Uint16Array(C),'VEC4',true),JOINTS_0:attr(new Uint8Array(J),'VEC4'),WEIGHTS_0:attr(new Uint16Array(W),'VEC4',true)
 }})
}
function sample(t,pace,brake){
 const b=gallop(t,pace,brake,0),world=b.map((m,i)=>({R:rot(m),o:loc(m,joints[i].p)}));
 for(let j of [34,35]){
   const m=b[j],p=joints[j].p,q=joints[j+12].p,u=sub(q,p),v=mul(rot(m),u);
   const angle=Math.atan2(v[2],v[0])-Math.atan2(u[2],u[0]),c=cos(angle),s=sin(angle);
   const R=[c,0,-s,0,1,0,s,0,c],e=sub(v,mul(R,u));
   for(let l=0;l<2;l++){
     const i=j+l*12;
     world[i]={R,o:loc(m,p).map((x,k)=>x+e[k]*margins[l]+l*mul(R,u)[k])}
   }
 }
 return world.map(({R,o},i)=>{
   const parent=world[joints[i].parent];
   if(parent){
     const inv=trans(parent.R);
     R=times(inv,R);o=mul(inv,sub(o,parent.o))
   }
   return {translation:yup(o),rotation:quat(times(times(convert,R),trans(convert)))}
 })
}
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)};
const frames=120,duration=4/1.85;
const input=accessor(Float32Array.from({length:frames+1},(_,i)=>i*duration/frames),'SCALAR',false,true);
for(const name of ['Gallop','Rear']){
 const clip={name,samplers:[],channels:[]};
 const tracks=joints.map(()=>({translation:[],rotation:[]}));
 for(let i=0;i<=frames;i++){
   const u=i/frames,theta=2*PI*u;
   let t=u*duration,period=duration,pace=1,brake=0;
   if(name==='Rear'){
     period=duration*.5;
     t=period*(u+.84*sin(theta)/(2*PI));
     pace=1-smooth((u-.045)/.242)*smooth((.952-u)/.211);
     brake=smooth((u-.074)/.222)*smooth((.85-u)/.262)*(.961+.039*cos(theta*2))
   }
   // Blend equivalent phases to close the seam of the aperiodic cloth motion.
   const a=sample(t,pace,brake),b=sample(t-period,pace,brake),w=smooth(u);
   tracks.forEach((track,j)=>{
     for(const path of ['translation','rotation']){
       const p=a[j][path],q=b[j][path],values=track[path],r=path==='rotation';
       const sign=r&&dot(p,q)<0?-1:1;
       const v=p.map((x,k)=>x*(1-w)+sign*w*q[k]);
       if(r){
         const n=hypot(...v)*(i&&dot(values.slice(-4),v)<0?-1:1);
         values.push(...v.map(x=>x/n))
       }else values.push(...v)
     }
   })
 }
 tracks.forEach((track,j)=>{
   for(const path of ['translation','rotation']){
     const v=track[path],n=path==='rotation'?4:3;
     assert(hypot(...sub(v.slice(0,n),v.slice(-n)))<1e-6,'Loop closure '+j+' '+path);
     const output=accessor(new Float32Array(v),'VEC'+n);
     const sampler=clip.samplers.push({input,output,interpolation:'LINEAR'})-1;
     clip.channels.push({sampler,target:{node:j+1,path}})
   }
 });
 gltf.animations.push(clip)
}
gltf.buffers=[{byteLength}];
const json=Buffer.from(JSON.stringify(gltf)),n=json.length+((-json.length)&3);
const header=(...v)=>Buffer.from(Uint32Array.from(v).buffer);
const glb=Buffer.concat([header(0x46546c67,2,28+n+byteLength,n,0x4e4f534a),json,Buffer.alloc(n-json.length,32),header(byteLength,0x004e4942),...blocks]);
fs.writeFileSync(path.join(__dirname,'Yew-Destrier.glb'),glb);
console.log({vertices,triangles:data.length/42,duration,bytes:glb.length,clips:gltf.animations.map(x=>x.name)});
