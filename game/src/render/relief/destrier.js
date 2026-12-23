// The four-beat gallop. Metres, +X forward, +Z up, row-major 3×4 skinning.
// Each joint has a local rest pose in the same coordinates as the saddler's mesh.
const yewLimb = (front,y) => (front ?
 [[.65,1.29],[.465,1.036],[.604,.602],[.56,.198],[.625,.082]] :
 [[-.625,1.333],[-.388,.973],[-.79,.568],[-.747,.209],[-.681,.082]]
).map(([x,z])=>[x,y,z]);

export function gallop(t,pace=1,brake=0,seed=0){
 const {cos,sin,PI,sqrt,max,min,hypot,atan2}=Math;
 const tau=2*PI, phase=t*1.85+seed/tau, k=tau*phase, f=pace*(1-brake), b=brake;
 const B=Array(48);
 const delta=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
 function apply(m,v){return [0,4,8].map(i=>m[i]*v[0]+m[i+1]*v[1]+m[i+2]*v[2]+m[i+3])}
 function compose(m,n){let v=[];
   for(let i=0;i<12;i+=4)for(let j=0;j<4;j++)
     v.push(m[i]*n[j]+m[i+1]*n[4+j]+m[i+2]*n[8+j]+(j===3?m[i+3]:0));
   return v
 }
 function rot(p,a,az=0,r=0){
   let c=cos(a),s=sin(a),v=cos(az),w=sin(az),u=cos(r),h=sin(r);
   let m=[v*c,-v*s*h-w*u,-v*s*u+w*h,0, w*c,-w*s*h+v*u,-w*s*u-v*h,0,s,c*h,c*u,0];
   let off=delta(p,apply(m,p));
   m[3]=off[0];m[7]=off[1];m[11]=off[2];return m
 }
 // Preserve width. Only stretch along the local axis to keep the seams closed.
 function bone(p,q,a,d){
   const u=delta(q,p),v=delta(d,a),h=dot(u,u);
   let m=rot([0,0,0], atan2(v[2],v[0])-atan2(u[2],u[0]));
   const e=delta(v,apply(m,u));
   for(let i=0;i<3;i++)for(let j=0;j<3;j++)m[4*i+j]+=e[i]*u[j]/h;
   let w=delta(a,apply(m,p));m[3]=w[0];m[7]=w[1];m[11]=w[2];return m
 }
 const nod=.064*f*cos(k-1.14)+.012*sin(k*.5), th=nod+.748*b;
 const body=B[0]=rot([-.58,0,1.18],th,0,.024*sin(k+.4)*f);
 body[3]+=.023*f*sin(k)+.041*b;body[7]+=.021*sin(k)*f;
 body[11]+=.092*f*cos(k+.94)+.011*sin(t*3+seed)+.077*b-.59*nod;
 // Contact travels exactly one fifth of a stride. Recovery uses cubic Hermite
 // segments with a matched horizontal tangent at touch-down and toe-off.
 function hoof(u,front){
   const d=9/1.85;
   if(u<.2)return [-d*u,0,0];
   let keys=front?
    [[.2,-.2*d,0,0,-d,0,0],[.316,-1.173,.237,-1.26,1.3,2,-4],
     [.50,-.68,.443,-1.69,4,0,.4],[.707,.108,.262,-.72,3.2,-1.1,6],
     [.865,.319,.156,.037,0,-1,1],[1,0,0,0,-d,0,0]]:
    [[.2,-.2*d,0,0,-d,0,0],[.344,-1.28,.323,-1.08,0,2,-3],
     [.523,-.853,.435,-1.25,4.1,0,2],[.749,.086,.225,-.28,3.8,-1.3,5],
     [.879,.276,.122,.052,0,-1,0],[1,0,0,0,-d,0,0]];
   let i=1;while(u>keys[i][0])i++;let a=keys[i-1],c=keys[i],r=c[0]-a[0],v=(u-a[0])/r,w=1-v;
   return [1,2,3].map(j=>a[j]*w*w*(1+2*v)+c[j]*v*v*(1+2*w)+r*v*w*(a[j+3]*w-c[j+3]*v))
 }
 for(let i=0;i<4;i++){
   let front=i>1,sign=i%2?1:-1,y=sign*.19;
   const p=yewLimb(front,y);
   let u=phase-[0,.125,.36,.5][i];u-=Math.floor(u);
   let [dx,dz,lift]=hoof(u,front);
   let x=p[4][0]+f*([-.11,.01,1.03,1.17][i]+dx-p[4][0])+b*(front?-.071+.173*sign+.052*cos(k+sign):.121);
   let z=.082+f*dz+b*(front?1.262+.117*sign+.099*sin(k+sign):0);
   let tip=f*lift-(front?b*(1.18+.14*sign):0);
   const toe=[x,y,z],r=rot([0,0,0],tip);
   let fet=apply(r,delta(p[3],p[4])).map((v,j)=>v+toe[j]);
   let hip=apply(body,p[0]), elbow=apply(body,p[1]);
   const ex=fet[0]-elbow[0],ez=fet[2]-elbow[2];
   elbow[0]+=ex*(front?.29:.177)*f;elbow[2]+=(front?.105:.072)*f*cos((u-.585)*tau);
   elbow[1]=y;
   let L=hypot(...delta(p[2],p[1])),M=hypot(...delta(p[3],p[2]));
   // Solve a swing cone between the scapula or hip and the fetlock.
   // The scapula slides over the rib cage at full extension. The shoulder
   // and elbow stay in the sagittal plane of the supporting hoof.
   const upper=hypot(...delta(p[1],p[0])),lower=L+M-.005;
   let U=fet[0]-hip[0],V=fet[2]-hip[2],radius=hypot(U,V);
   let slide=max(0,radius-upper-lower+.0005);
   hip[1]=y;hip[0]+=U*slide/radius;hip[2]+=V*slide/radius;
   radius-=slide;
   const span=Math.acos(min(1,max(-1,(radius*radius+upper*upper-lower*lower)/(2*radius*upper))));
   const target=atan2(V,U),raw=atan2(elbow[2]-hip[2],elbow[0]-hip[0])-target;
   const angle=target+min(span,max(-span,atan2(sin(raw),cos(raw))));
   elbow[0]=hip[0]+upper*cos(angle);elbow[2]=hip[2]+upper*sin(angle);
   const D=hypot(...delta(fet,elbow));
   const h=(D*D+L*L-M*M)/(2*D),g=(front?1:-1)*sqrt(max(0,L*L-h*h));
   let X=(fet[0]-elbow[0])/D,Z=(fet[2]-elbow[2])/D;
   const knee=[elbow[0]+h*X-g*Z,y,elbow[2]+h*Z+g*X];
   const posed=[hip,elbow,knee,fet,toe];
   for(let j=0;j<4;j++)B[1+4*i+j]=bone(p[j],p[j+1],posed[j],posed[j+1])
 }
 const neck=B[17]=compose(body,rot([.58,0,1.37],.075*f*sin(k+.7)-.217*b+.017*cos(3*t+seed),.032*sin(k*.5)));
 const head=B[18]=compose(neck,rot([1.11,0,1.94],-.06*f*sin(k-1.36)+.27*b,.054*sin(k*.5+.5)));
 let prev=body;
 for(let i=0;i<4;i++){
   B[19+i]=prev=compose(prev,rot([-.916-i*.182,0,1.42-i*.15],
    (i===0?.36:-.13)*b-f*(i===0?.49:-.082)+.102*sin(k-.91*i),.138*sin(k*.5-.82*i)))
 }
 const rider=B[23]=compose(body,rot([-.057,0,1.616],-.12*f-.114*f*cos(k-1.3)-.307*b+.023*sin(4*t+seed),.019*sin(k),.027*sin(k+.8)));
 const lance=B[24]=compose(rider,rot([.307,-.353,1.966],.121*f+.094*f*cos(k-1.26)-nod+.5*b+.025*sin(4*t+seed),.025*sin(k)));
 for(let i=0;i<=8;i++){
   let u=i/8,phi=k*1.48-8.8*u;
   const flutter=rot([2.813, -.353,2.086],u*(.063*sin(phi)+.08),.132*sin(phi+.5)*u,.173*sin(phi)*u);
   B[25+i]=compose(lance,flutter)
 }
 for(let i=0;i<2;i++){
   let a=[1.41,(i*2-1)*.139,1.588],z=[.429,.173,1.945];
   B[34+i]=bone(a,z,apply(head,a),apply(rider,z));
 }
 B[36]=compose(rider,rot([.164,0,2.198],-.51*th+.084*f+.033*sin(k),.088*sin(t*2.6+seed)));
 for(let i=0;i<4;i++){
   const s=i%2?1:-1;
   B[37+i]=compose(body,rot([i>1?.59:-.65,s*.36,1.28],-.134*f+.066*sin(k+1.9*i),0,s*(.089+.083*cos(k+1.9*i))));
 }
 for(let i=0;i<5;i++)B[41+i]=compose(neck,rot([.74+i*.074,0,1.69+.091*i],-.19*f+.114*sin(k*1.79-i),.146*cos(k*1.79-i)));
 for(let i=46;i<48;i++)B[i]=body;
 return B
}

export function destrier(G,variant=0){
 const {sin,cos,PI}=Math,{mix,tri,quad,ball,tube,motion}=G,tau=2*PI;
 const [silk,gilt,bay,mane]=[
  ['#244568','#d9af64','#5c3b29','#251f1b'],
  ['#792e29','#e7b867','#a79883','#504842'],
  ['#355566','#d4c7ac','#372e28','#191816']
 ][variant%3];
 const rein='#311f17',hide='#543523',iron='#4a5259',steel='#929997',light='#c1bdac',dark='#23262a',jet='#151311';
 const point=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 // Assign bones at the corners of a shared seam, keeping the hem watertight.
 function sew(a,b,c,d,col,mat,i,j){
   let q=G.finish().length;
   quad(a,b,c,d,col,mat);
   let out=G.finish();
   if(out.length===q+84){
     q+=10;out[q]=out[q+14]=out[q+70]=i+.01;
     out[q+28]=out[q+42]=out[q+56]=j+.01;
   }
 }
 function shell(rows,c,m,K=12,axis=0){
   let last;
   for(let j=0;j<rows.length;j++){
     let [x,y,z,r,w,color]=rows[j],ring=[];
     for(let i=0;i<K;i++){
       let a=tau*i/K,s=r*cos(a),h=w*sin(a);
       ring.push(axis?[x,y+s,z+h]:[x+s,y+h,z])
     }
     if(last)for(let i=0;i<K;i++){
       let h=(i+1)%K;
       quad(last[i],last[h],ring[h],ring[i],color||c,m)
     }
     last=ring;
   }
 }
 function line(pts,r,col=rein,mat=4,K=6){
   for(let i=1;i<pts.length;i++)tube(pts[i-1],pts[i],r,r,col,mat,K,false)
 }
 function plate(a,b,u,v,mat=steel){
   tube(a,b,u,v,mat,3,9,false);
   tube(point(a,b,.865),point(a,b,.934),.18*u+.86*v,.1*u+.95*v,iron,3,9,false);
   tube(point(a,b,.934),point(a,b,.995),.1*u+.95*v,v*1.045,light,3,9,false)
 }
 function lily(o,X,Z,size){
   const P=(x,z)=>o.map((q,i)=>q+size*(x*X[i]+z*Z[i]));
   const patch=(p,mid)=>{for(let j=0;j<p.length;j++)tri(P(...mid),P(...p[j]),P(...p[(j+1)%p.length]),gilt,10)};
   patch([[0,1],[.21,.54],[.08,-.18],[-.08,-.18],[-.21,.54]],[0,.42]);
   for(let s of [-1,1]){
     let shape=[[.02,-.2],[.18,.21],[.4,.43],[.65,.36],[.746,.157],[.702,-.064],[.527,-.215],[.54,.018],[.436,.107],[.343,.061],[.209,-.19]];
     let P0=i=>P(shape[i][0]*s,shape[i][1]);
     for(let i=0;i<4;i++)quad(P0(i),P0(i+1),P0(9-i),P0(10-i),gilt,10);
     tri(P0(4),P0(5),P0(6),gilt,10);
     quad(P(.05*s,-.25),P(.19*s,-.25),P(.464*s,-.62),P(.196*s,-.553),gilt,10);
   }
   quad(P(-.34,-.133),P(.34,-.133),P(.34,-.318),P(-.34,-.318),gilt,10);
   patch([[0,-.22],[.15,-.58],[0,-.852],[-.15,-.58]],[0,-.55])
 }
 motion(0);
 // Barrel, withers and croup.
 shell([[-.948,0,1.237,.003,.006],[-.83,0,1.23,.267,.307],[-.66,0,1.243,.342,.387],
   [-.426,0,1.223,.321,.362],[-.09,0,1.182,.343,.37],[.223,0,1.155,.362,.403],
   [.521,0,1.216,.325,.426],[.715,0,1.237,.286,.364],[.884,0,1.218,.217,.219],[.95,0,1.239,0,0]],bay,0,16,1);
 for(let i=0;i<4;i++){
   let side=i%2?1:-1,y=.19*side,fore=i>1,k=1+i*4,A=yewLimb(fore,y);
   motion(k);
   tube(A[0],A[1],.167,fore?.099:.133,bay,0,10,false);
   ball(point(A[0],A[1],.29),[.202,.143,.266],bay,0,10,6);
   motion(k+1);
   ball(A[1],[.121,.093,.123],bay,0,8,5);
   tube(A[1],point(A[1],A[2],.46),fore?.097:.135,fore?.091:.102,bay,0,9,false);
   tube(point(A[1],A[2],.46),A[2],fore?.091:.102,.048,mix(bay,.91),0,9,false);
   motion(k+2);
   ball(A[2],[fore?.066:.081,.06,.077],mix(bay,.75),0,8,5);
   const sock=(i+variant)%3===1?'#b2a792':mix(bay,.64);
   tube(A[2],A[3],.049,.038,sock,0,8,false);
   tube(point(A[2],A[3],.83),A[3],.044,.056,mix(sock,.8),0,8,false);
   motion(k+3);
   ball(A[3],[.058,.054,.059],mix(sock,.78),0,8,5);
   tube(A[3],A[4],.047,.052,sock,0,8,false);
   const x=A[4][0];
   shell([[x+.029,y,.003,0,0],[x+.029,y,.003,.085,.068],[x+.028,y,.024,.086,.067,iron],[x,y,.104,.064,.06],[x-.008,y,.118,.044,.048,mix(sock,.76)]],'#302823',4,10);
 }
 // Long plume of tail hair with connected tapering strands.
 for(let j=-3;j<=3;j++){
   let prev,old;
   for(let i=0;i<=8;i++){
     let a=i/8,bone=Math.min(22,19+(i>>1));
     let p=[-.88-.686*a-.061*sin(PI*a)+.035*j*a*a,.019*j*(1+.57*a),1.43-.728*a-.083*cos(j*2.7)*a*a];
     let u=(i===8?.001:.052+.056*sin(PI*a))*(1-.13*Math.abs(j));
     let q=[p[0]+u,p[1]+.018,p[2]-.031],r=[p[0]-u,p[1]-.018,p[2]+.031];
     if(prev)sew(prev[0],prev[1],r,q,mix(mane,1.08+.138*cos(2.7*j)),0,old,bone);
     prev=[q,r];old=bone
   }
 }
 motion(17);
 shell([[.612,0,1.19,.194,.206],[.695,0,1.37,.284,.25],[.785,0,1.544,.286,.237],[.9,0,1.741,.23,.197],[1.03,0,1.91,.188,.134],[1.113,0,2.004,.135,.095],[1.121,0,2.061,.005,.003]],bay,0,14);
 for(let i=0;i<28;i++){
   let s=i/27,q=[.475+s*.614,.037*sin(6*i),1.587+s*.467+.043*sin(PI*s)];
   let e=[q[0]-.242+.048*sin(i*2.25),q[1]-.046+.09*cos(i),q[2]+.052+.067*sin(i*1.31)];
   motion(41+Math.floor(s*4.99));
   tube(q,[e[0]+.126,e[1]*.4,e[2]+.031],.067,.046,mix(mane,1+.22*cos(i*3)),0,5,false);
   tube([e[0]+.126,e[1]*.4,e[2]+.031],e,.049,.001,mix(mane,1+.22*cos(i*3)),0,5,false)
 }
 motion(18);
 // Jaw, forehead and muzzle. Narrow, raised ears and dark wet nostrils.
 shell([[1.448,0,1.463,.042,.035],[1.442,0,1.511,.108,.097],[1.421,0,1.572,.126,.113],
  [1.378,0,1.611,.117,.102],[1.322,0,1.703,.122,.098],[1.213,0,1.789,.185,.126,bay],[1.179,0,1.877,.189,.131,bay],
  [1.157,0,1.975,.147,.112,bay],[1.129,0,2.031,.106,.092,bay],[1.118,0,2.057,.02,.019,bay]],mix(bay,.68),0,14);
 for(let s of [-1,1]){
   let a=s*.127;
   ball([1.126,.064*s,1.794],[.145,.091,.141],bay,0,10,5);
   shell([[1.088,s*.075,1.976,.047,.035],[1.121,s*.085,2.073,.066,.042],[1.105,s*.117,2.182,.008,.002]],mix(bay,.75),0,7);
   tri([1.166,s*.056,2.039],[1.166,s*.116,2.054],[1.111,s*.117,2.171],mane);
   ball([1.271,a,1.874],[.05,.023,.034],mix(bay,.69),0,9,5);
   ball([1.288,a*1.075,1.867],[.032,.018,.022],jet,0,8,4);
   ball([1.303,a*1.197,1.876],[.007,.003,.006],light,3,6,3);
   ball([1.505,s*.081,1.56],[.024,.012,.033],jet,0,8,4,.52*s);
   line([[1.541,s*.025,1.507],[1.48,s*.097,1.516],[1.381,s*.093,1.539]],.005,jet);
   line([[1.111,s*.101,2.025],[1.163,s*.166,1.884],[1.278,s*.147,1.727],[1.41,s*.139,1.588]],.018);
   line([[1.108,s*.101,2.023],[1.278,s*.098,1.971],[1.31,0,1.959]],.019);
   line([[1.36,s*.097,1.619],[1.454,s*.086,1.632],[1.491,0,1.643]],.024);
   ball([1.159,s*.173,1.884],[.039,.011,.039],gilt,2,8,5);
   ball([1.41,s*.139,1.588],[.039,.016,.039],gilt,2,8,5);
   // Ridged steel chanfron with pierced brow.
   let ridge=[[1.19,.008,2.044],[1.349,.0,1.966],[1.395,0,1.864],[1.479,0,1.699],[1.503,0,1.632]];
   let seam=[[1.143,.089,2.04],[1.25,.129,1.963],[1.316,.103,1.869],[1.379,.083,1.708],[1.416,.087,1.671]].map(([x,y,z])=>[x,y*s,z]);
   for(let j=0;j<4;j++)quad(ridge[j],seam[j],seam[j+1],ridge[j+1],j===1?steel:iron,3);
   line(seam,.008,gilt,2);
   motion(34+(s===1?1:0));
   line([[1.41,s*.139,1.588],[1.061,s*.218,1.527],[.779,s*.264,1.609],[.429,.173,1.945]],.012);
   motion(18);
 }
 line([[1.349,0,1.966],[1.395,0,1.864],[1.479,0,1.699],[1.503,0,1.632]],.009,gilt,2);
 ball([1.367,0,1.93],[.022,.057,.056],gilt,2,9,5);
 motion(0);
 // The split caparison has a fixed saddle section, four wind-driven lower
 // panels, and metal-thread borders sewn directly into the same strips.
 for(let s of [-1,1]){
   for(let fore=0;fore<2;fore++){
     const moving=37+(s===1?1:0)+2*fore;
     function cloth(u,z,offset=0){
       const x=fore?.068+.854*u:-.979+.906*u;
       const w=.383+.018*sin(u*PI)+(fore?-.141*Math.pow(u,8):-.132*Math.pow(1-u,9));
       const edge=.024*sin(7*PI*u+fore)+.015*sin(13*PI*u);
       const bottom=(fore?.556+.314*u**4:.496+.137*u**4)+edge;
       const y=w+.014*sin(9*PI*u+fore)*(.41+z)+.082*z;
       return [x-.135*z,s*(y+offset),1.342+z*(bottom-1.342)];
     }
     for(let j=0;j<24;j++){
       const u=j/24,v=(j+1)/24;
       const crown=(a,t)=>{let [x,y,h]=cloth(a,0);return [x,y*t,h+(.306+.041*fore-.173*(fore?a**6:(1-a)**6))*Math.sqrt(1-t*t)]};
       for(let a=0;a<4;a++)quad(crown(u,a/4),crown(v,a/4),crown(v,(a+1)/4),crown(u,(a+1)/4),mix(silk,.935+.064*cos(j*1.4)),5);
       const bands=[0,.025,.071,.104,.55,.831,.857,.905,.968,1];
       for(let a=0;a<bands.length-1;a++){
         const r=bands[a],b=bands[a+1],gold=a===1||a===5||a===7||j===1||j===22;
         const col=gold?gilt:mix(silk,.874+.113*cos((j+.5)*1.18)+.057*sin(j*2.1));
         sew(cloth(u,r),cloth(v,r),cloth(v,b),cloth(u,b),col,gold?10:5,r>.55?moving:0,b>.55?moving:0)
       }
     }
     function fleur(u,v,size){
       const pos=cloth(u,v,.023);
       lily(pos,[1,.037*s*(.5-u),0],[.16,-.102*s,1],size)
     }
     fleur(.32,.233,.085);fleur(.67,.238,.085);fleur(.48,.454,.105);
   }
   // Breast strap, boss and the saddle's lower skirt.
   let a=[.768,.378*s,1.354],mid=[.954,.255*s,1.236],end=[1.01,0,1.171];
   line([[-.054,.371*s,1.391],a,mid,end],.043,rein);
   line([[.546,.413*s,1.359],[.766,.414*s,1.366],[.982,.269*s,1.241],[1.046,0,1.169]],.006,gilt,2);
   for(let i=0;i<5;i++)ball(point([.797,.409*s,1.357],[1.0,.244*s,1.229],i/5),[.013,.013,.013],gilt,2,6,3);
   let row=[[-.343,.246*s,1.53],[-.302,.412*s,1.255],[-.266,.466*s,.927],[.204,.466*s,.913],[.249,.424*s,1.228],[.262,.288*s,1.54]];
   for(let i=0;i<2;i++)quad(row[i],row[i+1],row[4-i],row[5-i],mix(rein,1.27),4);
   line(row,.016,rein);
   line([[-.294,.408*s,1.249],[-.262,.472*s,.964],[.191,.472*s,.952],[.237,.441*s,1.247]],.008,gilt,2);
 }
 ball([1.043,0,1.172],[.041,.089,.093],gilt,2,12,5);
 ball([1.077,0,1.172],[.029,.057,.059],iron,3,9,5);
 ball([-.04,0,1.551],[.421,.366,.093],rein,4,12,6);
 // Cantle and pommel.
 for(let s of [-1,1]){
   let cx=s<0?-.342:.25;
   shell([[cx,0,1.493,.094,.299],[cx,0,1.595,.086,.27],[cx-.031,0,1.716,.052,.17],[cx-.037,0,1.742,.039,.162,gilt],[cx-.035,0,1.76,0,0]],hide,4,12)
 }
 // Rider. The greaves are anchored to the saddle, the trunk flexes at the
 // belt, and the bascinet compensates for pitching at the shoulder.
 for(let s of [-1,1]){
   let hip=[-.069,.164*s,1.658],knee=[.261,.436*s,1.374],heel=[.117,.496*s,.936];
   plate(hip,knee,.139,.089,iron);
   ball(knee,[.104,.096,.107],steel,3,10,6);
   ball([.247,.514*s,1.387],[.101,.034,.073],iron,3,10,5);
   ball([.247,.544*s,1.387],[.025,.016,.025],gilt,2,8,4);
   plate(knee,heel,.078,.049);
   tube(point(knee,heel,.201),point(knee,heel,.62),.086,.065,steel,3,10,false);
   line([[.298,.502*s,1.326],[.256,.543*s,1.23],[.16,.527*s,.954]],.007,light,3);
   ball(heel,[.073,.062,.064],dark,4,8,5);
   ball([.194,.496*s,.904],[.136,.068,.061],iron,3,10,5);
   for(let j=0;j<4;j++)tube([.179+j*.035,.496*s,.909],[.207+j*.035,.496*s,.902],.064-.004*j,.059-.004*j,steel,3,8);
   line([[.032,.454*s,1.461],[.128,.539*s,1.119],[.18,.498*s,1.01]],.018,hide);
   line([[.23,.421*s,.843],[.206,.428*s,.936],[.193,.49*s,1.027],[.209,.563*s,.953],[.218,.573*s,.842],[.23,.421*s,.843]],.016,gilt,2);
   tube([.086,.498*s,.935],[-.016,.51*s,.961],.021,.011,gilt,2,6);
 }
 motion(23);
 shell([[-.083,0,1.568,.185,.231],[-.098,0,1.627,.188,.251],[-.055,0,1.754,.136,.192],[.017,0,1.847,.147,.181],[.067,0,2.007,.171,.215],[.108,0,2.117,.164,.238],[.141,0,2.184,.107,.118]],dark,3,12);
 // Three articulated faulds below the globose breastplate.
 for(let i=0;i<3;i++){
   const x=-.075+.024*i,z=1.634+.056*i;
   shell([[x,0,z,.19-.009*i,.245-.013*i],[x+.005,0,z+.013,.19-.009*i,.245-.013*i,light],[x+.023,0,z+.074,.162-.009*i,.22-.013*i]],iron,3,12)
 }
 shell([[-.017,0,1.786,.154,.209],[.006,0,1.843,.154,.197],[.069,0,1.982,.208,.228],[.103,0,2.072,.194,.231],[.137,0,2.164,.118,.193]],steel,3,16);
 shell([[-.026,0,1.763,.165,.215],[-.007,0,1.831,.161,.208]],rein,4,14);
 for(let j=0;j<12;j++){
   let a=j*tau/12;
   ball([-.016+.163*cos(a),.213*sin(a),1.799],[.022,.023,.022],gilt,2,7,4)
 }
 // A sleeveless coat of arms covers the cuirass.
 const chest=(v,s)=>[[.162,.127*s,1.836],[.255,.125*s,1.94],[.299,.121*s,2.036],[.238,.164*s,2.146],[.136,.164*s,2.185],[-.04,.157*s,2.152],[-.111,.146*s,1.98],[-.162,.112*s,1.84]][v];
 for(let i=0;i<7;i++){
   quad(chest(i,-1),chest(i+1,-1),chest(i+1,1),chest(i,1),silk,5);
   for(let s of [-1,1])line([chest(i,s),chest(i+1,s)],.007,gilt,2,5)
 }
 lily([.313,0,2.029],[0,-1,0],[.407,0,1],.101);
 for(let s of [-1,1]){
   let shoulder=[.098,.224*s,2.084],elbow=s>0?[.106,.321,1.809]:[-.015,-.331,1.823],hand=s>0?[.429,.173,1.945]:[.307,-.353,1.966];
   plate(shoulder,elbow,.087,.062,iron);
   ball(shoulder,[.138,.102,.114],steel,3,12,6);
   for(let j=0;j<3;j++){
     let a=point(shoulder,elbow,.054+j*.128),q=point(shoulder,elbow,.188+j*.129);
     shell([[a[0],a[1],a[2],.137-j*.011,.123-j*.009],[q[0],q[1],q[2],.139-j*.011,.119-j*.009],[q[0],q[1],q[2]-.012,.134-j*.011,.116-j*.009,j===2?gilt:light]],steel,3,10)
   }
   ball(elbow,[.091,.078,.082],steel,3,9,5);
   plate(elbow,hand,.078,.047);
   tube(point(elbow,hand,.714),point(elbow,hand,.9),.079,.053,steel,3,9,false);
   ball(hand,[.077,.069,.071],iron,3,10,5);
   for(let j=0;j<4;j++)ball([hand[0]+.042-j*.024,hand[1]+s*.045,hand[2]+.007],[.018,.034,.049],steel,3,7,4)
 }
 shell([[.142,0,2.103,.174,.197],[.163,0,2.24,.125,.144],[.171,0,2.305,.1,.105]],dark,3,14);
 for(let j=0;j<6;j++){
   let z=2.128+.016*j;
   shell([[.146,0,z,.168-.006*j,.192-.006*j],[.148,0,z+.005,.167-.006*j,.191-.006*j]],iron,3,14)
 }
 motion(36);
 shell([[.176,0,2.192,.122,.126],[.183,0,2.302,.151,.152],[.171,0,2.412,.147,.139],[.14,0,2.477,.112,.112],[.11,0,2.545,.048,.049],[.103,0,2.566,0,0]],steel,3,14);
 // Hounskull visor, horizontal sights and rows of breaths.
 for(let s of [-1,1]){
   const cheek=[[.159,.143*s,2.244],[.182,.153*s,2.345],[.196,.145*s,2.381],[.182,.14*s,2.41]];
   const ridge=[[.32,0,2.189],[.457,0,2.316],[.375,0,2.37],[.339,0,2.409]];
   const brow=[[.286,s*.112,2.206],[.346,s*.103,2.335],[.321,s*.103,2.373],[.271,s*.102,2.406]];
   for(let j=0;j<3;j++){
     quad(cheek[j],cheek[j+1],brow[j+1],brow[j],j===0?iron:steel,3);
     quad(brow[j],brow[j+1],ridge[j+1],ridge[j],j===1?jet:steel,3);
   }
   line([cheek[2],brow[2],ridge[2]],.01,light,3,6);
   line([cheek[0],brow[0],ridge[0]],.009,gilt,2,6);
   ball([.178,.153*s,2.351],[.033,.013,.034],gilt,2,9,4);
   for(let j=1;j<=3;j++)for(let q=1;q<=3;q++){
     const P=point(point(brow[0],brow[1],j*.23+.128),point(ridge[0],ridge[1],j*.23+.128),q*.226);
     P[0]+=.004;
     ball(P,[.006,.007,.009],jet,0,5,3)
   }
 }
 motion(24);
 const shaft=x=>[x,-.353,1.966+.048*(x-.307)];
 tube(shaft(-.716),shaft(.186),.038,.047,'#704626',1,10);
 tube(shaft(.157),shaft(.457),.026,.027,rein,4,10);
 tube(shaft(.443),shaft(3.285),.049,.021,'#ad8251',1,10);
 tube(shaft(.408),shaft(.576),.072,.112,iron,3,12);
 tube(shaft(.557),shaft(.579),.113,.115,gilt,2,12);
 for(let i=0;i<6;i++)tube(shaft(2.723+i*.082),shaft(2.759+i*.082),.029,.028,i%2?gilt:silk,5,9);
 tube(shaft(3.182),shaft(3.302),.031,.039,iron,3,9);
 tube(shaft(3.284),shaft(3.549),.049,0,light,3,5);
 const pennon=(u,v)=>[2.813+.373*v-1.163*u,-.353-.087*u+.033*sin(6*u)*u,2.085+.018*v-u*(.497+.166*v)+.087*u*u];
 for(let i=0;i<8;i++)for(let j=0;j<9;j++){
   const a=j/9,b=(j+1)/9;
   sew(pennon(i/8,a),pennon(i/8,b),pennon((i+1)/8,b),pennon((i+1)/8,a),j===0||j===8?gilt:silk,j===0||j===8?10:5,25+i,26+i)
 }
 motion(0)
}
