/* Yew | Agincourt in October. Static, seeded geometry in metres, Z up.
   The renderer owns illumination, mist, water reflections and wind.
   Positions are ordinary arrays. RGB values are packed sRGB. */
function makeLand(tri) {
  const {sin, cos, hypot, PI, imul, floor, min, max} = Math;
  const tau = 2 * PI;
  let seed = 14151025;
  function random() {
    seed = (imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const between = (a, b) => a + random() * (b - a);
  const choose = array => array[floor(random() * array.length)];
  const clamp = x => min(1,max(0,x));
  const add = (p,q) => [p[0]+q[0],p[1]+q[1],p[2]+q[2]];
  const mul = (p,s) => [p[0]*s,p[1]*s,p[2]*s];
  const step = (p,q,s) => [p[0]+q[0]*s,p[1]+q[1]*s,p[2]+q[2]*s];
  const sub = (p,q) => [p[0]-q[0],p[1]-q[1],p[2]-q[2]];
  const unit = p => mul(p,1 / (hypot(...p) || 1));
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const tint = (rgb,k) =>
    (min(255, (rgb>>16)*k)<<16) | (min(255, ((rgb>>8)&255)*k)<<8) | (min(255,(rgb&255)*k)|0);
  const axis = p => unit(cross(p,Math.abs(p[1])>.88 ? [1,0,0] : [0,1,0]));
  const polar = (a,r,z) => [cos(a)*r,sin(a)*r,z];

  // Disturbed furrows. A denser grid near the boots gives the small silhouettes
  // in the foreground a ragged edge while the far field dissolves into haze.
  const grid = [], dry = [];
  const N = 90;
  const span = t => 3.86*t + 5.8*t*t*t + 29*t**11;
  const flat = (x,y) => clamp((x*x + y*y)*3.7-.52);
  function ground(x,y) {
    const u = y + .21*x + .084*sin(4.8*x+2*y) + .092*cos(x*1.5)+.014*sin(19*x+9*y);
    const v = x - .25*y;
    const ridge = (.016+.009*cos(u*5+v*3))*cos(u*12.8+1.7*sin(.87*v));
    const trough = .014*sin(2.35*v+u*1.2)*sin(3*u) + .011*cos(5.3*u+2.2*v);
    const lumps = .008*sin(16*x+18*y)*sin(21*x-14*y)+.007*cos(33*y-21*x);
    return flat(x,y)*(ridge+trough+lumps+.009*sin(4.99*v-1.5*u));
  }
  for(let i=0;i<=N;i++){
    const row=[];
    for(let j=0;j<=N;j++){
      const x=span(2*j/N-1)+between(-.023,.023);
      const y=span(2*i/N-1)+between(-.023,.023);
      const z=ground(x,y)+between(-.009,.009)*flat(x,y);
      row.push([x,y,z]);
      if (z>.001 && x*x+y*y>4.75 && x*x+y*y<85) dry.push([x,y,z]);
    }
    grid.push(row);
  }
  function mud(a,b,c) {
    const x=(a[0]+b[0]+c[0])/3, y=(a[1]+b[1]+c[1])/3, h=(a[2]+b[2]+c[2])/3;
    const pigment=sin(3.2*x+5.1*y)*cos(1.7*y+5*x)+.3*sin(16*x-7*y);
    const earth=h<-.008 ? 0x3b332e : pigment>.68 ? 0x4c422c : h>.019 ? 0x57432d : 0x45362b;
    const shade=(.76+.24*flat(x,y))*between(.91,1.095)*(.98+3.1*h+.065*pigment);
    tri(a,b,c,tint(earth,shade),0);
  }
  for(let i=0;i<N;i++)for(let j=0;j<N;j++){
    const a=grid[i][j], b=grid[i][j+1], c=grid[i+1][j+1], d=grid[i+1][j];
    if(random()<.5){mud(a,b,c);mud(a,c,d);}
    else{mud(a,b,d);mud(d,b,c);}
  }

  // Pooled water: the ruts themselves trim this shallow sheet. Its tiny
  // undulations keep low-angle reflections broken across the ridges.
  const water=[];
  for(let i=-9;i<=9;i++){
    const row=[];
    for(let j=-9;j<=9;j++){
      row.push([1.85*j,1.85*i,-.017+between(-.00095,.00095)]);
      if(j>-9&&i>-9){
        const a=water[i+8][j+8], b=water[i+8][j+9], c=row[j+9], d=row[j+8];
        tri(a,b,c,0x767a7d,1); tri(a,c,d,0x767a7d,1);
      }
    }
    water.push(row);
  }

  // Scattered lumps of churned soil and the odd wet flint. The roots of
  // these solids sit below the grid to avoid lifted edges at grazing angles.
  for(let i=0;i<480;i++){
    const p=choose(dry), r=between(.018,.079), h=r*between(.28,.90);
    const center=add(p,[between(-.083,.083),between(-.052,.052),-.052]);
    const apex=add(center,[r*.28,-r*.22,.047+h]);
    const col=choose([0x352b26,0x403127,0x574431,0x494039,0x332a23]);
    const spin=random()*tau, ring=[];
    for(let k=0;k<5;k++){
      const t=spin+k*tau/5;
      ring.push(add(center,[cos(t)*r*between(.75,1.27),sin(t)*r*.8,between(-.009,.046)]));
    }
    for(let k=0;k<5;k++)tri(ring[k],ring[(k+1)%5],apex,tint(col,between(.80,1.17)),0);
  }

  // Bent stubble with a narrower second segment on the taller stems.
  for(let i=0;i<460;i++){
    const p=choose(dry), height=between(.045,.175);
    const col=choose([0x897143,0x675632,0x716440,0x54482f,0x867244,0x555137]);
    const count=4+floor(random()*5);
    for(let n=0;n<count;n++){
      const t=random()*tau, s=sin(t), c=cos(t), h=height*between(.66,1.18);
      const base=add(p,polar(t,between(.003,.044),-.025));
      const w=between(.004,.011), edge=[-w*s,w*c,0];
      const flex=[c*h*.64+.044,s*h*.58-.018,0];
      const tip=add(base,[flex[0],flex[1],h]);
      const left=add(base,edge), right=sub(base,edge);
      if(h<.10){tri(left,right,tip,col,2);continue;}
      const mid=add(base,[.36*flex[0],.36*flex[1],.68*h]);
      const a=step(mid,edge,.56), b=step(mid,edge,-.56);
      tri(left,right,b,tint(col,.65),2);tri(left,b,a,tint(col,.84),2);
      tri(a,b,tip,tint(col,between(.90,1.14)),2);
    }
  }

  function bridge(a,b,colors) {
    for(let k=0;k<a.length;k++){
      const j=(k+1)%a.length;
      tri(a[k],a[j],b[j],colors[k],0);
      tri(a[k],b[j],b[k],colors[k],0);
    }
  }
  // Split ash. Long facets run with the grain, while uneven hatchet cuts
  // leave slivers of pale wet wood on the tips.
  function stake(x,y){
    const base=[x,y,-.11], tip=[x+between(.54,.91),y+between(-.10,.10),between(.86,1.23)];
    const shaft=sub(tip,base), d=unit(shaft), u=axis(d), v=cross(d,u);
    const start=random()*tau, r=between(.042,.068), bark=choose([0x483727,0x533d2c,0x493c30]);
    const bottom=[], ankle=[], top=[], cols=[], dark=[];
    for(let k=0;k<8;k++){
      const ang=start+tau*k/8;
      const off=mul(add(mul(u,cos(ang)),mul(v,sin(ang))),r*between(.88,1.12));
      const col=tint(bark,between(.72,1.21));
      bottom.push(step(base,off,1.15));
      ankle.push(step(add(base,off),shaft,between(.145,.26)));
      top.push(step(step(base,off,.94),shaft,between(.75,.88)));
      cols.push(col);dark.push(tint(col,.63));
    }
    bridge(bottom,ankle,dark);bridge(ankle,top,cols);
    for(let k=0;k<8;k++)tri(top[k],top[(k+1)%8],tip,tint(0x9b7650,between(.72,1.14)),0);
  }
  for(let k=-18;k<=18;k++){
    if(k===-9||k===5)continue;
    const y=.64*k+between(-.14,.14);
    stake(2.5+between(-.19,.26)+.078*sin(.78*y),y);
  }

  // Tapered old trees. The forks follow discontinuities in the trunk,
  // with the first side limbs high enough to leave the cavalry visible.
  function tree(x,y,size,near,lean){
    const bark=choose([0x332d28,0x2b2a28,0x393027,0x38322c]);
    const foliage=choose([0x694121,0x714829,0x614429,0x70482b]);
    function leaves(p,v){
      const n=near?13:5;
      for(let j=0;j<n;j++){
        const f=between(.4,1.18), r=size*between(.026,.064);
        const a=add(step(p,v,f),polar(random()*tau,between(.0,.044),between(-.042,.046)));
        const q=random()*tau, edge=polar(q,.69*r,between(-r*.33,r*.33));
        tri(add(a,edge),sub(a,edge),add(a,polar(q+PI/2,r*1.2,-r*1.45)),tint(foliage,between(.68,1.3)),2);
      }
    }
    function limb(start,end,r0,r1,sides,shade){
      const d=unit(sub(end,start)), u=axis(d), v=cross(d,u);
      const a=[], b=[], cs=[];
      for(let h=0;h<sides;h++){
        const t=tau*h/sides, vec=add(mul(u,cos(t)),mul(v,sin(t)));
        a.push(step(step(start,d,-.35*r0),vec,r0));b.push(step(step(end,d,.35*r1),vec,r1));
        cs.push(tint(bark,shade*between(.80,1.15)));
      }
      for(let i=0;i<a.length;i++){const j=(i+1)%a.length;tri(a[i],a[j],b[j],cs[i],7);tri(a[i],b[j],b[i],cs[i],7);}
    }
    function twig(base,angle,length,up){
      const v=polar(angle,length,up);
      const mid=step(base,v,.56), p=add(base,v);
      mid[2]+=between(-.082,.082)*size;
      const tangent=unit(v), a0=axis(tangent), a1=cross(tangent,a0);
      for(const edge of [a0,a1]){
        const r=.018*size;
        const a=step(base,edge,-r), b=step(base,edge,r), c=step(mid,edge,.5*r),d=step(mid,edge,-.5*r);
        tri(a,b,c,bark,7);tri(a,c,d,bark,7);tri(d,c,p,bark,7);
      }
      if(random()<.69)leaves(mid,sub(p,mid));
    }
    function branch(p,angle,r,extent,depth){
      let dir=angle, z=between(.21,.49), q=p;
      const steps=depth?3:2;
      for(let k=0;k<steps;k++){
        dir+=between(-.56,.56);
        z+=between(-.29,.32);
        const end=add(q,polar(dir,extent*between(.27,.47),extent*(.1+z)*.4));
        const next=r*between(.48,.75);
        limb(q,end,r,next,depth&&near?5:3,1.);
        if(depth && (near || k===1)) {
          branch(end,dir+(k%2===0?-1:1)*between(.42,1.31),next*.67,extent*between(.39,.72),0);
        } else {
          twig(end,dir+between(-1.34,1.34),extent*between(.19,.45),extent*between(.08,.57));
        }
        q=end;r=next;
      }
      twig(q,dir+between(-.37,.37),extent*.28,extent*between(.13,.48));
    }
    let p=[x,y,-.16], radius=size*.35;
    for(let k=0;k<7;k++){
      const q=step(p,[lean*.13+between(-.17,.17),between(-.16,.16),k<2?1.22:between(.55,.96)],size);
      const r=radius*(k===0?.72:between(.66,.89));
      limb(p,q,radius,r,near?8:5,k===0?.77:.95);
      if(k>0 && k<(near?7:5)){
        const azimuth=(k%2===0?PI:0)+between(-1.17,1.17);
        branch(q,azimuth,r*.71,between(1.02,1.9)*size,1);
      }
      radius=r;p=q;
    }
    twig(p,between(-.7,1.2),.44*size,.59*size);
  }
  // Default view looks through a break in the trees at -29 degrees.
  tree(6.15,-.98,1.06,true,-1);
  tree(4.10,-5.51,.97,true,1);
  tree(-2.8,-7.8,.91,true,-1);
  tree(4.9,6.9,1.09,true,-1);
  for(const [x,y] of [[8.8,.4],[11.7,1.6],[14.1,-.8],[17.3,1.4],
                     [6.8,-10.6],[9.5,-13.5],[4.3,-11.8],[3.6,-15.4],
                     [-6.2,-11.1],[-5.9,-14.2],[8.2,10.8],[10.5,10.9]]){
    tree(x,y,between(.84,1.33),false,between(-1,1));
  }
}
