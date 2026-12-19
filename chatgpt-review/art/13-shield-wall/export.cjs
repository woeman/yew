// Yew · foot harness. Rebuild in place with Node 20+ and no third-party modules.
// The game uses Z up. Convert points and rotations into the Y-up glTF basis.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['forge','harness','visor','shield','march'].map(file=>fs.readFileSync(path.join(__dirname,file+'.js'),'utf8')).join('\n');
const {forge,harness,visor,shield,march,marchJoints}=eval('(()=>{function ground(){return 0}\n'+source+'\nreturn {forge,harness,visor,shield,march,marchJoints}})()');
const {hypot,abs,max,min,PI,cos,sin}=Math;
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
const joints=marchJoints();
assert(joints.length===17 && joints[0].parent===-1);
for(const [index,j] of joints.entries()){
 assert(j.name&&j.p.length===3&&j.p.every(Number.isFinite));
 if(index)assert(j.parent>=0 && j.parent<index);
}
const gltf={
 asset:{version:'2.0',generator:'YEW / Men at Arms'},scene:0,
 scenes:[{name:'French man-at-arms',nodes:[0,1]}],
 nodes:[{name:'Man-at-Arms',mesh:0,skin:0},...joints.map(({name,p,parent},k)=>{
   const n={name,translation:yup(parent<0?p:sub(p,joints[parent].p))};
   const children=joints.flatMap(({parent},i)=>parent===k?[1+i]:[]);
   if(children.length)n.children=children;
   return n
 })],
 materials:[['Wool and hide',0,.78],['Steel and gilt',.54,.355]].map(([name,metallicFactor,roughnessFactor])=>({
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
gltf.skins=[{name:'French harness',joints:joints.map((_,i)=>i+1),skeleton:1,inverseBindMatrices:accessor(new Float32Array(binds),'MAT4')}];
const G=forge();harness(G,0);visor(G,0);shield(G,0);const data=G.finish();
const linear=x=>Math.round(65535*(x<.04045?x/12.92:((x+.055)/1.055)**2.4));
assert(data.length%42===0 && data.every(Number.isFinite));
const influences=new Set();
let vertices=0;
for(let material=0;material<2;material++){
 const P=[],N=[],C=[],J=[],W=[],idx=[],seen=new Map();
 for(let i=0;i<data.length;i+=14){
   if(+[2,3,10].includes(data[i+9])!==material)continue;
   const k=Math.floor(data[i+10]),key=data.subarray(i,i+11).join(',');
   if(seen.has(key)){idx.push(seen.get(key));continue}
   const p=Array.from(data.subarray(i,i+3));
   assert(k>=0&&k<joints.length,'Invalid joint '+k);
   influences.add(k);
   idx.push(seen.size);seen.set(key,seen.size);
   P.push(...yup(p));N.push(...yup(data.subarray(i+3,i+6)));
   C.push(linear(data[i+6]),linear(data[i+7]),linear(data[i+8]),65535);
   J.push(k,0,0,0);W.push(65535,0,0,0)
 }
 assert(seen.size<65535&&idx.length%3===0);vertices+=seen.size;
 const attr=(a,type='VEC3',norm=false,range=false)=>accessor(a,type,norm,range,34962);
 gltf.meshes[0].primitives.push({material,indices:accessor(new Uint16Array(idx),'SCALAR',false,false,34963),attributes:{
  POSITION:attr(new Float32Array(P),'VEC3',false,true),NORMAL:attr(new Float32Array(N)),
  COLOR_0:attr(new Uint16Array(C),'VEC4',true),JOINTS_0:attr(new Uint8Array(J),'VEC4'),WEIGHTS_0:attr(new Uint16Array(W),'VEC4',true)
 }})
}
assert.equal(influences.size,joints.length,'Unweighted controls');
// The live rig returns skin matrices in world space. Undo the parent's rest
// offset after locating each pivot to recover glTF joint-local channels.
function sample(phase,guard,stumble,drop,pace){
 const b=march(phase,guard,stumble,drop,0,pace);
 const world=b.map((m,i)=>{
   const R=rot(m),unit=times(trans(R),R);
   assert(unit.every((x,k)=>abs(x-(k%4===0?1:0))<.00001),'Expected rigid pose for '+joints[i].name);
   return {R,o:loc(m,joints[i].p)}
 });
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
// Two full strides in place. March, Brace and Stumble meet at the same
// planted pose. Kneel ends stationary and should be played once.
const duration=2/1.13,frames=96;
const input=accessor(Float32Array.from({length:frames+1},(_,i)=>i*duration/frames),'SCALAR',false,true);
function action(name,u){
 const rise=(lo,hi)=>smooth((u-lo)/(hi-lo));
 const pulse=(lo,peak,hi)=>rise(lo,peak)*(1-rise(peak,hi));
 if(name==='Brace'){
   const hit=pulse(.404,.49,.714),guard=rise(.065,.323)*(1-rise(.661,.93));
   return [2*u,guard*(1-.092*hit),.36*hit,0,1]
 }
 if(name==='Stumble'){
   const hit=pulse(.167,.298,.713)+.15*pulse(.646,.724,.879);
   const pace=1-.57*pulse(.267,.444,.687);
   return [2*u+.076*sin(2*PI*u)*(1-cos(2*PI*u)),.2*pulse(.076,.19,.35),hit,0,pace]
 }
 if(name==='Kneel'){
   const drop=rise(.35,.86),hit=pulse(.174,.32,.68);
   const brake=min(.5,u);
   return [2*brake*(1-brake),0,hit,drop,1-rise(.24,.5)]
 }
 return [2*u,0,0,0,1]
}
for(const name of ['March','Brace','Stumble','Kneel']){
 const loop=name!=='Kneel',clip={name,samplers:[],channels:[],extras:{loop}};
 const tracks=joints.map(()=>({translation:[],rotation:[]}));
 for(let i=0;i<=frames;i++){
   const u=i/frames,pose=action(name,u);
   const a=sample(...pose);
   tracks.forEach((track,j)=>{
     track.translation.push(...a[j].translation);
     const q=a[j].rotation,previous=track.rotation.slice(-4);
     const reverse=i>0 && dot(previous,q)<0;
     track.rotation.push(...(reverse?q.map(v=>-v):q))
   })
 }
 tracks.forEach((track,j)=>{
   for(const path of ['translation','rotation']){
     const v=track[path],n=path==='rotation'?4:3;
     if(loop)assert(hypot(...sub(v.slice(0,n),v.slice(-n)))<1e-6,'Loop closure '+j+' '+path);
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
fs.writeFileSync(path.join(__dirname,'Yew-Man-at-Arms.glb'),glb);
console.log({vertices,triangles:data.length/42,joints:joints.length,duration,bytes:glb.length,clips:gltf.animations.map(x=>x.name)});
