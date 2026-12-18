// Channel miniatures. Local dimensions are millimetres on the 250 mm cog.
// The stem is +x, port is +y, and the origin is on the waterline.
function maritime(G){
 const {sin,cos,PI}=Math, {mix}=G;
 const side=[-1,1], tar='#291b17', oak='#764526', rail='#bf8645', rope='#926937',
       iron='#493e36', brass='#d2a14b', scarlet='#a12016', linen='#f3e2bc';
 function vessel(cx,cy,length,heading,kind){
  const cog=kind==='cog', trade=kind==='merchant', small=!trade&&!cog;
  const s=length/250, c=cos(heading), d=sin(heading), anchor=[cx,cy,.012];
  const p=([x,y,z])=>[cx+s*(x*c-y*d),cy+s*(x*d+y*c),.012+s*z];
  const quad=(a,b,c,d,k,m=1)=>G.quad(p(a),p(b),p(c),p(d),k,m);
  const tri=(a,b,c,k,m=1)=>G.tri(p(a),p(b),p(c),k,m);
  const beam=(a,b,r,k,m=1,t=r,n=5,cap=false)=>G.tube(p(a),p(b),r*s,t*s,k,m,n,cap);
  const cord=(a,b,r=.89,k=rope)=>beam(a,b,r,k,0,r,3);
  const box=(o,size,k,m=1,yaw=0)=>G.box(p(o),size.map(n=>n*s),k,m,heading+yaw);
  const mid=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const path=(a,b,sag,r,k=rope)=>{
   let last=a;
   for(let i=1;i<=4;i++){
    const v=i/4,q=mid(a,b,v); q[2]-=4*v*(1-v)*sag;
    cord(last,q,r,k);last=q;
   }
  };
  G.motion(2,anchor);

  // Raked ends, flared bilges and a rising sheer. Each strake has a
  // narrow exposed lip with a dark return to suggest overlapped planks.
  const stations=small?[-123,-99,-70,-36,0,41,78,103,125]:
   [-123,-114,-104,-91,-74,-56,-37,-18,0,21,42,61,78,92,104,115,125];
  function frame(x){
   const t=Math.abs(x)/(x<0?123:125),w=(1-Math.pow(t,x<0?2.65:2.25));
   return [x,2+(small?39:45.5)*w**.88,(small?25:35)+(x<0?18:16)*t**2.7];
  }
  function hull(x,i,h,offset=0){
   const [,b,z]=frame(x);
   return [x*(.895+.105*h),i*(b*(.46+.6*Math.sin(1.8*h))+offset),-14+h*(z+14)];
  }
  const plank=small?4:cog?9:6;
  for(const i of side){
   for(let j=1;j<stations.length;j++){
    const a=stations[j-1],b=stations[j];
    for(let l=0;l<plank;l++){
     const lo=l/plank,hi=(l+1)/plank,lip=hi-.022;
     const colour=l===plank-2?(cog?'#802719':'#453229'):
      mix(oak,.48+lo*.65+.09*sin(l*34.2+j*.53));
     const u=hull(a,i,lo),v=hull(b,i,lo),w=hull(b,i,lip,1.35),q=hull(a,i,lip,1.35);
     quad(u,v,w,q,colour);
     quad(q,w,hull(b,i,hi),hull(a,i,hi),l===plank-1?rail:tar);
    }
    const rim=x=>hull(x,i,1),inside=x=>[x,i*(frame(x)[1]-2),frame(x)[2]-1];
    const deck=x=>[x,i*(frame(x)[1]-2),small?6:28];
    quad(rim(a),rim(b),inside(b),inside(a),'#cf975b');
    quad(inside(a),inside(b),deck(b),deck(a),'#4c2f1e');
    quad(deck(a),deck(b),[b,0,deck(b)[2]],[a,0,deck(a)[2]],mix('#ad7345',.85+.07*sin(j*8)));
    if(!small){
     const wale=(x,h)=>hull(x,i,h,2);
     beam(wale(a,.62),wale(b,.62),2.2,'#482919',1,2.2,4);
     beam(rim(a),rim(b),1.9,rail,1,1.9,4);
     if(j%2===0){
      beam(wale(a,.25),wale(a,1),1.84,'#59351f',1,1.84,4);
      beam(wale(a,.88),hull(a,i,.88,4),1.45,brass,2,1.45,4,true);
     }
    }
   }
  }
  for(const i of side)beam([i*109,0,-9],[i*124,0,small?44:57],4,'#4a2819',1,3,5,true);
  if(small){
   for(const x of [-76,-30,18,62]){
    const w=frame(x)[1]-4;
    box([x,0,21],[16,2*w,4],rail);
   }
   for(const i of side){
    beam([36,i*23,30],[-39,i*74,5],2,rail,1,2,4);
    const blade=[-54,i*84,2];
    box(blade,[38,9,3],oak,1,-i*.59);
   }
   if(kind==='fisher'){
    beam([22,0,7],[22,0,165],4,oak,1,2.35,6,true);
    beam([-82,0,144],[60,0,177],2.8,rail,1,2.05,4,true);
    cord([-82,0,144],[-99,0,37],1.35);
    cord([23,0,158],[113,0,39],1.35);
    // Tanbark lug, its short luff lashed to the mast.
    G.motion(6,anchor);
    function lug(u,v){
     return [(-79+137*u)*(1-v)+(-73+95*u)*v,
      -22*sin(PI*v)*sin(PI*u), (141+33*u)*(1-v)+(40+21*u)*v];
    }
    for(let i=0;i<8;i++)for(let j=0;j<6;j++){
     let u=i/8,v=j/6;
     quad(lug(u,v),lug(u+.125,v),lug(u+.125,v+1/6),lug(u,v+1/6),mix('#cf9257',i%2?1:.93),5);
    }
    G.motion(2,anchor);
   }else{
    for(let x of [43,73])beam([x,0,8],[x,0,33],12,'#92592e',1,11,7,true);
   }
   G.motion(0);return;
  }

  // Fore and after fighting platforms, supported on exposed knees.
  function castle(end,near,far,w,z){
   const x=end*(near+far)*.5,len=far-near;
   box([x,0,z-3],[len,2*w,6],'#684127');
   for(let j=0;j<7;j++)box([x,(j-3)*w*2/7,z],[len,2*w/7-.8,2],mix('#bd8950',.92+.09*cos(j*7.78)));
   for(const i of side){
    for(let a of [near+3,far-7]){
     const foot=[a*end*.92,i*Math.min(w-4,frame(a*end*.92)[1]-1),30];
     beam(foot,[a*end,w*i,z-4],3,oak,1,3,4);
    }
    const a=[near*end,w*i,z],b=[far*end,w*i,z];
    const bulwark=(a,b,n)=>{
     const high=([x,y],h)=>[x,y,z+h];
     quad(a,b,high(b,10),high(a,10),cog?'#852b18':'#76502f');
     beam(high(a,2),high(b,2),1.5,brass,2,1.5,4);
     beam(high(a,10),high(b,10),1.5,rail,1,1.5,4);
     for(let k=0;k<=n;k++){
      const o=mid(a,b,k/n);
      beam(high(o,-5),high(o,15),2.3,oak,1,2.3,4,true);
      if(cog){
       const x=mid(a,b,Math.max(0,k-.26)/n),y=mid(a,b,Math.min(n,k+.26)/n);
       quad(high(x,10),high(y,10),high(y,16),high(x,16),'#955429');
       beam(high(x,16),high(y,16),1,brass,2,1,4);
      }
     }
    };
    bulwark(a,b,3);
    if(i===1)bulwark(b,[far*end,-w,z],4);
   }
  }
  const afterdeck=cog?67:57;
  castle(-1,65,121,32,afterdeck);
  if(cog)castle(1,78,116,22,56);
  // Rudder, deck hatch, squared bollards and a pair of coopered casks.
  quad([-120,0,35],[-135,0,31],[-133,0,-7],[-114,0,-5],oak);
  beam([-117,0,1],[-117,0,afterdeck+5],2.5,iron,3);
  beam([-117,0,afterdeck+5],[-81,-7,afterdeck+10],3,oak,1,1.8,5,true);
  // Coil of hawser and the windlass. The flukes hang under the starboard rail.
  for(let j=0;j<28;j++){
   function coil(k){
    const u=k*PI/5,r=3.1+.22*k;
    return [-91+r*cos(u),14+r*sin(u),afterdeck+2];
   }
   cord(coil(j),coil(j+1),1.1,'#90623b');
  }
  const windlass=cog?67:45;
  for(const y of [-11,11])box([86,y,windlass-6],[5,4,13],oak);
  beam([86,-16,windlass],[86,16,windlass],3.9,tar,1,3.9,7,true);
  beam([86,-8,windlass],[86,8,windlass],5.1,rail,1,5.1,8);
  const eye=[64,-39,44],crown=[62,-43,17];
  cord([86,-9,windlass+2],eye,1.46);
  beam(eye,crown,1.8,iron,3);
  beam([55,-40,39],[73,-40,39],1.85,tar,1,1.85,5,true);
  for(let i of side){
   const end=[62+9*i,-43,22];
   beam(crown,end,1.75,iron,3);
   tri([62+8*i,-43,27],[62+6*i,-43,20],[62+11*i,-43,22],iron,3);
  }
  box([-43,0,30],[34,27,4],tar);
  for(let i=-3;i<=3;i++)box([-43+4.6*i,0,33],[2.8,26,2],rail);
  for(const i of side){
   box([48,i*37,36],[5,5,17],oak);
   const a=[53,i*18,28],b=[53,i*18,49];
   beam(a,b,8.5,'#9a6335',1,8.5,8,true);
   for(const t of [.2,.75])beam(mid(a,b,t),mid(a,b,t+.1),9,iron,3,9,8);
   for(let x of [-56,-28,0,28,56]){
    const y=i*(frame(x)[1]+1),h=frame(x)[2];
    beam([x,y,h],[x,y,h+8],1.7,oak,1,1.7,4);
    if(x<56)beam([x,y,h+8],[x+28,i*(frame(x+28)[1]+1),frame(x+28)[2]+8],1.4,rail,1,1.4,4);
   }
  }
  beam([101,0,cog?56:42],[162,0,81],3.9,oak,1,1.7,6,true);
  beam([0,0,28],[0,0,237],5.4,'#8d572b',1,2.35,8,true);
  for(const z of [39,50,150,154,184,199,216,233])
   beam([0,0,z],[0,0,z+2.4],6-.012*z,z>210?brass:tar,z>210?2:1,6-.012*z,8,true);
  if(cog){
   beam([0,0,191],[0,0,197],6,oak,1,14,10,true);
   beam([0,0,197],[0,0,207],14,oak,1,15,10);
   beam([0,0,206],[0,0,208],16,brass,2,16,10,true);
   for(let j=0;j<10;j++){
    const q=j*PI/5;
    beam([13*cos(q),13*sin(q),196],[15*cos(q),15*sin(q),208],1.2,rail,1,1.2,4);
   }
  }
  // Standing rigging, deadeyes and ratlines up both sets of shrouds.
  const head=[0,0,187];
  for(const i of side){
   const feet=[];
   for(let j=0;j<4;j++){
    const x=-60+12*j,y=i*(frame(x)[1]+3);
    const foot=[x,y,46];feet.push(foot);
    beam([x,y,27],foot,1.5,tar,1,1.5,4);
    beam([x,y,41],foot,2.75,rail,1,2.7,5,true);
    cord(foot,head,1,'#604327');
   }
   for(let j=1;j<=(cog?14:9);j++){
    const t=j/(cog?17:11);
    cord(mid(feet[0],head,t),mid(feet[3],head,t),.58,'#876337');
   }
   cord([-113,i*28,cog?79:68],head,1.02);
  }
  cord([160,0,80],[0,0,211],1.09);
  cord([154,0,76],[121,0,28],.89);

  // The square course is braced around the mast, broadside to the viewer.
  // The cross belongs to the woven panel grid, so it shares every fold.
  const angle=cog?.57:.47, A=sin(angle),B=cos(angle);
  const yard=u=>[8+90*A*u,90*B*u,183-2*u];
  beam(yard(-1),yard(1),2.73,oak,1,2.73,7,true);
  for(const i of side){
   cord(yard(i),[0,0,214],.88);
   path(yard(i),[-108,i*30,cog?77:67],7,.84);
   beam(yard(.93*i),yard(.96*i),3.4,brass,2,3.4,6);
  }
  for(let j=-6;j<=6;j++)beam(yard(j*.144-.014),yard(j*.144+.014),3.05,rope,0,3.05,5);
  function sail(u,v){
   const t=u*2-1,h=sin(PI*v);
   const span=t*(79-8*v-3*h+2.1*cos(2.8*v+t));
   const fold=(1.65*sin(42*u+1.3*v)+1.1*cos(30*u-3*v))*(.12+.88*h);
   const draft=9*v+(9+19*(1-t*t))*h+fold;
   return [8+A*span+B*draft,B*span-A*draft,
    182-2*t-108*v-8*(1-t*t)*v+1.8*sin(12*u)*v];
  }
  for(let i=0;i<=1;i++){
   path(sail(i,1),[-21,(2*i-1)*46,39],4,1.1);
   path(sail(i,1),[116,(2*i-1)*12,58],4,.78);
  }
  G.motion(6,anchor);
  const nu=cog?28:16,nv=cog?18:12;
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
   const u=i/nu,v=j/nv;
   const dye=cog?(i>=12&&i<16||j>=7&&j<10?scarlet:linen):
    (i===1||i===nu-2?'#903721':'#e5c58d');
   const k=mix(dye,(.94+.05*cos(i*1.84))*(1-.11*v**4));
   quad(sail(u,v),sail((i+1)/nu,v),sail((i+1)/nu,(j+1)/nv),sail(u,(j+1)/nv),k,5);
  }
  for(let i=0;i<nu;i++)cord(sail(i/nu,1),sail((i+1)/nu,1),1.1,'#c79756');
  for(const i of [0,1])for(let j=0;j<nv;j++)cord(sail(i,j/nv),sail(i,(j+1)/nv),1.05,'#bf924e');

  // Waved St George ensign, with a separate pennon streaming from the truck.
  function flag(u,v){
   const fly=u*(cog?47:40);
   return [fly*c,-fly*d+4.4*sin(2*PI*u-.55*v)*u,
    233-v*23-4*u+1.85*sin(8.5*u)*u];
  }
  if(cog){
   const rows=[0,.39,.61,1];
   for(let j=0;j<3;j++)for(let i=0;i<12;i++){
    const u=i/12,w=(i+1)/12,v=rows[j],t=rows[j+1];
    quad(flag(u,v),flag(w,v),flag(w,t),flag(u,t),j===1||i===4||i===5?scarlet:linen,5);
   }
  }
  const ribbon=(u,h)=>[u*c*82,-u*d*82+7*sin(10*u)*u,
   237-7*u+4*sin(12*u)*u-h*(cog?4:12)*(1-u)];
  for(let i=0;i<19;i++)quad(ribbon(i/20,0),ribbon((i+1)/20,0),ribbon((i+1)/20,1),ribbon(i/20,1),scarlet,5);
  tri(ribbon(.95,0),ribbon(1,0),ribbon(.95,1),scarlet,5);
  G.motion(0);
 }
 vessel(-.507,.352,.25,-.43,'cog');
 vessel(-.33,.74,.145,-.15,'merchant');
 vessel(-.115,.565,.077,-.58,'skiff');
 vessel(-.633,.012,.083,-.24,'fisher');
}
