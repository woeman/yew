// Along X in metres. The marcher clock advances by ground travel, including the rally.
const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,t)=>a+(b-a)*t;
function ease(a,b,x){let p=sat((x-a)/(b-a));return p*p*(3-2*p)}
const speed=1.63,post=1.35,deadline=15.14,startX=post+deadline*speed;
const names=['Left','Centre','Right'],drill=[[3.10,0],[6.30,1],[9.70,0],[13,2]];
const bowList=Array.from({length:18},(_,i)=>({
 i,x:-1.86-(i%2)*1.81+.12*Math.cos(i*19),y:(i-8.5)*1.44,scale:.953+.081*(.5+.5*Math.sin(i*43)),lag:(i*7%18)*.0082
}));
const troops=Array.from({length:27},(_,i)=>{
 const file=i%3-1,rank=Math.floor(i/3)%3,lane=Math.floor(i/9);
 const seed=i*3.7212+.23,bearer=rank===1&&file===0;
 return {i,rank,file,lane,seed,bearer,x:startX+rank*1.55+.065*Math.sin(seed),y:(1-lane)*4.54+file*1.14+.056*Math.cos(seed),
   scale:.982+.029*Math.sin(.91*seed),variant:bearer?3:rank===0?lane:(i+lane+rank)%3}
});
// Windows are defined at impact. The order bar accounts for the travel time to each line.
const windows=[
 [[.35,2.42],[4.32,5.81],[8.16,10.94],[12.18,14.33]],
 [[2.34,4.12],[5.77,7.87],[10.23,12.09],[13.4,15.1]],
 [[.3,2.63],[4.12,5.24],[7.08,9.49],[11.90,14.89]]
];
function shieldUp(lane,t){
 let open=0;
 for(const [a,b] of windows[lane])open=Math.max(open,ease(a-.23,a+.23,t)*(1-ease(b-.23,b+.23,t)));
 return 1-open
}
function order(){return {shots:[],ready:1.61,defeated:[null,null,null]}}
function flight(t){return .199+(startX-speed*t+1.8)/47}
function outlook(s,t,lane){
 const arrival=t+flight(t),hit=s.defeated[lane];
 if(hit!==null)return t<hit?'Flying':'Broken';
 if(arrival>=deadline)return 'Too late';
 if(shieldUp(lane,arrival)>.5)return 'Guarded';
 return shieldUp(lane,arrival+.34)>.5?'Closing':'Open'
}
function loose(s,t,lane){
 if(!(lane>=0&&lane<3&&Number.isInteger(lane))||s.shots.length>=4||t<s.ready||s.defeated[lane]!==null)return;
 const f=flight(t),at=t+f;if(at>=deadline)return;
 const block=shieldUp(lane,at)>.5;
 let shot={t,at,flight:f,block,lane,draw:s.ready-1.61};
 if(!block)s.defeated[lane]=at;
 s.ready=t+2.53;s.shots.push(shot);return shot
}
function rehearsal(t=18){
 let s=order();
 for(const [end,lane] of drill)if(t>=end)loose(s,end,lane);
 return s
}
function outcome(s,t){
 const broken=s.defeated.filter(x=>x!==null&&t>=x).length;
 const through=t>=deadline?3-broken:0;
 return {broken,through,held:broken===3,done:broken===3||t>=deadline}
}
function bowTime(s,b,t){
 let q=0,used=0,ready=1.61;
 for(let shot of s.shots){
   if(t<shot.t+b.lag)break;
   q=2.30+Math.min(.7,t-shot.t-b.lag);
   used++;ready=shot.t+2.53
 }
 if(t>=ready-1.61+b.lag*.47&&used<4&&!outcome(s,t).done)
    q=Math.min(2.26,(t-ready+1.61-b.lag*.47)*1.49);
 return q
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
 let x=h.x-speed*t,y=h.y;
 if(u>0){
   const fall=h.rank===0;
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
    const delay=h.rank===1?.84:1.05;
    const tilt=ease(.44,1.69,u);
    let adv=delay*(1-Math.exp(-u/delay)),back=Math.max(0,u-1.1),ret=back<1?back*back*.50:back-.50;
    x=h.x-speed*(t-u+adv)+1.81*ret;
    groundTime=t-u+adv+1.81*ret/speed;
    pace=Math.max(.28,1-ease(0,.53,u)+ease(.68,1.87,u));
    a+=Math.PI*tilt*(h.lane===2?1:-1);
    reform=ease(.36,1.85,u);
    dy=(h.lane===2?-.42:.42)*Math.sin(Math.PI*tilt)-.20*h.file*reform;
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
 const j=b.i,hit=j<6,man=troops[9*shot.lane+j%9];
 const impact=shot.at+.018*(j%6),fly=impact-ts;
 if(t>impact&&hit&&!shot.block)return;
 const ox=b.x+1.51*b.scale,oy=b.y-.17,oz=ground(b.x,b.y)+1.59*b.scale;
 let aim,tilt=0,angle=0;
 if(hit&&shot.block){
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
 const [x,y,z]=aim,p=sat(u/fly),height=1.226*fly*fly;
 const dx=x-ox,dy=y-oy,dz=z-oz;
 if(t>impact&&hit&&shot.block)return [x,y,z,angle,tilt,false];
 return [lerp(ox,x,p),lerp(oy,y,p),lerp(oz,z,p)+4*height*p*(1-p),Math.atan2(dy,dx),Math.atan2(dz+4*height*(1-2*p),Math.hypot(dx,dy)),u<fly]
}
