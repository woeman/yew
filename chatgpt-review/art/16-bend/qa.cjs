'use strict';
const assert=require('node:assert/strict'),{loadEngine,replay,COUNT}=require('./replay.cjs');
// node qa.cjs exercises all eight modes and replays the film twice.
// node qa.cjs --compare adds a second March with no rear guard.
// These tests run engine calls and camera targets. They do not exercise DOM or GPU code.
function check(inspect){
 const {Y,D,A,S,camera}=loadEngine(),seen=new Set;
 let rounds=0;
 const compare=process.argv.includes('--compare');
 const modes=Object.keys(D.MODES);
 if(compare)modes.push('march');
 for(const [i,mode] of modes.entries()){
  const rearGuard=!compare||i<modes.length-1;
  if(!rearGuard)console.log('Repeat the March without a rear guard');
  const g=Y.createGame(D,mode,{seed:1346});
  const routes=()=>{
   for(const move of ['foot','horse']){
    const f=A.getField(g,move,'goal');
    for(const i of g.goals)assert.equal(f[i],0);
    for(const i of Object.values(g.spawns).flat())assert(Number.isFinite(f[i])&&f[i]>0);
   }
   for(const v of camera.cameraViews(g)){
    const {x,y,span}=camera.cameraTarget(g,v.id);
    assert(x>=0&&x<=g.W&&y>=0&&y<=g.H&&span>0)
   }
  };
  const place=(u,x,y)=>{
   assert(g.mode.units.includes(u));
   const s=Y.placeStruct(g,u,x,y);assert(s);
   assert.equal(g.sAt[y*g.W+x],s);assert(!Y.canPlace(g,u,x,y).ok);return s
  };
  const row=(unit,y,cells)=>{for(const x of cells)if(Y.canPlace(g,unit,x,y).ok)place(unit,x,y)};
  do{
   if(g.phase==='pack'){
    assert(Y.packAndMarch(g).length);assert(g.reserve.length)
   }
   routes();seen.add(g.mapId);
   const [y,...xs]={
    agincourt:[16,4,7,3,8,5,6],crecy:[19,5,6,4,7],poitiers:[16,4,7,3,8,5,6],
    harfleur:[17,4,7,3,8],somme:[14,4,5,7,9,10,11],peronne:[13,2,3,4,7,8,9]
   }[g.mapId];
   const n=g.waveIndex+2,siege=mode==='harfleur';
   const unit=siege?'crossbows':'archers',up=siege?'crankDraw':'heavyBows';
   if(g.side==='french-attack'){
    assert(!Y.startWave(g));assert(g.mode.sendable.includes('knight'));
    assert(Y.addToMuster(g,'knight',15));assert.equal(g.silver,0)
   }else if(n===1){
    const first=place(unit,xs.shift(),y),before=first.s.attack;
    assert(first.def.upgrades.includes(up));assert(Y.upgradeStruct(g,first,up));
    assert(siege?first.s.attack.reload<before.reload:first.s.attack.range>before.range);
    row(unit,y,xs);
    if(g.hero)Y.moveHero(g,5.5,y-1.5)
   }
   if(mode==='march'){
    if(rearGuard&&n===3&&g.mapId==='agincourt'){
     row(unit,24,[2,9,3,8,4,7,5,6]);Y.moveHero(g,2.5,25.5)
    }
    if(n===2)row(unit,y,xs);
    if(n>=2||g.stageIndex>0){
     row('stakes',y-2,[4,5,6,7,3,8]);
     for(const s of g.structs)if(s.unit==='archers'&&!s.upgrades.draw)Y.upgradeStruct(g,s,'draw')
    }
   }
   routes();
   for(let t=0;t<180;t++)Y.update(g,1/30);
   inspect?.(g);assert(Y.startWave(g));++rounds;let tick=0;
   const tiles=new Set,missiles=new Set;
   while(g.phase==='wave'&&g.waveT<200){
    Y.update(g,1/30);
    if(g.pendingDecision)S.resolveDecision(g,'keep');
    if(inspect&&++tick%127===0)inspect(g);
    for(const s of g.shots)missiles.add(s);
    for(const e of g.enemies){
     assert(Number.isFinite(e.x)&&Number.isFinite(e.y));tiles.add(A.tileAt(g,e.x,e.y))
    }
   }
   assert.notEqual(g.phase,'wave');assert(tiles.size>5);
   // Without a rear guard, raiders can walk straight into the baggage before the line can shoot.
   if(rearGuard||g.mapId!=='agincourt'||n!==3)assert(missiles.size);
   else assert.equal(missiles.size,0);
   console.log(mode,g.mapId,n,missiles.size,'projectiles',g.result||g.phase,
    g.side==='french-attack'?g.through+' through':g.lives+' lives')
  }while(mode==='march'&&!g.result);
  if(['march','sandbox'].includes(mode))assert.equal(g.result,'victory');
  if(mode==='french')assert.equal(g.through,14);
  if(mode==='march')assert.equal(g.lives,rearGuard?14:12)
 }
 assert.equal(rounds,compare?27:17);assert.equal(seen.size,Object.keys(D.MAPS).length);
 function snapshot({camera,view,tap,focus,caption,g}){
  if(focus)assert(g.structs.some(s=>s.id===focus&&!s.dead));
  if(tap)assert(tap[0]>=0&&tap[1]>=0&&tap[0]<=g.W&&tap[1]<=g.H);
  return JSON.stringify([camera,view,tap,focus,caption,g.t,g.waveT,g.waveIndex,g.phase,g.silver,g.arrows,
   g.lives,g.stats,g.weather,g.hero,g.structs.map(s=>[s.id,s.unit,s.x,s.y,s.hp,s.upgrades,s.quiver,s.cd]),
   g.enemies.map(e=>[e.id,e.type,e.x,e.y,e.hp]),g.shots.map(s=>[s.arrowId,s.x,s.y,s.h])])
 }
 const frames=Array.from(replay(),snapshot);
 assert.equal(frames.length,COUNT);
 let index=0,last;
 for(const sample of replay()){
  assert.equal(snapshot(sample),frames[index++]);
  last=sample.g
 }
 assert.equal(last.waveIndex,2);assert.equal(last.lives,15);assert.equal(last.stats.kills,37);
 assert.equal(last.structs.filter(s=>s.unit==='stakes'&&!s.dead).length,1);
 assert.equal(index,COUNT);
 console.log(seen.size,'maps',rounds,'waves',index,'matching frames')
}
module.exports={check};if(require.main===module)check();
