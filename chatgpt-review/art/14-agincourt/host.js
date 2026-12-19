// Three reserve companies, seven ranks of eight. A single landscape mesh.
// Game coordinates in metres. The front faces -X. The upper bodies, ash
// shafts and cloth use the landscape wind channel, leaving the feet planted.
function host(G){
 const {tri,quad,tube,motion,ground,mix}=G;
 const {cos,sin,PI}=Math;
 let seed=14151025;
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const colours=['#16386e','#811e1b','#221e24'],gold='#edb750',steel='#88949e',iron='#464c51',wood='#513420';
 function standard(P,x,y,z,lane,short){
   const cloth=colours[lane],phase=r()*2*PI;
   // A cockled leading edge, bands of shadow in the folds and a forked fly.
   const p=(u,v,k=0)=>P(x+.84*u+.106*(sin(u*8+phase)-sin(phase))+k,y-.94*u,
     z-.06-(short?.29:.87)*v-.13*u+.058*sin(6*u)*u);
   if(short){
     tri(p(0,0),p(0,1),p(.84,.62),cloth,5);
     tri(p(0,.08,-.01),p(0,.24,-.01),p(.83,.62,-.01),gold,10);
     return
   }
   for(let j=0;j<6;j++){
     const u=j*.2,v=u+.2,col=mix(cloth,1+.29*cos(8*u+phase));
     quad(p(u,0),p(v,0),p(v,.07),p(u,.07),gold,10);
     quad(p(u,.93),p(v,.93),p(v,1),p(u,1),gold,10);
     if(j<5)quad(p(u,.07),p(v,.07),p(v,.93),p(u,.93),col,5);
     else{
       tri(p(u,.07),p(v,.07),p(u,.5),col,5);
       tri(p(u,.5),p(v,.93),p(u,.93),col,5)
     }
   }
   function band(a,b,m,n,c){
     for(let i=0;i<3;i++){
       const t=i/3,q=t+1/3;
       const f=(s,k)=>p(a+(b-a)*s,m+(n-m)*s+k,-.053);
       quad(f(t,0),f(q,0),f(q,.102),f(t,.102),c,10)
     }
   }
   if(!lane){
     for(const [a,b] of [[.31,.33],[.72,.33],[.51,.66]]){
       const f=(i,j)=>p(a+i,b+j,-.047);
       quad(f(0,-.172),f(-.078,-.047),f(0,.141),f(.078,-.047),gold,10);
       for(const j of [-1,1])tri(f(0,.082),f(.107*j,-.066),f(.157*j,.02),gold,10)
     }
   }else if(lane===1)band(.119,.94,.11,.78,'#ffe5ac');
   else for(const v of [.22,.49])for(const j of [-1,1])band(.55,.55+.39*j,v,v+.159,gold)
 }
 for(let lane=0;lane<3;lane++)for(let rank=0;rank<7;rank++)for(let file=0;file<8;file++){
   const y=(1-lane)*6.95+(file-3.5)*.785+.19*((rank&1)-.5)+.107*(r()-.5);
   const x=45.04+1.87*rank+.175*sin(file*1.17+lane)+.33*(r()-.5);
   const z=ground(x,y),a=.29*(r()-.5)+.01*y,s=.94+r()*.127;
   const P=(i,j,k)=>[x+s*(i*cos(a)-j*sin(a)),y+s*(j*cos(a)+i*sin(a)),z+s*k];
   const cloth=mix(colours[lane],.67+.65*r()),leg=r()<.5?iron:'#342d2b';
   const step=.27*sin(file*7.331+rank*4.5+r()*.7);
   motion(0);
   for(const side of [-1,1]){
     const u=side*step,v=side*.142;
     tube(P(u,v,.033),P(0,v*.72,.875),.082,.114,leg,4,3,false);
     const toe=P(u-.209,v,-.02),heel=P(u+.084,v,-.025);
     for(const j of [-1,1])tri(toe,heel,P(u,v+j*.082,.133),'#211916',4);
     tri(toe,P(u,v-.082,.133),P(u,v+.082,.133),iron,3)
   }
   // Padded skirts, belted waist and a sloping shoulder line.
   const ring=(x,h,w,d)=>Array.from({length:5},(_,i)=>{
     const q=2*PI*i/5;
     return P(x+d*cos(q),w*sin(q),h)
   });
   const hem=ring(.026,.644,.267,.196),waist=ring(0,.996,.193,.153);
   const chest=ring(-.062,1.397,.269,.177);
   for(let j=0;j<5;j++){
     let k=(j+1)%5;
     quad(hem[j],hem[k],waist[k],waist[j],cloth,5);
     quad(waist[j],waist[k],chest[k],chest[j],r()<.21?iron:cloth,5);
     tri(chest[j],chest[k],P(-.069,0,1.548),steel,3)
   }
   const h=1.08+.205*r(),hand=P(-.239,.297,h);
   tube(P(-.077,.201,1.417),hand,.129,.082,steel,3,4,false);
   tube(P(-.062,-.20,1.39),P(-.272,-.133,1.13),.117,.069,iron,3,3,false);
   motion(1);
   // Peaked bascinet. A dark eye slit under a forward projecting visor.
   const apex=P(-.084,0,1.838+.075*r());
   const brim=ring(-.116,1.69,.141,.16),aventail=ring(-.098,1.475,.163,.148);
   for(let j=0;j<5;j++){
     let k=(j+1)%5;
     tri(brim[j],brim[k],apex,steel,3);
     quad(brim[j],brim[k],aventail[k],aventail[j],j===2?'#161619':iron,j===2?4:3)
   }
   const beak=P(-.333,0,1.582);
   for(let i of [-1,1])tri(P(-.29,0,1.646),P(-.251,.098*i,1.635),beak,steel,3);
   tri(P(-.25,.097,1.636),P(-.25,-.097,1.636),P(-.261,0,1.486),iron,3);
   // Shallow ridge down the face of each heater shield.
   const tilt=.22*(r()-.5),level=.998+.231*r();
   const board=(u,v,k=0)=>P(-.401+.206*Math.abs(u)+v*tilt-k,u-.121,level+v);
   for(let j of [-1,1]){
     const p=(u,v,k)=>board(u*j,v,k);
     quad(p(0,.365),p(.258,.345),p(.223,-.079),p(0,-.132),cloth,5);
     tri(p(0,-.132),p(.223,-.079),p(0,-.399),cloth,5);
     quad(p(0,.365,.006),p(.258,.345,.006),p(.255,.31,.006),p(0,.323,.006),gold,2);
     if(!lane)tri(p(.035,.176,.012),p(.177,.176,.012),p(.111,-.041,.012),gold,10);
     else if(lane===1)quad(p(0,.002,.012),p(.208,j*.189+.002,.012),p(.21,j*.189+.087,.012),p(0,.087,.012),'#f7d7a0',5);
     else quad(p(0,.17,.016),p(.192,.049,.016),p(.192,-.024,.016),p(0,.091,.016),gold,10)
   }
   if(!lane)tri(board(-.086,-.071,.029),board(.086,-.071,.029),board(0,-.256,.028),gold,10);
   // Long ash shafts break up the skyline. Standard bearers carry a taller pole.
   const coloursUp=(rank===1&&file===4)||(rank===4&&file===2)||(rank===6&&file===5);
   const length=coloursUp?3.72+.21*r():2.28+.94*r();
   const dx=coloursUp?.061:(r()-.52)*.51,dy=.233*(r()-.5);
   const sx=-.24+dx,sy=.298+dy;
   motion(coloursUp?2:1);
   tube(P(-.24-dx*.38,.298-dy*.38,.38),P(sx,sy,length),coloursUp?.042:.029,.024,wood,1,3,false);
   for(let j of [-1,1])tri(P(sx,sy,length-.063),P(sx+.037,sy+.075*j,length+.063),
     P(sx+dx*.12,sy+dy*.1,length+.277),j===1?'#dadbca':iron,j===1?3:4);
   if(coloursUp||r()<.076)standard(P,sx,sy,length,lane,!coloursUp)
 }
 motion(0)
}
