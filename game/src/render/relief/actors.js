import { forge } from './forge.js';
import { harness } from './harness.js';
import { visor } from './visor.js';
import { march } from './march.js';
import { gallop } from './destrier.js';
// Actor skins for the campaign. One tile is one world unit, game +y is world -Y.
// B14 uses 85 joints. Cluster the rest mesh for the small table camera, keeping
// the stave, string and shaft separate so the nock still follows the draw.
export function musterModels16(build,archer,add){
 const {sin,cos,PI}=Math;
 function companyMesh(grid){
   const src=archer.v, groups=new Map(), vertices=[], tri=[], map=new Uint32Array(src.length/14);
   for(let i=0;i<src.length;i+=14){
     const id=src[i+10],m=src[i+9],x=src[i],y=src[i+1],z=src[i+2];
     const q=id>=53?.001:id===5?grid*.68:grid;
     const key=[Math.round(x/q),Math.round(y/q),Math.round(z/q),m,id<23||id>=53?id:22].join(',');
     let n=groups.get(key);
     if(n===undefined){n=vertices.length/14;groups.set(key,n);for(let j=0;j<14;j++)vertices.push(src[i+j])}
     map[i/14]=n
   }
   const seen=new Set();
   for(let i=0;i<archer.ind.length;i+=3){
     const a=map[archer.ind[i]],b=map[archer.ind[i+1]],c=map[archer.ind[i+2]];
     if(a===b||b===c||a===c)continue;
     const key=(a*65536+b)*65536+c;
     if(seen.has(key))continue;
     seen.add(key);tri.push(a,b,c)
   }
   const ind=new Uint32Array(tri);
   return [0,1,2,3,4,5,6].map(level=>{
     const v=new Float32Array(vertices),prince=level===6,heavy=prince?2:level%3,jack=level>=3;
     for(let i=0;i<v.length;i+=14){
       const j=v[i+10],m=v[i+9];
       if(m===5){
         if(prince){
           v[i+6]*=.29;v[i+7]*=.343;v[i+8]*=.437
         }else if(jack){
           // Indigo-grey quilting and heavier shoulders, no painted insignia.
           v[i+6]*=.63;v[i+7]*=.83;v[i+8]*=1.12;
           if(j===2||j===3){v[i]*=1.106;v[i+1]*=1.13}
         }else{v[i+6]*=1.22;v[i+7]*=1.24;v[i+8]*=1.27}
       }
       if(m===1&&j>=55&&j!==69&&j!==84){
         v[i+1]=(v[i+1]+.012)*(1.08+.76*heavy)-.012;
         v[i+6]*=1.15+.164*heavy;v[i+7]*=1.18-.088*heavy;v[i+8]*=1.16-.126*heavy
       }
     }
     if(prince){
       // The walking and drawing rigs have different axes and bone layouts.
       // Keep Edward's coronet and mantle through the change of stance.
       const cloth=forge();
       regalia(cloth,true,true);
       const coat=cloth.finish(),joined=new Float32Array(v.length+coat.length);
       for(let i=0;i<coat.length;i+=14){
         coat[i+10]=coat[i+11]=Math.floor(coat[i+10]);coat[i+12]=1
       }
       joined.set(v);joined.set(coat,v.length);
       const tris=new Uint32Array(ind.length+coat.length/14);
       tris.set(ind);
       for(let j=0;j<coat.length/14;j++)tris[ind.length+j]=j+v.length/14;
       return add(joined,tris)
     }
     return add(v,ind)
   })
 }
 // Simpler quilted foot soldiers use the full walking skeleton. Equipment
 // belongs to the wrists, so the pick, bill, crossbow and sheaf follow a step.
 function levy(G,role,dye){
   const {tube,box,motion,ball,mix,tri,quad}=G;
   const leather='#4b2d1a',iron='#555960',steel='#a4a49d',dark='#33261e',ash='#a77944';
   const cross=role==='bolt',page=role==='page'||role==='empty',cap=role==='miner'||role==='mason'||page;
   const pin=(a,b,r,w,c,m=0,k=6)=>tube(a,b,r,w,c,m,k,false);
   const line=(a,b,r,c,m=0,k=6)=>tube(a,b,r,r,c,m,k);
   const p=(x,z)=>[x,0,z];
   motion(0);tube(p(0,.69),p(0,.99),.224,.174,mix(dye,.76),5,9);
   pin(p(0,.705),p(0,.743),.228,.225,'#c89d5b',5,9);
   motion(1);pin(p(0,.94),p(0,1.36),.174,.233,dye,5,10);
   tube(p(0,1.36),p(0,1.47),.233,.139,mix(dye,1.15),5,10);
   pin(p(0,.96),p(0,1.05),.198,.204,leather,4,10);
   box([.2,0,1],[.033,.088,.052],'#cb9b45',2);
   line([-.165,.04,.94],[-.112,-.196,1.38],.03,leather,4);
   motion(2);
   tube(p(.01,1.485),p(.01,1.699),.11,.127,'#a57051',0,8);
   pin(p(.032,1.49),p(.051,1.575),.088,.115,dark,0,7);
   box([.119,0,1.606],[.06,.028,.073],'#b78660');
   const hood=cap?mix(dye,.68):iron;
   tube(p(-.028,1.57),p(-.024,1.695),.111,.14,hood,cap?5:3,9);
   tube(p(0,1.664),p(-.017,1.78),.149,.095,cap?dye:steel,cap?5:3,9);
   pin(p(-.017,1.78),p(-.029,1.823),.095,.005,cap?dye:steel,cap?5:3,9);
   if(!cap){
     tube(p(.004,1.644),p(0,1.705),.222,.138,steel,3,11);
     pin(p(.005,1.627),p(.004,1.644),.22,.222,iron,3,11);
     pin(p(0,1.695),p(0,1.726),.148,.138,'#a2865b',2,11)
   }
   for(let f=0;f<2;f++){
     const s=f?-1:1,h=3+3*f,a=9+3*f;
     const hip=[0,.108*s,.92],knee=[.05,.112*s,.515],ankle=[0,.114*s,.102];
     motion(h);pin(hip,knee,.113,.072,leather,4);
     motion(h+1);pin(knee,ankle,.078,.048,dark,4);
     motion(h+2);box([.058,.114*s,.062],[.256,.13,.106],leather,4);
     const shoulder=[0,.22*s,1.405],elbow=f?[.065,-.307,1.105]:[.08,.303,1.115],hand=f?[.32,-.34,1.265]:[.34,.162,1.20];
     motion(a);ball(shoulder,[.10,.11,.10],dye,5,6,3);pin(shoulder,elbow,.094,.067,dye,5);
     motion(a+1);pin(elbow,hand,.077,.045,mix(dye,.73),5);
     motion(a+2);ball(hand,[.06,.055,.067],leather,4,5,3)
   }
   motion(16);
   if(page){
     if(role==='page'){
       for(let i=-1;i<=1;i++){
         const root=[.42+.025*i,-.34,.94],head=[.16+.063*i,-.34,1.82];
         line(root,head,.019,ash,1,4);box(head,[.042,.048,.161],'#dac79e',5)
       }
       tube([.38,-.34,1.103],[.277,-.34,1.457],.077,.094,'#916741',4,7)
     }
   }else if(cross){
     const n=[.94,-.174,1.37],aft=[-.05,-.44,1.2];
     line(aft,n,.048,ash,1,5);
     line([.059,-.406,1.263],[.92,-.177,1.421],.009,steel,3,4);
     for(let s of [-1,1]){
       const elbow=[.85,-.174+s*.31,1.36],tip=[.75,-.174+s*.48,1.35];
       pin(n,elbow,.039,.026,iron,3);pin(elbow,tip,.026,.015,steel,3);
       line(tip,[.345,-.335,1.316],.008,'#dfd1ab',5,3)
     }
   }else if(role==='bow'){
     for(let s of [-1,1]){
       const mid=[.32,-.34,1.265],joint=[.26,-.34,1.265+s*.445],tip=[.09,-.34,1.265+s*.876];
       pin(mid,joint,.022,.017,ash,1);pin(joint,tip,.017,.01,ash,1);
       line(tip,[.09,-.34,1.265],.005,'#dbc697',5,3)
     }
   }else if(cap){
     line([.32,-.34,.935],[.32,-.34,1.64],.026,ash,1);
     if(role==='miner'){
       pin([.14,-.34,1.62],[.33,-.34,1.64],.003,.051,steel,3);
       pin([.33,-.34,1.64],[.64,-.34,1.565],.051,.003,steel,3)
     }else box([.32,-.34,1.63],[.282,.128,.143],iron,3)
   }else{
     const bill=role==='bill',half=bill?1.08:.68,top=1.265+half;
     const r=(x,z)=>[.32+x,-.34,z];
     line(r(0,1.265-half),r(0,top),.026,ash,1);
     pin(r(0,top-.145),r(0,top+.155),.041,.002,steel,3);
     if(bill){
       quad(r(0,top),r(.113,top-.052),r(.086,top-.27),r(0,top-.28),steel,3);
       tri(r(.113,top-.052),r(.086,top-.179),r(.194,top-.19),steel,3)
     }
     if(role==='levy'){
       motion(15);
       const q=(y,z)=>[.46,.162+y,1.20+z];
       for(let s of [-1,1]){
         quad(q(0,-.33),q(s*.225,-.095),q(s*.225,.25),q(0,.25),dye,5);
         line(q(s*.225,-.095),q(0,-.33),.016,'#bf9552',2,4);
         line(q(s*.225,.25),q(s*.225,-.095),.016,'#bf9552',2,4)
       }
       tri([.472,.162,1.03],[.472,.24,1.32],[.472,.08,1.32],'#f0d9a3',10)
     }
   }
   motion(0)
 }
 function royal(G,prince){
   harness(G,prince?2:1);visor(G,0);
   regalia(G,prince,false)
 }
 function regalia(G,prince,bow){
   G.motion(bow?5:2);
   const p=(i,z,r=.173)=>[r*cos(i*PI/5),r*sin(i*PI/5),z],gold='#f2c35d';
   G.tube([0,0,1.711],[0,0,1.777],.169,.173,gold,2,10,false);
   for(let i=0;i<10;i++)G.tri(p(i,1.777),p(i+1,1.777),p(i+.5,1.905,.164),gold,10);
   G.motion(bow?3:1);
   for(let i=-5;i<5;i++){
     const point=(j,l)=>{
       const v=.165+.205*l+.041*cos(j*1.8),a=j*(.044+.022*l),z=1.453-l*(.84+.045*sin(j*2.57));
       return bow?[a,v,z]:[-v,a,z]
     };
     G.quad(point(i,0),point(i+1,0),point(i+1,1),point(i,1),i%2?(prince?'#35343a':'#a52f20'):(prince?'#282b30':'#75251e'),5);
     G.quad(point(i,.94),point(i+1,.94),point(i+1,1),point(i,1),gold,2)
   }
   G.motion(0)
 }
 const regiments={};
 for(let [key,profile,col] of [
  ['levy','levy','#355994'],['raider','spear','#85523c'],['bill','bill','#af8550'],
  ['drill','bill','#8b4933'],['crossbow','bolt','#244988'],['genoese','bolt','#94342c'],
  ['mason','mason','#736354'],['miner','miner','#544036'],['page','page','#8f6742'],
  ['empty','empty','#8f6742'],['bowman','bow','#b8a482']
 ])regiments[key]=build(levy,profile,col);
 regiments.english=build(G=>{harness(G,1);visor(G,0)});
 regiments.king=build(royal,false);regiments.prince=build(royal,true);
 return {regiments,bowGear:archer&&add?companyMesh(.087):null}
}

// Actor motion reads the game. The only state carried between frames is local
// to the renderer. In particular the visual variations never consume g.rng.
export function muster16(M,g,t,sink){
 const {sin,cos,PI,atan2,hypot,min,max,ceil,exp,round}=Math;
 const {actor,shade,visible}=sink,R=M.regiments,cache=sink.memory||new WeakMap(),crowd=sink.crowd??1;
 const keep=(i,n)=>crowd>=1||i===0||(crowd>0.04&&i===n-1)||((i*17)%100)<crowd*100;
 const up=PI/2,now=g.t??t,clamp=x=>max(0,min(1,x));
 const bearing=(a,b)=>atan2(a.y-b.y,b.x-a.x);
 const light=u=>1+clamp((u.hitFlash||0)*8)*.62;
 const still=u=>u&&!u.dead&&!(u.down>0);
 function nearest(u,units,r,filter=still){
   let best=null,d=r*r;
   for(const v of units)if(filter(v)){
     const q=(v.x-u.x)**2+(v.y-u.y)**2;
     if(q<d){d=q;best=v}
   }
   return best
 }
 function follow(u,angle,defaultAngle,rate=14){
   let k=cache.get(u);
   if(!k||now<k.at){
     k={at:now,angle:angle??defaultAngle,x:u.x,y:u.y,dist:0,shot:-99,cd:Infinity};
     cache.set(u,k)
   }
   if(angle!=null){
     const d=angle-k.angle;
     k.angle+=atan2(sin(d),cos(d))*(1-exp(-rate*(now-k.at)))
   }
   k.dist+=hypot(u.x-k.x,u.y-k.y);
   k.at=now;k.x=u.x;k.y=u.y;
   return k
 }
 // Drive the weapon about the gripping hand in the marcher’s local XZ plane.
 function strike(pose,a){
   if(!a)return pose;
   const b=pose[16],c=cos(a),s=sin(a);
   for(let i=0;i<12;i+=4){
     const x=b[i],z=b[i+2];
     b[i]=x*c+z*s;b[i+2]=z*c-x*s;
     b[i+3]+=(x-b[i])*.32+(z-b[i+2])*1.265
   }
   return pose
 }
 function drawTime(seed,age,wait){
   if(age>=-.41&&age<.42)return min(3,2.32+age*1.68);
   if(wait!=null&&wait<1.02)return .84+1.438*(1-clamp(wait/1.02));
   return .34+.32*sin(2.25*t+seed)
 }
 function bow(mesh,x,y,a,s,b,seed,age,wait){
   const clip=round(drawTime(seed,age,wait)*60)/60;
   actor(mesh,x,y,a,s,b,clip,3)
 }
 function foot(mesh,x,y,a,s,b,phase,pace,seed,swing=0,guard=0,flinch=0,bearer=false){
   const reach=.115*s*sin(PI*clamp(swing));
   const pose=march(phase,guard,flinch,0,seed,pace,bearer);
   actor(mesh,x+reach*cos(a),y-reach*sin(a),a,s,b,
     strike(pose,bearer?0:-1.23*sin(PI*clamp(swing))))
 }
 const hero=still(g.hero)?g.hero:null;
 if(hero&&visible(hero.x,hero.y)){
   const h=hero,rg=h.def.ranged,foe=nearest(h,g.enemies,rg?.range||1.3);
   const k=follow(h,h.moving?atan2(h.y-h.ty,h.tx-h.x):foe?bearing(h,foe):null,up);
   shade(h.x,h.y,k.angle,.32,.24,.59);
   if(rg&&!h.moving&&(foe||h.cd>.68)){
     if(h.cd>k.cd)k.shot=now;
     bow(M.bowGear[6],h.x,h.y,k.angle,.71,light(h)*1.18,1,now-k.shot,h.cd)
   }else foot(rg?R.prince:R.king,h.x,h.y,k.angle,.69,light(h)*1.14,k.dist,!!h.moving,1,(h.swing||0)*4,.2);
   k.cd=h.cd
 }
 // A normal release staggers each man by 50ms. A commanded volley schedules
 // individual shots in g.pending instead. Track both, including recovery.
 const volleys=new Map();
 for(const p of g.pending||[]){
   if(!volleys.has(p.s))volleys.set(p.s,[]);
   volleys.get(p.s).push(p)
 }
 const firing=new Map();
 for(const sh of g.shots||[])if(sh.src&&sh.t<.42){
   if(!firing.has(sh.src))firing.set(sh.src,[]);
   firing.get(sh.src).push(sh)
 }
 for(const u of g.structs){
   const men=u.s.men;
   if(u.dead||!men||!visible(u.x,u.y))continue;
   const n=max(1,ceil(men*clamp(u.hp/u.s.hp))),st=u.s.attack,gear=u.upgrades||{};
   const archer=u.unit==='archers',cross=u.unit==='crossbows',mason=u.unit==='masons';
   const pending=volleys.get(u),loosed=firing.get(u),call=pending?.[0]||loosed?.[0];
   const repair=v=>v!==u&&!v.dead&&v.hp<v.s.hp&&v.s.tags?.includes('wall');
   const target=u.moving||(call?{x:call.tx,y:call.ty}:mason?nearest(u,g.structs,u.s.repair.range,repair):
     still(u.target)?u.target:nearest(u,g.enemies,(st?.range||0)+.46));
   const k=follow(u,target?bearing(u,target):up,up,19);
   const ready=target&&!u.moving&&!u.dry&&!u.broken&&(!g.holdFire||u.ai);
   const index=(u.form==='heavy'?2:Math.min(2,u.drill||0))+(((u.drill||0)>=3||u.form)?3:0);
   const rig=M.bowGear?.[index]??M.bows;
   const drilled=(u.drill||0)>=1||u.form;
   const mesh=archer?R.bowman:cross?R.crossbow:mason?R.mason:
     u.unit==='garrison'?M.men[gear.billDrill||0]:drilled?R.drill:R.bill;
   const cols=min(n,men<=6?3:4),rows=ceil(n/cols),s=archer?(men>6?.33:.385):.465;
   const shine=light(u)*(u.broken?.72:1.105)*(u.form==='heavy'?0.92:u.form==='quick'?1.06:1);
   if(crowd>=0.2)shade(u.x,u.y+.055,0,cols===1?.245:.595,rows===1?.27:.51,.465);
   if(u.draw>0)k.shot=now-(.35-u.draw);
   // Preserve each man's scheduled release as entries leave the engine queue.
   // The second and third flight each need their own nocking window.
   if(pending){
     k.seen??=new WeakSet(); k.queue??=[];
     let index=0;
     for(const p of pending.filter(p=>!k.seen.has(p)).sort((a,b)=>a.at-b.at)){
       k.seen.add(p);
       (k.queue[index++%n]??=[]).push(p.at)
     }
   }
   for(let i=0;i<n;i++){
     if(!keep(i,n))continue;
     const row=(i/cols)|0,size=min(cols,n-row*cols),seed=u.id*1.44+i*2.59;
     const x=u.x+(i%cols-(size-1)*.5)*(.99/cols)+.019*sin(seed);
     const y=u.y+.046+(row-(rows-1)*.5)*(.84/rows)+.033*cos(seed);
     const yaw=k.angle+.063*sin(seed),lum=shine+.066*cos(seed*1.41),scale=s*(1+.033*cos(seed));
     const queue=k.queue?.[i];
     while(queue?.length&&now-queue[0]>.41)queue.shift();
     const age=queue?.length?now-queue[0]:now-k.shot-.05*i;
     const wait=queue?.length?-age:ready?u.cd+.05*i:null;
     if(archer&&!u.moving){
       bow(rig,x,y,yaw,scale,lum,seed,age,wait)
     }else{
       const swing=cross?clamp(1-Math.abs(age-.055)/.09)*.038:
         mason?(target?.x!=null?.5+.49*sin(now*6+seed):0):(u.swing||0)*4;
       foot(mesh,x,y,yaw,scale,lum,k.dist/(scale*1.44)+i*.23,u.moving?1:0,seed,swing,.07)
     }
   }
 }
 let seen=0;
 for(const e of g.enemies){
   if(e.dead||!visible(e.x,e.y))continue;
   if(!keep(seen++,g.enemies.length))continue;
   const velocity=hypot(e.vx||0,e.vy||0),d=e.def,horse=e.move==='horse',bearer=e.type==='banner';
   const seed=(e.id%47)*.781,variant=e.id%3,b=light(e)*(e.routing?.89:1.065);
   let angle;
   if(velocity>.001)angle=atan2(-e.vy,e.vx);
   else if(e.standing>0||e.cd>0){
     const foe=nearest(e,g.structs,(e.standing>0?d.ranged?.range:1.55)||5.5,
       u=>!u.dead&&u.side==='player'&&u.s.hp&&!u.def.ground);
     const target=hero&&hypot(e.x-hero.x,e.y-hero.y)<(foe?hypot(e.x-foe.x,e.y-foe.y):1.1)?hero:foe;
     if(target)angle=bearing(e,target)
   }
   const k=follow(e,angle,-up,horse?8:14),a=k.angle;
   const age=(d.melee?.reload||1)-e.cd,swing=velocity===0&&e.cd>0?clamp(1-age/.33):0;
   const hit=clamp((e.hitFlash||0)*8);
   if(horse){
     const rear=(e.charged?.78:.42)*sin(PI*swing)+.15*hit;
     shade(e.x,e.y,a,.68,.289,.61);
     actor(M.mounts[variant],e.x,e.y,a,.5,b,gallop(e.step/27,clamp(velocity/1.55),clamp(rear),0));
     continue
   }
   const s=bearer?.63:d.heavy?.58:.535;
   if(crowd>=0.2)shade(e.x,e.y,a,.42*s,.4*s,.53);
   if(e.type==='engArcher'&&e.standing>0&&velocity===0){
     if(e.shootCd>k.cd)k.shot=now;
     k.cd=e.shootCd;
     bow(M.bowGear?.[0]??M.bows,e.x,e.y,a,s,b,seed,now-k.shot,e.shootCd);
     continue
   }
   const mesh=({
     footman:R.levy,crossbowman:R.crossbow,genoese:R.genoese,raider:R.raider,
     banner:M.men[3+variant],engArcher:R.bowman,engBillman:R.bill,engManAtArms:R.english,miner:R.miner,
     scotArcher:R.bowman,cheshireArcher:R.bowman,scotSpear:R.levy,scotsFoot:R.english
   })[e.type]??M.men[variant];
   if(d.ranged&&e.shootCd>k.cd)k.shot=now;
   k.cd=e.shootCd;
   const guard=d.heavy?min(1,.2+hit*.76):hit*.35;
   const recoil=d.ranged&&e.standing>0?.052*clamp(1-Math.abs(now-k.shot-.06)/.12):0;
   foot(mesh,e.x,e.y,a,s,b,e.step/(6*1.44*s),clamp(velocity/.53),seed,swing+recoil,guard,hit*.28,bearer)
 }
 for(const r of g.runners||[]){
   if(!visible(r.x,r.y))continue;
   const target=r.back?r.home:r.to,k=follow(r,bearing(r,target),up,20);
   shade(r.x,r.y,k.angle,.175,.118,.43);
   foot(r.back?R.empty:R.page,r.x,r.y,k.angle,.409,1.11,k.dist/.589,1,1.88)
 }
}
