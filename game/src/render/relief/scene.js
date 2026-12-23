import { sat } from './math.js';
import { forge } from './forge.js';
import { infantry, pointMesh } from './infantry.js';
import { harness } from './harness.js';
import { visor } from './visor.js';
import { shield, banner } from './shield.js';
import { destrier } from './destrier.js';
import { musterModels16, muster16 } from './actors.js';
import { worksModels16, works16 } from './works.js';
import { landscape16, landHeight16 } from './land.js';
// Shared projection for interactive rendering, picking, route forecasts and capture.
// Positions are in game tiles, with y reversed on the GPU so +Z remains vertical.
export function plan16(g,view,W,H,pad,previous,dt,snap=false){
 const w=W-2*pad.side,h=H-pad.top-pad.bottom;
 const slope=view.fit?.76:view.view==='line'?.52:view.view==='pursuit'?.55:.68;
 const fit=Math.min(w/g.W,h/(g.H*.76));
 const scale=view.fit?fit:Math.max(fit,Math.min(w/view.span,h/(slope*4)));
 const goal={x:view.x??g.W/2,y:view.y??g.H/2,s:scale,k:slope};
 const cam=!previous||snap?goal:{...previous};
 const a=1-Math.exp(-Math.max(0,dt)*(view.view==='pursuit'?4:6));
 for(const key in goal)cam[key]+=(goal[key]-cam[key])*a;
 const {s,k}=cam, sy=s*k;
 const clamp=(v,len,half)=>len<half*2?len/2:Math.max(half,Math.min(len-half,v));
 const cx=clamp(cam.x,g.W,w/(2*s)),cy=clamp(cam.y,g.H,h/(2*sy));
 return {w:W,h:H,cam,s,k,sy,ox:pad.side+w*.5-cx*s,oy:pad.top+h*.5-cy*sy,fitS:fit}
}
export function chase16(g,selection,pan,track){
 // Keep the subject across steps and renew on a kill. Do not sort the engine array.
 let e=track.subject;
 if(!e||e.dead||!g.enemies.includes(e)){
   const alive=g.enemies.filter(q=>!q.dead&&!q.routing);
   e=alive.find(q=>q.def.move==='horse')||alive.reduce((a,v)=>!a||v.y>a.y?v:a,null);
   track.subject=e
 }
 const o=e||(selection&&!selection.dead?selection:null)||g.structs.find(s=>s.unit==='archers')||g.hero;
 return {x:(o?.x??g.W/2)+pan.x,y:(o?.y??g.H*.58)+(e?.45:-.45)+pan.y,span:4.82,fit:false,view:'pursuit'}
}
export function cast16(data){
 const meshes=[],archer=infantry(data);
 function add(v,ind){
   if(!ind){ind=new Uint32Array(v.length/14);for(let i=0;i<ind.length;i++)ind[i]=i}
   meshes.push({v,ind});return meshes.length-1
 }
 function build(fn,...args){const G=forge();fn(G,...args);return add(G.finish().slice())}
 const M={meshes,build,
   square:build(G=>G.quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0],'#ffffff')),
   bows:add(archer.v,archer.ind),joints:archer.joints,
   men:[0,1,2,3,4,5].map(i=>build(G=>{let v=Math.min(3,i);harness(G,v);visor(G,v);shield(G,i%3);if(v===3)banner(G,i%3)})),
   mounts:[0,1,2].map(i=>build(destrier,i)),arrow:build(pointMesh),stone:build(G=>G.ball([0,0,0],[.13,.13,.13],'#524936',9,7,4))
 };
 Object.assign(M,musterModels16(build,archer,add),worksModels16(build));
 return M
}
export function frame16(M,land,g,p,t,width,height,mem={},quiet=false){
 const {s,sy,k,ox,oy,w,h}=p;
 const lift=Math.sqrt(1-k*k),weather=g.D.WEATHER[g.weather]||{};
 const lens=[2*s/w,2*sy/h,2*ox/w-1,1-2*oy/h];
 const uniforms={lens,up:[0,k,lift],dir:[0,lift,-k],eye:[6,-13,0],screen:[width,height],clock:[quiet?0:t],
  field:[g.W,g.H,weather.rain??weather.wet??0,g.light??1]};
 const poses=mem.poses??=new Float32Array(256*256*4),draws=[],shades=[];
 const add=(id,origin,style,alpha=false)=>draws.push({id,origin,style,alpha});
 const visible=(x,y,r=2)=>x*s+ox>-s*r&&x*s+ox<w+s*r&&y*sy+oy>-s*r&&y*sy+oy<h+s*r;
 const base=(x,y,a)=>[x,-y,landHeight16(g,x,y),a];
 let row=0;const slots=new Map(),rows=[];
 const sink={visible,memory:mem.cache??=new WeakMap(),tilePixels:s,crowd:mem.crowd??1,
  actor(id,x,y,a,scale,b,pose,kind=2){
   if(!visible(x,y,1.7))return;
   const key=kind===3?Math.round(pose*60):pose;
   let idx=slots.get(key);
   if(idx===undefined){
    if(row<254){
     idx=row++;slots.set(key,idx);rows[id]=idx;
     if(kind===3)M.joints(poses.subarray(idx*1024,(idx+1)*1024),pose);
     else for(let j=0;j<pose.length;j++)poses.set(pose[j],idx*1024+j*12);
    }else{
     // Extreme sandbox crowds share a pose with the same rig.
     idx=rows[id];if(idx===undefined)return
    }
   }
   add(id,base(x,y,a),[kind,idx,scale,b])
  },
  shade(x,y,a,rx,ry,o){
   if(!visible(x,y))return;
   const q=base(x,y,a);q[2]+=.031;
   shades.push([q,[5,rx,ry,o]])
  },
  prop(id,x,y,a=0,scale=1,b=1){if(visible(x,y))add(id,base(x,y,a),[9,0,scale,b])}
 };
 for(let i=0;i<g.mud.length;i++)poses[254*1024+4*i]=g.mud[i];
 add(land,[0,0,0,0],[1,0,0,0]);works16(M,g,t,sink);muster16(M,g,t,sink);
 for(const sh of g.shots){
   if(sh.t<0||sh.done||!visible(sh.x,sh.y,2.8))continue;
   const a=base(sh.x,sh.y,Math.atan2(sh.y0-sh.ty,sh.tx-sh.x0));
   const u=sat(sh.t/sh.T);
   a[2]+=sh.h+.68*(1-u)+.15;
   const tilt=Math.atan2(4*sh.peak*(1-2*u)-.68,Math.hypot(sh.tx-sh.x0,sh.ty-sh.y0));
   if(sh.arrowId==='gunstone')add(M.stone,a,[9,0,1,1]);
   else add(M.arrow,a,[4,tilt,Math.max(1,46/s)*(sh.a.burn?1.65:1),sh.a.burn?1:0]);
 }
 for(const [o,d] of shades)add(M.square,o,d,true);
 return {uniforms,poses,draws,rows:row}
}
