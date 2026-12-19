// The fringe of the wood. The seed is local so changes to the battle cannot
// move the village or alter any of the crown silhouettes.
function copse(G) {
 const {ground,box,tri,quad,tube,motion,mix}=G;
 const {cos,sin,PI,hypot,abs,floor,max}=Math, tau=2*PI;
 let seed=253261;
 // Crown tracery is independently seeded so changing detail cannot shuffle the trees.
 let branchSeed=349181;
 function twig(){branchSeed=Math.imul(branchSeed,1664525)+1013904223>>>0;return branchSeed/4294967296}
 function u(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const between=(a,b)=>a+(b-a)*u(),pick=list=>list[floor(u()*list.length)];
 const off=([x,y,z],dx,dy,dz)=>[x+dx,y+dy,z+dz];
 const add=([x,y,z],[a,b,c],s=1)=>[x+a*s,y+b*s,z+c*s];
 const dir=(a,b)=>[cos(a)*cos(b),sin(a)*cos(b),sin(b)];
 const unit=v=>v.map(e=>e/(hypot(...v)||1));
 const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
 const muddy=['#443d34','#3b3831','#3b342a','#443e38','#51463b'];
 const leaves=['#916138','#755332','#7a5132','#624629','#7c6335','#a87738','#69462d'];
 const bramble=['#514c34','#765337','#624736','#4b4334','#626042'];
 const reed='#443829';
 // A handful of curled leaves, clustered at nodes. The final blades drift
 // towards the east under the same wind as the pennons.
 function tuft(p,dx,scale,col,count) {
  for(let i=0;i<count;i++) {
   const a=dx+between(-1.23,1.23),s=scale*between(.55,1.3);
   const A=add(p,dir(a,between(-1,.67)),u()*scale*1.4);
   const B=add(A,dir(a,between(-1.38,.3)),s);
   const C=add(A,dir(a+1.12,between(-1,.7)),.5*s);
   tri(A,B,C,mix(col,between(.73,1.3)),13);
  }
 }
 // Irregular rings around a bent centre line. Tapered pinches at old
 // branch unions and longitudinal variations keep the bark from looking
 // like a stack of cylinders.
 function stem(points,radii,k,col) {
  let prev,axis,tones=Array.from({length:k},()=>between(.72,1.24));
  for(let i=0;i<points.length;i++) {
   const o=points[i],w=unit(add(points[Math.min(i+1,points.length-1)],points[max(0,i-1)],-1));
   if(!axis)axis=abs(w[0])<.8?[1,0,0]:[0,1,0];
   const v=unit(cross(w,axis)),row=[];axis=cross(v,w);
   for(let j=0;j<k;j++) {
    const a=j*tau/k+.11*i,r=radii[i]*between(.85,1.16);
    row.push(add(add(o,axis,r*cos(a)),v,r*sin(a)));
   }
   if(prev)for(let j=0;j<k;j++) {
    const m=(j+1)%k;
    quad(prev[j],prev[m],row[m],row[j],mix(col,tones[j]*(.75+.25*i/(points.length-1))),1);
   }
   prev=row;
  }
 }
 function tree(x,y,tier) {
  const hero=tier===0,far=tier===2,arbor=pick(muddy),bronze=pick(leaves);
  const tall=between(.67,1.25)*(hero?1:far?1.12:.85), r=between(.31,.57)*tall*(hero?1:.67);
  const a=u()*tau,base=[x,y,ground(x,y)-.18],thick=between(2.9,5.7)*tall;
  const high=add(base,dir(a,between(1.3,1.58)),thick);
  const tilt=dir(a+between(-1.3,1.3),between(1.14,1.64));
  const top=add(high,tilt,2.45*tall);
  motion(0);
  if(hero) {
   // Buttress roots and moss on the weathered side.
   for(let i=0;i<6;i++) {
    const b=i*tau/6+u()*.45,P=add(base,dir(b,0),between(1.6,3.8)*r);
    P[2]=ground(P[0],P[1])-.06;
    tube(off(base,0,0,1.85*r),P,r*.54,.025,'#37372d',1,4,false);
   }
   const knee=off(base,0,0,r*1.88);
   const notch=off(add(knee,add(high,knee,-1),.5),r*between(-.63,.5),r*between(-.54,.57),0);
   stem([base,knee,notch,high,top],[1.64*r,r,r*.88,r*.97,.56*r],9,arbor);
  } else {
   tube(base,high,r*1.24,r*.84,arbor,1,5,false);
   tube(high,top,r*.86,r*.62,arbor,1,4,false);
  }
  // Diverging scaffold branches. A low side limb kinks out and up while
  // succeeding forks are progressively steeper towards the crown.
  const k=hero?8:far?4:6;
  const amount=u();
  for(let i=0;i<k;i++) {
   const b=i*2.4+a+u()*.48,theta=.13+1.2*i/k+between(-.28,.27);
   const root=i<k*.5?high:top;
   const A=add(root,dir(b,theta),tall*between(1.45,2.46));
   const B=add(A,dir(b+between(-.7,.63),theta+between(.05,.83)),tall*between(.93,2.13));
   const C=add(B,dir(b+between(-.6,.67),theta+between(-.3,.55)),tall*between(1,2.3));
   const R=r*between(.31,.5);
   if(hero)stem([root,A,B,C],[R,R*.67,R*.45,R*.19],5,arbor);
   else {
    tube(root,A,R,R*.63,arbor,1,4,false);
    tube(A,B,R*.63,R*.42,arbor,1,3,false);
    tube(B,C,R*.42,R*.18,arbor,1,3,false);
   }
   motion(1,root);
   for(let j=0;j<(hero?6:far?2:4);j++) {
    const D=j===0?A:j<=2?B:C;
    const l=b+((i+j)%2?1:-1)*between(.11,1.74);
    const nearTop=theta>.67||j>1;
    const q=nearTop?between(-.09,1.45):between(-.8,.86);
    const E=add(D,dir(l,q),tall*between(.71,1.64));
    const F=add(E,dir(l+between(-.69,.69),q+between(-.24,.81)),tall*between(.52,1.65));
    if(far) {
     tube(D,F,.064,.0,arbor,1,3,false);
    } else {
     tube(D,E,.048*tall,.026*tall,arbor,1,3,false);
     tube(E,F,.028*tall,0,arbor,1,3,false);
     for(let m=0;m<(hero?3:1);m++) {
      const angle=l+(m%2?1:-1)*between(.4,1.37);
      const U=add(E,add(F,E,-1),m*.33);
      const V=add(U,dir(angle,q+between(-.4,.91)),tall*between(.45,1.32));
      tube(U,V,.019*tall,0,arbor,1,3,false);
      if(hero) {
       const W=add(U,add(V,U,-1),.63);
       const q1=add(W,dir(angle+.72,q+.3),tall*between(.18,.48));
       tri(W,off(W,.013,.017,0),q1,arbor,1);
      }
     }
    }
    // Fan tiny strokes through the sky gaps. Two planes per fork keep
    // the branchlets feathered in silhouette even when seen end-on.
    if(!far) {
     const sprays=hero?3:1;
     for(let f=0;f<sprays;f++) {
      let source=add(E,add(F,E,-1),.41+.25*f);
      const ang=l+(f===1?1:-1)*(.28+twig()*.86),rise=twig()*1.54-.3;
      const end=add(source,dir(ang,rise),(.75+twig()*.82)*tall);
      const joint=add(source,add(end,source,-1),.55);
      joint[2]-=.18*twig();
      tri(off(source,0,.029,.012),off(source,0,-.029,-.012),joint,arbor,1);
      tri(off(source,.029,0,.012),off(source,-.029,0,-.012),joint,arbor,1);
      tri(off(joint,0,-.016,-.008),off(joint,0,.016,.008),end,arbor,1);
      tri(off(joint,-.017,0,-.012),off(joint,.017,0,.012),add(joint,dir(ang-.82,rise+.55),.61*tall),arbor,1);
      if(twig()<amount*.6) {
       motion(2,joint);
       for(let g=0;g<(hero?5:3);g++) {
        const start=add(joint,dir(ang-.93+twig()*2,twig()-.44),twig()*.53);
        const edge=add(start,dir(ang+twig(),-.9+twig()*1.24),.14+twig()*.26);
        tri(start,edge,off(start,-.09+twig()*.18,.13,twig()*.18),bronze,13);
       }
       motion(1,root);
      }
     }
    }
    if(u()<amount*.69) {
     motion(2,E);
     tuft(E,l,far?.63:hero?.25:.35,bronze,hero?10:far?4:6);
     if(hero)tuft(add(E,add(F,E,-1),.55),l+.8,.18,bronze,7);
     motion(1,root);
    }
   }
   motion(0);
  }
 }
 function hedge(x,y,scale) {
  const low=[x,y,ground(x,y)-.12],colour=pick(bramble);
  motion(1,low);
  for(let i=0;i<6;i++) {
   const phi=i*2.4,hi=add(low,dir(phi,between(.48,1.53)),scale*between(.5,1.64));
   tube(low,hi,.034,0,reed,1,3,false);
   const crotch=add(low,add(hi,low,-1),.56),end=add(crotch,dir(phi+1,.62),scale*.51);
   tube(crotch,end,.022,0,reed,1,3,false);
   motion(2,low);tuft(hi,phi,.31*scale,colour,6);tuft(end,phi+1,.28*scale,colour,4);
   motion(1,low);
  }
  motion(0);
 }
 // Short stretches of failing field boundary, clipped to the relief.
 function paling(x,y,angle,n) {
  let last;
  for(let i=0;i<=n;i++) {
   const X=x+i*cos(angle)*2.23,Y=y+i*sin(angle)*2.23+between(-.1,.1);
   const at=[X,Y,ground(X,Y)],head=off(at,between(-.13,.13),between(-.16,.16),between(1.05,1.42));
   const oak=pick(muddy);
   tube(off(at,0,0,-.1),head,.083,.067,oak,1,5);
   tube(head,off(head,-.045,.01,.12*u()),.066,0,'#98836b',1,4,false);
   if(last) {
    for(let z of [.39,.88]) {
     if(u()<.18)continue;
     const sag=u()<.112;
     const lo=off(last,-.08,0,z),hi=off(at,.08,0,sag?.05:z+between(-.11,.11));
     tube(lo,hi,.069,.056,pick(muddy),1,4);
    }
    if(i%4===1)tube(last,off(at,0,0,.84),.04,.055,oak,1,4,false);
   }
   last=at;
  }
 }
 function village() {
  const stone='#8f8775',dark='#241f1a',ash='#56402d',iron='#4d4c4e',chalk='#b8aa8e';
  const x=42,y=28,z=ground(x,y);
  function gable(cx,cy,w,d,h,ridge,church=false) {
   const g=ground(cx,cy),e=g+h,Z=e+ridge;
   const straw=church?iron:pick(['#76604a','#8b6c48','#75614a']);
   box([cx,cy,g+h/2-.6],[w,d,h+1.2],church?stone:chalk,6);
   const left=cx-w*.5,right=cx+w*.5;
   for(const s of [-1,1]) {
    const X=cx+s*w*.5,Y=cy+s*d*.5;
    tri([X,cy-d*.5,e],[X,cy+d*.5,e],[X,cy,Z],church?stone:chalk,6);
    quad([left-.3,Y+s*.29,e-.24],[right+.3,Y+s*.29,e-.24],[right+.3,cy,Z+.16],[left-.3,cy,Z+.16],straw,7);
    box([cx,Y+s*.21,e-.32],[w+.55,.17,.22],ash,1);
    if(church) {
     for(let i=0;i<4;i++) {
      const a=cx+w*(i-1.5)/4;
      box([a,Y,g+h*.62],[.6,.08,2.24],dark,6);
      tri([a-.3,Y+s*.05,g+h*.62+1.12],[a+.3,Y+s*.05,g+h*.62+1.12],[a,Y+s*.05,g+h*.62+1.82],dark,6);
      box([a-w*.125,Y,g+h*.45],[.38,1,h*.9],stone,6);
     }
    } else {
     for(let i=0;i<=4;i++)box([left+i*w/4,Y,g+h*.47],[.15,.15,h*1.1],ash,1);
     box([cx,Y,e-.17],[w,.21,.18],ash,1);
     tube([left,Y,g+.1],[left+.25*w,Y,e-.14],.1,.1,ash,1,4,false);
     box([cx+.13*w,Y,g+.9],[.89,.13,1.98],dark,1);
     box([cx-.12*w,Y,g+1.37],[.59,.13,.68],dark,1);
     tube([X,cy,e],[X,cy,Z],.11,.085,ash,1,4,false);
    }
   }
   tube([left-.33,cy,Z+.16],[right+.33,cy,Z+.16],.17,.16,straw,7,5);
   if(!church)box([cx+w*.23,cy+.49,Z-.56],[.64,.6,2.6],'#736557',6);
  }
  gable(49,28,11,6.5,5.7,3.7,true);
  box([x,y,z+5.3],[4.5,4.5,12.6],stone,6);
  for(const h of [6.7,8.25,11.23,11.6])box([x,y,z+h],[4.88,4.88,.22],h===11.6?iron:chalk,6);
  for(const sign of [-1,1])for(const axis of [0,1]) {
   const point=(a,b,c)=>axis?[x+a,y+b*sign,z+c]:[x+b*sign,y+a,z+c];
   for(let a of [-.7,.7]) {
    const p=point(a,2.26,9.55),tip=point(a,2.31,10.96);
    box(p,axis?[.94,.11,1.73]:[.11,.94,1.73],dark,6);
    tri(point(a-.47,2.31,10.41),point(a+.47,2.31,10.41),tip,dark,6);
    for(let b=9;b<10.5;b+=.32)box(point(a,2.34,b),axis?[.93,.08,.09]:[.08,.93,.09],ash,1);
   }
   for(const a of [-2,2])box(point(a,2.26,3.5),[.59,.59,8.8],stone,6);
  }
  box([x,y-2.27,z+1.24],[1.69,.24,2.75],dark,1);
  tri([x-.84,y-2.4,z+2.61],[x+.84,y-2.4,z+2.61],[x,y-2.4,z+3.64],dark,1);
  for(let sign of [-1,1]){
   box([x+sign*.99,y-2.37,z+1.25],[.24,.31,2.9],chalk,6);
   tube([x+sign*.99,y-2.37,z+2.65],[x,y-2.37,z+3.83],.16,.15,chalk,6,5,false);
   box([x+sign*.47,y-2.39,z+1.47],[.84,.072,.17],iron,3);
   box([x+sign*.37,y-2.33,z+5.43],[.41,.14,1.41],dark,6);
  }
  tube([x,y,z+11.68],[x,y,z+12.74],3.2,1.87,iron,7,8,false);
  tube([x,y,z+12.72],[x,y,z+19.12],1.88,.044,'#42434a',7,8,false);
  tube([x,y,z+19],[x,y,z+20.13],.067,.043,iron,3,5);
  tube([x-.4,y,z+19.77],[x+.4,y,z+19.77],.056,.056,iron,3,5);
  gable(31,28,7,4.9,2.75,2.46);
  gable(33,35,9,6,3.57,2.89);
  gable(56,22,7,5.2,3.25,2.58);
  for(let i=0;i<17;i++) {
   if(i===5||i===6)continue;
   const X=35+i*1.1,Y=22.75+.11*cos(i);
   box([X,Y,ground(X,Y)+.27],[1.16,.52,between(1.07,1.29)],mix(stone,between(.68,1)),6);
  }
 }
 village();
 for(const s of [-1,1]) {
  for(let tier=0;tier<3;tier++) {
   const step=[7.15,4.79,2.3][tier];
   for(let x=-35;x<96;x+=step) {
    const X=x+u()*step*.75;
    if(s>0&&X>26&&X<60&&tier!==2)continue;
    const Y=[between(19,23.5),between(24,30),between(33,42)][tier];
    tree(X,s*Y,tier);
   }
  }
  for(let i=0;i<60;i++){
   const x=between(-34,95),y=s*between(16.5,23.3);
   if(s>0&&x>30&&x<55)continue;
   hedge(x,y,between(.56,1.56));
  }
 }
 paling(-20,17.82,-.036,12);
 paling(24,18.45,.074,10);
 paling(50,18.94,-.054,9);
 paling(-14,-18,.082,11);
 paling(27,-16.4,-.041,11);
 paling(68,-18,.015,10);
 for(let s of [-1,1])for(let x=-30;x<92;x+=between(5,13)) {
  const span=between(2,5),y=s*between(15.5,19);
  for(let d=0;d<span;d+=between(.61,1.05)) {
   hedge(x+d,y+.32*sin(d*2),between(.55,1.21));
  }
 }
 motion(0);
}
