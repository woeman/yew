const world=document.getElementById('world');
const poster='WATCH_POSTER';
world.style.background='no-repeat center / cover url("'+poster+'")';
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
let running=document.getElementById('motion').getAttribute('aria-pressed')==='true'&&!document.hidden;
let clock=0,last=0,request=0,paint=null,ac=null,level=null,audible=false;
let turn=0,tilt=0,range=1,targetTurn=0,targetTilt=0,targetRange=1;
const held=new Map();
function requestDraw(){if(!request&&paint&&!document.hidden)request=requestAnimationFrame(advance)}
function advance(now){
 request=0;
 const dt=last?Math.min(.085,(now-last)/1000):1/60;
 if(running&&last&&dt<.030){requestDraw();return}
 last=now;
 if(running)clock+=dt;
 const ease=running?1-Math.exp(-dt*(held.size?24:6)):1;
 turn+=ease*(targetTurn-turn);tilt+=ease*(targetTilt-tilt);range+=ease*(targetRange-range);
 if(paint)paint();
 if(running&&paint)requestDraw()
}
window.yewMotion=on=>{running=on;last=0;if(request)cancelAnimationFrame(request);request=0;requestDraw()};
function wind(){
 const sr=ac.sampleRate,buf=ac.createBuffer(2,sr*5,sr);
 for(let ch=0;ch<2;ch++){
  const p=buf.getChannelData(ch);
  let low=0,high=0;
  for(let i=0;i<p.length;i++){
   const n=Math.random()*2-1;
   low+=.017*(n-low);high+=.42*(n-high);p[i]=low*.91+high*.33;
  }
 }
 const src=ac.createBufferSource();src.buffer=buf;src.loop=true;
 const bass=ac.createBiquadFilter();bass.type='lowpass';bass.frequency.value=180;
 const rush=ac.createBiquadFilter();rush.type='highpass';rush.frequency.value=2320;
 const wet=ac.createGain();wet.gain.value=.22;
 const gain=ac.createGain();gain.gain.value=.84;
 const lfo=ac.createOscillator();lfo.frequency.value=.182;
 const swell=ac.createGain();swell.gain.value=.29;
 level=ac.createGain();level.gain.value=0;
 src.connect(bass).connect(gain).connect(level);src.connect(rush).connect(wet).connect(level);
 lfo.connect(swell).connect(gain.gain);level.connect(ac.destination);
 src.start();lfo.start()
}
function mixAudio(){
 if(!ac||!level)return;
 level.gain.setTargetAtTime(audible&&!document.hidden?.36:0,ac.currentTime,.085);
}
window.yewSound=on=>{
 audible=on;
 if(on&&!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();wind()}
 if(on)ac.resume().catch(()=>{});mixAudio()
};
document.addEventListener('visibilitychange',mixAudio);
world.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;world.setPointerCapture(e.pointerId);
 held.set(e.pointerId,[e.clientX,e.clientY])
});
function separation(){const [a,b]=held.values();return Math.max(10,Math.hypot(a[0]-b[0],a[1]-b[1]))}
world.addEventListener('pointermove',e=>{
 const p=held.get(e.pointerId);
 if(!p)return;
 const dist=held.size===2?separation():0;
 held.set(e.pointerId,[e.clientX,e.clientY]);
 if(dist)targetRange=clamp(targetRange*dist/separation(),.73,1.48);
 else {
  targetTurn=clamp(targetTurn+1.66*(e.clientX-p[0])/world.clientWidth,-.79,.85);
  targetTilt=clamp(targetTilt+.51*(e.clientY-p[1])/world.clientHeight,-.26,.27);
 }
 requestDraw()
});
for(const e of ['lostpointercapture','pointercancel','pointerup'])world.addEventListener(e,v=>held.delete(v.pointerId));
function centre(){targetTurn=targetTilt=0;targetRange=1;requestDraw()}
world.addEventListener('dblclick',centre);
world.addEventListener('wheel',e=>{
 if(e.ctrlKey||e.metaKey)return;e.preventDefault();
 targetRange=clamp(targetRange*Math.exp(e.deltaY*.001),.73,1.48);requestDraw()
},{passive:false});
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return;
 switch(e.key){
  case 'ArrowLeft':targetTurn=clamp(targetTurn-.092,-.79,.85);break;
  case 'ArrowRight':targetTurn=clamp(targetTurn+.092,-.79,.85);break;
  case 'ArrowUp':targetRange=Math.max(.73,targetRange-.065);break;
  case 'ArrowDown':targetRange=Math.min(1.48,targetRange+.065);break;
  case 'Home':case '0':centre();break;
  default:return;
 }
 e.preventDefault();requestDraw()
});
window.addEventListener('resize',requestDraw);
function createProgram(gl){
 const program=gl.createProgram();
 const block=gl.getParameter(gl.MAX_VERTEX_UNIFORM_VECTORS)<368;
 const vs=block?vert.replace('uniform mat4 uBones[85];','layout(std140) uniform Skin {mat4 uBones[85];};'):vert;
 for(const [kind,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,frag]]){
  const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 if(block){
  const buffer=gl.createBuffer();
  gl.bindBuffer(gl.UNIFORM_BUFFER,buffer);gl.bufferData(gl.UNIFORM_BUFFER,85*64,gl.DYNAMIC_DRAW);
  gl.uniformBlockBinding(program,gl.getUniformBlockIndex(program,'Skin'),0);
  gl.bindBufferBase(gl.UNIFORM_BUFFER,0,buffer);
 }
 return {program,block};
}
async function start(){
 const gl=world.getContext('webgl2',{alpha:true,depth:true,premultipliedAlpha:false,antialias:true,powerPreference:'low-power'});
 if(!gl||!window.DecompressionStream)throw Error('Requires WebGL 2 and gzip support');
 const {program,block}=createProgram(gl);
 const sky=new Image();sky.src='WATCH_SKY';
 const bytes=Uint8Array.from(atob('WATCH_DATA'),c=>c.charCodeAt(0));
 const unpacked=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const [payload]=await Promise.all([unpacked,sky.decode()]);
 const scene=meshes(payload);
 const locs={},loc=k=>locs[k]??(locs[k]=gl.getUniformLocation(program,k));
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,sky);
 for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.generateMipmap(gl.TEXTURE_2D);
 gl.uniform1i(loc('uSky'),0);
 const draws=scene.layers.map(({vertices,indices,layer})=>{
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  for(const [target,array] of [[gl.ARRAY_BUFFER,vertices],[gl.ELEMENT_ARRAY_BUFFER,indices]]){
   gl.bindBuffer(target,gl.createBuffer());gl.bufferData(target,array,gl.STATIC_DRAW)
  }
  for(const [i,size,offset] of [[0,3,0],[1,3,12],[2,4,24],[3,3,40]]){
   gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,52,offset)
  }
  return {vao,layer,count:indices.length}
 });
 scene.layers=null;gl.bindVertexArray(null);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 gl.depthFunc(gl.LEQUAL);
 paint=()=>{
  const rw=world.clientWidth,rh=world.clientHeight;
  if(!rw||!rh)return;
  const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1550000/(rw*rh)));
  const w=Math.round(rw*dpr),h=Math.round(rh*dpr);
  if(world.width!==w||world.height!==h){world.width=w;world.height=h}
  gl.viewport(0,0,w,h);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT|gl.COLOR_BUFFER_BIT);
  for(const [k,value] of Object.entries(uniforms(scene,w,h,clock,turn,tilt,range))){
   if(value.length===1)gl.uniform1f(loc(k),value[0]);
   else if(value.length===2)gl.uniform2fv(loc(k),value);
   else if(value.length===3)gl.uniform3fv(loc(k),value);
   else if(block)gl.bufferSubData(gl.UNIFORM_BUFFER,0,value);
   else gl.uniformMatrix4fv(loc(k),false,value)
  }
  for(const {vao,layer,count} of draws){
   if(layer)gl.enable(gl.DEPTH_TEST);else gl.disable(gl.DEPTH_TEST);
   gl.depthMask(layer===1||layer===2);
   gl.uniform1f(loc('uLayer'),layer);gl.bindVertexArray(vao);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,0)
  }
 };
 world.dataset.render='live';requestDraw();
}
function posterOnly(err){
 world.dataset.render='poster';paint=null;
 world.setAttribute('aria-label','The English line at Agincourt. Still painting.');
 world.style.cursor='default';
 document.getElementById('motion').hidden=true;
 console.warn('Still painting in use',err)
}
world.addEventListener('webglcontextlost',e=>{e.preventDefault();paint=null});
world.addEventListener('webglcontextrestored',()=>{start().catch(posterOnly)});
start().catch(posterOnly);
