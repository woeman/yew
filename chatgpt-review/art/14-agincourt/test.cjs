// Run node test.cjs after python3 pack.py. Test the code in the actual offline build.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {createCanvas}=require('@napi-rs/canvas');
const html=fs.readFileSync('Yew-Agincourt.html','utf8');
const code=html.split('<script>')[1].split('</script>')[0];
new vm.Script(code);
const clean=code.slice(0,code.indexOf('(async function(){'));
const api='models,media,frame,order,outcome,loose,rehearsal,orders,outlook,flight,shieldUp,foot,troops,bowList,bolt,horseList,riderAt,pass,deadline,cavalry';
const {models,media,frame,order,outcome,loose,rehearsal,orders,outlook,flight,shieldUp,foot,troops,bowList,bolt,horseList,riderAt,pass,deadline,cavalry}=vm.runInNewContext(clean+'\n;({'+api+'})');
for(const k of ['bed','replay','block','release','wheel','victory','breach','hit']){
 const wav=Buffer.from(media[k],'base64');
 assert.equal(wav.toString('ascii',0,4),'RIFF');
 assert.equal(wav.toString('ascii',8,12),'WAVE');
 assert.equal(wav.readUInt16LE(22),1);assert.equal(wav.readUInt32LE(24),22050);
 assert.equal(wav.readUInt16LE(34),16);
 if(k==='replay'||k==='bed')assert.equal(wav.length-44,24*2*22050)
}
assert.equal(horseList.length,12);assert.equal(troops.length,45);assert.equal(bowList.length,24);
assert.equal(troops.filter(h=>h.bearer).length,3);
const empty=order(),s=rehearsal();
assert(cavalry(empty,pass-.01));assert(!cavalry(empty,pass));
assert.equal(outcome(empty,pass-.01).through,0);
assert.equal(outcome(empty,pass).through,2);assert(!outcome(empty,deadline-.01).done);
assert.equal(outcome(empty,deadline).through,5);assert(outcome(empty,deadline).done);
assert.equal(s.shots.length,6);assert.equal(s.shots.filter(q=>q.block).length,1);
assert(s.shots[2].block);assert.equal(s.shots[2].lane,3);
assert.equal(outcome(s,21).broken,5);assert(outcome(s,21).held);
assert(!outcome(s,s.shots[5].at-.001).held);assert(outcome(s,s.shots[5].at).held);
const perfect=[[2.25,0],[5.15,1],[11.20,2],[14.46,4],[17.8,3]];
const win=order();
for(const [t,lane] of perfect){
 const hit=loose(win,t,lane);assert(hit&&!hit.block);
 assert.equal(outlook(win,t,lane),'Flying');assert.equal(outlook(win,hit.at,lane),'Broken');
 assert(!loose(win,t+2.6,lane))
}
assert.equal(win.shots.length,5);assert(outcome(win,21).held);
assert(cavalry(win,win.shots[1].at-.001));assert(!cavalry(win,win.shots[1].at));
const missed=order();
for(const [t,lane] of perfect.slice(1))assert(!loose(missed,t,lane).block);
assert.equal(outlook(missed,pass,0),'Through');
assert.equal(outcome(missed,21).broken,4);assert.equal(outcome(missed,21).through,1);
assert(!outcome(missed,21).held);assert(!loose(missed,21,0));
const exhausted=rehearsal(8.2);
for(const [t,lane] of [[10.60,4],[13.10,2],[15.47,3]])assert(loose(exhausted,t,lane).block);
assert.equal(outlook(exhausted,18.4,2),'Open');assert(!loose(exhausted,18.4,2));
assert.equal(exhausted.shots.length,6);assert.equal(outcome(exhausted,21).through,3);
const early=order();
for(const lane of [-1,5,.5,NaN,2])assert(!loose(early,2,lane));
for(const t of [NaN,Infinity,-1,1.52,pass-.01])assert(!loose(early,t,0));
assert(!loose(early,deadline-.01,3));assert.equal(early.shots.length,0);
assert(loose(early,early.ready,0));assert(!loose(early,early.ready-.001,1));assert(loose(early,early.ready,1));
let cases=0;
for(let i=153;i<=2100;i++){
 const t=i/100;
 for(const j of t<pass?[0,1]:[2,3,4]){
  const p=order(),cue=outlook(p,t,j),shot=loose(p,t,j);
  assert.equal(!shot,cue==='Too late'||cue==='Through');
  if(shot){
    assert.equal(shot.block,cue==='Guarded');
    assert.equal(shot.block,shieldUp(j,t+flight(t,j))>.5);
    assert(shot.at<(j<2?pass:deadline));
    assert(!loose(p,t,j<2?1-j:j===4?2:j+1));assert.equal(p.shots.length,1)
  }
  cases++
 }
}
for(const h of horseList){
 const at=s.defeated[h.lane];
 assert(riderAt(s,h,at-.5).x>riderAt(s,h,at).x);
 assert(riderAt(s,h,at+.55).brake>0);
 assert(riderAt(s,h,at+4).x>riderAt(s,h,at+3).x)
}
for(const h of troops){
 const at=s.defeated[h.lane];
 assert(foot(s,h,at+.32).stumble>0||h.rank>1);
 if(h.rank===0)assert.equal(foot(s,h,at+1).drop,1);
 else if(h.rank>1)assert(foot(s,h,at+4).x>foot(s,h,at+3).x)
}
const blocked=s.shots[2];
for(const b of bowList.slice(0,6)){
 const a=bolt(s,blocked,b,blocked.at+.3,[]),z=bolt(s,blocked,b,blocked.at+1.7,[]);
 assert(!a[5]&&!z[5]);assert(a[0]>z[0]+1)
}
console.log(cases,'release cases, five- and six-shot wins, losses, blocked arrows, turns and retreats passed');
let layouts=0;
for(const [w,h] of [[320,568],[360,740],[390,845],[844,390],[1024,768],[1440,900],[568,320],[375,667],[412,915],[430,932]]){
 const c=createCanvas(w,h).getContext('2d'),top=h>720?47:0,bottom=h>720?34:w>h?21:0,left=w>h?44:0,right=left;
 for(const [phase,t] of [['intro',0],['play',.1],['play',1.9],['play',3.5],['play',4.9],['pause',6],['play',7.8],['play',8.9],['play',12.5],['play',14.3],['play',19],['end',21.6],['film',15]]){
  const hits=orders(c,w,h,{phase,t,s:rehearsal(t),mode:phase==='film'?'film':'watch',top,bottom,left,right});
  const rects=Object.values(hits);
  if(t===1.9)assert(hits.lane0&&hits.lane1&&!hits.lane2);
  if(t===4.9)assert(!hits.lane0&&hits.lane1);
  if(t===7.8)assert(!hits.lane0&&!hits.lane1&&hits.lane2&&hits.lane3&&hits.lane4);
  if(t===3.5||t===8.9||t===19)assert(!Object.keys(hits).some(id=>id.startsWith('lane')));
  if(phase==='film')assert.deepEqual(Object.keys(hits).sort(),['back','sound']);
  for(const [i,[x,y,W,H,label]] of rects.entries()){
   assert(W>=44&&H>=44&&x>=left&&y>=top&&W+x<=w-right&&H+y<=h-bottom,[label,x,y,w,h].join());
   for(const [a,b,r,d] of rects.slice(i+1))assert(x+W<=a||a+r<=x||y+H<=b||b+d<=y,[w,h,phase,t,label].join())
  }
  layouts++
 }
}
console.log(layouts,'HUD layouts passed');
const M=models(zlib.gunzipSync(Buffer.from(media.quiver,'base64')).buffer);
for(const m of M.meshes){
 assert(m.v.every(Number.isFinite));assert(m.ind.every(i=>i>=0&&i<m.v.length/14))
}
let frames=0,peak=0;
for(const mode of ['film','watch','ridge','entry'])for(const [w,h] of [[960,540],[480,1040]]){
 for(let i=0;i<(mode==='entry'?1:30);i++){
   const t=i*.80,reduced=i%6===4;
   const {poses,draws,uniforms}=frame(M,mode==='ridge'?empty:rehearsal(t),t,w,h,mode,reduced);
   assert.equal(poses.length,96*1024);assert(poses.every(Number.isFinite));
   assert(Object.values(uniforms).every(a=>a.every(Number.isFinite)));
   const rows=new Set();
   assert(draws.length);
   for(const d of draws){
     assert(Number.isInteger(d.id)&&M.meshes[d.id],mode+' draw at '+t);
     assert.equal(d.origin.length,4);assert.equal(d.style.length,4);
     assert(d.origin.concat(d.style).every(Number.isFinite));
     const [kind,row]=d.style;
     if(kind===2||kind===3){
       assert(Number.isInteger(row)&&row>=0&&row<96&&!rows.has(row));
       assert(poses.subarray(row*1024,(row+1)*1024).some(v=>v!==0));rows.add(row)
     }
   }
   peak=Math.max(peak,rows.size);frames++
 }
}
assert(peak>64&&peak<=81);
console.log(frames,'render command sets passed with',peak,'simultaneous pose rows');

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
 const [begin,l,r,left,centre,right,cam,pause,resume,sound,restart,back,film]=buttons;
 const advance=s=>{const until=now+s;while(now<until){now=Math.min(until,now+.11);run(now*1000)}};
 const key=key=>events.keydown({key});
 sound.onclick();assert(capture.mute);begin.onclick();advance(.2);
 assert(l.hidden);key('2');assert(!capture.s.shots.length);
 pause.onclick();const mark=capture.t;advance(.5);assert.equal(capture.t,mark);
 resume.onclick();advance(.15);cam.onclick();assert.equal(capture.mode,'ridge');key('v');assert.equal(capture.mode,'watch');
 for(const [t,b,k] of [[2.25,l,'1'],[5.15,r],[8.1,centre],[11.2,left,'1'],[14.46,right,'3'],[17.8,centre,'2']]){
   advance(t-capture.t);assert(!b.hidden);if(k)key(k);else b.onclick();assert(b.hidden)
 }
 advance(4);assert.equal(capture.phase,'end');assert(outcome(capture.s,21).held);
 restart.onclick();advance(22);assert.equal(capture.phase,'end');assert.equal(outcome(capture.s,21).through,5);
 back.onclick();assert.equal(capture.phase,'intro');
 film.onclick();advance(9);assert.equal(capture.phase,'film');assert.equal(capture.s.shots.length,3);
 back.onclick();assert.equal(capture.phase,'intro');assert.equal(capture.mode,'watch');
 film.onclick();advance(.4);key('Escape');assert.equal(capture.phase,'intro');
 film.onclick();advance(24.5);assert.equal(capture.phase,'intro');assert.equal(capture.mode,'watch');
 begin.onclick();advance(.2);events.blur();assert.equal(capture.phase,'pause');
 key('Escape');advance(2);key('2');assert.equal(capture.s.shots.length,1);
 document.hidden=true;events.visibilitychange();assert.equal(capture.phase,'pause');
 console.log('Simulated mute, input, pause, camera, win, loss, retry, film, withdrawal and focus loss passed')
}
interaction().catch(err=>{console.error(err);process.exitCode=1});
