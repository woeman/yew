'use strict';
// Live build invariants and GPU submission tests. Run build.py first.
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const file=n=>fs.readFileSync(n,'utf8');
const prior=fs.existsSync('../b15/Yew-From-Table-to-Field.html')?'../b15':'../15-table-to-field';
const before=file(prior+'/Yew-From-Table-to-Field.html'),after=file('Yew-The-Bend.html');
const payload=(s,k)=>JSON.parse(s.split('id="'+k+'">')[1].split('</script>')[0]);
const game=payload(after,'game'),old=payload(before,'game');
assert.equal(payload(before,'six'),payload(after,'six'));
const span=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j)};
for(const [a,b] of [['"src/engine/systems.js":','"src/render/canvas.js":'],['"data/index.js":',"loadModule('src/main.js');"]]){
 assert(span(game,a,b)===span(old,a,b),'Engine or definitions changed')
}
const script=span(game,'const modules = {',"loadModule('src/main.js');");
const load=vm.runInNewContext(script+'\n;loadModule',{structuredClone});
const {Renderer}=load('src/render/canvas.js'),r=Object.create(Renderer.prototype);
const engine=file('tmp/engine.js');
assert(game.includes(engine));
const {init,api}=require('./film.cjs'),M=init(),memories=new WeakMap();
let maps=new Set(),n=0,picks=0,top=0;
const camera=load('src/engine/camera.js');
const finite=a=>a.every(Number.isFinite);
function check(g){
 const current=g.mapId+'/'+g.terrainVersion;
 let rec=memories.get(g);
 if(!rec||rec.key!==current){
  const id=M.build(api.landscape16,g),land=M.meshes.pop();
  assert(finite(land.v)&&land.ind.every(i=>i<land.v.length/14));
  assert(g.mud.length<=512);
  rec={id,key:current};memories.set(g,rec);maps.add(g.mapId)
 }
 const before=[g.t,g.lives,g.arrows,g.silver,g.enemies.length,g.structs.length,g.shots.length,g.stats.kills];
 const order=[...camera.cameraViews(g).map(v=>v.id),'pursuit'];
 for(const [i,view] of order.entries()){
  const [w,h]=[[320,568],[390,844],[430,932],[532,720]][(n+i)%4];
  const pan={x:.22,y:.34};
  const target=view==='pursuit'?r.chase(g,pan):camera.cameraTarget(g,view,null,pan);
  Object.assign(r,{use3D:true,w,h,pad:{side:0,top:90,bottom:144},ui:{select:null}});
  r.setCamera(g,target,1/24,view==='field');
  assert(finite([r.s,r.sy,r.ox,r.oy])&&r.sy>0&&r.s>r.sy);
  if(view==='field')assert(r.ox>=-.01&&r.oy>=r.pad.top-.01&&r.oy+g.H*r.sy<=h-r.pad.bottom+.01);
  for(let j=0;j<g.W*g.H;j++){
   const x=j%g.W+.5,y=Math.floor(j/g.W)+.5;
   const v=r.toScreen(x,y),p=r.toWorld(v.x,v.y);
   assert(Math.hypot(p.x-x,p.y-y)<1e-8);picks++
  }
  const frame=api.frame16(M,rec.id,g,r,g.t,w,h,rec);
  assert(Object.values(frame.uniforms).every(finite));
  assert(frame.draws.every(d=>(d.id===rec.id||!!M.meshes[d.id])&&finite(d.origin)&&finite(d.style)));
  assert(frame.rows<=254&&finite(frame.poses.subarray(0,frame.rows*1024)));
  top=Math.max(top,frame.rows)
 }
 assert.deepEqual([g.t,g.lives,g.arrows,g.silver,g.enemies.length,g.structs.length,g.shots.length,g.stats.kills],before);
 n++
}
require('./qa.cjs').check(check);
assert.equal(maps.size,6);
console.log(n,'scene samples',picks,'round trips',top,'peak pose rows');
