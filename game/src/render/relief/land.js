// x,y refer to game tiles. The model faces the camera along negative world Y.
// A tile centre keeps its data height. The small rolled lip at a change of level
// moves only the mesh, leaving the engine grid and path costs untouched.
const landPigments16={
 '.':[0,0x5a432c], ',':[.012,0x54522e], T:[.036,0x393826],
 v:[-.055,0xb08958], '/':[.042,0x5c683f], '^':[.079,0x7e7843],
 a:[.004,0xc4a06a], w:[-.074,0x40596a], '~':[-.066,0x98a498],
 x:[-.044,0x555d43], H:[.058,0x464426], '=':[-.034,0xc6a36c],
 '#':[.019,0x756956], G:[.01,0x796447], r:[.036,0x7b7562],
 _:[.006,0x806a52], h:[.024,0x44372b], R:[.005,0x776656],
 S:[0,0x816247], L:[0,0x856443], B:[0,0x755136], E:[.01,0x8a6a46],
 verge:[.012,0x504b2f]
};
function landTile16(g,x,y){
 if(y>=0&&y<g.H){
  if(x>=0&&x<g.W)return g.tiles[y*g.W+x];
  if(g.mapId==='somme'&&y>=9&&y<=11)return 'w';
  if(g.mapId==='harfleur'&&x<0&&y>=4&&y<=13)return 'w'
 }
 return 'verge'
}
export function landHeight16(g,x,y,rgb){
 const {sin,cos,max,min,floor}=Math;
 const X=x-.5+.092*sin(3.13*y+.83*x)*cos(x*2.4-y);
 const Y=y-.5+.083*cos(3.8*x+.67*y)*sin(y*2.3+x);
 const i=floor(X),j=floor(Y),step=f=>f*f*(3-2*f),a=step(X-i),b=step(Y-j);
 let z=0;
 if(rgb)rgb[0]=rgb[1]=rgb[2]=0;
 for(let k=0;k<4;k++){
  const s=k&1,t=k>>1,weight=(s?a:1-a)*(t?b:1-b);
  const d=landPigments16[landTile16(g,i+s,j+t)];
  z+=weight*d[0];
  if(rgb){
   const c=d[1];
   rgb[0]+=weight*(c>>16);rgb[1]+=weight*((c>>8)&255);rgb[2]+=weight*(c&255);
  }
 }
 const dist=max(0,-x,x-g.W,-y,y-g.H),hill=min(1,dist*.24);
 const bank=z<-.059?0:hill;
 return z+(.0037*sin(x*4+y*.3)+.0048*cos(y*2.2-x*1.27))+
  bank*(.073+.19*sin(x*.53+y*.21)+.13*cos(y*.87-.72*x))
}

export function landscape16(G,g){
 const {tri,quad,tube,box,mix,motion}=G;
 const {floor,sin,cos,min,max,hypot,PI,abs}=Math,tau=2*PI,W=g.W,H=g.H;
 // Keep world embellishments deterministic even after a siege breach.
 let seed=14151025;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*rand(),pick=a=>a[floor(a.length*rand())];
 const height=(x,y)=>landHeight16(g,x,y),tile=(x,y)=>landTile16(g,floor(x),floor(y));
 const wet=ch=>ch==='w'||ch==='~';
 const point=(x,y,d=0)=>[x,-y,height(x,y)+d];
 const plus=([x,y,z],a,b,h)=>[x+a,y+b,z+h];
 const inc=(o,t,r,z)=>plus(o,cos(t)*r,sin(t)*r,z);
 const lerp3=(u,v,f)=>[0,1,2].map(i=>u[i]+(v[i]-u[i])*f);
 // Through the field the mesh resolves banks at a quarter tile. Beyond the
 // hedgerows the same connected mesh grows coarser towards the horizon.
 function grid(n){
  const skirt=[.29,.62,1.1,1.81,2.7,3.91,5.4,7.2,9.5,12.3,15.9,20,26,38,65,108];
  return [...skirt.map(q=>-q).reverse(),...Array.from({length:4*n+1},(_,i)=>i/4),...skirt.map(q=>n+q)]
 }
 const xs=grid(W),ys=grid(H),corners=[0,1,2,2,3,0];
 function shoreline(x,y,z){
  // Shift shared vertices so a sinuous waterline never leaves gaps. Cell
  // centres are fixed, including at the shallow crossings.
  if(g.mapId==='somme'||g.mapId==='harfleur'){
   const dx=sin(x*3+y*5.4)*.065+cos(y*2.85-x)*.036;
   const dy=cos(y*3+x*4.7)*.067+sin(x*2.5+y)*.039;
   const across=(u,v)=>wet(tile(u-.01,v))!==wet(tile(u+.01,v));
   const along=(u,v)=>wet(tile(u,v-.01))!==wet(tile(u,v+.01));
   const a=across(x,y-.01)||across(x,y+.01),b=along(x-.01,y)||along(x+.01,y);
   return [x+(a?dx:0),-y+(b?dy:0),z]
  }
  return [x,-y,z]
 }
 let prev;
 for(const y of ys){
  const row=[];
  for(const x of xs){
   const c=[],z=landHeight16(g,x,y,c),outside=max(0,-x,x-W,-y,y-H);
   let tone=.95+.08*sin(x*2.2+.6*sin(y*.95))+.068*cos(y*.93+x*.53)+range(-.076,.076);
   if(outside>0)tone*=.74+.20*sin(.73*x-.38*y+.66*sin(x*.97))+.05*cos(y*.44-x*.96);
   // A dark margin in the furrows gives the forest a cast shadow. The fringe
   // of the valley stays visible between the olive hillside and the pale road.
   const ch=tile(x,y);
   if(ch==='.'||ch===','||ch==='v'||ch==='a'){
    if(tile(x+.52,y)==='T'||tile(x-.34,y)==='T'||tile(x+.35,y-.39)==='H')tone*=.69;
    if('^/'.includes(tile(x+.37,y-.23)))tone*=.68;
   }
   for(let k=0;k<3;k++)c[k]*=tone/255;
   const i=row.length;
   row.push({p:shoreline(x,y,z),y,c});
   if(!prev||!i)continue;
   const vs=[prev[i-1],row[i-1],row[i],prev[i]];
   const water=wet(tile(.5*(x+xs[i-1]),.5*(y+prev[i].y)));
   const start=G.finish().length;
   quad(vs[0].p,vs[1].p,vs[2].p,vs[3].p,'#ffffff',water?20:19);
   const data=G.finish();
   for(let k=0;k<6;k++){
    const rgb=vs[corners[k]].c,n=start+k*14+6;
    data[n]=rgb[0];data[n+1]=rgb[1];data[n+2]=rgb[2]
   }
  }
  prev=row
 }
 // Layered, broken masses of autumn foliage. Splinters on the sunlit edge
 // dissolve the outline when the player zooms to a single company.
 const canopy=['#635033','#71562e','#614932','#696336','#4c502c','#81532a','#493923','#8c642f'];
 function leaves(o,r,h,C,detailed){
  const n=detailed?8:5,a=rand()*tau,cap=inc(o,a,r*.23,h);
  const under=plus(o,0,0,-h*.92);
  let first,last;
  for(let i=0;i<=n;i++){
   const t=a+tau*i/n;
   const edge=i===n?first:inc(o,t,r*range(.65,1.26),h*range(-.38,.37));
   if(i){
    tri(last,edge,cap,mix(C,range(.83,1.23)),13);
    tri(edge,last,under,mix(C,range(.48,.76)),13);
    if(detailed){
     const root=lerp3(edge,cap,rand()*.64);
     for(let j=0;j<2;j++){
      const tip=inc(root,t+range(-1.2,1.2),range(.26,.52)*r,h*range(.17,.6));
      tri(root,tip,inc(tip,t+1.85,.22*r,-h*.26),mix(C,range(1.07,1.54)),13)
     }
    }
   }else first=edge;
   last=edge
  }
 }
 function tree(x,y,h,close){
  const bark=pick(['#352920','#3e3329','#302b25','#4b3d2e']),C=pick(canopy);
  const base=point(x,y,-.07),root=plus(base,0,0,h*.078),a=rand()*tau;
  const bend=inc(base,a,h*.05,h*.38),top=inc(bend,a+1.7,h*.042,h*.34);
  tube(base,bend,.068*h,.035*h,bark,1,5,false);
  tube(bend,top,.04*h,.021*h,bark,1,4,false);
  const soft=rand()>.23;
  for(let j=0;j<(close?5:3);j++){
   const t=a+j*2.39,q=lerp3(bend,top,j/(close?5:3));
   if(close)tube(plus(root,0,0,h*.104),inc(root,t,.139*h,-.034*h),h*.036,.003,bark,1,3,false);
   const off=inc(q,t,h*range(.13,.24),h*range(.065,.14));
   const tip=inc(off,t+.38,h*.12,h*range(.055,.18));
   tube(q,off,.023*h,.013*h,bark,1,3,false);
   tube(off,tip,.017*h,.002,bark,1,3,false);
   if(close){
    const end=inc(off,t-.83,h*.102,h*.21);
    tube(off,end,.011*h,.003,bark,1,3,false);
    tri(plus(end,.017,0,-h*.083),plus(end,0,0,-h*.041),inc(end,t-.61,h*.11,h*.085),bark,1)
   }
   if(soft||rand()>.62){
    motion(1,bend);
    leaves(lerp3(off,tip,.67),range(.122,.194)*h,h*range(.082,.171),mix(C,.82+.062*j),close&&j%2===0);
    motion(0)
   }
  }
  motion(1,bend);leaves(plus(top,0,0,.086*h),h*(soft?.208:.116),h*.166,mix(C,1.15),close);motion(0)
 }
 function tussock(x,y,h,colour,count){
  const base=point(x,y,-.008);
  for(let k=0;k<count;k++){
   const o=inc(base,tau*rand(),.068*rand(),0),t=rand()*tau,top=inc(o,t,.68*h,h*range(.39,1.09));
   tri(o,inc(o,t+1.64,.03,0),top,mix(colour,range(.69,1.39)),12)
  }
 }
 function rock(x,y,r){
  const p=point(x,y,-.012),a=inc(p,0,1.16*r,0),b=inc(p,1.9,r,0),c=inc(p,3.65,r,0),d=inc(p,5.2,r,0),u=inc(p,1,.3*r,.72*r);
  const s=pick(['#857764','#645743','#443d32','#716350']);
  tri(a,b,u,s,9);tri(b,c,u,s,9);tri(c,d,u,s,9);tri(d,a,u,s,9)
 }
 // Rows of split timber disappear into the weeds. They sit beyond the yellow
 // deployment grid, so they cannot be confused with player-built stakes.
 function fence(x,y,dx,dy,n){
  let last;
  for(let i=0;i<=n;i++){
   if(wet(tile(x+i*dx,y+i*dy))){last=null;continue}
   const o=point(x+i*dx+.04*sin(i*2),y+i*dy,-.035);
   const p=plus(o,range(-.063,.064),.024,range(.21,.46));
   tube(o,p,.03,.023,'#46341e',1,4);
   if(last&&rand()>.13){
    for(let k of [.42,.8]){
     const a=lerp3(o,p,k),b=lerp3(last[0],last[1],rand()<.13?.1:k);
     tube(a,b,.026,.021,'#68543e',1,3,false)
    }
   }
   last=[o,p]
  }
 }
 function roof(x,y,s,church=false){
  const z=height(x,y),a=s*.514,b=s*.38,wall=s*.46,top=z+wall,peak=top+s*.34;
  const timber='#38281c',lime=church?'#b5a386':'#ac9377',cover=church?'#464849':pick(['#795235','#7d6848','#63412d','#4b4543']);
  const p=(u,v,q)=>[x+u,-y+v,q];
  box(p(0,0,z+wall*.5-.083),[2*a,2*b,wall+.167],lime,6);
  for(const k of [-1,1]){
   tri(p(k*a,-b,top),p(k*a,b,top),p(k*a,0,peak),lime,6);
   const e=k*(b+.046);
   quad(p(-a-.05,e,top-.04),p(a+.05,e,top-.04),p(a+.05,0,peak+.018),p(-a-.05,0,peak+.018),cover,7)
  }
  box(p(0,0,peak+.012),[2*a+.112,.055,.052],mix(cover,1.25),7);
  box(p(.53*a,-b-.015,z+.142*s),[s*.17,.036,s*.34],'#281e19',1);
  box(p(-.38*a,-b-.02,z+.28*s),[s*.135,.031,s*.127],rand()<.18?'#ffb558':'#191619',1);
  for(const k of [-1,0,1])box(p(k*a,-b-.009,z+wall*.5),[s*.049,.036,wall],timber,1);
  if(!church){
   box(p(-.31*a,b*.21,peak),[.13*s,.12*s,.43*s],'#67513f',6);
   return
  }
  const q=p(-a-.12,0,z+.53*s);
  box(q,[s*.61,s*.6,1.21*s],lime,6);
  for(const h of [.17,.48,.58])box(plus(q,0,0,h*s),[.666*s,.666*s,.046*s],cover,7);
  for(const d of [-1,1])box(plus(q,.09*d*s,-.306*s,.354*s),[s*.097,s*.026,s*.18],'#171718',1);
  tube(plus(q,0,0,.56*s),plus(q,0,0,1.32*s),.45*s,.016*s,cover,7,8,false)
 }
 function bank(x,y){
  const ch=tile(x,y);
  if(ch==='H'){
   // A cut hedge is buildable. Give the centre of every tile to its defenders.
   for(let i=0;i<4;i++){
    const u=x+range(-.063,.063)+(i%2?1:-1)*.31,v=y+range(-.08,.08)+(i<2?-1:1)*.21;
    const o=point(u,v,.093);
    motion(1,o);leaves(o,.29,range(.114,.217),pick(['#535729','#676536','#7b6632','#4e5228']),i===1);motion(0)
   }
  }else if(ch==='T'){
   const shallow=tile(x,y-1)!=='T'||tile(x,y-2)!=='T';
   const r=rand();
   if(!shallow||r>.24)tree(x+range(-.161,.161),y+range(-.097,.125),shallow?range(.61,.95):range(.98,1.51),true);
   for(let i=0;i<2;i++)leaves(point(x+range(-.37,.37),y+range(-.28,.28),.133),.319,.193,pick(canopy),false)
  }else if(ch==='h')roof(x,y,range(.63,.81));
  else if(ch==='R'){
   // A new breach must not change any of the roofs or trees behind it.
   const oldSeed=seed;
   seed=(oldSeed+(x*2+y*W*2)*13)>>>0;
   for(let j=0;j<12;j++)rock(x+range(-.41,.41),y+range(-.41,.41),range(.09,.21));
   seed=oldSeed
  }else if(ch==='w'){
   for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
    if(wet(tile(x+dx,y+dy)))continue;
    for(let j=0;j<14;j++){
     const u=range(-.52,.52),v=range(.33,.53),X=x+dx*v+dy*u,Y=y+dy*v-dx*u;
     if(rand()<.57)rock(X,Y,range(.047,.142));
     else tussock(X,Y,range(.084,.245),pick(['#968044','#73682e','#a38b4a']),5)
    }
   }
  }else if(ch==='~'){
   for(let j=0;j<9;j++)rock(x+range(-.36,.36),y+range(-.48,.48),range(.053,.122));
  }else if(ch==='x'){
   for(let j=0;j<9;j++)tussock(x+range(-.48,.48),y+range(-.48,.48),range(.125,.27),'#97804a',3)
  }
  if(ch==='/'||ch==='^'||ch==='v'||ch==='a'||ch===','||ch==='.'){
   for(let j=0;j<6;j++){
    const X=x+range(-.51,.51),Y=y+range(-.51,.51);
    if('.va'.includes(ch)&&rand()<.77)rock(X,Y,range(.023,.066));
    else tussock(X,Y,range(.046,.131),ch==='/'?'#929145':'#ad8e5c',3)
   }
  }
  if(ch==='/'||ch==='^'||ch==='x'||ch==='T'){
   // Clumps follow the data contour round the elbows of the road.
   for(let k=0;k<4;k++){
    const a=k*Math.PI/2,dx=Math.round(cos(a)),dy=Math.round(sin(a)),adj=tile(x+dx,y+dy);
    if(!'va=.w~'.includes(adj))continue;
    for(let j=0;j<12;j++){
     const u=range(-.49,.49),v=range(.32,.49),X=x+dx*v+dy*u,Y=y+dy*v-dx*u;
     if(j%3===1)rock(X,Y,range(.045,.119));
     else tussock(X,Y,range(.057,.186),pick(['#c49455','#94783f','#938546']),4)
    }
   }
  }
 }
 motion(0);
 for(let j=0;j<H;j++)for(let i=0;i<W;i++)bank(i+.5,j+.5);
 for(const side of [-1,1]){
  const xx=n=>side<0?-n:W+n;
  if(g.mapId!=='harfleur'||side===1)fence(xx(1.35),7,.062*side,.76,14);
  for(let j=0;j<35;j++){
   const x=xx(range(.83,4.7)+.56*sin(j*.73)),y=j*.91-2.5;
   if(wet(tile(x,y))||abs(x+5.28)<2.3&&abs(y-6.4)<3.3)continue;
   tree(x,y,range(1.13,2.23),false)
  }
  for(let j=0;j<56;j++){
   const x=xx(range(2.3,18.2)),y=range(-1,H+1);
   if(wet(tile(x,y))||abs(x+5.28)<3.45&&abs(y-6.4)<3.8)continue;
   if(j%6===0)tree(x,y,range(.79,1.72),false);
   else leaves(point(x,y,.19),range(.26,.66),range(.19,.56),pick(canopy),false)
  }
  for(let i=0;i<3;i++){
   const x=xx(5.6+i*3.22);
   if(!wet(tile(x,16+i)))fence(x,16+i,side*.186,.88,6)
  }
 }
 const home=g.mapId==='harfleur'?17.5:6.3;
 roof(-5.51,home,1.76,true);
 roof(-5.18,home+1.94,1.21);roof(-7.52,home+2.22,1.47);roof(-4.1,home-1.34,1.25);
 roof(W+6.71,18.73,1.53);roof(W+8.22,19.73,1.18);
 motion(0)
}
