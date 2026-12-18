// The command pavilion, hand-built around the relief. The party is silent inside.
function pavilion(G){
 const {quad,tri,box,tube,ball,motion,mix,random:r}=G;
 const {cos,sin,PI,sqrt,abs,pow,max,min}=Math;
 const oak='#704422',ebony='#452913',gilt='#c18c43',brass='#a87b3d',dark='#322016';
 // Table leaves, mitred rails, brass stringing, trestles and an old field stool.
 for(let i=0;i<12;i++)box([0,(i-5.5)*.25,-.041],[2.256,.249,.09+r()*.003],mix(oak,.88+.23*r()),1);
 for(let s of [-1,1]){
  box([s*1.101,0,-.04],[.073,3.052,.106],ebony,1);
  box([s*1.074,0,.015],[.007,3.045,.006],brass,2);
  box([0,s*1.494,-.04],[2.14,.055,.106],ebony,1);
  box([0,s*1.477,.016],[2.14,.005,.005],gilt,2);
  for(let j=-5;j<=5;j++){
   const x=s*1.105,y=j*.29;ball([x,y,.014],[.012,.012,.004],brass,2,9,3)
  }
  box([0,s*1.013,-.15],[2.03,.22,.15],oak,1);
  box([0,s*1.013,-.833],[1.871,.15,.091],oak,1);
  for(let n of [-1,1]){
   let a=[n*.814,s*1.014,-.807],b=[n*.44,s*1.014,-.16];
   tube(a,b,.11,.083,oak,1,6);
   box([n*.59,s*1.013,-.48],[.85,.085,.093],oak,1);
   box([n*.87,s*1.237,.007],[.19,.026,.008],brass,2)
  }
 }
 box([0,0,-.44],[.14,2.336,.155],oak,1);
 box([1.408,-.28,-.425],[.41,.535,.082],oak,1,.24);
 for(let s of [-1,1])for(let j of [-1,1])tube([1.408+.2*s,-.28+.23*j,-.88],[1.408+.145*s,-.28+.179*j,-.457],.043,.031,oak,1,7);
 // Velvet walls and the two gathered flaps. Gold edging is sewn along the hems.
 function panel(N,M,F,col,mat,edge){
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   let a=i/N,b=(i+1)/N,c=j/M,d=(j+1)/M;
   quad(F(a,c),F(b,c),F(b,d),F(a,d),col,mat);
   if(i===0&&edge)tube(F(a,c),F(a,d),.011,.011,brass,2,6,false)
  }
 }
 for(let s of [-1,1]){
  const fabric=(u,v)=>[s*(.82+2.7*u+.044*sin(7*v)),2.68+.094*sin(67*u+v)+.07*cos(25*u-2*v),-.95+4.54*v];
  panel(122,10,fabric,'#53241b',5);
  panel(160,5,(u,v)=>[s*(2.626+.094*sin(u*95+v)),2.73-6.28*u,4.5*v-.89],'#492018',5);
  const flap=(u,v)=>{
   const h=-.89+v*3.442,p=.192+.86*(1-pow(max(0,(h-.516)/2.022),1.4))-.366*pow(max(0,(.516-h)/1.51),1.52);
   const w=.139+pow(abs(v-.409),1.13)*2.16;
   return [s*(p+u*w),2.403+(.024+w*.045)*sin(u*26+v*1.28)+w*.124*cos(u*13+v*.7),h]
  };
  motion(3,[s,2.47,.51],.6);
  panel(62,40,flap,'#84261d',5,true);
  for(let i=0;i<40;i++)for(let a of [.035,.121])tube(flap(a,i/40),flap(a,(i+1)/40),.004,.004,gilt,2,4,false);
  motion(0);
  for(let X of [1.436,2.465]){
   let x=s*X;
   tube([x,2.268,-.93],[x,2.268,2.7],.068,.057,oak,1,12);
   for(let h of [.50,1.57,2.122])for(let j=0;j<5;j++)tube([x,2.268,h+j*.017],[x,2.268,h+(j+1)*.017],.074,.071,j===2?gilt:'#957047',j===2?2:4,12,false);
   tube([x,2.268,2.2],[s*(X+.27),1.7,-.915],.016,.016,'#b28852',5,7)
  }
  for(let h of [.507,.531,.559]){
   for(let j=0;j<16;j++){
    const p=i=>[s*(1.15+.176*cos(i*PI/8)),2.408+.114*sin(i*PI/8),h+.012*cos(i*PI/8)];
    tube(p(j),p(j+1),.015,.015,brass,2,6,false)
   }
   tube([s*1.235,2.304,h],[s*1.476,2.245,h+.065],.013,.013,'#b38848',5,6,false)
  }
  // roof canopy
  panel(72,12,(u,v)=>[s*u*3.2,-4.1+7*v,2.70+.833*(1-u)+.075*cos(u*55+v)],'#64201b',5)
 }
 panel(100,7,(u,v)=>[-1.7+3.4*u,2.414+.07*cos(14*u),2.045+v*1.64+.355*sin(PI*u)+.07*cos(28*u)],'#501a16',5);
 // Frayed linen company standard, separate from the longbowmen.
 tube([-2.37,2.03,1.99],[-1.439,2.066,1.96],.017,.017,oak,1,8);
 motion(3,[-1.885,2.01,1.96],.85);
 function flag(i,j){
  let u=i/36,v=j/22;
  return [-2.299+.765*u+.025*sin(v*5),1.968+.055*sin(14*u+1.5*v)+.018*cos(u*27)-.18*v,1.97-(1.047+.193*sin(PI*u)+v**9*.13*(.5+.5*cos(u*112)))*v]
 }
 for(let i=0;i<36;i++)for(let j=0;j<22;j++)quad(flag(i,j),flag(i+1,j),flag(i+1,j+1),flag(i,j+1),i>=15&&i<21||j>=7&&j<10?'#92271c':'#e1c79e',5);
 motion(0);
 // Wet ground and the camp through the tent door.
 box([0,4,-.907],[32,23,.048],'#453427',15);
 quad([-20,13,-1],[20,13,-1],[20,13,10],[-20,13,10],'#547791',16);
 for(let i=0;i<47;i++){
  let x=-7.78+15.6*r(),y=8.83+r()*3.76;
  tube([x,y,-.87],[x+.04,y,.16+1.1*r()],.27,.005,'#254052',16,6)
 }
 function tent(x,y,s){
  s*=.674;y+=.733;const base=-.875,pt=[x,y,base+2.23*s];
  let low=1.07*s;
  const p=(i,z,q)=>[x+q*s*cos(i*PI/10),y+q*s*sin(i*PI/10),z];
  for(let i=0;i<20;i++){
   let c=i%5===0?'#4b5661':'#867561',p1=p(i,base+low,.762),p2=p(i+1,base+low,.762);
   tri(p1,p2,pt,c,17);
   quad(p(i,base,.965),p(i+1,base,.965),p2,p1,(i===14)?'#e39435':c,i===14?11:17);
   if(i%4===0)tube(p1,p(i,base,1.17),.012,.012,'#413633',1,4)
  }
  const top=[x,y,pt[2]+.252*s];
  tube(pt,top,.012,.009,ebony,1,6);
  motion(1,top,3);tri(top,[x+.398*s,y,top[2]-.105],[x,y,top[2]-.212*s],'#89311e',5);motion(0)
 }
 for(let [x,y,s] of [[-3,6.88,1.26],[-1.082,7.46,.926],[.775,7.86,1.064],[2.742,6.391,1.18],[1.995,10.21,1.182],[-.35,9.44,1.291],[-2.1,9.67,1.055]])tent(x,y,s);
 // Loose straw by the posts. Dim campfires reflected in damp ground.
 for(let i=0;i<1100;i++){
  let x=(.86+1.6*r())*(r()>.5?1:-1),y=-1.76+r()*3.87,u=r()*.158-.079,v=r()*.146-.073;
  tri([x,y,-.876],[x+.005,y,-.876],[x+u,y+v,-.868],mix('#986d31',.56+.72*r()),1);
 }
 for(let x of [-1.43,.78,2.066]){
  let y=5.74+r()*.38;
  for(let i=0;i<15;i++){
   let X=x+.196*(r()-.5),Y=y+.166*(r()-.5);
   motion(4,[X,Y,-.863],.26);
   tube([X,Y,-.863],[X+.017,Y,-.823+.082*r()],.029,.001,i%3===1?'#ff820e':'#ffc440',11,5)
  }
 }
 motion(0);
 for(let j=0;j<2400;j++){
  let a=-3+6*r(),b=2.84+r()*4.6,c=-1+r()*5,w=.0015+.0033*r();
  motion(7,[a,b,c],.58+r());
  tri([a-w,b,c],[a+w,b,c],[a+.028,b,c+.159],'#94b6db',18)
 }
 motion(0)
}
function campaignTrail(G){
 const {motion,ball,tube}=G;
 const bends=[[-.25,-.795],[-.15,-.83],[0,-.83],[.11,-.786],[.205,-.686],[.21,-.615],[.21,-.54],[.288,-.371],[.374,-.312],[.406,-.175],[.32,-.065],[.257,.114],[.382,.228],[.35,.304],[.209,.444],[.181,.514]];
 let k=0;
 for(let i=0;i<bends.length-1;i++){
  let [x,y]=bends[i],[X,Y]=bends[i+1],d=Math.ceil(Math.hypot(X-x,Y-y)/.022);
  for(let j=0;j<d;j++){
   const a=x+(X-x)*j/d,b=y+(Y-y)*j/d,h=Math.max(ground(a,b),Math.abs(b-somme(.21))<.122&&Math.abs(a-.21)<.043?.101:0);
   motion(8,[(i+j/d)/(bends.length-1),0,0]);
   ball([a,b,h+.011],[.009,.009,.006],k++%3===0?'#f9c574':'#cb3518',19,6,3)
  }
 }
 motion(0)
}
