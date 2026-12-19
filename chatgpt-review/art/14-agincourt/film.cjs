const fs=require('fs'),zlib=require('zlib');
const src=['forge','battle','destrier','host','field','harness','visor','march','shield','copse','light','lens'].map(n=>fs.readFileSync(n+'.js','utf8')).join('\n');
const run=async({vert,frag,models,frame,rehearsal})=>{
 let [mode='film',width='960',height='540',...steps]=process.argv.slice(2);
 const w=+width,h=+height,out=process.stdout,M=models(zlib.gunzipSync(fs.readFileSync('quiver.gz')).buffer);
 const write=async b=>{if(!out.write(b))await new Promise(cb=>out.once('drain',cb))};
 function buffer(a){return Buffer.from(a.buffer,a.byteOffset,a.byteLength)}
 const line=obj=>write(JSON.stringify(obj)+'\n');
 await line({w,h,vert,frag,meshes:M.meshes.map(m=>({n:m.v.byteLength,m:m.ind.byteLength}))});
 for(const {v,ind} of M.meshes){
  if(!v.every(Number.isFinite))throw Error('bad geometry');
  await write(buffer(v));await write(buffer(ind))
 }
 const fps=Number(process.env.FPS||24);
 if(!steps.length)steps=Array.from({length:fps*24},(_,i)=>i/fps);
 const s=rehearsal();
 for(let i=0;i<steps.length;i++){
   const t=Math.min(mode==="watch"?21.6:24,Number(steps[i])),{draws,poses,uniforms}=frame(M,s,t,w,h,mode);
   if(!poses.every(Number.isFinite))throw Error('invalid pose '+t);
   await line({index:i,draws,uniforms});await write(buffer(poses))
 }
};
eval(src+'\nrun({vert,frag,models,frame,rehearsal})');
