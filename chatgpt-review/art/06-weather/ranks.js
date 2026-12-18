/* The French van. Local coordinates are metres towards the English, across the
   line, and up. Profiles are lofted around the bones, with simpler rear ranks.
   Each mount and rider share a phase. Phase angles repeat at twenty seconds. */
const ranksVertex = `
 float cycle=.314159265*mod(t,20.), seed=pair.x;
 vec2 front=vec2(-.855,.518), side=vec2(-.518,-.855);
 float breath=sin(5.*cycle+seed), shift=sin(2.*cycle+seed+.38*breath);
 float lean=smoothstep(.1,1.55,pos.z);
 p.xy+=(front*(.066*shift+.035*breath)+side*(.047*sin(3.*cycle+seed)))*lean;
 p.z+=lean*.027*breath;
 if(dye.w>1.5){
   // The hand is the pivot of both the shaft and the cloth.
   p.xy+=side*(pos.z-1.68)*.038*sin(4.*cycle+seed);
   if(dye.w>2.5){
     float u=pair.y,v=pair.z;
     float gust=.68+.23*sin(3.*cycle+.22*pos.y)+.09*cos(7.*cycle+seed);
     float w=seed+12.*cycle-9.6*u+.65*v+gust;
     p.xy+=u*(front*(.26*sin(w)+.087*sin(2.25*w+v))*gust+
             side*(.19*(1.-gust)+.063*cos(w)));
     p.z+=u*(.112*sin(w-.43*v)+.041*sin(w*2.+v)-.32*(1.-gust));
     R=vec3(u,v,w);
   }
 }else if(pair.y>.5){
   if(pair.y<1.5){ // nod and turn
     float dip=pow(max(0.,cos(2.*cycle+seed)),6.);
     p.z+=pair.z*(.045*sin(7.*cycle+seed)-.17*dip);
     p.xy+=pair.z*(side*.107*shift+front*.079*dip);
   }else if(pair.y<2.5){
     p.xy+=side*pair.z*.18*sin(10.*cycle+seed);
   }else{ // forefoot lifts and rakes the mud, then plants
     float beat=3.*cycle+seed;
     float lift=pow(max(0.,sin(beat)),18.)*pair.z;
     p.xy+=front*lift*(.14+.61*cos(beat));
     p.z+=.216*lift;
   }
 }
`;
const ranksFragment = `
 float depth=dot(P.xy,vec2(.855,-.518));
 float rim=pow(1.-clamp(dot(N0,V),0.,1.),3.);
 if(C.w>2.5){
   c*=.82+.21*sin(R.z)+.08*cos(2.*R.z)+.09*R.y;
   if(C.w<3.5){
     // Three gilt lilies. Mirror a pair of returning petals around a spear.
     vec2 q=(R.xy-vec2(R.y<.49?(R.x<.5?.265:.72):.493,R.y<.49?.273:.692))*vec2(8.2,6.1);
     q.x=abs(q.x);
     float petal=length((q-vec2(.465,-.122))*vec2(1.,.88));
     float lily=min(max(q.x+.37*abs(q.y+.43)-.24,abs(q.y+.43)-.63),
       max(abs(petal-.334)-.108,max(.08+q.y,.086-q.x)));
     lily=min(lily,max(abs(q.y-.166)-.085,q.x-.391));
     lily=min(lily,max(abs(q.y-.466)-.22,q.x-.158-.69*(q.y-.25)));
     lily=min(lily,max(abs(q.x-.25+.77*(.31-q.y))-.098,abs(q.y-.226)-.19));
     c=mix(c,vec3(.78,.591,.283)*(.78+.14*sin(R.z)),1.-smoothstep(-.064,.064,lily));
     c+=.137*(1.-smoothstep(.0,.018,min(R.y,1.-R.y)));
   }
 }else{
   c*=.61+.29*max(0.,N0.z)+.27*nl;
   c+=vec3(.109,.109,.107)*rim;
   if(abs(C.w-1.)<.4){
     float glint=pow(max(0.,dot(reflect(-V,N0),L)),13.);
     c+=vec3(.19,.219,.236)*smoothstep(.32,.94,N0.z)+vec3(.47,.411,.337)*glint;
   }
 }
 float drift=.314159265*mod(uTime,20.);
 vec2 air=vec2(P.y*.89+P.x*.31,P.z*1.8)+vec2(.79*sin(drift),.263*cos(drift));
 float steam=noise(air);
 float stamp=noise(C.w>2.5?R.xy*vec2(52.,33.):21.*R.xz+R.y*16.);
 c*=.91+.176*stamp;
 c+=vec3(.073,.074,.076)*pow(stamp,8.);
 float veil=1.-smoothstep(.08,1.03,P.z-.47*(steam-.5));
 float fog=.243+.606*smoothstep(20.,39.,depth);
 fog=mix(fog,.773,veil*(.31+.53*steam));
 c=mix(c,vec3(.465,.485,.504)+.051*(steam-.5),fog);
 // Blend the soft contact with the distant painting instead of drawing
 // pale, cut-out feet over the puddles.
 alpha=(1.-smoothstep(30.,42.,depth))*mix(.18,.994,smoothstep(-.06,.69,P.z+.27*(steam-.5)));
`;
function makeRanks(tri){
 let state=14151025;
 function rand(){state=Math.imul(state,1664525)+1013904223|0;return (state>>>0)/4294967296}
 const jitter=s=>(2*rand()-1)*s;
 const pick=a=>a[Math.floor(rand()*a.length)];
 const hide=[0x281e1a,0x251c16,0x372721,0x201e20,0x4a3931,0x433125,0x292524,0x514b44];
 const robes=[0x26364a,0x373432,0x3f2430,0x252f3b,0x474036,0x272a32];
 const steel=0x474d54,iron=0x272b32,leather=0x201913,wood=0x37291c;
 function man(a,d,grade,standard){
  const horse=grade>0, detail=grade===2;
  // Bend the far right wing away into the haze beyond the main approach.
  d=Math.max(d,(15.76+.518*a)/.855);
  const phase=rand()*6.283, yaw=jitter(horse?.59:.31)+.014*a;
  const sa=Math.sin(yaw),ca=Math.cos(yaw),scale=1+jitter(.058);
  const colour=pick(hide),cloth=pick(robes);
  function point(x,y,z){
   const f=d-scale*(x*ca-y*sa),r=a+scale*(x*sa+y*ca);
   return [.855*f-.518*r,-.518*f-.855*r,scale*z];
  }
  const attr=(motion=0,w=0)=>[phase,motion,w];
  function face(A,B,D,rgb,kind=0){tri(A[0],B[0],D[0],rgb,kind,[A[1],B[1],D[1]])}
  // A ring carries a per-joint movement weight. Mode 1 follows the nose,
  // 2 the tail, 3 the pawing hoof. Bodies and poles each have their own sway.
  function loft(rows,rgb,kind=0,k=4,motion=0,long=false){
   let prev,lastRadius;
   for(const [x,y,z,r,s=r,w=0] of rows){
    const ring=[];
    for(let i=0;i<k;i++){
     const ang=(i+.5)*6.283185307/k,dx=r*Math.cos(ang),dy=s*Math.sin(ang);
     ring.push([point(x+(long?0:dx),y+dy,z+(long?dx:0)),attr(motion,w)]);
    }
    if(prev)for(let i=0;i<k;i++){
     const j=(i+1)%k;
     if(lastRadius)face(prev[i],prev[j],ring[i],rgb,kind);
     if(r)face(ring[i],prev[j],ring[j],rgb,kind);
    }
    prev=ring;lastRadius=r;
   }
  }
  const pole=(p,q,r,s,rgb=wood,kind=2,k=3)=>loft([[...p,r],[...q,s]],rgb,kind,k);
  if(horse){
   const bend=jitter(.155),muzzle=1.51+jitter(.122),k=detail?7:5;
   loft([[-1.02,0,1.24,0],[-.81,0,1.24,.39,.383],[-.34,0,1.17,.437,.407],[.29,0,1.19,.443,.42],[.68,0,1.22,.405,.358],[.895,0,1.29,0]],colour,0,k,0,true);
   loft([[.44,0,1.19,.41,.34],[.651,0,1.56,.38,.248,.12],[.86,bend*.5,1.88,.222,.163,.46],[.984,bend,2.01,.16,.14,.624]],colour,0,k,1);
   loft([[1.385,bend,muzzle-.094,0,0,1],[1.38,bend,muzzle,.127,.116,1],[1.267,bend,muzzle+.159,.136,.119,.918],[1.097,bend,1.921,.237,.164,.74],[1.023,bend,2.057,.149,.119,.67],[1,bend,2.11,0,0,.624]],colour,0,k,1);
   if(detail){
    // Nose strap, poll, mane, face and a dull glint on the bit.
    loft([[1.354,bend,muzzle+.031,.158,.128,.988],[1.331,bend,muzzle+.076,.156,.138,.947]],leather,0,7,1);
    loft([[1.288,bend,1.908,.092,.05,.765],[1.175,bend,2.019,.068,.075,.686],[1.019,bend,2.102,.061,.05,.624]],phase<.84?0x86735f:leather,0,5,1);
    loft([[.368,0,1.563,.084,.179,.133],[.511,bend*.25,1.789,.14,.13,.35],[.762,bend*.59,1.986,.157,.113,.56],[1.012,bend,2.088,.115,.056,.63]],0x171313,0,5,1);
   }
   for(const side of [-1,1]){
    loft([[1.015,bend+.071*side,2,.073,.062,.67],[.956,bend+.144*side,2.25+jitter(.043),0,0,.62]],leather,0,4,1);
    const step=jitter(.166),y=side*.204;
    for(const f of [1,-1]){
     const x=f*.61,hind=f<0,hoof=x+step-(hind?.16:0);
     const rings=[[hoof+.057,y,.0,.116,.083,1],[hoof,y,.155,.064,.066,1],[x+(hind?-.261:.012),y,.501,.081,.079,.67],[x,y,1.1,.211,.154,0],[x,y,1.36,.115,.105,0]];
     if(!detail)rings.splice(1,1);
     loft(rings,colour,0,detail?5:3,!hind&&side===1?3:0);
    }
    if(detail){
     loft([[1.354,bend+side*.123,muzzle+.059,.036,.034,.98],[1.348,bend+side*.123,muzzle+.107,.038,.037,.955]],0x725332,1,4,1);
     loft([[1.357,bend+side*.108,muzzle+.084,.022,.023,.987],[1.103,bend+side*.158,1.919,.021,.029,.739],[1.009,bend+side*.11,2.069,.023,.025,.674]],leather,0,4,1);
     loft([[1.171,bend+side*.149,1.884,.034,.019,.74],[1.143,bend+side*.149,1.934,.032,.019,.72]],0x0d0c0b,0,4,1);
     const line=(x,y,z,w)=>[point(x,y,z),attr(1,w)];
     const rein=[line(1.356,bend+.122*side,muzzle+.103,1),line(.723,.253*side,1.511,.25),line(.351,side<0?-.218:.449,1.873,0)];
     for(let i=1;i<3;i++){
      const b=rein[i],c=rein[i-1],up=q=>[[q[0][0],q[0][1],q[0][2]+.026],q[1]];
      face(b,c,up(b),leather);face(c,up(c),up(b),leather);
     }
    }
   }
   loft([[-.818,0,1.415,.087,.086],[-1.116,.024,1.161,.117,.09,.21],[-1.167,.081,.51,.091,.067,.875],[-1.295,.109,.327,0,0,1]],leather,0,4,2);
   if(detail){
    const drape=phase>4.58;
    loft([[-.491,0,1.172,.479,.458],[.236,0,1.161,.48,.474]],cloth,0,7,0,true);
    // Chest harness and the pendant front and rear folds of a caparison.
    loft([[.593,0,1.073,.34,.369],[.628,0,1.182,.337,.361]],drape?cloth:leather,0,8);
    loft([[.944,0,1.042,.062,.051],[.947,0,1.182,.048,.068]],0x705438,1,5);
    if(drape){
     loft([[-.56,0,.59,.545,.476],[-.517,0,1.1,.551,.482],[-.47,0,1.421,.519,.416],[-.44,0,1.611,.226,.218]],cloth,0,8);
     loft([[-.57,0,.584,.551,.478],[-.56,0,.62,.554,.477]],0x7d623a,0,8);
     // A split hem leaves room for the forelegs.
     for(const s of [-1,1]){
      const hem=(y,h=0)=>[point(.981-.54*y*y+.051*Math.cos(y*19),s*.424*y,.892-.346*y+h),attr()];
      const band=y=>[point(.956-.51*y*y,s*.43*y,1.224),attr()];
      for(let i=0;i<6;i++){
       const b=i/6,c=(i+1)/6;
       face(band(b),band(c),hem(b),cloth);face(band(c),hem(c),hem(b),cloth);
       face(hem(b),hem(c),hem(b,-.032),0x886c40);face(hem(c),hem(c,-.032),hem(b,-.032),0x886c40);
      }
     }
    }
   }
  }
  const z=horse?1.534:.841,slump=.068+jitter(.104),k=detail?6:4;
  if(!horse)loft([[0,0,0,.19,.233],[0,0,.63,.215,.272],[0,0,.94,.143,.189]],cloth,0,3);
  loft([[0,0,z-.09,.236,.27],[0,0,z+.18,.158,.201],[slump,0,z+.451,.193,.298],[slump,0,z+.598,.132,.142]],cloth,0,k);
  loft([[slump,0,z+.528,.132,.146],[slump+.048,0,z+.731,.175,.16],[slump+.024,0,z+.847,.125,.116],[slump-.046,0,z+.913+.036*Math.sin(5*phase),0]],steel,1,k);
  if(detail){
   loft([[0,0,z+.134,.192,.239],[0,0,z+.179,.186,.238]],leather,0,7);
   loft([[0,0,z+.218,.185,.234],[slump+.026,0,z+.41,.219,.303],[slump+.018,0,z+.528,.189,.214]],phase<3.8?iron:cloth,phase<3.8?1:0,7);
   loft([[slump+.087,0,z+.55,.124,.104],[slump+.172,0,z+.632,.141,.164],[slump+.094,0,z+.717,.148,.158]],iron,1,5);
   loft([[slump+.041,0,z+.698,.183,.171],[slump+.04,0,z+.734,.188,.176]],0x110e0b,0,k);
  }
  for(const s of [-1,1]){
   const y=s*.241;
   loft([[.135,y*1.32,z+.171,.098,.089],[slump,y*1.14,z+.432,.117,.13],[slump,y,z+.521,.074,.086]],steel,1,detail?5:3);
   if(horse){
    loft([[.114,s*.429,z-.547,.122,.076],[.264,s*.41,z-.221,.116,.125],[0,s*.174,z+.062,.166,.135]],iron,1,4);
    if(detail){
     loft([[.108,s*.319,z+.178,.1,.099],[.284,s<0?-.235:.433,z+.311,.08,.088],[.314,s<0?-.226:.441,z+.382,.073,.079]],steel,1,5);
     loft([[.094,s*.433,z-.548,.108,.092],[.208,s*.443,z-.33,.119,.093]],steel,1,5);
     loft([[.176,s*.445,z-.579,.151,.084],[.137,s*.443,z-.499,.119,.074]],leather,0,5);
    }
   }
  }
  if(!standard&&rand()<.18)return;
  const h=standard?4.63+jitter(.32):(horse?3.81:3.43)+jitter(.54)-(detail&&a>0&&a<2?.57:0);
  const tx=standard?.265:.217+jitter(.895),ty=standard?.487-.195*Math.sin(phase)-(detail&&a>2&&a<4?.863:0):.461+jitter(.503);
  const poleAt=t=>[.29+(tx-.29)*t,.451+(ty-.451)*t,z+.319+(h-z-.319)*t];
  pole(poleAt(Math.max(-.52,-(z+.256)/(h-z-.319))),poleAt(1),standard?.048:.037,standard?.041:.027);
  pole(poleAt(.991),poleAt(1+.222/(h-z-.319)),.077,0,steel);
  const pennon=!standard&&horse&&rand()<.178;
  if(!standard&&!pennon)return;
  const width=standard?1.543+jitter(.13):1.08,height=standard?1.289:.352;
  const cols=standard?13:9,rows=standard?6:2,navy=pick([0x183760,0x213955,0x1b3454]);
  function silk(u,v){
   const p=point(...poleAt(1-(.077+height*v)/(h-z-.319)));
   const rag=u===1?jitter(.047):0;
   p[0]+=.578*(u*width+rag);p[1]+=.761*(u*width+rag);
   p[2]-=.096*u+.137*Math.sin(u*3.14)+(pennon?.35*u*(.5-v):0);
   return [p,attr(u,v)];
  }
  const grid=Array.from({length:cols+1},(_,i)=>Array.from({length:rows+1},(_,j)=>silk(i/cols,j/rows)));
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const b=grid[i],c=grid[i+1],kind=standard?3:4;
   face(b[j],b[j+1],c[j],navy,kind);face(b[j+1],c[j+1],c[j],navy,kind);
  }
 }
 // Rear files first, seen through the shoulders of the nearer riders.
 for(let row=0;row<2;row++)for(let i=-37;i<=37;i++){
  man(i*.791+jitter(.149),34-row*2.46+jitter(.84),0,(i+row*7)%17===0);
 }
 for(let i=-20;i<=20;i++){
  const a=i*1.46+.7+jitter(.275);
  man(a,28.04+Math.max(0,a-11)*.39+jitter(.79),1,(i+3)%8===0);
 }
 for(let i=-18;i<=18;i++){
  const a=i*1.51+jitter(.251)-(i===2?.14:0);
  man(a,22.74+Math.max(0,a-8)*.64+jitter(1.16),2,i===2||i===-2||i===9||i===-11||i===16);
 }
}
