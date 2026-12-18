// Carved Norman ports. Dimensions below are millimetres on the relief.
// A common datum ties the curtain, gate and roofline together despite uneven bluffs.
function towns(G) {
  const {sin,cos,PI,hypot,atan2}=Math, {mix}=G;
  let seed=1415;
  const dice=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const lime='#c7ad83', edge='#ebd4ab', shade='#79634e', slit='#271912',
    slate='#51474a', oak='#613921', bronze='#cd954a', lead='#354151';
  let X,Y,Z;
  function location(x,y) {
    X=x; Y=y; Z=G.ground(x,y)+.004;
  }
  // Pitched houses, walls and ornament share a local forward direction of -Y.
  function frame(x=0,y=0,z=0,yaw=0,s=1) {
    const c=cos(yaw)*s*.001, d=sin(yaw)*s*.001;
    const p=(u,v,w)=>[X+x*.001+c*u-d*v,Y+y*.001+c*v+d*u,Z+(z+s*w)*.001];
    const box=(u,v,w,a,b,h,col,m=6,ang=0)=>G.box(p(u,v,w),[a,b,h].map(t=>t*s*.001),col,m,yaw+ang);
    const rod=(a,b,r,R,col,m=1,n=6)=>G.tube(p(...a),p(...b),r*s*.001,R*s*.001,col,m,n);
    const tri=(a,b,c,col,m=6)=>G.tri(p(...a),p(...b),p(...c),col,m);
    const quad=(a,b,c,d,col,m=6)=>G.quad(p(...a),p(...b),p(...c),p(...d),col,m);
    const face=(u,v,w,a,h,col,m=6)=>quad([u-a/2,v,w],[u+a/2,v,w],[u+a/2,v,w+h],[u-a/2,v,w+h],col,m);
    return {p,box,rod,tri,quad,face};
  }
  function banner(x,y,z,english) {
    const {rod,p,quad,tri}=frame(x,y,z,.06,english?1:.82);
    rod([0,0,-5],[0,0,79],1.55,.95,oak);
    rod([0,0,77],[0,0,80],2.6,2.5,bronze,2);
    rod([0,0,80],[0,0,87],2.4,.08,'#ffdf89',2);
    G.motion(1,p(0,0,74),1);
    const wave=(u,v,o=0)=>[u+.055*v*sin(u*.12),4.5*sin(.145*u)+.12*u-.07*v+o,
      74-v-.20*u+1.75*sin(u*.17+v*.095)];
    const us=[0,6,11,15,20,26,32,38,44,50,56,62], vs=[0,3,11,17,24,27];
    for(let i=1;i<us.length;i++) for(let j=1;j<vs.length;j++) {
      const l=us[i-1],r=us[i],t=vs[j-1],b=vs[j];
      const dye=english?(l===15||t===11?'#aa2016':'#f8ebcd'):'#244577';
      quad(wave(l,t),wave(l,b),wave(r,b),wave(r,t),mix(dye,.94+.06*dice()),5);
    }
    if (!english) for(const [u,v] of [[11,9],[27,18],[44,9]]) {
      const lily=(a,b)=>wave(u+a,v+b,-.73);
      for (const side of [-1,1]) {
        tri(lily(0,-7),lily(side*2,-2),lily(0,5),'#fdd269',10);
        tri(lily(side*5,-3),lily(side*6,1),lily(0,1),'#fdd269',10);
        tri(lily(side*4,5),lily(0,0),lily(0,3),'#fdd269',10);
      }
    }
    G.motion(0);
  }
  function turret(x,y,r,h,roof=false) {
    const {box,rod,quad}=frame(x,y), n=r>17?16:12, step=2*PI/n;
    const stone=mix(lime,.90+.2*dice());
    const pt=(a,R,z)=>[sin(a)*R,-cos(a)*R,z];
    // Splayed foundation, water table, arrow slits, projecting corbel course.
    const bands=[[-32,r+5],[4,r+4],[18,r],[21,r+1],[23,r],[h-10,r],[h-6,r+3],[h,r+3]];
    const dyes=[shade,'#aa8d6b',edge,shade,stone,'#967956',edge];
    for(let i=0;i<n;i++) {
      let a=step*i,b=a+step*.5,l=a-step*.5;
      for(let j=1;j<bands.length;j++) {
        const [k,R]=bands[j-1],[z,S]=bands[j];
        quad(pt(l,R,k),pt(b,R,k),pt(b,S,z),pt(l,S,z),mix(dyes[j-1],.91+.15*dice()));
      }
      // Broken courses of warmer and cooler stone run around the batter.
      const block=(u,v,t)=>[sin(a)*v+cos(a)*u,-cos(a)*v+sin(a)*u,t];
      for(let j=0;j<6;j++) {
        const t=25+(h-42)*(((i*19+j*7)%41)/41), f=r*cos(step*.5)+.1;
        const u=r*step*((i+j)%2?.125:-.125), w=r*step*.29;
        quad(block(u-w,f,t),block(u+w,f,t),block(u+w,f,t+3),block(u-w,f,t+3),
          mix(stone,.74+((i+j*3)%5)*.1));
      }
      if(!(i%2)) {
        const [u,v]=pt(a,r+1.1,0),[tx,ty]=pt(a,r-.22,0);
        const len=1.14*r*step;
        box(u,v,h-8,len*.5,4,7,stone,6,a);
        if (!roof) {
          box(u,v,h+4.2,len,6,8.4,mix(lime,1.05+.13*dice()),6,a);
          box(u,v,h+8.4,len+.9,6.6,1.4,edge,6,a);
        }
        for(const z of (h>83?[h-27,h-53]:[h-28])) {
          const [sx,sy]=pt(a,r*cos(step*.5)+.15,0);
          const pane=(x,z)=>[sx+x*cos(a),sy+x*sin(a),z];
          quad(pane(-1.55,z-5),pane(1.55,z-5),pane(1.55,z+6),pane(-1.55,z+6),slit);
          box(tx,ty,z-5.15,4.7,1.5,1.25,edge,6,a);
        }
      }
    }
    rod([0,0,h-1],[0,0,h+.16],r+2.6,r+2.6,shade,6,n);
    if(roof) {
      rod([0,0,h],[0,0,h+4],r+5,r+3,slit,1,n);
      rod([0,0,h+4],[0,0,h+10],r+4,r-.8,slate,7,n);
      rod([0,0,h+10],[0,0,h+r*3],r-.8,.6,lead,7,n);
      rod([0,0,h+r*3],[0,0,h+r*3+7],1.7,.05,bronze,2);
    }
  }
  function curtain(a,b,h) {
    const dx=b[0]-a[0],dy=b[1]-a[1], L=hypot(dx,dy), yaw=atan2(dy,dx);
    const {box,quad,face}=frame((a[0]+b[0])/2,(a[1]+b[1])/2,0,yaw);
    box(0,0,(h-30)/2,L,14,h+30,mix(lime,.83+.14*dice()));
    box(0,-6,h-3,L,5,5,edge);
    box(0,-6,h-6.4,L,4.2,1.9,shade);
    box(0,0,-7,L,20,37,'#98805f');
    box(0,-8,12,L,5,2.5,lime);
    const count=Math.max(1,Math.round(L/13));
    for(let i=0;i<count;i++) {
      const u=L*((i+.5)/count-.5);
      box(u,-5,h+3.5,L*.56/count,7,7,mix(lime,1+.17*dice()));
      if(i%3===1) {
        face(u,-7.18,h-24,2.7,9.5,slit);
        face(u,-7.21,h-24,4.2,1.35,edge);
      }
      // Loose, individual ashlar faces break up the longer runs.
      for(let j=0;j<4;j++) face(u+5*dice(),-7.08,16+(h-29)*dice(),5+dice()*6,2.7,
        mix(lime,.69+.42*dice()));
    }
  }
  // The gate is open masonry around a recessed oak portcullis.
  function gate(x,y,angle) {
    const {box,quad,face}=frame(x,y,0,angle);
    for(let s of [-1,1]) {
      box(19*s,0,20,12,26,84,lime);
      box(21*s,-12,34,5,8,71,'#b69a73');
      box(21*s,-12,10,8,10,20,shade);
      box(21*s,-12,50,7,10,2.4,edge);
      face(s*7,-13.2,48,3.2,10,slit);
      box(14.9*s,-13.8,10,4,3.5,23,edge);
    }
    box(0,0,54,50,26,38,lime);
    box(0,0,70,55,30,6,edge);
    for(let i=-2;i<=2;i++)box(i*10.8,-11,77,6.8,8,8,edge);
    for(let s of [-1,1])for(let t of [-1,1])box(22*s,4+t*7,77,8,7,8,edge);
    const P=(i,r,d=-13.6)=>[cos(i*PI/12)*r,d,22+sin(i*PI/12)*r];
    for(let i=0;i<12;i++) {
      const c=P(i,13),d=P(i+1,13);
      quad(c,d,[d[0],-13,37],[c[0],-13,37],lime);
      quad(c,d,P(i+1,13,13),P(i,13,13),shade);
      quad(P(i,13,-14),P(i+1,13,-14),P(i+1,17,-14),P(i,17,-14),mix(edge,i%2?.86:1));
    }
    box(0,-4,17,26,3,36,slit,1);
    for(let i=-2;i<=2;i++)box(i*5,-6,17,1.6,2,34,'#59321c',1);
    for(let i=0;i<4;i++)box(0,-7,6+i*7,26,2,1.3,'#493929',3);
    box(0,-14,64,54,3,2.3,shade);
    box(0,-14.4,39,5,4,6,edge);
    // Short timber apron leading to the road.
    for(let j=0;j<5;j++)box(0,-10-4*j,1-.22*j,25,3.93,2,mix('#a77141',.8+.35*dice()),1);
  }
  // Narrow timber parcels. The roof runs along local Y.
  function house(x,y,w,d,h,a,rich=false,tile=null) {
    const {box,tri,quad,face,rod}=frame(x,y,0,a), b=w/2,f=-d/2;
    const roof=tile||['#94482b','#ac562f','#733422','#8e3a1c',slate,'#b45b32'][Math.floor(dice()*6)];
    const plaster=mix('#e7bd82',.81+.23*dice()), peak=h+w*(.64+dice()*.22);
    box(0,0,(h-22)/2,w,d,h+22,plaster);
    box(0,0,h-.6,w+3,d+3,3,oak,1);
    box(0,0,h*.58,w+1,d+1,2.6,oak,1);
    for(const s of [-1,1]) {
      tri([-b,f*s,h],[b,f*s,h],[0,f*s,peak],plaster);
      const e=(k,t)=>[s*(b+2)*k,(f-2)*t,peak+2-k*(peak+2-h)];
      for(let j=0;j<4;j++)quad(e(j/4,-1),e((j+1)/4,-1),e((j+1)/4,1),e(j/4,1),mix(roof,.88+.21*dice()),7);
      box(s*(b-.67),f,h/2,2.35,2.3,h,oak,1);
      face(s*w*.219,f-.2,h*.66,w*.19,h*.23,slit);
      face(s*w*.219,f-.37,h*.66,.91,h*.23,oak,1);
      face(s*w*.219,f-.38,h*.79,w*.19,1.05,oak,1);
      face(s*w*.274,f-.23,h*.26,w*.145,h*.16,'#47301f',1);
      // Rafter ends under the eave.
      for(let j=0;j<3;j++)box(s*(b+.7),d*(j*.42-.42),h-3,3,2,2.4,oak,1);
      face(s*w*.219,f-.3,h*.66,w*.26,1.35,edge);
      for(let j=0;j<2;j++){
        const v=d*(j*.48-.28), u=s*(b+.16);
        quad([u,v-2,h*.65],[u,v+2,h*.65],[u,v+2,h*.87],[u,v-2,h*.87],slit);
      }
      if(rich) {
        rod([s*b,f-1,h],[0,f-1,peak],1.8,1.5,oak,1,4);
        box(s*b*.47,f,h+(peak-h)*.228,1.8,1.8,(peak-h)*.47,oak,1);
        rod([s*b,f-1,h*.55],[s*3,f-1,h*.94],1,1,oak,1,4);
      }
    }
    box(0,0,peak+1.4,3,d+6,2.7,mix(roof,1.33),7);
    box(0,f,h+(peak-h)*.46,2.1,1.7,(peak-h)*.93,oak,1);
    face(0,f-.42,0,w*.24,h*.44,'#432c21',1);
    const c=b*.47;
    if(rich||dice()>.43) {
      box(c,d*.23,peak-2,5,6,19,shade);
      box(c,d*.23,peak+7,6.5,7.3,2,lime);
      box(c,d*.23,peak+8,4,4,.5,slit);
    }
  }
  // Parish tower above a lead-roofed nave. The village is a smaller setting of this carving.
  function church(x,y,yaw,scale) {
    const {box,rod,quad,tri,face}=frame(x,y,0,yaw,scale);
    box(0,8,22,36,76,68,lime);
    for(const s of [-1,1]) {
      quad([0,-32,86],[s*21,-32,55],[s*21,48,55],[0,48,86],lead,7);
      tri([0,8+s*38,86],[-18,8+s*38,55],[18,8+s*38,55],lime);
      box(s*20,9,16,12,74,45,mix(lime,.89));
      quad([s*18,-29,53],[s*28,-29,38],[s*28,47,38],[s*18,47,53],slate,7);
      for(let i=0;i<5;i++){
        const v=-28+15*i;
        box(s*26,v,19,5,3.5,42,edge);
        quad([s*26.2,v+4,29],[s*26.2,v+10,29],[s*26.2,v+10,13],[s*26.2,v+4,13],slit);
        tri([s*26.2,v+4,29],[s*26.2,v+10,29],[s*26.2,v+7,34],slit);
      }
    }
    box(0,8,85,3,83,3,edge);
    box(0,-28,49,35,32,120,lime);
    for(let z of [5,56,78,106]) box(0,-28,z,39,36,3,edge);
    for(let s of [-1,1]) {
      box(s*16,-44,52,5,6,109,edge);
      for(let j of [-1,1]) {
        const u=s*7,v=-28+j*7;
        face(u,-44.3,83,6,15,slit);
        tri([u-3,-44.3,98],[u,-44.3,103],[u+3,-44.3,98],slit);
        quad([18*s,v-3,83],[18*s,v+3,83],[18*s,v+3,98],[18*s,v-3,98],slit);
        rod([s*16,-28+15*j,106],[s*16,-28+15*j,128],4.5,.18,lead,7,5);
      }
    }
    face(0,-44.6,0,15,23,oak,1);
    tri([-7.5,-44.6,23],[7.5,-44.6,23],[0,-44.6,32],oak,1);
    rod([0,-44,43],[0,-46,43],10,9,edge,6,12);
    rod([0,-46,43],[0,-46.7,43],7,7,lead,7,12);
    for(let j=0;j<4;j++) {
      const a=PI*j/4;
      rod([-7*cos(a),-47,43-7*sin(a)],[7*cos(a),-47,43+7*sin(a)],.7,.7,edge,6,4);
    }
    rod([0,-28,108],[0,-28,117],21,16,slate,7,8);
    rod([0,-28,117],[0,-28,189],16,.9,lead,7,8);
    rod([0,-28,142],[0,-28,144],11.65,11.1,shade,2,8);
    rod([0,-28,188],[0,-28,193],2.3,2.3,bronze,2);
    rod([0,-28,193],[0,-28,204],1.4,.6,bronze,2);
    box(0,-28,199,8,1.7,1.8,'#e0b468',2);
  }
  function quay(x,y,yaw,length,wide,crane=false) {
    const {box,rod}=frame(x,y,0,yaw);
    const beam='#754829',deck='#b17c48',W=wide*.42;
    for(let s of [-1,1]){
      box(length*.5,s*W,-3,length,3,5,beam,1);
      const n=Math.ceil(length/24);
      for(let j=0;j<=n;j++) {
        const u=j*length/n;
        const base=Math.min(-18,-Z*1000-3);
        rod([u,s*W,base],[u,s*W,8],2.7,2.1,beam,1,6);
        rod([u,s*W,7],[u,s*W,9],2.5,2.3,deck,1,6);
        if(j<n) rod([u,s*W,-16],[u+length/n,s*W,-3],1.8,1.7,beam,1,5);
      }
    }
    const n=Math.ceil(length/6);
    for(let j=0;j<n;j++)box((j+.5)*length/n,0,0,length/n-.23,wide+dice()*2,2.6,mix(deck,.8+.3*dice()),1);
    for(let j=0;j<3;j++) {
      const u=length*.6+9*j,v=-W*.58;
      rod([u,v,1],[u,v,10],4,3.8,beam,1);
      for(let z of [3,8])rod([u,v,z],[u,v,z+1],4.25,4.25,slit,3);
    }
    if(crane) {
      const u=length-10;
      rod([u,0,0],[u,0,45],3.5,2.8,beam,1,5);
      rod([u-3,0,24],[u+23,0,40],2.5,2.5,beam,1,5);
      rod([u,0,10],[u+20,0,37],1.4,1.4,deck,1,5);
      rod([u,0,44],[u+23,0,40],.65,.65,slit,1,4);
      rod([u+23,0,40],[u+23,0,15],.58,.58,slit,1,4);
      box(u+23,0,11,8,7,8,beam,1,.31);
    }
  }
  // Inset courtyard paving supports the carved buildings at the cliff edge.
  function pave(ring) {
    const {quad,tri}=frame();
    for(let i=0;i<ring.length;i++) {
      const a=ring[i],b=ring[(i+1)%ring.length];
      tri([0,0,0],[...a,0],[...b,0],mix('#a27a52',.91+.1*dice()),9);
      quad([...a,0],[...a,-40],[...b,-40],[...b,0],shade);
    }
  }
  function walls(ring,h) {
    for(let i=1;i<ring.length;i++) curtain(ring[i-1],ring[i],h);
  }
  // Calais: a broad tidal harbour, two wooden landings, a square market
  // and paired high-gabled guildhalls behind the south gate.
  location(.158,.618);
  const C=[[-133,-65],[-64,-93],[-7,-96],[43,-96],[125,-71],[145,12],
           [108,82],[6,94],[-94,81],[-139,46]];
  pave(C);
  walls(C.slice(0,3),54);
  walls(C.slice(3),55);
  gate(18,-96,0);
  // A gap in the western wall opens directly onto the wharf.
  curtain(C[9],[-136,18],49);
  curtain([-134,-21],C[0],49);
  for(const [i,r,h] of [[0,20,88],[1,16,75],[4,19,94],[5,17,79],[6,17,82],[7,15,84],[8,16,75],[9,21,113]]) {
    turret(...C[i],r,h,i===6);
  }
  banner(...C[9],113,true);
  for(const parcel of [
    [-85,38,37,45,70,-.05,true],[-41,37,37,47,65,.07,true],
    [9,38,35,45,51,-.165,true,lead],[52,42,39,42,58,.04,true],
    [97,21,33,42,48,-.24],[90,-24,33,38,45,.36],
    [-91,-29,34,39,38,-.35],[-49,-31,32,39,43,.14],
    [-14,-29,27,42,36,.03],[54,-31,27,35,37,.22]
  ])house(...parcel);
  const quayWest=(G.shore(Y)-X)*1000;
  quay(-126,-1,PI,Math.max(86,-quayWest-126+87),29,true);
  quay(-144,33,PI-.12,Math.max(62,-quayWest-144+56),21);
  // Harfleur: tapered sea walls, taller inland church and an eastern gate.
  location(-.372,-.768);
  const H=[[120,0],[103,57],[42,83],[-63,76],[-106,37],[-116,-33],
           [-58,-82],[34,-88],[120,-50]];
  pave(H);
  walls(H,58);
  gate(120,-25,PI/2);
  for(const [i,r,h] of [[1,18,83],[2,16,81],[3,17,108],[4,16,72],[5,19,91],[6,19,97],[7,17,83],[8,15,81]]) {
    turret(...H[i],r,h,i===1||i===4);
  }
  banner(...H[3],108,false);
  church(11,22,.19,1);
  for(const parcel of [
    [-51,29,33,42,54,-.2,true],[-77,-6,26,28,47,-.54],
    [-39,-14,31,32,48,.23,true],[-21,-49,30,26,44,.12],
    [14,-48,29,25,44,-.14], [50,-40,28,32,46,.22],
    [59,38,28,36,51,.04,true],[88,17,23,30,41,-.25]
  ])house(...parcel);
  quay(-81,-63,-2.43,120,24);
  // Isolated small parish on the ridge, with a cottage on each flank.
  location(.57,.44);
  church(-2,8,-.28,.88);
  house(-42,-11,24,33,24,-.31);
  house(36,-21,22,25,24,.18);
  house(43,16,19,27,20,.35);
}

