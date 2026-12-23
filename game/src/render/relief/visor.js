// Articulated field bascinets. +X forward. Each visor half is a loft of the
// centre ridge, an intermediate crease and the cheek return at the pivot.
export function visor(G,variant=0){
 const {mix,quad,tri,tube,ball,motion}=G;
 const {cos,sin,PI}=Math, officer=variant===3,black=variant===2,round=variant===1;
 const plate=['#827d73','#757977','#343938','#84837d'][variant],
       bright=black?'#80827d':'#b2aca0', iron='#434444', mail='#393934',brass='#b78b44',
       edge=officer?'#d3ae65':bright, ink='#0a0908',hide='#39241a',edgeM=officer?2:3;
 const blend=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
 const lerp=(a,b,t)=>a+(b-a)*t;
 function hoop(rows,n,dyed,m){
  let prior;
  for(const [z,x,rx,ry,c=dyed,k=m] of rows){
   const line=[];
   for(let i=0;i<=n;i++){
    let a=2*PI*i/n,q=[x+rx*cos(a),ry*sin(a),z];
    if(i&&prior)quad(prior[i-1],prior[i],q,line[i-1],c,k);
    line.push(q)
   }
   prior=line
  }
 }
 motion(2);
 // Flared lower mail sits over the gorget, with the black arming cap
 // directly behind the oculars. The peak is swept back from the brow.
 hoop([[1.477,.008,.124,.137],[1.507,.008,.121,.126],[1.525,.012,.117,.112],
       [1.587,.012,.122,.11],[1.685,.014,.118,.108,ink,0],
       [1.721,.009,.125,.112,ink,0]],14,mail,0);
 hoop([[1.525,.001,.127,.114],[1.534,.001,.131,.118,iron,3],
       [1.543,.001,.132,.122,edge,edgeM],[1.606,.003,.135,.122],[1.711,.002,.137,.120],
       [1.743,.001,.129,.114],[1.776,-.005,.103,.093],[1.803,-.018,.07,.062],
       [round?1.811:1.823,-.032,.036,.031],[round?1.817:1.839,-.041,0,0]],16,plate,3);
 // Raise a small central comb from brow to crown.
 const crown=[[.139,1.71],[.130,1.743],[.098,1.776],[.052,1.803],[.004,round?1.811:1.823],[-.041,round?1.817:1.839]];
 for(let side of [-1,1]){
  for(let j=1;j<crown.length;j++){
   const ridge=([x,z])=>[x+.004,0,z+.003],flank=([x,z])=>[x-.003,.012*side,z-.001];
   quad(ridge(crown[j-1]),ridge(crown[j]),flank(crown[j]),flank(crown[j-1]),officer?brass:mix(plate,1.22),edgeM)
  }
  // A low pointed snout, shorter and fuller on the second file.
  // [centre Z, centre X, half width, return X, rise at hinge].
  const rows=[
    [1.531,.145,.086,.024,.006],[1.538,.157,.092,.023,.007],
    [1.568,.186,.109,.017,.011],[1.614,round?.188:black?.215:.254,.121,.012,.012],
    [1.666,.179,.128,.004,.002],[1.674,.181,.129,.002,.001],
    [1.694,.18,.129,.002,.0],[1.701,.184,.128,.002,.0],
    [1.726,.146,.12,.007,-.016],[1.733,.135,.109,.011,-.016]
  ];
  const profile=rows.map(([z,x,w,b,rise],j)=>Array.from({length:8},(_,k)=>{
   let f=k/7,a=PI*.5*f,ss=sin(a);
   const facet=j===3&&!round?.78:j<4?.40:.24;
   return [lerp(b,x,lerp(cos(a),1-ss,facet)),side*w*ss,z+rise*ss+(j>=4&&j<=7?.004*sin(PI*f):0)]
  }));
  for(let j=1;j<profile.length;j++){
   const A=profile[j-1],B=profile[j];
   for(let k=0;k<7;k++){
    let slot=j===6&&k<5,lip=[1,5,7,9].includes(j);
    let col=slot?ink:lip?edge:k===0&&j<6?mix(plate,1.24):plate;
    quad(A[k],A[k+1],B[k+1],B[k],col,slot?0:lip?edgeM:3)
   }
  }
  quad([.183,0,1.671],[.178,side*.006,1.672],[.177,side*.006,1.699],[.185,0,1.70],edge,edgeM);
  // Tangent-plane dark breath holes on individual triangular facets.
  function punch(row,k,u,v,r){
   const A=profile[row],B=profile[row+1],x=A[k],y=A[k+1],z=B[k+1],w=B[k];
   const surface=(u,v)=>x.map((a,i)=>a+(z[i]-a)*Math.min(u,v)+(y[i]-a)*Math.max(u-v,0)+(w[i]-a)*Math.max(v-u,0));
   const rim=[];
   for(let i=0;i<6;i++){
    const a=2*PI*i/6,p=surface(u+r*cos(a),v+.09*sin(a));
    rim.push([p[0]+.0019,p[1]+.0013*side,p[2]+(row===3?.0016:-.0003)]);
   }
   quad(rim[0],rim[1],rim[2],rim[3],ink,0);quad(rim[3],rim[4],rim[5],rim[0],ink,0)
  }
  for(let k=0;k<4;k++){
   for(let v of [.225,.50,.775]) punch(3,k,v===.5?.67:.37,v,.143);
   for(let v of [.38,.73])punch(2,k,v>.5?.38:.66,v,.141)
  }
  let pivot=[.008,.126*side,1.682];
  tube([.011,.120*side,1.678],[.013,.134*side,1.681],.024,.019,iron,3,9);
  tube(pivot,[.009,.139*side,1.682],.014,.011,brass,2,8);
  ball([.009,.140*side,1.682],[.006,.004,.006],bright,3,5,3);
  for(let k=0;k<4;k++){
   const a=1.69+k*.39;
   ball([.001+.133*cos(a),side*.122*sin(a),1.556],[.005,.005,.005],officer?brass:iron,edgeM,4,2)
  }
  if(officer){
   for(let k=0;k<5;k++){
    const a=.28+.6*k;
    ball([.002+.135*cos(a),side*.119*sin(a),1.721],[.004,.004,.004],brass,2,4,2)
   }
  }
 }
 motion(16);
 const P=(z,x=0,y=0)=>[.32+x,-.34+y,z];
 const shaft=(a,b,r,R,c,m,k=8,cap=false)=>tube(P(a),P(b),r,R,c,m,k,cap);
 if(officer){
   shaft(.52,3.38,.021,.016,'#5e3921',1,9,true);
   shaft(.514,.608,.019,.023,iron,3,8,true);
   for(let z of [2.19,3.243,3.29])shaft(z,z+.023,.023,.022,brass,2,8,true);
   ball(P(3.325),[.036,.036,.039],edge,2,8,4);
   shaft(3.34,3.401,.014,.039,brass,2,6);shaft(3.401,3.514,.039,0,edge,2,6)
 }else{
   shaft(1.127,1.387,.016,.014,hide,4,7,true);
   for(let z of [1.124,1.169,1.346])shaft(z,z+.012,.019,.018,brass,2,7);
   if(variant===0){
    tube(P(1.106,0,-.014),P(1.106,0,.014),.032,.032,iron,3,10);
    for(let s of [-1,1]){
     ball(P(1.106,0,s*.015),[.018,.005,.018],brass,2,6,3);
     tube(P(1.373),P(1.349,s*.121),.016,.008,bright,3,6,true);
     ball(P(1.349,s*.121),[.011,.012,.012],brass,2,5,3);
     const blade=[[1.376,.033,.009],[1.465,.031,.008],[2.04,.014,.005],[2.23,0,0]];
     for(let j=1;j<blade.length;j++){
      let [a,r,w]=blade[j-1],[b,R,W]=blade[j];
      for(let f of [-1,1])quad(P(a,0,s*w),P(a,f*r),P(b,f*R),P(b,0,s*W),f<0?plate:bright,3)
     }
    }
   }else if(round){
    shaft(1.35,1.935,.015,.018,'#573b29',1);
    shaft(1.783,1.958,.019,.023,iron,3,8,true);
    for(let z of [1.771,1.873,1.931])shaft(z,z+.009,.022,.023,brass,2);
    tube(P(1.908),P(1.908,.087),.021,.015,iron,3,6);
    tube(P(1.908,.073),P(1.908,.114),.018,.03,bright,3,5,true);
    tube(P(1.912),P(1.946,-.084),.022,.012,plate,3,6);
    tube(P(1.946,-.084),P(1.929,-.153),.012,0,bright,3,6);
    shaft(1.953,2.017,.016,0,bright,3)
   }else{
    shaft(1.35,1.92,.014,.019,iron,3);
    for(let z of [1.708,1.746,1.923])shaft(z,z+.014,.025,.021,brass,2,7);
    shaft(1.934,1.98,.019,0,bright,3);
    for(let k=0;k<6;k++){
     let a=k*PI/3;
     const tip=(h,r,w)=>P(h,r*cos(a)-w*sin(a),r*sin(a)+w*cos(a));
     for(let s of [-1,1]){
      const p=tip(1.754,.015,.007*s),q=tip(1.918,.015,.007*s),r=tip(1.881,.076,0);
      tri(p,q,r,plate,3);tri(p,r,tip(1.811,.055,0),bright,3)
     }
    }
   }
 }
 motion(0)
}
