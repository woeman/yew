// Painted wood faced with leather. Relief follows the camber of the board.
// Coordinates on the shield and gonfanon use metres about the painted centre.
function lily(G,p,x,z,r,s,m){
 function poly(shape,colour=s){
   const a=shape.map(([u,v])=>p(x+u*r,z+v*r));
   for(let k=1;k<a.length-1;k++)G.tri(a[0],a[k],a[k+1],colour,m)
 }
 poly([[0,-.12],[-.23,.55],[0,1.06],[.23,.55]]);
 poly([[-.093,-.23],[0,-.78],[.093,-.23]]);
 for(let i of [1,-1]){
  const q=v=>v.map(([a,b])=>[a*i,b]);
  poly(q([[.12,-.10],[.23,.26],[.39,.43],[.57,.41],[.72,.27],[.47,.23],[.36,.17],[.23,-.10]]));
  poly(q([[.72,.27],[.74,.09],[.64,-.055],[.47,-.08],[.54,.069],[.47,.23]]));
  poly(q([[.12,-.23],[.22,-.41],[.43,-.46],[.33,-.57],[.17,-.54],[.045,-.23]]))
 }
 poly([[-.34,-.24],[.34,-.24],[.34,-.093],[-.34,-.093]],G.mix(s,1.15))
}
export function shield(G,variant=0){
 const {tube,quad,tri,motion,mix}=G;
 const steel='#71695b',gilt='#c2974d',ivory='#e2cf9d',leather='#513521';
 const blue='#173967',claret='#752628',black='#262429',colour=[blue,claret,black,blue][variant];
 motion(15);
 const face=(u,v,k=0)=>[.45-.64*u*u+k,.162+u,1.20+v];
 const panel=[[-.279,.365],[-.14,.372],[0,.376],[.14,.372],[.279,.365],[.281,.113],[.263,-.065],[.213,-.216],[.117,-.345],[0,-.434],[-.117,-.345],[-.213,-.216],[-.263,-.065],[-.281,.113]];
 const ring=(f,o)=>panel.map(([u,v])=>face(u*f,v*f,o));
 const rings=[ring(1,-.024),ring(1,.004),ring(.967,.01),ring(.93,.006),ring(.904,.001)];
 for(let j=0;j<panel.length;j++){
   let k=(j+1)%panel.length;
   for(let i=0;i<4;i++){
    const [a,b]=[rings[i],rings[i+1]];
    quad(a[j],b[j],b[k],a[k],[steel,gilt,leather,gilt][i],[3,2,4,2][i])
   }
   tri(rings[0][j],rings[0][k],face(0,0,-.037),'#412d22',1)
 }
 const bands=[[.339,.249],[.11,.25],[-.056,.235],[-.192,.19],[-.307,.105],[-.393,.001]];
 for(let j=1;j<bands.length;j++)for(let k=-4;k<4;k++){
   const p=(j,u)=>face(u/4*bands[j][1],bands[j][0]);
   quad(p(j,k),p(j,k+1),p(j-1,k+1),p(j-1,k),mix(colour,1+.04*Math.sin(k*8+j*3)),5)
 }
 const raised=(x,y)=>face(x,y,.007);
 if(variant===1){
    for(let k=-4;k<4;k++){
     let pa=k*.055,pb=pa+.055;
     quad(raised(pa,pa+.028),raised(pb,pb+.028),raised(pb,pb+.107),raised(pa,pa+.107),ivory,5)
    }
    lily(G,raised,-.133,.219,.085,gilt,10);lily(G,raised,.047,-.156,.103,gilt,10)
 }else if(variant===2){
   for(let j of [.225,.054,-.116])for(let i of [-1,1]){
    let a=j<0?.131:.221;
    for(let k=0;k<4;k++){
     let p=k/4,q=(k+1)/4;
     quad(raised(a*p*i,j-p*.121),raised(a*q*i,j-q*.121),raised(a*q*i,j-q*.121-.069),raised(a*p*i,j-p*.121-.069),gilt,10)
    }
   }
 }else{
   for(let [x,y] of [[-.126,.168],[.126,.168],[0,-.117]])lily(G,raised,x,y,.132,gilt,10)
 }
 for(let [u,v] of panel){
  const p=face(.949*u,.949*v,.008);
  tube(p,[p[0]+.009,p[1],p[2]],.009,.005,ivory,2,5,false)
 }
 tube([.34,.162,1.07],[.34,.162,1.33],.019,.019,leather,4,7);
 for(let v of [1.07,1.33])tube([.34,.162,v],[.434,.162,v],.014,.021,steel,3,6);
 motion(0)
}
export function banner(G,lane){
 const {quad,tri,motion,mix}=G;
 motion(16);
 const col=['#10365f','#7b2420','#24232a'][lane],gold='#c79a4e';
 const p=(x,z,off=0)=>[.321-x,-.34+.53*x+off,2.73+z-.067*x];
 for(let k=0;k<22;k++)for(let j=0;j<13;j++){
  const a=k*.062,b=a+.062,u=j*.076-.494,v=u+.076;
  if(k>18&&Math.abs(j-6)<(k-18)*1.32)continue;
  quad(p(a,u),p(a,v),p(b,v),p(b,u),k===0||j===0||j===12?gold:mix(col,.94+.061*Math.cos(k*1.411)),14)
 }
 for(let s of [-1,1]){
   const q=(a,b)=>p(a,b,.008*s);
   if(lane===0)for(let [x,y] of [[.36,.192],[.84,.192],[.605,-.205]])lily(G,q,x,y,.197,gold,15);
   if(lane===1){
    for(let i=0;i<14;i++){
      const a=i/14,b=(i+1)/14,start=t=>.36-.71*t;
      quad(q(.158+a*.9,start(a)),q(.158+b*.9,start(b)),q(.158+b*.9,start(b)+.106),q(.158+a*.9,start(a)+.106),'#dfcb98',15)
    }
    lily(G,q,.89,.225,.144,gold,15);lily(G,q,.323,-.215,.148,gold,15)
   }
   if(lane===2)for(let i of [-1,1])for(let v of [.28,.037,-.203]){
    for(let j=0;j<7;j++){
      let a=j/7,b=(j+1)/7;
      quad(q(.631+.48*i*a,v-.14*a),q(.631+.48*i*b,v-.14*b),q(.631+.48*i*b,v-.14*b-.091),q(.631+.48*i*a,v-.14*a-.091),gold,15)
    }
   }
 }
 motion(0)
}
