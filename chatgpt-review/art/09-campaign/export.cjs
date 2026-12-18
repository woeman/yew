// Run "node export.cjs" to rebuild Yew-Pavilion.glb. No packages or network.
// Geometry comes from the same builders as the game. The named cut points below
// label draw ranges in memory, without changing a vertex or editing the sources.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const here=__dirname;
function read(name){
 const file=[here,path.resolve(here,'../08-pavilion')].map(p=>path.join(p,name+'.js')).find(fs.existsSync);
 assert(file,'Missing scene builder '+name+'.js');
 return fs.readFileSync(file,'utf8');
}
const cuts={
 lights:[['function one(x,y,z,top,diam,which){','"Candle "+(which+1),[x,y,.005]']],
 heirlooms:[['function heirlooms(G){','"Kettle hat"'],['// An unoccupied','"Gauntlet"'],
  ['// Dispatch.','"Sealed dispatch"'],['// A pair of worn silver','"Silver counters"']],
 maritime:[['function vessel(cx,cy,length,heading,kind){',
  '({cog:"English cog",merchant:"Merchant",fisher:"Fishing boat",skiff:"Skiff"})[kind],[cx,cy,.012],2']],
 armies:[['function cast(x,y,angle,scale,mounted){','mounted?"Mounted man-at-arms":"Longbowman",[x,y,ground(x,y)]'],
  ['for(let j=0;j<9;j++){','"Stakes"'],['function standard(french){','french?"French standard":"English standard"']],
 towns:[['location(.158,.618);','"Calais"'],['location(-.372,-.768);','"Harfleur"'],['location(.57,.44);','"Parish on the ridge"']],
 coast:[['function coast(G){','"Channel relief"'],['// Cart tracks','"Roads"'],['// Stone bridge','"Somme bridge"'],
  ['// Oxcart','"Supply train"'],['// The windmill','"Windmill"'],['// Individual trunks','"Oak woods"']],
 pavilion:[['function pavilion(G){','"Trestle table"'],['box([1.408,-.28','"Field stool"'],['// Velvet walls','"Pavilion walls and canopy"'],
  ['// Frayed linen','"Company standard"'],['// Wet ground','"Camp ground"'],['function tent(x,y,s){','"Field tent",[x,y+.733,-.875]'],
  ['// Loose straw','"Straw"'],['for(let x of [-1.43','"Watch fires"']]
};
const stages={lights:'Beeswax lights',heirlooms:'Effects',maritime:'Channel fleet',armies:'Agincourt',towns:'Settlements',coast:'Campaign relief',pavilion:'Pavilion and encampment'};
function builders(){
 let source='';
 for(const f of ['forge','coast','pavilion','lights','towns','maritime','armies','heirlooms','stage']){
  let js=read(f);
  for(const [token,args] of cuts[f]||[]){
   assert.equal(js.split(token).length,2,'Check named boundary in '+f+': '+token);
   const hook=';__piece('+args+');\n';
   js=js.replace(token,token.startsWith('function ')?token+hook:hook+token);
  }
  if(f==='stage')js=js.replace('make(G)','__stage(G,make.name);make(G)').replace('tex=varnish(vertices)','tex=null');
  source+=js+'\n';
 }
 const ranges=[],counts=new Map();
 let builder,stage;
 function mark(label,pivot,motion=0){
  const i=(counts.get(label)||0)+1;counts.set(label,i);
  if(['Field tent','Longbowman','Mounted man-at-arms'].includes(label))label+=' '+String(i).padStart(2,'0');
  ranges.push({label,pivot,motion,stage,offset:builder.finish().length});
 }
 function enter(g,name){builder=g;stage=name;mark(name)}
 const v=new Function('__piece','__stage',source+'\nreturn makePavilion().vertices;')(mark,enter);
 assert(v.every(Number.isFinite)&&v.length%42===0);
 assert.deepEqual([...new Set(ranges.map(r=>r.stage))],['campaignTrail',...Object.keys(stages)]);
 return [v,ranges];
}

const glb={asset:{version:'2.0',generator:'Yew | The King’s Pavilion'},scene:0,
 scenes:[{name:'The King’s Pavilion',nodes:[0]}],nodes:[{name:'Yew',children:[]}],
 meshes:[],materials:[],accessors:[],bufferViews:[],buffers:[]};
const props=[
 ['Hemp and charcoal',0,.89],['Oak',0,.67],['Brass',.79,.34],['Steel',.82,.4],['Leather',0,.57],
 ['Linen and velvet',0,.91],['Masonry',0,.9],['Tiles and slate',0,.74],['Channel',.07,.21],['Fields',0,.91],
 ['Embroidery and wax',.16,.49],['Fire',0,.82],['Cart tracks',0,.92],['Leaves',0,.84],['Beeswax',0,.54],
 ['Wet earth',0,.52],['Distant wood',0,.97],['Tent canvas',0,.88]
];
for(const [name,metallicFactor,roughnessFactor] of props){
 const m={name,doubleSided:true,pbrMetallicRoughness:{metallicFactor,roughnessFactor}};
 if(name==='Fire')m.emissiveFactor=[.91,.36,.055];
 glb.materials.push(m);
}
const chunks=[];
let size=0;
function view(buf,target,byteStride){
 const descriptor={buffer:0,byteOffset:size,byteLength:buf.length,target,byteStride};
 chunks.push(buf);size+=buf.length;
 if(size%4){const pad=4-size%4;chunks.push(Buffer.alloc(pad));size+=pad}
 return glb.bufferViews.push(descriptor)-1;
}
function accessor(bufferView,componentType,type,count,more={}){
 return glb.accessors.push({bufferView,componentType,type,count,...more})-1;
}
const linear=Array.from({length:256},(_,i)=>{
 const s=i/255;return Math.round((s<=.04045?s/12.92:((s+.055)/1.055)**2.4)*65535);
});
const up=([x,y,z])=>[x,z,-y];
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const zero=[0,0,0];
const [v,ranges]=builders(),bits=new Uint32Array(v.buffer,v.byteOffset,v.length);
let nTri=0,nVert=0;
// For flat faces glTF readers generate the face normal if NORMAL is omitted.
// Smooth casts retain the original authored normals. Store colours in linear
// UNORM16 so the deep, dark oak and leather survive the sRGB transfer curve.
function primitive(offsets,pivot,material,smooth){
 const stride=smooth?32:20,keys=new Map(),positions=[],indices=[],faces=new Set();
 for(const a of offsets)for(let i=a;i<a+42;i+=14){
  const key=bits[i]+'_'+bits[i+1]+'_'+bits[i+2]+'_'+bits[i+6]+'_'+bits[i+7]+'_'+bits[i+8]+
   (smooth?'_'+bits[i+3]+'_'+bits[i+4]+'_'+bits[i+5]:'');
  let id=keys.get(key);
  if(id===undefined){id=positions.length;positions.push(i);keys.set(key,id)}
  indices.push(id);
  // Adjacent capped rods can share an identical end triangle. The material
  // is two-sided, so one copy is enough, even when winding is reversed.
  if(i===a+28){
   const face=indices.slice(-3).sort((a,b)=>a-b).join('/');
   if(faces.has(face))indices.length-=3;
   else faces.add(face);
  }
 }
 const count=positions.length;
 nTri+=indices.length/3;nVert+=count;
 const data=Buffer.alloc(count*stride);
 const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
 for(let j=0;j<count;j++){
  const i=positions[j],off=j*stride,p=up([v[i],v[i+1],v[i+2]]),n=up([v[i+3],v[i+4],v[i+5]]);
  for(let k=0;k<3;k++){
   const x=Math.fround(p[k]-pivot[k]);min[k]=Math.min(min[k],x);max[k]=Math.max(max[k],x);
   data.writeFloatLE(x,off+4*k);
   data.writeUInt16LE(linear[Math.round(v[i+6+k]*255)],off+12+2*k);
   if(smooth)data.writeFloatLE(n[k],off+20+4*k);
  }
  data.writeUInt16LE(65535,off+18);
 }
 const vv=view(data,34962,stride);
 const attributes={POSITION:accessor(vv,5126,'VEC3',count,{min,max}),
  COLOR_0:accessor(vv,5123,'VEC4',count,{byteOffset:12,normalized:true})};
 if(smooth)attributes.NORMAL=accessor(vv,5126,'VEC3',count,{byteOffset:20});
 const wide=count>=65535;
 const ib=Buffer.alloc(indices.length*(wide?4:2));
 indices.forEach((x,i)=>wide?ib.writeUInt32LE(x,4*i):ib.writeUInt16LE(x,2*i));
 return {attributes,material,indices:accessor(view(ib,34963),wide?5125:5123,'SCALAR',indices.length)};
}
function bucket(label,origin,motion=0){
 return {label,origin,motion,batches:new Map(),parts:new Map(),lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};
}
const groups=new Map(),moving=[];
function child(parent,name,pivot,mode){
 if(!parent.parts.has(name))parent.parts.set(name,bucket(name,pivot,mode));
 return parent.parts.get(name);
}
function add(parent,part){
 const {label,origin,motion,lo,hi}=part;
 const at=origin||(lo[0]===Infinity?zero:[(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]]);
 const p=up(at),translation=minus(p,parent.p);
 const node={name:label,translation},id=glb.nodes.push(node)-1;
 const owner=glb.nodes[parent.id];(owner.children??=[]).push(id);
 if(part.batches.size){
  const primitives=[];
  for(const [key,offsets] of part.batches)primitives.push(primitive(offsets,p,key>>1,key&1));
  node.mesh=glb.meshes.push({name:label,primitives})-1;
 }
 if(motion)moving.push({id,translation,motion,phase:at[0]*13+at[1]*5});
 for(const item of part.parts.values())add({id,p},item);
}
for(let r=0;r<ranges.length;r++){
 const {stage,label,pivot,motion,offset}=ranges[r],end=ranges[r+1]?.offset??v.length;
 if(stage==='campaignTrail'||end===offset)continue;
 if(!groups.has(stage))groups.set(stage,bucket(stages[stage],zero));
 const group=groups.get(stage),piece=child(group,label,pivot,motion);
 for(let i=offset;i<end;i+=42){
  const m=v[i+9],action=Math.floor(v[i+10]),anchor=[v[i+11],v[i+12],v[i+13]];
  if(action===7||action===8||m===18||m===19||(m===16&&v[i+1]===13))continue;
  assert(m>=0&&m<props.length);
  let part=piece;
  if(action===1)part=child(piece,label+' | Banner',anchor,1);
  if(action===3)part=child(piece,label+' | '+(label==='Company standard'?'Linen':anchor[0]<0?'West flap':'East flap'),anchor,3);
  if(action===4&&stage==='lights')part=child(piece,label+' | Flame',anchor,4);
  if(action===5)part=child(piece,'Windmill | Rotor',anchor,5);
  if(action===6){
   const scale=label==='English cog'?1:label==='Merchant'?.58:.332;
   const flag=v[i+2]-anchor[2]>.196*scale;
   const height=label==='Fishing boat'?.159:flag?.233:.182;
   part=child(piece,label+(flag?' | Pennon':' | Sail'),[anchor[0],anchor[1],anchor[2]+height*scale],flag?1:0);
  }
  if(m===8)part=child(piece,'Water',[0,0,.012],0);
  if(m===16)part=child(piece,'Treeline',zero,0);
  const smooth=[3,4,5].some(k=>v[i+k]!==v[i+k+14]||v[i+k]!==v[i+k+28]);
  const key=2*m+Number(smooth);
  if(!part.batches.has(key))part.batches.set(key,[]);
  part.batches.get(key).push(i);
  for(let a=i;a<i+42;a+=14)for(let k=0;k<3;k++){
   part.lo[k]=Math.min(part.lo[k],v[a+k]);part.hi[k]=Math.max(part.hi[k],v[a+k]);
  }
 }
}
for(const g of groups.values())add({id:0,p:zero},g);

// A seamless action for DCC previews. Boat parents carry their rig and sail.
// The game uses per-vertex wind and water shaders; this clip uses object pivots.
const clip={name:'The Channel | 12 seconds',channels:[],samplers:[]};
const N=144,T=12,TAU=2*Math.PI,{sin,cos}=Math;
function curve(width,fn){
 const b=Buffer.alloc((N+1)*width*4);
 for(let i=0;i<=N;i++){
  const f=fn(TAU*i/N,i);
  assert(f.every(Number.isFinite));
  f.forEach((x,k)=>b.writeFloatLE(x,4*(i*width+k)));
 }
 return accessor(view(b),5126,width===1?'SCALAR':'VEC'+width,N+1,width===1?{min:[0],max:[T]}:{});
}
const time=curve(1,(_,i)=>[i*T/N]);
function animate(node,path,fn){
 const output=curve(path==='rotation'?4:3,fn);
 const sampler=clip.samplers.push({input:time,output,interpolation:'LINEAR'})-1;
 clip.channels.push({sampler,target:{node,path}});
}
for(const {id,motion,translation:[x,y,z],phase:a} of moving){
 if(motion===1||motion===3)animate(id,'rotation',t=>{
  const h=motion===1?.068*sin(7*t+a)+.019*cos(13*t+a):.0065*sin(3*t+a);
  return [0,sin(h),0,cos(h)];
 });
 if(motion===2){
  animate(id,'translation',t=>[x,y+.0036*sin(3*t+a),z]);
  animate(id,'rotation',t=>{
   const p=.0115*cos(4*t+a),r=.0205*sin(3*t+a);
   return [sin(p)*cos(r),-sin(p)*sin(r),cos(p)*sin(r),cos(p)*cos(r)];
  });
 }
 if(motion===4){
  animate(id,'scale',t=>[1,1+.12*sin(21*t+a)+.065*cos(10*t),1]);
  animate(id,'rotation',t=>{const h=.078*sin(15*t+a)+.032*cos(26*t+a*2);return [0,0,sin(h),cos(h)]});
 }
 if(motion===5)animate(id,'rotation',t=>[0,0,-sin(t/2),cos(t/2)]);
}
glb.animations=[clip];
glb.buffers=[{byteLength:size}];
const meta=Buffer.from(JSON.stringify(glb));
const json=Buffer.alloc((meta.length+3)&~3,32);meta.copy(json);
const head=Buffer.alloc(20),tail=Buffer.alloc(8),bytes=28+json.length+size;
head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(bytes,8);
head.writeUInt32LE(json.length,12);head.write('JSON',16);
tail.writeUInt32LE(size);tail.write('BIN\0',4);
const file=path.join(here,'Yew-Pavilion.glb');
const fd=fs.openSync(file,'w');
try{for(const b of [head,json,tail,...chunks])fs.writeFileSync(fd,b)}finally{fs.closeSync(fd)}
assert.equal(fs.statSync(file).size,bytes);
console.log({bytes,triangles:nTri,vertices:nVert,nodes:glb.nodes.length,meshes:glb.meshes.length,animationChannels:clip.channels.length});
