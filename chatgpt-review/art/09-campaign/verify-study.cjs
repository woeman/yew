// Simulated rAF, modal state and buffer uploads. The real WebGL shaders are separately exercised under ANGLE.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname);
const html=fs.readFileSync('Yew-In-the-Round.html','utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const doc={hidden:false},frames=new Map(),ids={},seen={},uniforms={};
let req=0,n=0,source,worker,paints=0;
const gl=new Proxy({
 NO_ERROR:0,getError:()=>0,getShaderParameter:()=>true,getProgramParameter:()=>true,
 getUniformLocation:(_,k)=>k,bufferData:(_,v)=>{assert(v.every(Number.isFinite));n=v.length/14},
 texImage2D:(...a)=>{assert.equal(a.at(-1).length,768*768*4)},
 drawArrays:(_,pos,k)=>{assert.equal(k,n);paints++}
},{get(target,k){return target[k]??(k.startsWith('uniform')?((name,v)=>{uniforms[name]=v}):()=>{})}});
function control(id){
 return ids[id]??={id,hidden:false,clientWidth:390,clientHeight:845,classList:{toggle(name,val){seen[name]=val}},focus(){seen.focus=id},setAttribute(k,v){seen[k]=v},addEventListener(){},getContext(){return gl}}
}
doc.getElementById=control;
const env={document:doc,console,window:{addEventListener(){}},devicePixelRatio:2,Blob:class{constructor(s){source=s.join('')}},
 URL:{createObjectURL:()=>'test',revokeObjectURL(){}},Worker:class{constructor(){worker=this}terminate(){}},
 requestAnimationFrame:f=>{frames.set(++req,f);return req},cancelAnimationFrame:i=>frames.delete(i)};
const step=now=>{let batch=Array.from(frames);frames.clear();for(const [id,f] of batch)f(now)};
let now=50;
const key={},changes={},reduce={matches:false,addEventListener(_,f){changes.reduce=f}};
env.performance={now:()=>now};env.matchMedia=()=>reduce;
env.window.addEventListener=(k,f)=>key[k]=f;
doc.addEventListener=(k,f)=>changes[k]=f;
const cv=control('hall'),events={};cv.setPointerCapture=()=>{};cv.addEventListener=(k,f)=>events[k]=f;
control('bed').play=async()=>{};control('bed').pause=()=>{};
vm.runInNewContext(js,env);
vm.runInNewContext(source,{postMessage:data=>worker.onmessage({data})});
function check(){
 now+=1030;step(now);
 assert(uniforms.eye.every(Number.isFinite));assert(uniforms.dir.every(Number.isFinite));
 assert(Math.abs(Math.hypot(...uniforms.dir)-1)<1e-6);
 return uniforms.eye.slice()
}
const initial=check(),names=new Set();
for(let i=0;i<9;i++){names.add(control('place').textContent);control('ride').onclick();check()}
assert.equal(names.size,9);assert.deepEqual(check(),initial);
const touch=(pointerId,clientX,clientY)=>({pointerId,clientX,clientY,button:0});
cv.onpointerdown(touch(1,220,140));cv.onpointermove(touch(1,315,190));
const dragged=check();assert.notDeepEqual(dragged,initial);
cv.onpointerdown(touch(2,100,110));cv.onpointermove(touch(2,40,110));assert.notDeepEqual(check(),dragged);
events.pointerup(touch(1));events.pointercancel(touch(2));
control('reset').onclick();assert.deepEqual(check(),initial);
events.wheel({deltaY:100,preventDefault(){}});assert.notDeepEqual(check(),initial);
cv.ondblclick();assert.deepEqual(check(),initial);
key.keydown({key:'ArrowLeft'});check();assert.equal(control('place').textContent,'By candlelight');
key.keydown({key:'Home'});reduce.matches=true;changes.reduce();assert.deepEqual(check(),initial);assert(!frames.size);
control('audio').onclick();assert.equal(seen['aria-pressed'],'true');
doc.hidden=true;changes.visibilitychange();assert(!frames.size);
doc.hidden=false;changes.visibilitychange();check();
events.webglcontextlost({preventDefault(){}});assert(control('ride').disabled&&!control('failed').hidden);
console.log('Nine poses, drag, pinch, zoom, reset, keys, motion preference, sound state and fallback passed.');
