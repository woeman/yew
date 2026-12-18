// Mounted only when the campaign is open. Camera is locked before controls appear.
function installHall(ui){
 const canvas=document.getElementById('hall'),skip=document.getElementById('skip'),war=document.getElementById('war');
 let gl,program,vertices,marks,count=0,locations={},worker,workerURL;
 let live=false,failed=false,enabled=false,entering=false,reduced=false,fast=false;
 let t=0,began=0,last=0,raf=0,move=0,mode='agincourt',shown=-5,init=false;
 function setGate(on){
  entering=on;
  skip.hidden=!on;
  for(const id of ['back','markers','ride'])document.getElementById(id).inert=on;
  war.setAttribute('aria-busy',String(on&&!live));
  war.classList.toggle('pan',on);
  if(on)skip.focus({preventScroll:true})
 }
 function stopWorker(){
  if(worker){worker.terminate();worker=null}
  if(workerURL){URL.revokeObjectURL(workerURL);workerURL=null}
 }
 function fail(err){
  stopWorker();console.warn('Painted campaign fallback',err?.message||err);
  failed=true;live=false;canvas.hidden=true;setGate(false);ui()
 }
 function upload(data){
  if(failed)return;
  try{
   const va=gl.createVertexArray();gl.bindVertexArray(va);
   vertices=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
   gl.bufferData(gl.ARRAY_BUFFER,data.vertices,gl.STATIC_DRAW);
   count=data.vertices.length/14;
   for(const [k,len,off] of [[0,3,0],[1,3,12],[2,4,24],[3,4,40]]){
    gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,len,gl.FLOAT,false,56,off)
   }
   marks=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,marks);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,768,768,0,gl.RGBA,gl.UNSIGNED_BYTE,data.tex);
   for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR);
   gl.uniform1i(gl.getUniformLocation(program,'marks'),0);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);
   gl.clearColor(.08,.07,.064,1);
   if(gl.getError()!==gl.NO_ERROR)throw Error('Scene allocation failed');
   stopWorker();live=true;canvas.hidden=false;
   if(enabled){
    began=0;move=fast||reduced?1:0;setGate(move<1);queue();ui();
   }
  }catch(e){fail(e)}
 }
 function prepare(){
  if(init||failed)return;
  init=true;
  try{
   gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power',depth:true});
   if(!gl)throw Error('WebGL 2 unavailable');
   program=gl.createProgram();
   for(const [kind,text] of [[gl.VERTEX_SHADER,hallVert],[gl.FRAGMENT_SHADER,hallFrag]]){
    const shader=gl.createShader(kind);
    gl.shaderSource(shader,text);gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);gl.deleteShader(shader)
   }
   gl.linkProgram(program);
   if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
   gl.useProgram(program);
   const build=[forge,varnish,shore,somme,bank,ground,coast,pavilion,campaignTrail,lights,towns,maritime,armies,heirlooms,makePavilion].map(fn=>fn.toString()).join('\n');
   try{
    workerURL=URL.createObjectURL(new Blob([build,'\nconst a=makePavilion();postMessage(a,[a.vertices.buffer,a.tex.buffer]);'],{type:'text/javascript'}));
    worker=new Worker(workerURL);
    worker.onmessage=e=>upload(e.data);
    worker.onerror=()=>{stopWorker();try{upload(makePavilion())}catch(e){fail(e)}}
   }catch{stopWorker();upload(makePavilion())}
  }catch(e){fail(e)}
 }
 function queue(){if(enabled&&live&&!raf&&!document.hidden)raf=requestAnimationFrame(render)}
 function render(now){
  raf=0;
  if(!enabled||!live||document.hidden)return;
  if(last&&!reduced&&now-last<30){queue();return}
  if(!began)began=now;
  if(last&&!reduced)t+=Math.min(.1,(now-last)*.001);
  last=now;
  move=fast||reduced?1:Math.min(1,(now-began)/2240);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h){queue();return}
  const d=Math.min(devicePixelRatio||1,2,Math.sqrt(1120000/(w*h)));
  const W=Math.round(w*d),H=Math.round(h*d);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const trail=mode==='march'?(reduced?1:Math.min(1,(t-shown)/1.4)):-1;
  const u=pavilionCamera(w,h,t,move,true,trail);
  u.screen=[W,H];gl.viewport(0,0,W,H);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  for(const [key,val] of Object.entries(u)){
   const loc=locations[key]??(locations[key]=gl.getUniformLocation(program,key));
   gl['uniform'+val.length+'fv'](loc,val)
  }
  gl.drawArrays(gl.TRIANGLES,0,count);
  if(move===1&&entering){setGate(false);ui();document.getElementById('pin-'+mode).focus({preventScroll:true})}
  if(!reduced)queue()
 }
 function sync(on,id,still,immediate=false){
  reduced=still;
  if(id!==mode){mode=id;shown=t}
  if(!on){
   enabled=false;last=0;began=0;
   if(raf)cancelAnimationFrame(raf);raf=0;
   if(entering)setGate(false);return
  }
  if(!enabled){
   enabled=true;fast=immediate||reduced;t=0;shown=-5;
   if(!failed)setGate(!fast||!live);
   prepare()
  }
  if(reduced){fast=true;last=0}
  if(document.hidden){last=0;return}queue()
 }
 function jump(){fast=true;last=0;queue()}
 skip.onclick=jump;
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail('WebGL context lost')});
 window.addEventListener('resize',()=>{last=0;queue()});
 return {sync,jump,available:()=>live,pan:()=>entering,choose:id=>{if(mode!==id){mode=id;shown=t;last=0;queue()}}}
}
