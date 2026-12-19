// The field runs in metres along +X from the stakes. All cues use the same clock.
const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){let p=sat((x-a)/(b-a));return p*p*(3-2*p)}
const speed=1.63,post=1.35,pass=8.65,deadline=20.85,startX=post+deadline*speed;
const names=['Left','Right','Left','Centre','Right'];
const drill=[[2.25,0],[5.15,1],[8.10,3],[11.20,2],[14.46,4],[17.80,3]];
const bowList=Array.from({length:24},(_,i)=>({
 i,x:-1.75-(i%2)*1.94+.116*Math.cos(i*19),y:(i-11.5)*1.18,scale:.945+.086*(.5+.5*Math.sin(i*43)),lag:(i*7%24)*.0061
}));
const horseList=Array.from({length:12},(_,i)=>{
 const lane=i>=6?1:0,sign=lane?-1:1,file=i%3,row=Math.floor(i/3)%2;
 return {i,lane,sign,file,row,x:2.8+pass*9+row*4.39+.42*Math.cos(i*5.37),
 y:sign*(11.24+1.87*file-.6*row),seed:1.37+i*7.63,variant:(i+row*2)%3}
});
const troops=Array.from({length:45},(_,i)=>{
 const file=i%3-1,rank=Math.floor(i/3)%5,lane=Math.floor(i/15)+2;
 const seed=i*3.7212+.23,bearer=rank===1&&file===0;
 return {i,rank,file,lane,seed,bearer,x:startX+rank*1.52+.089*Math.sin(seed),y:(3-lane)*5.07+file*1.34+.09*Math.cos(seed),
   scale:.978+.036*Math.sin(.91*seed),variant:bearer?3:rank===0?lane-2:(i+lane+rank)%3}
});
// The first two lanes are the mounted wings. The foot companies open up in turn.
// Windows are expressed at arrival so an order given just before a gap can succeed.
const windows=[
 [[.3,3.2],[5.21,6.8],[8.61,9.65],[10.92,13.31],[15.83,17.36],[18.43,20.12]],
 [[2.9,4.57],[6.35,7.42],[9.44,11.14],[12.36,14.20],[16.7,18.84],[19.49,20.84]],
 [[.81,2.7],[5.03,7.4],[8.2,9.93],[11.57,12.98],[14.09,16.31],[18.02,20.53]]
];
function shieldUp(lane,t){
 if(lane<2)return 0;
 let open=0;
 for(const [a,b] of windows[lane-2])open=Math.max(open,ease(a-.216,a+.216,t)*(1-ease(b-.216,b+.216,t)));
 return 1-open
}
function order(){return {shots:[],ready:1.53,defeated:Array(5).fill(null)}}
function cavalry(s,t){return t<pass&&[0,1].some(i=>s.defeated[i]===null||t<s.defeated[i])}
function flight(t,lane){return lane<2?.52857+(pass-t)*.08:.224+(startX-speed*t+2.7)/54}
function outlook(s,t,lane){
 const arrival=t+flight(t,lane),hit=s.defeated[lane],end=lane<2?pass:deadline;
 if(hit!==null)return t<hit?'Flying':'Broken';
 if(t>=end)return 'Through';
 if(arrival>=end)return 'Too late';
 if(shieldUp(lane,arrival)>.5)return 'Guarded';
 return arrival+.34>=end||shieldUp(lane,arrival+.34)>.5?'Closing':'Open'
}
function loose(s,t,lane){
 if(!Number.isFinite(t)||!Number.isInteger(lane)||lane<0||lane>4||s.shots.length>=6||t<s.ready||s.defeated[lane]!==null||cavalry(s,t)!==(lane<2))return;
 const f=flight(t,lane),at=t+f;if(at>=(lane<2?pass:deadline))return;
 const block=shieldUp(lane,at)>.5;
 let shot={t,at,flight:f,block,lane,draw:s.ready-1.53};
 if(!block)s.defeated[lane]=at;
 s.ready=t+2.28;s.shots.push(shot);return shot
}
function rehearsal(t=24){
 let s=order();
 for(const [end,lane] of drill)if(t>=end)loose(s,end,lane);
 return s
}
function outcome(s,t){
 let broken=0,through=0;
 for(let i=0;i<5;i++){
  let at=s.defeated[i];
  if(at!==null&&at<=t)broken++;else if(t>=(i<2?pass:deadline))through++
 }
 return {broken,through,held:broken===5,done:broken+through===5}
}
function bowTime(s,b,t){
 let q=0,used=0,ready=1.53;
 for(let shot of s.shots){
   if(t<shot.t+b.lag)break;
   q=2.30+Math.min(.7,t-shot.t-b.lag);used++;ready=shot.t+2.28
 }
 if(t>=ready-1.53+b.lag*.47&&used<6&&!outcome(s,t).done)
    q=Math.min(2.26,(t-ready+1.53-b.lag*.47)*1.57);
 return q
}
function riderAt(s,h,t){
 const at=s.defeated[h.lane],stop=at===null?pass+.47*h.row:at+.053*h.file+.205*h.row;
 const u=t-stop,side=h.sign;
 let x=h.x-9*Math.min(stop,t),y=h.y+.12*Math.sin(h.seed+t*2.1),a=Math.PI-.026*Math.cos(h.seed+t*2.1);
 let pace=1,brake=0,clock=t;
 const squeeze=2.9*ease(3.9,7.95,Math.min(stop,t));
 y-=side*squeeze;
 a+=side*.11*ease(3.89,5.5,t)*(1-ease(6,8,t));
 if(u>=0){
   const panic=at===null?1.16:.78+.21*Math.cos(h.seed);
   brake=ease(0,.34,u)*(1-ease(panic-.21,panic+.14,u))*(at===null?1:.83);
   const turn=ease(.18,panic+.7,u),left=at!==null?side:-side;
   a-=left*turn*3.072;
   const depart=Math.max(0,u-panic-.16),run=depart<.8?depart*depart/.8*.5:depart-.4;
   // Horses checked by a volley run back along the edge. Unchecked wings carry the stakes.
   x+=-(at===null?.61:1.16)*(1-Math.exp(-7*u))+1.55*turn+run*8.23;
   y+=left*(1.22*turn+.46*run);
   pace=1-ease(0,.21,u)+ease(panic-.06,panic+.72,u);
   clock=stop+.09*(1-Math.exp(-10*u))+run*.94
 }
 return {x,y,a,pace,brake,clock,variant:h.variant,seed:h.seed}
}
function foot(s,h,t){
 const at=s.defeated[h.lane],extra=h.rank*.109+.069*(1+Math.sin(h.seed));
 let u=at===null?-100:t-at-extra,drop=0,stumble=0,pace=1;
 let a=Math.PI,groundTime=t,dy=0,reform=0,lag=0;
 let guard=shieldUp(h.lane,t-.081*Math.sin(h.seed)-.065*h.rank);
 for(let hit of s.shots){
   if(hit.lane!==h.lane||!hit.block||hit.at>t)continue;
   let e=t-hit.at-.04*h.rank-.03*h.file;
   const recoil=ease(-.01,.13,e)*(1-ease(.13,.61,e));
   lag+=.21*recoil;
   guard=Math.max(guard,recoil);
   stumble+=.31*recoil
 }
 let x=h.x-speed*Math.min(t,deadline+.18),y=h.y;
 if(at===null&&t>deadline){pace=1-ease(deadline,deadline+.34,t);groundTime=Math.min(groundTime,deadline+.18)}
 if(u>0){
   const fall=h.rank===0||(h.rank===1&&h.file!==0);
   stumble+=ease(0,.176,u)*(1-ease(.19,.97,u))*(fall?1:.71);
   guard*=1-ease(0,.55,u);
   if(fall){
    drop=ease(.135,.817,u);pace=1-ease(0,.56,u);
    groundTime=t-u+.196*(1-Math.exp(-5.1*u));
    x=h.x-speed*groundTime;
    dy=.113*Math.sin(h.seed)*ease(0,.55,u);
    a+=.32*Math.cos(h.seed)*drop
   }else{
    // The second and third ranks compress behind the casualties, then turn together.
    const delay=h.rank===1?.53:.74+h.rank*.054;
    const tilt=ease(.44,1.69,u);
    let adv=delay*(1-Math.exp(-u/delay)),back=Math.max(0,u-1.1),ret=back<1?back*back*.50:back-.50;
    x=h.x-speed*(t-u+adv)+1.81*ret;
    groundTime=t-u+adv+1.81*ret/speed;
    pace=Math.max(.28,1-ease(0,.53,u)+ease(.68,1.87,u));
    a+=Math.PI*tilt*(h.lane===4?1:-1);
    reform=ease(.36,1.85,u);
    dy=(h.lane===4?-.42:.42)*Math.sin(Math.PI*tilt)-.20*h.file*reform;
    guard=0;
   }
 }
 let sway=.022*Math.sin(t*2+h.seed);
 y+=dy+sway*(1-drop);
 x+=lag;
 const phase=(speed*groundTime-lag)/(1.44*h.scale)+h.seed*.31;
 return {x,y,a,pace,phase,guard,drop,stumble}
}
function transform(m,p,r,h){
 const [x,y,z]=[0,4,8].map(k=>h.scale*(m[k]*p[0]+m[k+1]*p[1]+m[k+2]*p[2]+m[k+3]));
 return [r.x+x*Math.cos(r.a)-y*Math.sin(r.a),r.y+x*Math.sin(r.a)+y*Math.cos(r.a),ground(r.x,r.y)+z]
}
function bolt(s,shot,b,t,current){
 const ts=shot.t+b.lag,u=t-ts;
 if(u<0)return;
 const j=b.i,mounted=shot.lane<2,hit=j<6;
 const man=mounted?horseList[shot.lane*6+j%6]:troops[15*(shot.lane-2)+j%15];
 const impact=shot.at+.018*(j%6),fly=impact-ts;
 if(t>impact&&hit&&!shot.block)return;
 const ox=b.x+1.51*b.scale,oy=b.y-.17,oz=ground(b.x,b.y)+1.59*b.scale;
 let aim,tilt=0,angle=0;
 if(mounted){
   let p=riderAt(s,man,impact),x=p.x+(hit?0:1.1+2.4*Math.sin(j)),y=p.y+(hit?0:2.21*Math.sin(j*5.27));
   aim=[x,y,ground(x,y)+(hit?1.72+.25*Math.cos(j):-.048)]
 }else if(hit&&shot.block){
   let k=current[man.i];
   if(t<impact||!k){
    const r=foot(s,man,Math.max(t,impact));
    k={r,bones:march(r.phase,r.guard,r.stumble,r.drop,man.seed,r.pace,man.bearer)}
   }
   const p=[.448,.114+.087*Math.sin(3*j+shot.t),1.22+.107*Math.sin(4*j+shot.at)];
   aim=transform(k.bones[15],p,k.r,man);
   const stick=transform(k.bones[15],[p[0]-.36,p[1]+.04,p[2]-.09],k.r,man);
   tilt=Math.atan2(stick[2]-aim[2],Math.hypot(stick[1]-aim[1],stick[0]-aim[0]));
   angle=Math.atan2(stick[1]-aim[1],stick[0]-aim[0]);
 }else{
   const loc=foot(s,man,impact);
   let x=loc.x+(hit?-.21:Math.cos(j)*1.6+.12),y=loc.y+(hit?0:Math.sin(j*3.8)*.68);
   aim=[x,y,ground(x,y)+(hit?1.23+.214*Math.sin(j):-.062)]
 }
 const [x,y,z]=aim,p=sat(u/fly),height=(mounted?2.11:1.44)*fly*fly;
 const dx=x-ox,dy=y-oy,dz=z-oz;
 if(t>impact&&hit&&shot.block)return [x,y,z,angle,tilt,false];
 return [lerp(ox,x,p),lerp(oy,y,p),lerp(oz,z,p)+4*height*p*(1-p),Math.atan2(dy,dx),Math.atan2(dz+4*height*(1-2*p),Math.hypot(dx,dy)),u<fly]
}
