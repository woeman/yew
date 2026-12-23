// A foot harness, +X forward. Rigid pieces overlap at their anatomical pivots.
// The short jupon is split over the cuisses so each front panel follows a thigh.
export function harness(G,variant=0){
 const {tri,quad,tube,box,ball,mix,motion}=G;
 const {cos,sin,PI,abs,hypot}=Math;
 const [cloth,border,steel,brass]=[
   ['#1c3c63','#daa85b','#808990','#b99152'],
   ['#772d2d','#d2c7a3','#656b6e','#9b794a'],
   ['#252f37','#a68d5b','#363f45','#947545'],
   ['#1c416d','#e4ba66','#9aa2a2','#d3a455']
 ][variant];
 const iron=mix(steel,.51),edge=mix(steel,1.35),dark='#25292b',hide='#332217',mail='#414448';
 const at=(a,b,t)=>a.map((x,i)=>x+t*(b[i]-x));
 const p=(o,x,y,z)=>[o[0]+x,o[1]+y,o[2]+z];
 // Mark opposite edges of a soft joint independently, so the limb can flex.
 function band(a,b,c,d,col,mat,low=-1,high=-1){
   const n=G.finish().length;
   quad(a,b,c,d,col,mat);
   if(low>=0&&high>=0&&low!==high){
     const out=G.finish();
     if(out.length===n+84){
       for(const k of [0,1,5])out[n+14*k+10]=low+.01;
       for(const k of [2,3,4])out[n+14*k+10]=high+.01;
     }
   }
 }
 // Profile rings. A narrow roll precedes the top of each overlapping plate.
 function form(rows,N=10,modify){
   let last,old;
   const rings=[];
   for(let j=0;j<rows.length;j++){
     let [x,y,z,rx,ry,col,mat=3,id=-1]=rows[j],ring=[];
     for(let k=0;k<N;k++){
       const a=k*2*PI/N,v=[x+rx*cos(a),y+ry*sin(a),z];
       ring.push(modify?modify(v,a,k,j):v)
     }
     if(last)for(let k=0;k<N;k++){
       let h=(k+1)%N;
       band(last[k],last[h],ring[h],ring[k],typeof col==='function'?col(k,j):col,mat,old,id)
     }
     last=ring;old=id;rings.push(ring)
   }
   return rings
 }
 function ring(o,rows,n=10,modify){
   return form(rows.map(([z,a,b,c,m])=>[o[0],o[1],o[2]+z,a,b,c,m]),n,modify)
 }
 function blade(a,b,rows,N=8){
   for(let k=1;k<rows.length;k++){
     let [t,R,c,m=3]=rows[k],[u,r]=rows[k-1];
     tube(at(a,b,u),at(a,b,t),r,R,c,m,N,false)
   }
 }
 function boss(o,col=brass,sz=.008){
   const a=p(o,sz,0,0),b=p(o,0,sz,0),c=p(o,-sz,0,0),d=p(o,0,-sz,0);
   for(let q of [-1,1]){
     const f=p(o,0,0,sz*q);
     tri(a,b,f,col,2);tri(b,c,f,col,2);tri(c,d,f,col,2);tri(d,a,f,col,2)
   }
 }
 motion(1);
 let brocade=variant!==2;
 const jacket=form([
   [0,0,.978,.147,.164,null,5,0],
   [0,0,1.042,.139,.166,iron,5,0],
   [.009,0,1.119,.142,.165,mix(cloth,.86),5,1],
   [.018,0,1.196,.159,.183,brocade?cloth:iron,brocade?5:3,1],
   [.026,0,1.305,.16,.213,brocade?cloth:steel,brocade?5:3,1],
   [.022,0,1.38,.136,.228,brocade?cloth:steel,brocade?5:3,1],
   [.008,0,1.435,.113,.223,brocade?cloth:steel,brocade?5:3,1],
   [.006,0,1.474,.104,.135,brocade?cloth:iron,brocade?5:3,1]
 ],20,(v,a,k,j)=>{
    let d=.0032*cos(8*a+.2*j);
    v[0]+=d*cos(a);v[1]+=sin(a)*d;return v
 });
 // Drape the emblems directly on the same faceted surface as the coat.
 function motif(face,y0,z0,H){
   function P(y,z){
     let Z=z0+H*z,Y=y0+H*y;
     let j=3;while(j<7&&jacket[j][0][2]<Z)j++;
     let blend=(Z-jacket[j-1][0][2])/(jacket[j][0][2]-jacket[j-1][0][2]);
     let pt=k=>at(jacket[j-1][k],jacket[j][k],blend);
     let i=face===1?0:10;
     const stride=Y>0?face:-face;
     for(let k=0;k<4;k++){
       let a=pt(i),b=pt((20+i+stride)%20);
       if(abs(b[1])>=abs(Y)||k===3){
         return [a[0]+(b[0]-a[0])*(Y-a[1])/(b[1]-a[1])+face*.004,Y,Z];
       }
       i=(20+i+stride)%20
     }
   }
   let m=brocade?5:2;
   const piece=(A,B,C,D)=>quad(P(...A),P(...B),P(...C),P(...D),border,m);
   piece([0,1],[-.22,.48],[0,-.72],[.22,.48]);
   for(let s of [-1,1]){
     const l=[[.035,-.17],[.22,.23],[.47,.415],[.68,.37],[.78,.155],[.72,-.075],[.52,-.145],[.55,.055],[.444,.117],[.315,.077],[.185,-.17]];
     const f=i=>[s*l[i][0],l[i][1]];
     for(let j=0;j<4;j++)piece(f(j),f(j+1),f(9-j),f(10-j));
     tri(P(...f(4)),P(...f(5)),P(...f(6)),border,m);
     piece([s*.04,-.21],[s*.32,-.53],[s*.57,-.55],[s*.17,-.21])
   }
   piece([-.34,-.23],[-.34,-.087],[.34,-.087],[.34,-.23])
 }
 if(variant===1){
   for(let face of [1,-1]){
     const panels=jacket.slice(1,8).map((r,j)=>{
       const k=(20+(face===1?0:10)+(j-3)*face)%20;
       return [-1,1].map(s=>p(at(r[k],r[(20+k+s*face)%20],.42),face*.004,0,0))
     });
     for(let j=1;j<panels.length;j++){
       const [a,b]=panels[j-1],[c,d]=panels[j];
       band(a,b,d,c,border,5,j===1?0:1,1)
     }
   }
 }else{
   for(let face of [1,-1]){
     motif(face,0,1.207,.049);
     for(let s of [-1,1])motif(face,s*.068,1.308,.056);
   }
 }
 // Mail falls over the upper breast, scalloped at the front.
 const scallop=(v,a,k,j)=>{
   v[2]-=(1-j/5)*(.045*abs(cos(a))**4+.005*(k%2));return v
 };
 ring([.001,0,1.446],[
   [-.018,.143,.22],[-.01,.144,.222,iron],[-.003,.145,.222,brass,2],
   [.003,.146,.225,dark,0],[.038,.119,.157,mail,0],[.091,.102,.107,dark,0]
 ],20,scallop);
 for(let k=0;k<32;k++){
   let a=2*PI*k/32;
   const mark=(u,q)=>[.002+cos(u)*(.148-.028*q),sin(u)*(.225-.063*q),1.45+.033*q-(.027-.02*q)*abs(cos(u))**4];
   for(let j=0;j<2;j++)tri(mark(a,j*.47),mark(a+.14,j*.47),mark(a+.065,.40+j*.47),k%3?'#707475':'#454b4e',0)
 }
 // The neck is integral with the rotating head.
 motion(2);
 tube([.01,0,1.461],[.015,0,1.594],.104,.091,mail,0,12);
 // Narrow articulated faulds and battered brass fittings.
 motion(0);
 ring([0,0,1.033],[
   [-.142,.153,.205],[-.128,.151,.202,dark],[-.092,.145,.188,iron],[-.085,.154,.193,edge],
   [-.054,.142,.184,steel],[-.049,.152,.192,iron],[-.024,.145,.18,steel],[-.021,.15,.184,edge],
   [.019,.144,.175,hide,4],[.024,.146,.175,'#82634a',4],[.033,.133,.156,hide,4]
 ],12);
 const buckle=[.153,0,1.031];
 box(buckle,[.015,.082,.053],brass,2);
 box(p(buckle,.008,0,0),[.005,.067,.036],hide,4);
 box(p(buckle,.012,.006,0),[.006,.055,.007],border,2);
 for(let s of [-1,1]){
   for(let j=1;j<6;j++){
     let a=s*j*.522;boss([.149*cos(a),.18*sin(a),1.032],brass,.009);
   }
 }
 // Tied end of the sword belt hangs over the right cuisse.
 const tab=[[.139,-.067,1.043],[.114,-.134,.96],[.101,-.192,.893],[.091,-.207,.783]];
 for(let k=1;k<tab.length;k++){
   let a=tab[k-1],b=tab[k];
   quad(p(a,-.012,-.012,0),p(a,.012,.012,0),p(b,.012,.012,0),p(b,-.012,-.012,0),k===3?'#492d19':hide,4)
 }
 boss(tab[3],brass,.014);
 for(let side of [1,-1]){
   const hip=[0,side*.108,.92],knee=[.05,side*.112,.515],ankle=[0,side*.114,.102];
   let leg=side===1?3:6;
   motion(leg);
   // Cuisses and articulated poleyn. Narrow wing fans outward to shield the hinge.
   blade(hip,knee,[[-.085,.089],[.21,.099,iron],[.51,.089,steel],[.79,.073,steel],[.813,.077,brass,2],[.91,.068,iron]],10);
   const A=[.014,side*.108,.85];
   const folds=(v,a,k,j)=>{
     let d=.005*sin(k*3.5+.105*j)*(.8+(.7-j*.08));
     v[0]+=d*cos(a);v[1]+=d*sin(a);
     v[2]+=(j<5?.009*(k%2)+.012*cos(k*5.4):0);
     return v
   };
   let hem=form([
     [.027,A[1],.675,.122,.100],
     [.027,A[1],.693,.123,.101,k=>k%2?iron:mail,0],
     [.027,A[1],.704,.125,.102,k=>k%2?mail:'#646468',0],
     [.026,A[1],.711,.135,.106,mix(cloth,.46),5],
     [.025,A[1],.726,.137,.109,mix(border,.71),5],
     [.021,A[1],.815,.129,.104,k=>mix(cloth,.68+.24*sin(k*1.89)),5],
     [.009,A[1],.886,.125,.103,k=>mix(cloth,.78+.23*sin(k*1.89)),5],
     [.003,A[1],.94,.114,.104,mix(cloth,.76),5]
   ],14,folds);
   for(let k=0;k<14;k++){
     const a=hem[0][k],b=hem[0][(k+1)%14];
     tri(a,b,p(at(a,b,.5),0,0,-.012),mail,0);
     if((k+variant)%3===1){
       const i=hem[3][k],j=hem[3][(k+1)%14];
       tri(i,j,p(at(i,j,.5),.009*cos(k*.448),.01*sin(k*.448),-.037),mix(cloth,.62),5)
     }
   }
   ring(knee,[
     [-.081,.071,.066],[-.066,.094,.077,iron],[-.035,.092,.081,steel],[-.029,.095,.083,brass,2],
     [.007,.103,.084,steel],[.056,.084,.078,steel],[.061,.086,.079,edge],[.087,.072,.066,iron]
   ],10,(v,a,k,j)=>{if(k===0)v[0]+=.013;else if(k===2||k===8)v[0]+=.004;return v});
   let O=p(knee,0,.095*side,0);
   let wing=[[-.081,.043],[-.052,.077],[.038,.047],[.068,.004],[.033,-.071],[-.053,-.061],[-.089,-.026],[-.056,.009]];
   for(let k=0;k<wing.length;k++){
     let A=wing[k],B=wing[(k+1)%wing.length];
     tri(O,p(knee,A[0],.076*side,A[1]),p(knee,B[0],.076*side,B[1]),k%2?steel:iron,3)
   }
   boss(O,brass,.013);
   motion(leg+1);
   // Ridge on the front of each greave, leather keeper straps across the calf.
   blade(knee,ankle,[
     [.021,.063],[.158,.07,iron],[.177,.072,edge],[.32,.073,steel],[.357,.073,hide,4],
     [.55,.061,steel],[.804,.047,steel],[.845,.049,hide,4],[.96,.054,steel],[.99,.056,iron],[1.08,.056,dark]
   ],9);
   for(let t of [.357,.839]){
     let Q=at(knee,ankle,t);
     box(p(Q,-.011,(t<.45?.073:.049)*side,0),[.034,.007,.014],brass,2)
   }
   motion(leg+2);
   // Hinged sabaton, overlapping lames curve over the toes. Bottom flush on z=0.
   let footX=[-.073,-.045,.022,.075,.111,.137,.16,.213],W=[.041,.06,.064,.064,.061,.056,.047,.019],Z=[.076,.119,.139,.107,.081,.074,.063,.046];
   let previous;
   for(let j=0;j<footX.length;j++){
     let foot=(w,z)=>[footX[j],ankle[1]+W[j]*w,Z[j]*z];
     let q=[foot(-.9,0),foot(-1,.26),foot(-.8,.76),foot(0,1),foot(.8,.76),foot(1,.26),foot(.9,0)];
     if(j===0||j===7)for(let k=1;k<6;k++)tri(q[0],q[k],q[k+1],iron,3);
     if(previous){
       for(let k=0;k<7;k++){
         let m=(k+1)%7;
         quad(previous[k],previous[m],q[m],q[k],k===0||k>=5?hide:mix(steel,j%2?.68:.87),k===0||k>=5?4:3);
         if(j>2&&j<7&&k>0&&k<5)quad(p(q[k],0,0,.002),p(q[m],0,0,.002),p(q[m],-.004,0,.005),p(q[k],-.004,0,.005),iron,3)
       }
     }
     previous=q
   }
   const upper=side===1?9:12,sh=[0,side*.22,1.405];
   const el=side===1?[.08,.303,1.115]:[.065,-.307,1.105];
   const fist=side===1?[.34,.162,1.20]:[.32,-.34,1.265];
   motion(upper);
   blade(sh,el,[[.06,.08],[.42,.077,dark,0],[.53,.075,iron],[.75,.063,steel],[.78,.064,hide,4],[.94,.057,iron]],9);
   // A domed spaulder. Offset lower lames telescope with the upper arm.
   ring(sh,[
     [-.161,.084,.077],[-.152,.092,.086,brass,2],[-.116,.096,.087,iron],[-.111,.103,.091,edge],
     [-.073,.108,.099,steel],[-.066,.116,.106,iron],[-.061,.116,.106,brass,2],
     [-.011,.119,.108,steel],[.039,.106,.091,steel],[.068,.079,.066,steel],
     [.085,.042,.034,edge],[.09,.002,.002,iron]
   ],12,(v,a,k,j)=>{
     const t=Math.max(0,(sh[2]-v[2])/.28);
     v[0]+=t*el[0];v[1]+=side*t*.083;
     v[2]-=.014*side*sin(a);return v
   });
   for(let i of [-1,0,1])boss(p(sh,.067*i+.011,(i===0?.12:.1)*side,-.044),brass,.009);
   ball(el,[.075,.071,.072],iron,3,8,5);
   let cop=p(el,0,.091*side,.004);
   for(let k=0;k<8;k++){
     const E=j=>p(el,.078*cos(j*PI/4),side*.051,.082*sin(j*PI/4));
     tri(cop,E(k),E(k+1),k%2===0?steel:edge,3)
   }
   boss(cop,brass,.01);
   motion(upper+1);
   blade(el,fist,[[.03,.059],[.18,.071,iron],[.205,.072,brass,2],[.382,.062,steel],[.686,.043,steel],[.74,.048,dark,4],[.82,.054,iron]],9);
   // Flared cuff with rolled edging and finger plates around the vertical grip.
   blade(el,fist,[[.644,.042],[.652,.065,iron],[.684,.064,brass,2],[.837,.046,steel],[.964,.053,iron]],8);
   motion(upper+2);
   ball(fist,[.051,.055,.066],dark,0,8,5);
   for(let k=0;k<4;k++){
     let z=(k-1.5)*.025;
     tube(p(fist,.026,.034*side,z),p(fist,.044,-.025*side,z),.018,.015,k%2?steel:edge,3,6);
   }
   tube(p(fist,-.008,-.037*side,.039),p(fist,.038,-.039*side,.004),.021,.015,steel,3,6)
 }
 motion(0)
}
