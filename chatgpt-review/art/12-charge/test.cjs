const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),zlib=require('zlib');
const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync('Yew-The-First-Charge.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
new vm.Script(code);
const clean=code.slice(0,code.indexOf('(async function(){'));
const {models,media,frame,order,outcome,nock,loose,rehearsal,orders,distance,standing}=vm.runInNewContext(clean+'\n;({models,media,frame,order,outcome,nock,loose,rehearsal,orders,distance,standing})');
let M=models(zlib.gunzipSync(Buffer.from(media.quiver,'base64')).buffer),s=rehearsal();
for(let m of M.meshes){assert(m.v.every(Number.isFinite));assert(m.ind.every(i=>i<m.v.length/14))}
for(let [w,h] of [[320,568],[360,740],[390,845],[844,390],[1024,768],[1440,900],[568,320],[375,667],[412,915],[430,932]]){
 const c=createCanvas(w,h).getContext('2d');
 for(let [phase,t] of [['intro',0],['play',.1],['play',2.9],['play',3.5],['play',5],['pause',6],['play',9.89],['end',14]]){
  let hits=orders(c,w,h,{phase,t,s,mode:'watch',top:h>720?47:0,bottom:h>720?34:0});
  let rects=Object.values(hits);
  for(let [i,[x,y,W,H,label]] of rects.entries()){
   assert(W>=44&&H>=44&&x>=0&&y>=0&&W+x<=w&&H+y<=h,[label,x,y,w,h].join());
   for(let [a,b,r,d] of rects.slice(i+1))assert(x+W<=a||a+r<=x||y+H<=b||b+d<=y,[w,h,phase,t,label].join())
  }
 }
}
console.log('80 layouts checked');
for(let mode of ['film','watch','ridge'])for(let i=0;i<=384;i+=3){
 const {poses,draws,uniforms}=frame(M,s,i/24,480,1040,mode);
 assert(poses.every(Number.isFinite));assert(Object.values(uniforms).every(a=>a.every(Number.isFinite)));
 assert(draws.every(d=>d.origin.concat(d.style).every(Number.isFinite)&&M.meshes[d.id]));
}
assert.equal(outcome(s,16).broken,14);assert.equal(outcome(s,16).held,true);
assert.equal(outcome(order(),16).through,14);
let first=order();nock(first,0);loose(first,.08);assert.equal(first.shots.length,0);
let short=order();for(let t of [1.35,4.1,6.3]){assert(nock(short,t-1.25));loose(short,t)}
assert(!outcome(short,16).held);
for(let i=0;i<240;i++){
 let p=order(),t=1.25+i/48;nock(p,0);let v=loose(p,t);
 if(distance(order(),t)<=66)assert(v.targets.length>=5);
 assert.equal(nock(p,t+.15),false)
}
console.log('387 rendered command sets, 240 timing boundaries and success/failure states checked');
async function interaction(){
 const w=390,h=845,events={},buttons=[],ink=createCanvas(w,h),field={},status={},c=ink.getContext('2d');
 let run,now=0;
 let document={querySelector:k=>({'#ink':ink,'#field':field,output:status})[k],
   createElement:()=>({setAttribute(k,v){this[k]=v},dataset:{},style:{},setPointerCapture(){}}),
   addEventListener(k,f){events[k]=f},body:{appendChild:b=>buttons.push(b)},fonts:{load:async()=>{}}};
 let win={addEventListener(k,f){events[k]=f}};
 let capture;
 let ctx={document,window:win,console,matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:w,innerHeight:h,
  requestAnimationFrame:f=>run=f,getComputedStyle:()=>({}),observe:state=>capture=state};
 field.addEventListener=()=>{};
 await vm.runInNewContext(code.replace('painter(field,media)','Promise.resolve(()=>{})').replace('function hud(){','function hud(){observe(state);'),ctx);
 assert(status.hidden);
 const [begin,fire,cam,pause,resume,sound,restart,back]=buttons;
 const advance=s=>{let until=now+s;while(now<until){now=Math.min(until,now+.09);run(now*1000)}};
 sound.onclick();assert(capture.mute);begin.onclick();advance(.15);
 const tap={pointerId:4,button:0};
 fire.onpointerdown(tap);advance(.5);fire.onpointercancel(tap);fire.onpointerup(tap);assert(!capture.s.shots.length);
 fire.onpointerdown(tap);pause.onclick();advance(.5);resume.onclick();fire.onpointerup(tap);advance(.15);assert(!capture.s.shots.length);
 cam.onclick();assert.equal(capture.mode,'ridge');cam.onclick();
 for(let t of [3.35,6.35,8.95]){
   advance(t-1.52-capture.t);fire.onpointerdown(tap);advance(1.52);fire.onpointerup(tap);fire.onlostpointercapture(tap);
 }
 advance(5);assert.equal(capture.phase,'end');assert(outcome(capture.s,15).held);
 restart.onclick();advance(14);assert.equal(capture.phase,'end');assert(!outcome(capture.s,15).held);
 back.onclick();assert.equal(capture.phase,'intro');begin.onclick();advance(.2);events.blur();assert.equal(capture.phase,'pause');
 console.log('Simulated events passed for muted start, cancel, pause mid-draw, camera, victory, retry, defeat, withdraw and blur')
}
interaction().catch(err=>{console.error(err);process.exitCode=1});
