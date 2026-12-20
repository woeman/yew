// The short encounter already carries the skin and the two texture plates.
// Decode them directly from the same self-contained document.
async function battlefield16(){
 const payload=JSON.parse(parent.document.getElementById('six').textContent);
 const start=payload.indexOf('const media=')+12;
 const media=JSON.parse(payload.slice(start,payload.indexOf(';\n',start)));
 const canvas=document.createElement('canvas');
 return painter(canvas,media)
}
function paint16(canvas,gl,T,loc,model,buffers,upload){
 let map=null,key='',memory={},resolution=1,cost=0,samples=0;
 const land=buffers.length;
 // Keep mesh indices stable after discarding the CPU copies.
 model.meshes.fill(null);
 return function paint(r,g,dt){
  if(gl.isContextLost())throw Error('3D context lost');
  const k=g.mapId+':'+g.terrainVersion;
  if(map!==g||k!==key){
   const old=buffers[land];
   if(old){gl.deleteVertexArray(old.vao);old.handles.forEach(b=>gl.deleteBuffer(b))}
   model.build(landscape16,g);
   buffers[land]=upload(model.meshes.pop());
   memory={};map=g;key=k;samples=cost=0;resolution=1
  }
  if(!g.paused&&dt>0){
   cost+=Math.min(.05,dt);
   if(++samples>=50){
    if(cost>1.92&&resolution>.72)resolution-=.14;
    else if(cost<1.01&&resolution<1)resolution=Math.min(1,resolution+.14);
    samples=cost=0
   }
  }
  const d=resolution*Math.min(r.dpr,Math.sqrt(870000/Math.max(1,r.w*r.h)));
  const w=Math.max(1,Math.round(r.w*d)),h=Math.max(1,Math.round(r.h*d));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const {draws,poses,uniforms,rows}=frame16(model,land,g,r,r.atmosphere.time,w,h,memory,r.atmosphere.motion.matches);
  gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(rows)gl.texSubImage2D(T,0,0,0,256,rows,gl.RGBA,gl.FLOAT,poses.subarray(0,1024*rows));
  gl.texSubImage2D(T,0,0,254,256,2,gl.RGBA,gl.FLOAT,poses.subarray(254*1024));
  for(const [k,a] of Object.entries(uniforms))gl['uniform'+a.length+'fv'](loc(k),a);
  gl.disable(gl.BLEND);
  let blended=false,last=-1;
  for(const draw of draws){
   if(draw.alpha!==blended){
     blended=draw.alpha;
     if(blended)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
     gl.depthMask(!blended)
   }
   const item=buffers[draw.id];
   if(last!==draw.id){gl.bindVertexArray(item.vao);last=draw.id}
   gl.uniform4fv(loc('origin'),draw.origin);gl.uniform4fv(loc('style'),draw.style);
   gl.drawElements(gl.TRIANGLES,item.length,gl.UNSIGNED_INT,0)
  }
  r.ctx.drawImage(canvas,0,0,r.w,r.h)
 }
}
