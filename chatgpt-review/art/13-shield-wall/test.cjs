// Run after pack.py and export.cjs from the directory containing the artifacts.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync('Yew-The-Shield-Wall.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
new vm.Script(code);
const clean=code.slice(0,code.indexOf('(async function(){'));
const {models,media,frame,order,outcome,loose,rehearsal,orders,outlook,flight,shieldUp,foot,troops,bowList,bolt}=vm.runInNewContext(clean+'\n;({models,media,frame,order,outcome,loose,rehearsal,orders,outlook,flight,shieldUp,foot,troops,bowList,bolt})');
const M=models(zlib.gunzipSync(Buffer.from(media.quiver,'base64')).buffer),s=rehearsal();
for(const m of M.meshes){
 assert(m.v.every(Number.isFinite));assert(m.ind.every(i=>i<m.v.length/14))
}
assert.equal(troops.length,27);assert.equal(bowList.length,18);
assert.equal(troops.filter(h=>h.bearer).length,3);
assert.equal(s.shots.length,4);assert.equal(s.shots.filter(q=>q.block).length,1);
assert(s.shots[0].block);assert.equal(outcome(s,16).broken,3);assert(outcome(s,16).held);
assert.equal(outcome(order(),16).through,3);assert(!outcome(order(),15).done);
assert(!outcome(rehearsal(11),16).held);
let win=order();
for(const [t,lane] of [[2.1,1],[7.1,2],[9.8,0]]){
 const p=loose(win,t,lane);assert(p&&!p.block);
 assert.equal(outlook(win,t,lane),'Flying');assert.equal(outlook(win,p.at,lane),'Broken');
 assert(!loose(win,t+2.6,lane))
}
assert(outcome(win,11).held);assert.equal(win.shots.length,3);
const lost=order();
for(let t of [3.1,6.15,11.1,14.32])assert(loose(lost,t,0).block);
assert(!loose(lost,17,1));assert.equal(outcome(lost,16).through,3);
const early=order();
for(let lane of [-1,3,.5,NaN])assert(!loose(early,2,lane));
assert(!loose(early,1.6,0));assert(!loose(early,15,0));assert.equal(early.shots.length,0);
assert(loose(early,1.61,0));assert(!loose(early,4.13,1));assert(loose(early,early.ready,1));
let cases=0;
for(let i=161;i<=1520;i++)for(let j=0;j<3;j++){
 const t=i*.01,p=order(),cue=outlook(p,t,j),shot=loose(p,t,j);
 assert.equal(!shot,cue==='Too late');
 if(shot){
   assert.equal(shot.block,cue==='Guarded');
   assert.equal(shot.block,shieldUp(j,t+flight(t))>.5);
   assert(!loose(p,t,2-j));assert.equal(p.shots.length,1)
 }
 cases++
}
for(const h of troops){
 const start=s.defeated[h.lane];
 assert(foot(s,h,start+1).stumble>=0);
 if(h.rank===0)assert.equal(foot(s,h,start+1).drop,1);
 else assert(foot(s,h,start+4).x>foot(s,h,start+3).x)
}
const blocked=s.shots[0];
for(const b of bowList.slice(0,6)){
 const a=bolt(s,blocked,b,blocked.at+.3,[]),z=bolt(s,blocked,b,blocked.at+1.7,[]);
 assert(!a[5]&&!z[5]);assert(a[0]>z[0]+1)
}
console.log(cases,'release times and lanes, blocked arrows, withdrawal, three- and four-shot wins and losses passed');

const glb=fs.readFileSync('Yew-Man-at-Arms.glb');
assert.equal(glb.toString('ascii',0,4),'glTF');assert.equal(glb.readUInt32LE(4),2);
assert.equal(glb.readUInt32LE(8),glb.length);
const end=20+glb.readUInt32LE(12),g=JSON.parse(glb.toString('utf8',20,end));
assert.equal(g.skins[0].joints.length,17);assert.equal(g.materials.length,2);
assert.deepEqual(g.animations.map(a=>a.name).sort(),['Brace','Kneel','March','Stumble']);
const tris=g.meshes[0].primitives.reduce((n,p)=>n+g.accessors[p.indices??p.attributes.POSITION].count/3,0);
assert.equal(tris,6251);
for(const a of g.animations){
 assert.equal(new Set(a.channels.map(c=>c.target.node)).size,17);
 for(const obj of a.samplers){
  const input=g.accessors[obj.input],output=g.accessors[obj.output];
  assert.equal(input.count,97);assert.equal(input.count,output.count);
  const view=g.bufferViews[output.bufferView],offset=end+8+(view.byteOffset||0)+(output.byteOffset||0);
  const n=output.type==='VEC4'?4:3,values=new Float32Array(glb.buffer,glb.byteOffset+offset,n*output.count);
  assert(values.every(Number.isFinite));
  if(a.name!=='Kneel'){
   const sign=n===4&&values[3]*values.at(-1)<0?-1:1;
   for(let i=0;i<n;i++)assert(Math.abs(values[i]-sign*values.at(i-n))<.0001)
  }
 }
}
console.log('GLB rig, four animation tracks and clip loops passed');
let layouts=0;
for(const [w,h] of [[320,568],[360,740],[390,845],[844,390],[1024,768],[1440,900],[568,320],[375,667],[412,915],[430,932]]){
 const c=createCanvas(w,h).getContext('2d'),top=h>720?47:0,bottom=h>720?34:0;
 for(const [phase,t] of [['intro',0],['play',.1],['play',2.9],['play',3.5],['play',5.9],['pause',6],['play',9.1],['play',12.5],['play',14.8],['end',16]]){
  const hits=orders(c,w,h,{phase,t,s:rehearsal(t),mode:'watch',top,bottom});
  const rects=Object.values(hits);
  if(t===2.9)assert(hits.lane0&&hits.lane1&&hits.lane2);
  if(t===3.5)assert(!hits.lane0&&!hits.lane1&&!hits.lane2);
  for(const [i,[x,y,W,H,label]] of rects.entries()){
   assert(W>=44&&H>=44&&x>=0&&y>=top&&W+x<=w&&H+y<=h-bottom,[label,x,y,w,h].join());
   for(const [a,b,r,d] of rects.slice(i+1))assert(x+W<=a||a+r<=x||y+H<=b||b+d<=y,[w,h,phase,t,label].join())
  }
  layouts++
 }
}
console.log(layouts,'HUD layouts passed');
let frames=0;
for(const mode of ['film','watch','ridge','entry'])for(let i=0;i<432;i+=mode==='entry'?432:4){
 const [w,h]=mode==='film'?[960,540]:[480,1040];
 const {poses,draws,uniforms}=frame(M,s,i/24,w,h,mode);
 assert(poses.every(Number.isFinite));assert(Object.values(uniforms).every(a=>a.every(Number.isFinite)));
 assert(draws.length&&draws.every(d=>d.origin.concat(d.style).every(Number.isFinite)&&M.meshes[d.id]));
 frames++
}
console.log(frames,'render commands passed');

async function interaction(){
 const w=390,h=845,events={},buttons=[],ink=createCanvas(w,h),field={addEventListener(){}},status={};
 let run,now=0,capture;
 const document={querySelector:k=>({'#ink':ink,'#field':field,output:status})[k],
   createElement:()=>({setAttribute(k,v){this[k]=v},dataset:{},style:{}}),
   addEventListener(k,f){events[k]=f},body:{appendChild:b=>buttons.push(b)},fonts:{load:async()=>{}}};
 const win={addEventListener(k,f){events[k]=f}};
 const ctx={document,window:win,console,matchMedia:()=>({matches:false}),devicePixelRatio:1,innerWidth:w,innerHeight:h,
  requestAnimationFrame:f=>run=f,getComputedStyle:()=>({}),observe:state=>capture=state};
 await vm.runInNewContext(code.replace('painter(field,media)','Promise.resolve(()=>{})').replace('function hud(){','function hud(){observe(state);'),ctx);
 assert(status.hidden);
 const [begin,left,centre,right,cam,pause,resume,sound,restart,back]=buttons;
 const advance=s=>{const until=now+s;while(now<until){now=Math.min(until,now+.09);run(now*1000)}};
 const key=key=>events.keydown({key});
 sound.onclick();assert(capture.mute);begin.onclick();advance(.2);
 assert(left.hidden);key('2');assert(!capture.s.shots.length);
 pause.onclick();const mark=capture.t;advance(.5);assert.equal(capture.t,mark);
 resume.onclick();advance(.15);cam.onclick();assert.equal(capture.mode,'ridge');key('v');assert.equal(capture.mode,'watch');
 for(const [t,b] of [[3.1,left],[6.3,centre],[9.7,left],[13,right]]){
   advance(t-capture.t);assert(!b.hidden);b.onclick();assert(b.hidden);
 }
 advance(3);assert.equal(capture.phase,'end');assert(outcome(capture.s,16).held);
 restart.onclick();advance(16);assert.equal(capture.phase,'end');assert.equal(outcome(capture.s,16).through,3);
 back.onclick();assert.equal(capture.phase,'intro');begin.onclick();advance(.2);events.blur();assert.equal(capture.phase,'pause');
 key('Escape');advance(2);key('2');assert.equal(capture.s.shots.length,1);
 document.hidden=true;events.visibilitychange();assert.equal(capture.phase,'pause');
 console.log('Simulated mute, button and keyboard input, pause/resume, camera, win, retry, defeat, withdraw and focus loss passed')
}
interaction().catch(err=>{console.error(err);process.exitCode=1});

