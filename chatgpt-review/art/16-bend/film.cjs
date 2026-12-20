// Each frame uses an actual engine tick. The same plan, rig and projection run in the live build.
const fs=require('node:fs'),z=require('node:zlib'),replay=require('./replay.cjs');
const path14=fs.existsSync('../b14/quiver.gz')?'../b14/':'../14-agincourt/';
const engine=fs.readFileSync('tmp/engine.js','utf8');
const api=Function(engine+'\nreturn {vert,frag,cast16,frame16,landscape16,plan16}')();
function project(sample){
 const target=sample.camera?{...sample.camera,view:sample.view}:{fit:true};
 return api.plan16(sample.g,target,390,845,{top:92,bottom:141,side:0},null,0,true)
}
function init(){
 const raw=z.gunzipSync(fs.readFileSync(path14+'quiver.gz'));
 return api.cast16(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength))
}
async function film(){
 const [W='480',H='1040',...list]=process.argv.slice(2),w=Number(W),h=Number(H);
 const out=process.stdout,M=init(),{vert,frag}=api,write=async b=>{if(!out.write(b))await new Promise(fn=>out.once('drain',fn))};
 const keys=new Set(list.map(Number)),memory={};
 function buf(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength)}
 const line=o=>write(JSON.stringify(o)+'\n');
 let i=0,land,peak=0;
 for(const s of replay()){
   const index=i++;
   if(land===undefined){
     land=M.build(api.landscape16,s.g);
     await line({w,h,vert,frag,meshes:M.meshes.map(m=>({n:m.v.byteLength,m:m.ind.byteLength}))});
     for(const {v,ind} of M.meshes){
       if(!v.every(Number.isFinite)||!ind.every(x=>x<v.length/14))throw Error('mesh');
       await write(buf(v));await write(buf(ind))
     }
   }
   const p=project(s);
   const {poses,draws,uniforms,rows}=api.frame16(M,land,s.g,p,index/24,w,h,memory);
   // Advance the cached orientation and firing queue even between requested stills.
   if(keys.size&&!keys.has(index))continue;
   if(!poses.every(Number.isFinite)||draws.some(q=>!M.meshes[q.id]||![...q.style,...q.origin].every(Number.isFinite)))throw Error('Frame '+index);
   peak=Math.max(rows,peak);
   await line({index,draws,uniforms});await write(buf(poses))
 }
 console.error('Engine frames',i,'peak pose slots',peak)
}
module.exports={api,init,project};
if(require.main===module)film().catch(e=>{console.error(e);process.exitCode=1});
