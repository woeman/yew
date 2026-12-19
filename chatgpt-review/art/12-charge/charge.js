// The First Charge. Metres, seconds, +X from the archers towards the French.
const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){let p=sat((x-a)/(b-a));return p*p*(3-2*p)}
const roundTime=16, ranks=16, post=2.72;
const horseList=Array.from({length:ranks},(_,i)=>{
 const row=i>>3,lane=i%8;
 return {i,seed:i===3?0:i*8.27,x:91+row*6.3+Math.sin(i*9.71)*1.38,y:(lane-3.5)*2.91+(row-.5)*1.41,variant:i===3?0:(i*7+2)%3}
});
const bowList=Array.from({length:18},(_,i)=>({
 i,x:-1.86-(i%2)*1.81+.12*Math.cos(i*19),y:(i-8.5)*1.44,scale:.953+.081*(.5+.5*Math.sin(i*43)),lag:(i*7%18)*.0097
}));
const lineAt=(h,t)=>h.x-9*t,contact=h=>(h.x-post)/9;
function order() {return {shots:[],draw:null,ready:0,marks:Array(ranks).fill(null)}}
function standing(s,t){return horseList.filter(h=>contact(h)>t&&(!s.marks[h.i]||s.marks[h.i].at>t))}
function distance(s,t){return Math.max(0,Math.ceil(Math.min(...standing(s,t).map(h=>lineAt(h,t)),100)))}
function nock(s,t){
 if(s.draw!==null||t<s.ready||s.shots.length>=3||!standing(s,t).length)return false;
 s.draw=t;return true
}
function loose(s,t){
 if(s.draw===null)return;
 const draw=s.draw;s.draw=null;
 if(t-draw<.16)return;
 const d=sat((t-draw)/1.18);
 const left=standing(s,t).filter(h=>!s.marks[h.i]).sort((a,b)=>a.x-b.x);
 if(!left.length)return;
 // Solve horizontal closing time. Early, weak volleys disperse in the wind.
 const depth=lineAt(left[0],t);
 const flight=.14+(depth+2)/(49*d+14);
 const power=Math.round((depth>66?3:depth>44?5:depth>20?5:4)*d**1.4);
 let targets=[];
 for(const h of left){
   if(targets.length>=power)break;
   const at=t+flight+.025*(targets.length%5);
   if(at<contact(h)){
    s.marks[h.i]={at,side:h.y<0?-1:1};targets.push(h.i)
   }
 }
 let shot={draw,t,d,targets,flight,aim:left.map(h=>h.i)};
 s.shots.push(shot);s.ready=t+.79;return shot
}
function rehearsal(){
 let s=order();
 for(let t of [3.35,6.35,8.95]){nock(s,t-1.68);loose(s,t)}
 return s
}
function outcome(s,t){
 let broken=0,checked=0,through=0;
 for(const h of horseList){
  let m=s.marks[h.i];
  if(m&&t>=m.at)broken++;
  else if(t>=contact(h)){if(checked<2)checked++;else through++}
 }
 return {broken,checked,through,held:through===0,done:broken+checked+through===ranks}
}
function riderAt(s,h,t){
 const m=s.marks[h.i],stop=m?m.at:contact(h);
 const u=t-stop;
 let x=lineAt(h,Math.min(stop,t)),y=h.y+.095*Math.sin(h.seed+t*2.1),a=Math.PI-.021*Math.cos(h.seed+t*2.1);
 let pace=1,brake=0,clock=t;
 const side=h.y<0?-1:1;
 const caught=m||horseList.filter(k=>!s.marks[k.i]&&contact(k)<stop).length<2;
 if(u>=0&&caught){
  const panic=m?.81:1.23;
  const recoil=ease(0,.32,u)*(1-ease(panic-.29,panic+.11,u));
  brake=recoil*(m?.74:1);
  const turn=ease(.18,panic+.67,u);
  a-=side*turn*2.95;
  const depart=Math.max(0,u-panic-.13),run=depart<.8?depart*depart/.8*.5:depart-.4;
  x+=-(m?1.16:.52)*(1-Math.exp(-7*u))+1.47*turn+run*8.15;
  y+=side*(1.97*turn+1.55*run);
  pace=1-ease(0,.21,u)+ease(panic-.06,panic+.72,u);
  clock=stop+.09*(1-Math.exp(-10*u))+run*.94;
 }else if(u>=0){x-=9*u;y+=side*ease(0,1,u)*.7}
 return {x,y,a,pace,brake,clock,variant:h.variant,seed:h.seed}
}
function bowTime(s,b,t){
 let q=0;
 for(let shot of s.shots){
   let at=shot.t+b.lag,start=shot.draw+.5*b.lag;
   if(t>=at)q=2.30+Math.min(.7,t-at);
   else if(t>=start)q=Math.min(2.26,(t-start)*1.89)
 }
 if(s.draw!==null&&t>=s.draw+b.lag*.5)q=Math.min(2.26,(t-s.draw-b.lag*.5)*1.89);
 return q
}
function bolt(shot,b,t){
 const ts=shot.t+b.lag,u=t-ts;
 if(u<0)return;
 let targets=shot.targets,hit=b.i<targets.length;
 let target=horseList[hit?targets[b.i]:shot.aim[(b.i*5)%shot.aim.length]];
 const fly=hit?shot.flight+.025*(b.i%5)-b.lag:shot.flight*(1.0+.09*Math.sin(b.i))+.04;
 if(u>fly&&hit)return;
 const ox=b.x+1.552*b.scale,oy=b.y-.172,oz=ground(b.x,b.y)+1.594*b.scale;
 const x=Math.max(1.8,lineAt(target,ts+fly))+(hit?0:(4+Math.sin(7*b.i)*3));
 const y=hit?target.y:lerp(target.y,b.y,.52)+.82*Math.sin(b.i);
 const z=ground(x,y)+(hit?1.32+.42*Math.cos(b.i):-.09);
 const p=sat(u/fly),height=1.226*fly*fly;
 const dx=x-ox,dy=y-oy,dz=z-oz;
 return [lerp(ox,x,p),lerp(oy,y,p),lerp(oz,z,p)+4*height*p*(1-p),Math.atan2(dy,dx),Math.atan2(dz+4*height*(1-2*p),Math.hypot(dx,dy)),u<fly]
}
