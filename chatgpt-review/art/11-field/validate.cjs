// Simulated rAF, modal state and buffer uploads. The real WebGL shaders are separately exercised under Mesa OpenGL ES.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
process.chdir(__dirname);
const html=fs.readFileSync('Yew-Take-the-Field.html','utf8');
const js=html.split('<script>')[1].split('</script>')[0];
const code=js.slice(js.indexOf('function shafts('),js.indexOf('function installSound()'));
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
const env={passage:null,document:doc,console,window:{addEventListener(){}},devicePixelRatio:2,Blob:class{constructor(s){source=s.join('')}},
 URL:{createObjectURL:()=>'test',revokeObjectURL(){}},Worker:class{constructor(){worker=this}terminate(){}},
 requestAnimationFrame:f=>{frames.set(++req,f);return req},cancelAnimationFrame:i=>frames.delete(i)};
const step=now=>{let batch=Array.from(frames);frames.clear();for(const [id,f] of batch)f(now)};
vm.runInNewContext(code+'\nthis.hall=installHall(()=>{});this.view=pavilionCamera;this.proj=projectedPlaces;this.ui=drawInsignia;',env);
const hall=env.hall;
hall.sync(true,'agincourt',false);assert(hall.pan()&&!hall.available());
vm.runInNewContext(source,{postMessage:data=>worker.onmessage({data})});
assert(hall.available());assert(n>300000);
step(1);step(1200);assert(hall.pan());step(2320);assert(!hall.pan());assert.equal(seen.focus,'pin-agincourt');
hall.choose('march');step(2371);assert(uniforms.march[0]<.12);
for(let i=0;i<50;i++)step(2400+40*i);
assert.equal(uniforms.march[0],1);
hall.choose('crecy');step(4480);assert(uniforms.march[0]<0);
hall.sync(false,'crecy',false);assert(!frames.size);
hall.sync(true,'agincourt',false);assert(hall.pan());hall.jump();step(5000);assert(!hall.pan());
hall.sync(false,'agincourt',false);hall.sync(true,'march',true);step(5400);
assert(!frames.size&&!hall.pan());assert.equal(uniforms.march[0],1);
hall.sync(false,'march',true);hall.sync(true,'harfleur',false,true);step(6100);assert(!hall.pan());
doc.hidden=true;step(6500);assert(!frames.size);
console.log(n/3+' triangles, '+paints+' draws. Entry, skip, map return, reduced motion, visibility, trail and workers passed.');
const sizes=[[320,568],[390,845,47,34],[430,932,59,34],[360,740],[768,1024],[1024,768],[568,320],[960,540],[667,375],[812,375,0,21],[1280,720],[1440,900],[360,640],[280,520],[375,667],[393,852],[320,480],[414,896],[390,844],[1366,768],[384,854],[428,926],[844,390],[720,480],[1080,2340],[1920,1080]];
let trials=0;
for(const [w,h,safeTop=0,safeBottom=0] of sizes){
 const c=createCanvas(w,h).getContext('2d');
 const points=env.proj(env.view(w,h,0));let first;
 for(const selected of ['agincourt','march','crecy','harfleur']){
  const rects=env.ui(c,w,h,{points,selected,safeTop,safeBottom,won:{crecy:true,harfleur:true}});
  if(first)assert.deepEqual(rects,first);else first=rects;
  const all=Object.values(rects);assert.equal(all.length,6);
  for(let i=0;i<all.length;i++){
   const [x,y,W,H]=all[i];
   assert(W>=43.99&&H>=43.99&&x>=-.1&&y>=-.1&&x+W<=w+.1&&y+H<=h+.1,[w,h,...all[i]]);
   for(const [a,b,A,B] of all.slice(i+1))assert(x+W<=a+.02||a+A<=x+.02||y+H<=b+.02||b+B<=y+.02,[w,h,i,x,y,W,H,a,b,A,B]);
  }
  trials++
 }
}
console.log(trials+' layout states passed, including won indicators.');
