// The carved Channel coast. All four campaign sites use this relief and camera.
function shore(y){
 const coords=[[-1.6,-.69],[-1.22,-.615],[-1.012,-.53],[-.912,-.455],[-.768,-.508],[-.499,-.373],[-.26,-.43],[-.12,-.365],[0,-.28],[.167,-.228],[.35,-.14],[.451,-.033],[.515,-.054],[.618,-.018],[.742,-.06],[.879,.084],[1.3,.22]];
 for(let i=1;i<coords.length;i++)if(y<=coords[i][0]){
  let [a,b]=coords[i-1],[d,e]=coords[i],r=(y-a)/(d-a);
  return b+(e-b)*r+Math.sin(r*Math.PI)*(.013*Math.sin(y*75)+.011*Math.sin(y*134))
 }
 return .22
}
function somme(x){return -.758+.743*x+.082*Math.cos(5.1*x+.21)+.038*Math.sin(x*11.9-.45)}
function bank(x){return .023+.025*Math.max(0,-x)*2.5+.009*Math.sin(x*21.3)}
function ground(x,y){
 const {sin,cos,abs,min,max,hypot}=Math;
 const safe=(a,b,c,d)=>min(1,max(0,(hypot((x-a)/c,(y-b)/d)-.88)*1.8));
 const fall=min(safe(.17,.628,.201,.151),safe(-.36,-.762,.175,.115),safe(.31,.02,.30,.164));
 const hills=.016*sin(x*9+sin(y*8))*sin(y*13+.7)+.010*cos(24*x-7*y)*sin(8*y)+.006*sin(x*47+18*y)*cos(y*38)+.0023*cos(x*79+94*y);
 const h=.045+fall*(.011+hills);
 const river=abs(y-somme(x))-bank(x);
 return min(h,.008+max(0,river)*.71)
}
function coast(G){
 const {tri,quad,tube,box,ball,random:r,mix,motion}=G,{PI,sin,cos,abs,hypot,min,max}=Math;
 const K=156,J=183,front=-1.249,back=1.015;
 const right=y=>.949+.038*sin(y*13)+.016*sin(y*33.6);
 const plate=[[-.878,front,.012],[.993,front,.012],[.993,back,.012],[-.878,back,.012]];
 
 function grid(i,j){
  let y=front+(back-front)*j/J;
  let x=shore(y)+(right(y)-shore(y))*i/K;
  return [x,y,ground(x,y)]
 }
 function drop(p,q,edge){
  const low=p=>[p[0],p[1],.003];
  let s=mix(edge?'#ba8e57':'#57311c',.68+r()*.44);
  const m=[(p[0]+q[0])/2-(edge?.006:0),(p[1]+q[1])/2,.016+r()*.014];
  tri(p,m,q,s,6);tri(p,low(p),m,mix(s,.81),6);tri(q,low(q),m,mix(s,.91),6);tri(low(p),low(q),m,s,6)
 }
 let prev;
 for(let j=0;j<=J;j++){
  const row=Array.from({length:K+1},(_,i)=>grid(i,j));
  if(j){for(let i=0;i<K;i++)quad(prev[i],prev[i+1],row[i+1],row[i],'#a1894c',9);
   drop(prev[0],row[0],true);drop(prev[K],row[K],false)
  }
  if(!j||j===J)for(let i=0;i<K;i++)drop(row[i],row[i+1],false);
  prev=row
 }
 for(let j=0;j<236;j++){
  let y=front+r()*(back-front),x=shore(y)-.003-r()**3*.044,d=.003+r()**3*.019;
  tube([x,y,.009],[x+.003,y,.012+d*.8],d,d*.45,mix('#ad9469',.62+.59*r()),6,5)
 }
 for(let j=0;j<J;j++){
  const step=(back-front)/J;
  const a=front+j*step;
  quad([-.878,a,.012],[right(a)-.001,a,.012],[right(a+step)-.001,a+step,.012],[-.878,a+step,.012],'#1d394b',8);
 }
 // Cart tracks, river paths and a coastal road.
 function road(nodes,width){
  const A=[];
  for(let i=0;i<nodes.length-1;i++){
   const [x,y]=nodes[i],[u,v]=nodes[i+1],l=hypot(u-x,v-y),dx=(u-x)/l,dy=(v-y)/l;
   for(let j=0;j<Math.ceil(l/.009);j++){
    let d=j/Math.ceil(l/.009),a=x+(u-x)*d+.00078*sin(j),b=y+(v-y)*d;
    A.push([a,b,-dy,dx])
   }
  }
  let last;
  for(const [x,y,a,b] of A){
   const points=[-1,-.72,-.42,.42,.72,1].map(p=>{
    let X=x+a*p*width,Y=y+b*p*width;
    return [X,Y,ground(X,Y)+.0025]});
   if(last)for(let i=0;i<5;i++)quad(last[i],last[i+1],points[i+1],points[i],i===2?'#be9d62':i%2?'#987241':'#a98552',12);
   last=points
  }
 }
 road([[-.252,-.793],[-.166,-.833],[-.001,-.831],[.125,-.803],[.245,-.708],[.244,-.622],[.208,-.58],[.194,-.499],[.284,-.359],[.381,-.309],[.407,-.173],[.307,-.068],[.285,.072],[.396,.202],[.35,.313],[.207,.439],[.176,.522]],.015);
 road([[-.328,-.654],[-.291,-.528],[-.142,-.41],[-.163,-.255],[-.093,-.127],[-.171,.039],[-.102,.312],[.14,.445],[.23,.47],[.555,.461],[.72,.67],[.9,.687]],.008);
 road([[-.107,-.145],[.055,-.175],[.259,-.113],[.412,-.184],[.69,-.21],[.85,-.355]],.007);
 // Stone bridge arches over the Somme.
 const bx=.211,by=somme(bx);
 const arch=(x,y,z)=>[x+bx,y+by,z];
 for(let s of [-1,1]){
  let x=s*.038;
  for(let k=-10;k<10;k++){
   let pt=(i,h)=>arch(x,.012*i,h?.099-.000348*i*i:.013+.065*Math.sqrt(Math.max(0,1-i*i/63)));
   quad(pt(k,0),pt(k,1),pt(k+1,1),pt(k+1,0),mix('#967445',.78+r()*.34),6);
   tube(pt(k,1),pt(k+1,1),.004,.004,'#dcc396',6,5,false);
   if(k>=-8&&k<8)tube(pt(k,0),pt(k+1,0),.006,.006,'#bda377',6,5,false)
  }
 }
 for(let k=-10;k<10;k++){
  const P=(i,s)=>arch(s*.038,.012*i,.088-.000348*i*i);
  quad(P(k,-1),P(k,1),P(k+1,1),P(k+1,-1),mix('#9b7144',.85+.24*r()),1)
 }
 // Oxcart and covered wagons, in line along the March.
 for(let i=0;i<3;i++){
  let x=.278+.058*i,y=-.372+.043*i,z=ground(x,y)+.014;
  box([x,y,z],[.044,.027,.014],'#794b21',1,.58);
  tube([x-.018,y-.012,z+.009],[x+.018,y+.012,z+.009],.014,.014,'#cfb581',5,9);
  for(let a of [-1,1])for(let b of [-1,1]){
   let X=x+.014*a-.01*b,Y=y+.009*a+.014*b;
   tube([X,Y,z-.004],[X-.002*b,Y+.003*b,z-.004],.009,.009,'#472713',1,7)
  }
 }
 // The windmill above Crécy.
 let mx=-.209,my=-.233,mz=ground(mx,my);
 tube([mx,my,mz-.009],[mx,my,mz+.095],.036,.025,'#dbc190',6,12);
 tube([mx,my,mz+.091],[mx,my,mz+.136],.033,0,'#62361c',7,12);
 box([mx,my-.033,mz+.017],[.016,.007,.035],'#462618',1);
 const hub=[mx,my-.04,mz+.096];
 tube([mx,my,mz+.096],hub,.008,.008,'#56361f',1);
 motion(5,hub);
 for(let i=0;i<4;i++){
  let a=.62+i*PI/2;
  const p=(x,y)=>[hub[0]+x*cos(a)-y*sin(a),hub[1],hub[2]+y*cos(a)+x*sin(a)];
  tube(hub,p(.085,0),.0028,.0018,'#5a3923',1,5);
  quad(p(.015,0),p(.022,.012),p(.082,.018),p(.085,0),'#ddd3a9',5);
  for(let j=2;j<=7;j++)tube(p(.011*j,-.002),p(.011*j,.017),.00091,.00087,'#704525',1,4,false)
 }
 motion(0);
 // Individual trunks under groups of oaks. Keep visual lanes to the roads and the two armies.
 function wood(x,y,d){
  const z=ground(x,y);
  tube([x,y,z-.003],[x+.002,y,z+d*.92],d*.102,d*.067,'#563d24',1,5,false);
  const col=['#635c27','#535325','#383f1d','#797029','#4d542b','#935628','#59612f'][floor(r()*7)];
  for(let j=0;j<3;j++){
   let a=j*2.1,b=j===0?0:.28;
   const p=[x+d*b*cos(a),y+d*b*sin(a),z+d*(j?.77:1.07)],h=d*(j?.35:.46);
   if(j===0){ball(p,[h*.929,h*.914,h*1.036],mix(col,1.03),13,6,4);continue}
   let R=[];
   for(let i=0;i<5;i++)R.push([p[0]+h*cos(i*1.256)*(.7+.4*r()),p[1]+h*sin(i*1.256)*(.7+.4*r()),p[2]+h*(r()-.44)*.42]);
   for(let i=0;i<5;i++){
    tri(R[i],R[(i+1)%5],[p[0],p[1],p[2]+h*.88],mix(col,.87+.48*r()),13);
    tri(R[i],R[(i+1)%5],[p[0],p[1],p[2]-h*.84],mix(col,.47+.32*r()),13)
   }
  }
 }
 const floor=Math.floor;
 for(let [x,y,w,h,count] of [[-.014,.045,.071,.17,82],[.653,.011,.106,.128,104],[.004,.297,.086,.061,49],[.238,.246,.091,.084,76],[.749,.31,.151,.09,70],[.636,.698,.177,.081,47],[.388,.817,.119,.067,52],[-.134,-.54,.093,.064,51],[.51,-.508,.181,.069,83],[.03,-.36,.085,.093,56],[.045,-.99,.147,.072,53],[.429,-.915,.154,.1,62],[-.355,-1.094,.104,.056,26],[-.287,-.432,.04,.1,21]]){
   for(let k=0;k<count;k++){
    let b=r()*6.28,d=Math.sqrt(r()),X=x+d*w*cos(b),Y=y+d*h*sin(b);
    if(X>shore(Y)+.011&&ground(X,Y)>.027)wood(X,Y,.026+r()*.048)
   }
 }
}
