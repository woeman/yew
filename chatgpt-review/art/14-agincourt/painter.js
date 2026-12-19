async function painter(canvas,media) {
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,powerPreference:'high-performance'});
 if(!gl)throw Error('This field needs WebGL 2. Open the downloaded game in Safari or Chrome.');
 const raw=s=>Uint8Array.from(atob(s),x=>x.charCodeAt(0));
 function photo(s){
  const img=new Image();img.src='data:image/jpeg;base64,'+s;return img.decode().then(()=>img)
 }
 const [data,sky,loam]=await Promise.all([
   new Response(new Blob([raw(media.quiver)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),
   photo(media.sky),photo(media.loam)
 ]);
 const model=models(data);
 const program=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
   const sh=gl.createShader(kind);gl.shaderSource(sh,src);gl.compileShader(sh);
   if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
   gl.attachShader(program,sh);gl.deleteShader(sh)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const locations={},loc=n=>locations[n]??(locations[n]=gl.getUniformLocation(program,n));
 const buffers=model.meshes.map(({v,ind})=>{
   const vao=gl.createVertexArray();gl.bindVertexArray(vao);
   for(let [kind,bytes] of [[gl.ARRAY_BUFFER,v],[gl.ELEMENT_ARRAY_BUFFER,ind]]){
     gl.bindBuffer(kind,gl.createBuffer());gl.bufferData(kind,bytes,gl.STATIC_DRAW)
   }
   for(let [index,size,offset] of [[0,3,0],[1,3,12],[2,4,24],[3,4,40]]){
     gl.enableVertexAttribArray(index);gl.vertexAttribPointer(index,size,gl.FLOAT,false,56,offset)
   }
   return {vao,length:ind.length}
 });
 model.meshes.length=0;
 const T=gl.TEXTURE_2D;
 for(const [id,slot,im] of [['clouds',0,sky],['dirt',1,loam],['joints',2,null]]){
   gl.activeTexture(gl.TEXTURE0+slot);gl.bindTexture(T,gl.createTexture());gl.uniform1i(loc(id),slot);
   for(let k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(T,k,slot===1?gl.REPEAT:gl.CLAMP_TO_EDGE);
   gl.texParameteri(T,gl.TEXTURE_MIN_FILTER,im?gl.LINEAR_MIPMAP_LINEAR:gl.NEAREST);
   gl.texParameteri(T,gl.TEXTURE_MAG_FILTER,im?gl.LINEAR:gl.NEAREST);
   if(im){
     gl.texImage2D(T,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,im);gl.generateMipmap(T)
   }else gl.texImage2D(T,0,gl.RGBA32F,256,96,0,gl.RGBA,gl.FLOAT,null)
 }
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 return (s,t,mode,reduced)=>{
   const w=canvas.width,h=canvas.height;
   const {draws,poses,uniforms}=frame(model,s,t,w,h,mode,reduced);
   gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.texSubImage2D(T,0,0,0,256,96,gl.RGBA,gl.FLOAT,poses);
   for(let [k,a] of Object.entries(uniforms))gl['uniform'+a.length+'fv'](loc(k),a);
   gl.disable(gl.BLEND);
   let blended=false;
   for(let draw of draws){
    if(draw.alpha!==blended){
      blended=draw.alpha;
      if(blended)gl.enable(gl.BLEND);else gl.disable(gl.BLEND);
      gl.depthMask(!blended)
    }
    const item=buffers[draw.id];
    gl.bindVertexArray(item.vao);
    gl.uniform4fv(loc('origin'),draw.origin);gl.uniform4fv(loc('style'),draw.style);
    gl.drawElements(gl.TRIANGLES,item.length,gl.UNSIGNED_INT,0)
   }
 }
}
