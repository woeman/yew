// Original game objects remain the source of truth. No change to shot timings.
function fieldCue(name,level=1,worldX){
 try{
  const fn=window.parent.playField;
  if(!fn||!window.parent.fieldSound?.()||document.hidden)return;
  if(name==='stop')return fn.stop();
  fn(name,level,worldX===undefined?0:2*worldX/G.W-1)
 }catch{} // A standalone or isolated frame can always run silently.
}
function soundHooks(g){
 Y.on(g,'placed',s=>fieldCue(s.unit==='stakes'?'stake':'deploy',1,s.x));
 Y.on(g,'upgraded',({s})=>fieldCue('deploy',.8,s.x));
 Y.on(g,'volley',s=>fieldCue('volley',1,s.x));
 Y.on(g,'wave-start',()=>fieldCue('horn',.77));
}
let sounding=new Set(),lastHoof=-1;
function fieldListen(g,clock){
 if(g.paused||view.layer||document.hidden)return;
 const shots=new Set();
 for(const sh of g.shots)if(sh.t>=0&&!sh.done){
   shots.add(sh);
   if(!sounding.has(sh))fieldCue('bow',.79,sh.x0)
 }
 for(const sh of sounding)if(!shots.has(sh)&&sh.done)fieldCue('impact',.83,sh.tx);
 sounding=shots;
 if(g.phase==='wave'&&clock-lastHoof>=.55){
   const horse=g.enemies.find(e=>e.move==='horse'&&!e.dead&&!e.bogged&&Math.hypot(e.vx,e.vy)>.08);
   if(horse){lastHoof=clock;fieldCue('hooves',.88,horse.x)}
 }
}
