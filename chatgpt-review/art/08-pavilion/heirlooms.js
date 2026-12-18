// Off duty. Profiles below are in millimetres, measured from the oak of the table.
// The kettle hat rests on its rolled edge and the turned-back cuff of the glove.
function heirlooms(G){
 const {tri,quad,tube,ball,mix}=G;
 const {sin,cos,PI}=Math, tau=2*PI;
 let seed=1415;
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const vary=s=>1+s*(2*random()-1);
 const pos=(x,y,z)=>[.001*x,.001*y,.005+.001*z];
 const off=(a,x,y,z)=>[a[0]+x*.001,a[1]+y*.001,a[2]+z*.001];
 const rod=(a,b,r,u,col,mat=4,n=6,caps=false)=>tube(a,b,.001*r,.001*u,col,mat,n,caps);
 const bead=(p,a,b,c,col,m,n=7,k=4,yaw=0)=>ball(p,[.001*a,.001*b,.001*c],col,m,n,k,yaw);
 const bronze='#ba8440', gilt='#e2b66c', burnish='#959797',steel='#656768';
 const hide='#703f20', seam='#301a10',supple='#592e18',wax='#9b2417',edge='#905930';
 function brass(p,r,col=bronze){
   bead(p,r,r,r*.65,col,2,7,4)
 }
 // Kettle hat. The vertical planes tip the crown in two directions, leaving
 // a broad glimpse of the ochre lining at the high side of the brim.
 const lean=.202, sl=sin(lean),cl=cos(lean),rot=-.39, yaw=-PI*.5+rot;
 function hat(x,y,z){
   return pos(825+x*cl+z*sl,1199+y,43.7+z*cl-x*sl+.018*y)
 }
 function polar(a,r,z){
   const d=a-rot;
   return hat((r+1.2*sin(3*d))*cos(a),r*1.047*sin(a),z+(r/213)**2*(3*cos(2*d)+1.2*sin(5*d)))
 }
 // Each station defines radius, height, and the albedo of the strip above.
 const stations=[
   [8,27,'#231714'],[112,28,'#432918'],[125,53,'#35231a'],[135,49,'#262321'],
   [207,-1,'#3a3631'],[211,-1,'#625b52'],[213,1,'#a19e8a'],[213,4,'#8d8a80'],
   [210,6,'#3b3630'],[205,5,'#666466'],[195,12,'#706f6c'],[177,25,'#646565'],
   [157,39,'#585853'],[143,51,'#555455'],[137,58,'#6c6558'],[134,61,'#333131'],
   [135,63,'#938f7d'],[137,65,'#6e695e'],[136,67,'#494340'],[136,76,'#545354'],
   [135,85,'#393330'],[135.8,86,'#ada491'],[135.5,88,'#544a42'],[133,89,'#373234'],
   [132,92,'#585758'],[131,101,'#626265'],[129,115,steel],[125,130,steel],
   [119,146,steel],[111,160,'#6c6b69'],[102,173,'#676863'],[91,185,'#6b6965'],
   [77,197,'#686663'],[62,206,'#686969'],[44,214,'#696764'],[28,220,'#62615b'],
   [15,224,'#5d5751'],[6,226,'#5c5754'],[1,227,'#5c5754']
 ];
 const N=72;
 const rings=stations.map(([r,z],k)=>Array.from({length:N},(_,j)=>{
   const a=yaw+tau*j/N, hammer=(k>23||k>8&&k<15) ? 0.23:.08;
   return polar(a,r+hammer*(random()-.5),z+hammer*(random()-.5))
 }));
 for(let k=0;k<rings.length-1;k++){
   const a=rings[k],b=rings[k+1];
   for(let j=0;j<N;j++){
     const q=(j+1)%N;
     const fog=.988+.043*sin(.7*j+.4*k)+.039*sin(.37*j-.89*k)+.022*cos(j*1.3);
     const plate=k>23||k>8&&k<15;
     const spot=plate&&random()<.039?'#685e52':stations[k][2];
     quad(a[j],a[q],b[q],b[j],mix(spot,fog*vary(plate ? 0.075:.054)),k<3?4:3)
   }
 }
 // Four overlapping reinforcing straps. Match the meridians so the edges
 // follow the shell all the way to the spike without floating above it.
 for(let side=0;side<4;side++){
   const a=yaw+side*PI/2;
   let last;
   for(let i=23;i<38;i++){
     const [r,z]=stations[i];
     const d=stations[i-1][0]-stations[i+1][0],h=stations[i+1][1]-stations[i-1][1];
     const length=Math.hypot(d,h);
     const step=(s,b)=>polar(a+s*Math.min(.47/r*19,.50),r+b*h/length,z+b*d/length);
     const now=[step(-1,.18),step(-.78,1.9),step(.78,1.9),step(1,.18)];
     if(last)for(let v=0;v<3;v++){
       quad(last[v],last[v+1],now[v+1],now[v],mix(['#89806c','#595657','#3f3c39'][v],vary(.072)),3)
     }
     last=now
   }
   for(const j of [25,29,33]){
     const [r,z]=stations[j],k=(z-90)/139;
     const point=b=>polar(a,r+b*cos(k*1.42),z+b*sin(k*1.42));
     rod(point(.4),point(3.7),4,3,'#494134',3,8);
     rod(point(3.6),point(5.2),3,.78,'#bda375',2,8)
   }
 }
 for(let i=0;i<24;i++){
   const a=yaw+tau*i/24;
   const R=r=>polar(a,r,76);
   rod(R(135.1),R(137.3),6.25,6.05,'#302820',3,9);
   rod(R(137.3),R(138.1),6.06,4.8,'#9a7a4f',2,9);
   rod(R(138),R(141.4),4.8,3.2,'#bb9357',2,9);
   rod(R(141.2),R(142.1),3.24,1.15,gilt,2,9);
   if(i%3===0){
     const p=(r,z)=>polar(a,r,z);
     rod(p(143,50),p(146,54.8),3.5,2.1,burnish,3,7,true)
   }
 }
 // The finial and oval washer caps.
 for(const [r1,r2,z1,z2,col,mat] of [
   [17,16,221,225,'#3d352a',3],[16,13,225,227,burnish,3],[13,9,227,228,'#4b423b',3],
   [8.9,7,228,232,bronze,2],[6,2,232,234,gilt,2]
 ])rod(hat(0,0,z1),hat(0,0,z2),r1,r2,col,mat,14,true);
 // Short scratches following a meridian, with a pale burr on one edge.
 for(let i=0;i<72;i++){
   const k=(i%3===0?9:24)+Math.floor(random()*(i%3===0?5:10)),a=yaw-1.18+random()*3.41;
   const [r,z]=stations[k],[r1,z1]=stations[k+1],d=random()*.7;
   const scratch=(u,v)=>polar(a+v,r+(r1-r)*u+.6,z+(z1-z)*u+.49);
   const l=(random()-.5)*.21;
   tri(scratch(d,0),scratch(d+.25,l),scratch(d,.007),random()<.52?'#c1b49d':'#493e36',3)
 }
 // Split, darkened leather ties emerging from the brim. One strap is held
 // by a small, hand-forged tongue buckle.
 function tie(path,w,colour){
   let last;
   for(let j=0;j<path.length;j++){
     const [x,y,z]=path[j],a=path[Math.max(0,j-1)],b=path[Math.min(j+1,path.length-1)];
     const ang=Math.atan2(b[1]-a[1],b[0]-a[0])+PI/2;
     const end=j===path.length-1 ? 0.27:1;
     const now=[-1,-.82,0,.82,1].map(t=>pos(x+cos(ang)*w*t*end,y+sin(ang)*w*t*end,z+(1-t*t)*1.47));
     if(last)for(let i=0;i<4;i++)quad(last[i],last[i+1],now[i+1],now[i],i===0||i===3?edge:colour,4);
     last=now
   }
 }
 tie([[741,1152,59],[717,1117,24],[714,1103,11],[724,1084,4],[744,1066,1],
   [759,1058,3],[770,1055,9],[784,1057,7],[802,1062,2],[821,1062,.8],[831,1060,.9]],9,'#4f2813');
 for(let x=0;x<3;x++)bead(pos(802+x*9,1062,3),1.8,1.4,.38,'#22150b',0,6,3);
 function buckle(f,a,b){
   const c=[[-a,-b],[a,-b],[a,b],[-a,b]].map(([x,y])=>f(x,y));
   for(let i=0;i<4;i++)rod(c[i],c[(i+1)%4],1.75,1.75,bronze,2,6,true);
   rod(f(-a,0),f(a+2,0),1.55,1.12,gilt,2,6,true)
 }
 buckle((a,b)=>pos(765+a+b*.16,1057+b-a*.16,11),9.2,13.3);
 // An unoccupied leather gauntlet. u follows the fingers into the cuff.
 // wavy panels are lofted through superelliptic sections with a flattened sole.
 const angle=.56,cu=cos(angle),su=sin(angle);
 const hand=(u,v,z)=>pos(439+u*cu-v*su,1046+u*su+v*cu,z);
 const sp=(x,n)=>Math.sign(x)*Math.abs(x)**n;
 function leather(rows,n=16,power=.81,knuckle=0){
   const paths=[];
   for(let j=0;j<rows.length;j++){
     const [u,v,z,w,d,col=hide,slant=0]=rows[j];
     const section=[];
     for(let i=0;i<n;i++){
       const a=i*tau/n,s=sp(sin(a),power),f=sp(cos(a),power);
       const fold=.74*sin(6*a+.075*u)+.8*sin(2*a+.15*u);
       const knuckles=knuckle*Math.pow(Math.max(0,s),3)*Math.exp(-(((u-116)/25)**2))*(1+cos(.192*w*f+PI));
       const Z=Math.max(.76,z+d*s+fold+knuckles+slant*f);
       section.push(hand(u+.9*sin(a*2+u*.06),v+f*(w+fold),Z))
     }
     if(j>0)for(let i=0;i<n;i++){
       const a=paths[j-1],q=(i+1)%n;
       const light=(.79+.14*sin(tau*(i+.5)/n))*vary(.09);
       quad(a[i],a[q],section[q],section[i],mix(col,light),4)
     }
     paths.push(section)
   }
   const last=paths[paths.length-1];
   for(let i=1;i<n-1;i++){
     tri(paths[0][0],paths[0][i],paths[0][i+1],rows[0][5]||supple,4);
     tri(last[0],last[i+1],last[i],'#200f0a',4)
   }
   return paths
 }
 const palm=leather([
   [72,0,23,48,15,seam],[87,-1,25,62,20,supple],[99,-1,28,68,24,hide],
   [110,-2,32,70,29,'#854a23'],[121,-2,34,72,31,'#703815'],[134,-2,33,70,31,'#87451c'],
   [150,-3,30,67,29,supple],[163,-5,31,63,29,hide],[167,-6,29,61,27,'#522810'],
   [172,-5,29,62,27,'#824417'],[179,-3,32,61,30,'#744020'],[184,-3,32,57,27,seam],
   [196,0,31,55,28,supple],[204,0,34,55,30,hide],[219,2,35,53,31,supple]
 ],28,.72,2.8);
 // Four padded fingers, different joint spacing, double piping, flexion folds.
 for(let j=0;j<4;j++){
   const base=31.9*(j-1.5);
   const start=[13,0,8,33][j],k=[1.012,1.047,.967,.855][j];
   const finger=[
     [0,6,3,3,'#4b2818'],[2.7,9,8,7,supple],[8,12,13,11,edge],
     [17,14,15,14,'#864420'],[24,15,15.8,15,hide],[30,15,15.6,14,'#743818'],
     [32,15,15,13,seam],[34,15.6,15.4,14,'#8a4a23'],[41,17,16,16,hide],
     [51,19,16,18,supple],[56,20,16.8,18,'#8a4c26'],[59,19,16.3,17.5,'#4b230e'],
     [61,20,16.2,17,'#643117'],[65,21,16.8,19,edge],[75,24,17,20,hide],
     [91,28,17.5,22,'#7b4124'],[100,29,18,23,supple],[109,30,18,20,supple]
   ].map(([p,z,w,r,col])=>{
     const u=start+p*(115-start)/109,v=base*(1.116-.135*p/109)+1.4*sin(p*.056+j);
     return [u,v,z*k,w*k,r*k,col]
   });
   const strips=leather(finger,12,.828);
   for(let i=1;i<strips.length-1;i++){
     const a=strips[i-1],b=strips[i];
     for(const q of [1,5])rod(a[q],b[q],1.04,1.04,mix(edge,vary(.19)),4,4)
   }
   // Raised caps at the first knuckles. The narrow applique overlaps the palm.
   const cap=[];
   for(let l=0;l<7;l++){
     const u=81+9*l,w=[6,13,15,15.2,14,12,5][l]*k;
     const z=[46,51,57,63,68,69,66][l]-(1-k)*11;
     const row=[];
     for(let q=-4;q<=4;q++){
       const f=q/4;
       row.push(hand(u,base+f*w,z+(1-f*f)*5-1.8*Math.abs(f)-Math.abs(base)*.107))
     }
     if(l)for(let q=0;q<8;q++){
       const col=q===0||q===7?seam:l===1||l===6?edge:'#79401c';
       quad(cap[l-1][q],cap[l-1][q+1],row[q+1],row[q],mix(col,vary(.117)),4)
     }
     cap.push(row)
   }
   for(const q of [0,8])for(let i=1;i<cap.length;i++){
     const a=cap[i-1][q],b=cap[i][q];
     quad(a,b,off(b,0,0,-9),off(a,0,0,-9),seam,4);
     rod(a,b,1,1,'#945c30',4,4)
   }
   for(let q=0;q<8;q++)for(const row of [cap[0],cap[6]]){
     const a=row[q],b=row[q+1];
     quad(a,b,off(b,0,0,-11),off(a,0,0,-11),seam,4)
   }
   brass(off(cap[5][4],0,0,.5),2.3,'#bd8d54')
 }
 // Folded thumb, passing beneath the reinforced palm.
 const thumb=leather([
   [78,-76,7,6,5,seam],[82,-79,12,11,11,hide],[89,-81,15,17,14,edge],
   [101,-82,16,18,15,hide],[112,-82,15,18.5,14,supple],[116,-81,16,17,14,seam],
   [122,-79,16,19,16,edge],[134,-75,18,20,18,hide],[145,-70,21,23,20,supple],
   [156,-60,22,26,22,hide],[168,-46,22,20,19,supple],[182,-37,19,14,16,seam]
 ],12);
 for(let j=1;j<thumb.length;j++)rod(thumb[j-1][5],thumb[j][5],1.2,1.2,edge,4,4);
 const cuff=leather([
   [184,0,33,56,31,seam],[187,0,33,61,33,edge],[190,0,33,61,33,hide],
   [194,0,33,60,31,supple],[207,0,33,61,32,'#51270f'],[211,0,33,62,33,edge],
   [218,0,33,64,33,hide],[223,1,33,63,33,seam],[229,0,34,65,34,'#904b21'],
   [244,0,34,69,34,'#743918',3],[266,2,35,74,34,'#753918',7],[281,3,36,79,33,'#88441e',9],
   [291,3,37,82,33,hide,10],[294,3,37,83,34,seam,10],[298,3,37,85,35,edge,11],
   [301,3,37,85,34,hide,11],[303,3,37,81,30,'#663117',11],[297,3,37,79,29,seam,11],
   [270,3,37,73,28,'#38190d',8],[241,2,36,66,25,'#2a160c',4]
 ],28,.79);
 // Blanket stitch around the turned lip, plus the wrist buckle and its keeper.
 function lerp(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t)}
 for(let q=0;q<14;q++){
   const a=cuff[12][q],b=cuff[12][q+1];
   for(let i=0;i<2;i++)rod(lerp(a,b,.1+.5*i),lerp(a,b,.34+.5*i),.85,.85,'#c0935b',4,4)
 }
 buckle((a,b)=>hand(201+a,-30+b,63.4+b*.22),13,11);
 for(let p=0;p<6;p++){
   const b=-.4+.54*p;
   brass(hand(214,62.5*cos(b),33+33*sin(b)),2.63)
 }
 for(const q of [5,7,9]){
   for(let j=4;j<11;j++){
     const a=palm[j][q],b=palm[j+1][q];
     rod(a,b,1.56,1.56,edge,4,5);
     rod(off(a,0,0,1.45),off(lerp(a,b,.62),0,0,1.45),.55,.55,'#c59866',4,4)
   }
 }
 // Dispatch. Folded vellum has lifted corners, three overlapping leaves, and
 // a twisted cord trapped beneath a pooled seal of red wax.
 const tilt=.114;
 function letter(x,y,z){
   const bow=2.2*((x/110)**4)+1.35*((y/60)**4)+.24*sin(x*.11+y*.07);
   return pos(906+x*cos(tilt)-y*sin(tilt),930+x*sin(tilt)+y*cos(tilt),z+bow)
 }
 const corners=[[-113,-60],[112,-62],[113,60],[-112,61]];
 const paper=['#c29761','#cfa16a','#b98850','#ead09a'];
 for(let j=0;j<4;j++){
   const a=corners[j],b=corners[(j+1)%4];
   const floor=xy=>{const p=letter(...xy,0);p[2]=.00525;return p};
   tri(floor(a),floor(b),floor([0,0]),'#754723',0);
   const tip=[[2,10,5],[-9,-4,5.6],[-2,-14,9],[11,-5,5.6]][j];
   let last;
   for(let k=0;k<=12;k++){
     let line=[];
     const t=k/12;
     const edgePoint=lerp(a,b,t);
     for(let n=0;n<=8;n++){
       const f=n/8,[x,y]=lerp(edgePoint,tip,f);
       const fold=1.25*sin(PI*f)*sin(PI*t)+.3*sin(17*t+f);
       const p=letter(x,y,4+(tip[2]-4)*f+fold);
       line.push(p);
       if(k&&n){
         const color=mix(paper[j],vary(.043)*(n===1 ? 0.85:1));
         if(n===8)tri(last[n-1],line[n-1],line[n],color,0);
         else quad(last[n-1],line[n-1],line[n],last[n],color,0)
       }
     }
     if(last){
       const A=last[0],B=line[0];
       quad(A,B,[B[0],B[1],.00525],[A[0],A[1],.00525],'#986a40',0);
       rod(A,B,.81,.81,'#f1c886',0,4);
       if(j===2)for(const u of [0,12]){
         if((u===0&&k===1)||(u===12&&k===12)){
           const points=u===0?last:line;
           for(let n=1;n<points.length;n++){
             const A=points[n-1],B=points[n];
             quad(A,B,off(B,0,0,-1.7),off(A,0,0,-1.7),'#754225',0);
             rod(A,B,.68,.68,'#ffdf9b',0,5)
           }
         }
       }
     }
     last=line
   }
 }
 for(let q=0;q<2;q++){
   let last;
   for(let i=0;i<=50;i++){
     const f=i/50,a=f*PI*24+q*PI;
     const p=letter(10-16*f+sin(a)*.84,-62+123*f,7.32+2.45*sin(f*PI)+cos(a)*.84);
     if(last)rod(last,p,.94,.94,q?'#8d5629':'#c69257',4,5);
     last=p
   }
 }
 // An uneven wax skirt and raised concentric impression.
 const S=34;
 const irregular=Array.from({length:S},(_,j)=>1+.109*sin(1.1*j)+.05*sin(j*1.88)+random()*.06);
 let last;
 for(const [r,z,col,m] of [[22,7,wax,1],[23,10,'#66160e',1],[21.6,13,'#b5361c',.72],
    [19,13.9,wax,.24],[17.5,16,'#bc3e21',.04],[15.5,15.9,'#b63722',0],
    [14.7,14.2,'#63100b',0],[13.8,14.7,'#ca4831',0],[11.5,13.7,'#7b170f',0],[.1,13.7,'#86190c',0]]){
   const ring=[];
   for(let j=0;j<S;j++){
     const a=j*tau/S,rad=r*(1+m*(irregular[j]-1));
     ring.push(letter(2+cos(a)*rad,-5+sin(a)*rad,z+m*.76*sin(2*j)))
   }
   if(last)for(let j=0;j<S;j++){
     const v=(j+1)%S;
     quad(last[j],last[v],ring[v],ring[j],mix(col,vary(.042)),10)
   }
   last=ring
 }
 // Three barbed arrow points, matching the marker seal.
 for(let [x,y] of [[-2,-1],[6,-1],[2,-9]]){
   const a=letter(x-3.5,y-2.2,14.1),b=letter(x,y+3.85,14.2);
   const c=letter(x+3.5,y-2.2,14.1),d=letter(x,y-.7,16);
   tri(a,b,d,'#cb5427',10);tri(b,c,d,'#9c2711',10);
   rod(d,letter(x,y-3.8,14.6),.86,.76,'#a4311b',10,5)
 }
 for(const [x,y,r] of [[-22,-22,3.25],[-26,-20,1.55],[25,8,2.15]]){
   bead(letter(x,y,7.64),r,r*.87,r*.63,wax,10,8,4,tilt)
 }
 // A pair of worn silver counters, at the back edge of the dispatch.
 for(const [x,y,z,a] of [[1033,1028,0,.25],[1053,1037,2.4,-.75]]){
   const coin=(r,d,h)=>pos(x+r*cos(a+d),y+r*sin(a+d),z+h);
   rod(coin(0,0,.1),coin(0,0,2.4),13.2,13.2,'#918572',3,18,true);
   rod(coin(0,0,2.4),coin(0,0,2.72),12.4,11.8,'#b8ac96',3,18,true);
   for(let i=0;i<15;i++){
     const d=i*tau/15;
     rod(coin(9.6,d,2.74),coin(11.9,d,2.74),.49,.48,'#736854',3,4)
   }
   for(let j=0;j<3;j++){
     const d=j*tau/3;
     tri(coin(3,d-1,2.8),coin(8,d,3.16),coin(3,d+1,2.8),'#716657',3)
   }
   bead(coin(0,0,2.74),2.6,2.6,.54,'#837a69',3,7,4)
 }
}
