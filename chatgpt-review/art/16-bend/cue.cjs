'use strict';
// Read the live shot objects on consecutive frames of the offline capture.
// Never register a hook or write to the simulation. Discard stale cues at cuts.
const {replay}=require('./replay.cjs');
const fps=24,events=[],frames=[];
const recent=new Set(),beats=new Map();
let oldTime=-1,oldGame=null,air=new Set();
for(const f of replay()){
 const {g}=f, i=frames.length, dt=g.t-oldTime;
 const cut=(oldGame!==g||dt<0||dt>.21);
 const {x:cx=g.W/2,y:cy=g.H/2,span=g.W}=f.camera||{};
 function spacing(x,y){
   const pan=Math.max(-.86,Math.min(.86,1.64*(x-cx)/span));
   const scale=Math.max(.24,Math.min(1.18,Math.sqrt(10/span)/
     (1+.27*Math.abs(x-cx)/span+.53*Math.abs(y-cy)/span)));
   return [pan,scale]
 }
 function cue(kind,x=cx,y=cy,v=1,offset=0){
   const [pan,level]=spacing(x,y);
   events.push([i/fps+offset,kind,pan,v*level])
 }
 if(cut){air.clear();recent.clear();beats.clear()}
 const fired=new Set();
 for(const sh of g.shots)if(!sh.done&&sh.t>=0){
   fired.add(sh);
   if(!air.has(sh)&&(!cut||sh.t<.065))
     cue(sh.arrowId==='bolt'?'bolt':'bow',sh.x0,sh.y0,1,-Math.min(1,sh.t/(dt||1))/fps);
 }
 for(const sh of air)if(!fired.has(sh)&&sh.done){
   cue('land',sh.tx,sh.ty,sh.a?.splash?1.45:1,-Math.min(1,(sh.t-sh.T)/(dt||1))/fps)
 }
 air=fired;
 for(const name of ['placed','upgraded','destroyed','volley','wave-start','wave-cleared','killed']){
   const entry=g.recent?.[name];if(!entry||recent.has(entry))continue;
   recent.add(entry);
   if(g.t-entry.t>(cut ? .06 : dt+.005))continue;
   const u=entry.data?.s?.unit?entry.data.s:entry.data;
   const kind=name==='placed'?(u.unit==='stakes'?'stake':'deploy'):
     name==='wave-start'?'horn':name==='wave-cleared'?'clear':
     name==='killed'&&u.def.move==='horse'?'mountedFall':name;
   cue(kind,u.x,u.y)
 }
 let horses=0,men=0,sumX=0;
 for(const e of g.enemies){
   if(e.dead||Math.hypot(e.vx,e.vy)<.07)continue;
   const mounted=e.move==='horse';
   if(mounted){horses++;sumX+=e.x}else men++;
   // Match the actor rig's ground-contact phase across playback speeds.
   const size=e.type==='banner'?.63:e.def.heavy?.58:.535;
   const phase=mounted?e.step*1.85/27:e.step/(6*1.44*size);
   const prev=beats.get(e.id);beats.set(e.id,phase);
   if(prev==null||phase<=prev||phase-prev>.9)continue;
   const contacts=mounted?[[0,.93],[.125,.67],[.36,1],[.5,.78]]:[[0,1],[.5,.88]];
   for(const [step,strength] of contacts){
     const last=Math.floor(phase-step)+step;
     if(last>prev)cue(mounted?'hoof':'boot',e.x,e.y,
       strength*(e.bogged ? .68 : 1)/(1+(mounted ? .21 : .10)*Math.max(0,(mounted?horses:men)-1)),
       -(phase-last)/(phase-prev)/fps)
   }
 }
 frames.push([g.D.WEATHER[g.weather]?.wet||0,horses,men,spacing(sumX/(horses||1),cy)[0]]);
 oldTime=g.t; oldGame=g;
}
events.sort((a,b)=>a[0]-b[0]);
if(!frames.length||!events.every(a=>[a[0],a[2],a[3]].every(Number.isFinite)))throw Error('Invalid shot timeline');
process.stdout.write(JSON.stringify({fps,frames,events}));
