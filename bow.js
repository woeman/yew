// A hand-built first-person rig. All dimensions are metres, in the original
// YewBow coordinate system (+Z along the arrow). The root turns it into -Z.
import * as T from './three.module.min.js';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), X=v(1), Y=v(0,1), Z=v(0,0,1);
const {sin,cos,PI,exp,abs}=Math, tau=2*PI, mix=T.MathUtils.lerp;
const half=.925, brace=.165, stroke=.607, length=.86, xGrip=.027, steps=48;
const [yew,sap,horn,brass,hide,welt,flax,ash,oak,iron,bone,slate,red,rust,quill,black]=Array.from({length:16},(_,i)=>i);

// The pigmented atlas shares UVs with a separate roughness and metal mask.
function material(){
  const palette=[0x99512a,0xd6a86a,0x30221f,0xd09b54,0x593529,0x805740,0xd9c6a5,0xc8aa70,
    0x94744f,0x9da7af,0xe9d9c0,0x363335,0x862120,0xbd5333,0xc7b9ae,0x171615];
  const tile=96, size=tile*4, albedo=new Uint8Array(size*size*4), orm=new Uint8Array(albedo.length);
  let seed=1415;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)-.5;
  for(let i=0;i<16;i++)for(let y=0;y<tile;y++)for(let x=0;x<tile;x++){
    const o=((y+(i>>2)*tile)*size+x+(i%4)*tile)*4, rgb=palette[i];
    const u=x/tile, t=y/tile, metal=i===brass||i===iron;
    const noise=random(), grain=u*48+1.4*sin(t*4+sin(u*7))+.21*sin(t*10);
    let shade=1+noise*.21;
    if(i===yew||i===sap||i===ash||i===oak) shade+=.085*sin(grain)+.065*sin(4.7*grain)+.038*cos(10*grain);
    else if(i===hide||i===welt||i===horn)shade+=.066*sin(u*16+sin(t*9))+.06*cos(39*t+2*sin(u*29))+.19*noise;
    else if(metal)shade+=.12*sin(119*t+u*11)+.18*noise;
    else shade+=.08*sin(92*(t-u));
    for(let j=0;j<3;j++)albedo[o+j]=Math.min(255,((rgb>>(16-j*8))&255)*shade);
    orm[o]=albedo[o+3]=orm[o+3]=255;
    orm[o+1]=(metal?96:i===horn?136:200)+noise*62;
    orm[o+2]=metal?180:0;
  }
  function texture(bytes,srgb){
    const tex=new T.DataTexture(bytes,size,size);
    if(srgb)tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=2;
    tex.generateMipmaps=true;
    tex.magFilter=T.LinearFilter;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.needsUpdate=true;
    return tex;
  }
  const map=texture(albedo,true), mask=texture(orm,false);
  return new T.MeshStandardMaterial({map,roughnessMap:mask,metalnessMap:mask,metalness:1,
    side:T.DoubleSide,emissiveMap:map,emissive:0x48433d});
}

// Quads share normals across texture seams. One mesh each for the stave,
// holding hand, drawing hand and arrow, sharing a single atlas.
class Batch{
  p=[]; uv=[]; index=[];
  quad(a,b,c,d,col,x0=0,x1=1,y0=0,y1=1){
    const n=this.p.length/3;
    for(const pt of [a,b,c,d])this.p.push(pt.x,pt.y,pt.z);
    const x=(col%4+.035)/4,y=((col>>2)+.035)/4,s=.93/4;
    this.uv.push(x+s*x0,y+s*y0,x+s*x1,y+s*y0,x+s*x1,y+s*y1,x+s*x0,y+s*y1);
    this.index.push(n,n+1,n+2,n,n+2,n+3);
  }
  tube(a,b,r,s,col,count=12,aspect=1){
    const t=b.clone().sub(a).normalize(), p=v().crossVectors(abs(t.y)>.95?Z:Y,t).normalize();
    const q=v().crossVectors(t,p).multiplyScalar(aspect);
    const at=(base,r,i)=>base.clone().addScaledVector(p,r*cos(i*tau/count)).addScaledVector(q,r*sin(i*tau/count));
    for(let i=0;i<count;i++){
      this.quad(at(a,r,i),at(a,r,i+1),at(b,s,i+1),at(b,s,i),col,i/count,(i+1)/count);
    }
  }
  oval(center,rx,ry,rz,col,n=10,m=6){
    function at(i,j){
      const a=i*tau/n,b=(j/m-.5)*PI;
      return v(center.x+rx*cos(a)*cos(b),center.y+ry*sin(b),center.z-rz*sin(a)*cos(b));
    }
    for(let j=0;j<m;j++)for(let i=0;i<n;i++)
      this.quad(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),col,i/n,(i+1)/n,j/m,(j+1)/m);
  }
  finger(points,r,col=hide){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],s=r*.94;
      this.tube(a,b,r,s,i===points.length-1?horn:col,9);
      this.oval(b,s,s,s,i===points.length-1?welt:col,9,5);
      r=s;
    }
  }
  mesh(mat,name,flatFrom=Infinity){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);
    g.computeVertexNormals();
    const normals=g.attributes.normal, table=new Map(), groups=[];
    for(let i=0;i<Math.min(normals.count,flatFrom);i++){
      const key=[0,1,2].map(k=>Math.round(1e5*this.p[3*i+k])).join(',');
      if(!table.has(key))table.set(key,v());
      groups[i]=table.get(key).add(v().fromBufferAttribute(normals,i));
    }
    for(const n of table.values())n.normalize();
    groups.forEach((n,i)=>normals.setXYZ(i,n.x,n.y,n.z));
    const mesh=new T.Mesh(g,mat);
    mesh.name=name;
    mesh.frustumCulled=false;
    return mesh;
  }
}

function longbow(mat){
  const b=new Batch(), r=y=>.021-.0136*Math.pow(abs(y)/half,1.17);
  function section(i,k){
    const y=half*i/steps, a=k*tau/16;
    return v(xGrip+r(y)*cos(a),y,-r(y)*sin(a)*(sin(a)<0?.63:.96));
  }
  for(let i=-steps;i<steps;i++)for(let j=0;j<16;j++){
    b.quad(section(i,j),section(i,j+1),section(i+1,j+1),section(i+1,j),
      j>=8?sap:yew,j%8/8,(j%8+1)/8,(i+steps)/16%1,((i+steps)%16+1)/16);
  }
  const band=(lo,hi,r,s,col)=>b.tube(v(xGrip,lo),v(xGrip,hi),r,s,col,16,.925);
  band(-.157,.034,.0236,.0225,hide);
  for(let i=0;i<20;i++)band(-.151+i*.009,-.1497+i*.009,.024,.024,welt);
  for(const side of [-1,1]){
    const ring=(h,w,r,c)=>band(side*h-w/2,side*h+w/2,r,r,c);
    const h=side===1?.047:.169;
    ring(h,.034,.0226,horn);ring(h,.021,.0229,hide);
    for(const sign of [-1,1])ring(h+sign*.013,.0029,.0233,brass);
    for(let k=0;k<4;k++)ring(h+.022+k*.0031,.0025,.0217,flax);
    for(let k=0;k<3;k++)ring(.321+.004*k,.003,.0185,k===1?horn:brass);
    ring(.839,.014,.0106,horn);
    ring(.829,.0018,.0108,brass);ring(.848,.0024,.0107,brass);
    if(side>0)band(.848,.925,.0106,.007,horn);
    else band(-.925,-.848,.007,.0106,horn);
    ring(.909,.006,.0082,flax);ring(.917,.004,.0076,brass);
    for(let j=0;j<3;j++){
      const y=.084+.023*j, z=-r(y)*.99;
      const a=v(xGrip,y,z), c=v(xGrip+side*.012,y+.011,z+.003);
      b.quad(a,c,c.clone().addScaledVector(Y,.0035),a.clone().addScaledVector(Y,.0035),brass);
    }
  }
  const stringIndex=b.p.length;
  for(const side of [-1,1]){
    b.tube(v(),v(0,side*half),.0019,.0019,flax,6);
    b.tube(v(),v(0,side*.074),.0024,.0024,horn,6);
    b.tube(v(0,side*.007),v(0,side*.01),.0033,.0033,brass,6);
  }
  const mesh=b.mesh(mat,'Yew • longbow and served linen string');
  const {position,normal}=mesh.geometry.attributes;
  const p=position.array.slice(), n=normal.array.slice();
  position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);

  // Interpolate the tip angles for a fixed length string. Integrating unit
  // tangents preserves limb length and leaves the handle almost rigid.
  const bends=[.459281,.426834,.418209,.424611,.440798,.463635,.491196,.522261,.556034,.591989,
    .629767,.669129,.709914,.752020,.795389,.839999,.885854,.932985,.981448];
  const curve=()=>new Float32Array(steps+1), ay=curve(), az=curve(), dy=curve(), dz=curve();
  let last;
  function bend(pull){
    if(pull===last)return;
    last=pull;
    const u=2+16*pull, base=Math.min(17,Math.floor(u));
    const angle=mix(bends[base],bends[base+1],u-base), dd=brace+stroke*pull;
    for(let i=0;i<=steps;i++){
      const a=angle*Math.pow(Math.max(0,(i/steps-.1)/.9),1.08);
      dy[i]=cos(a);dz[i]=-sin(a);
      if(i){
        ay[i]=ay[i-1]+(dy[i-1]+dy[i])*.5*half/steps;
        az[i]=az[i-1]+(dz[i-1]+dz[i])*.5*half/steps;
      }
    }
    for(let k=0;k<p.length;k+=3){
      const sign=p[k+1]<0?-1:1, s=Math.min(1,abs(p[k+1])/half);
      if(k>=stringIndex){
        position.setXYZ(k/3,p[k]+s*xGrip,sign*s*ay[steps],p[k+2]+mix(-dd,az[steps],s));
        continue;
      }
      const i=Math.min(steps-1,Math.floor(s*steps)), f=s*steps-i;
      const t=mix(dy[i],dy[i+1],f), h=mix(dz[i],dz[i+1],f);
      position.setXYZ(k/3,p[k],sign*(mix(ay[i],ay[i+1],f)-p[k+2]*h),mix(az[i],az[i+1],f)+p[k+2]*t);
      normal.setXYZ(k/3,n[k],n[k+1]*t-sign*n[k+2]*h,n[k+2]*t+sign*n[k+1]*h);
    }
    position.needsUpdate=normal.needsUpdate=true;
  }
  return {mesh,bend};
}

function gloves(mat){
  const left=new Batch(),right=new Batch(), wrist=v(.073,-.111,-.061),cuff=v(.184,-.193,-.232);
  const up=wrist.clone().sub(cuff).normalize(),p=v().crossVectors(Y,up).normalize(),q=v().crossVectors(up,p);
  const w=t=>wrist.clone().lerp(cuff,t), arm=t=>cuff.clone().addScaledVector(up,-t);
  left.tube(arm(.73),cuff,.092,.055,oak);
  for(let i=0;i<7;i++){
    const t=.021+.039*i,r=.06+t*.081;
    left.tube(arm(t+.021),arm(t),r+.003,r,welt);
    left.tube(arm(t+.024),arm(t+.021),r,r+.003,horn);
  }
  left.tube(cuff,w(.61),.061,.051,horn);
  left.tube(arm(.014),cuff,.059,.061,brass);
  left.tube(w(.61),wrist,.051,.036,hide);
  for(const t of [.17,.65]){
    const r=.038+t*.024;
    left.tube(w(t+.083),w(t),r+.002,r,horn);
    for(const f of [0,.064])left.tube(w(t+.019+f),w(t+.005+f),r+.003,r+.003,brass);
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      left.oval(w(t+.044).addScaledVector(p,cos(a)*(r+.001)).addScaledVector(q,sin(a)*(r+.001)),.003,.003,.003,brass,6,4);
    }
  }
  left.tube(w(.05),wrist,.039,.04,welt);
  left.oval(wrist.clone().addScaledVector(up,.018),.037,.04,.038,hide);
  left.oval(v(.061,-.077,-.016),.031,.05,.047,hide);
  left.oval(v(.042,-.08,-.036),.035,.046,.019,hide);
  for(let j=0;j<4;j++){
    const y=-.035-.023*j,x=.002+.002*j;
    left.finger([v(.064,y-.005,.008),v(.037,y,.033),v(x,y-.002,.021),v(x-.004,y-.006,-.003)],.0126-.00044*j);
  }
  left.finger([v(.064,-.071,-.037),v(.035,-.028,-.036),v(.007,-.024,-.029)],.016);
  const palm=v(-.117,-.035,-.075),elbow=v(-.56,-.30,-.75);
  const armR=t=>palm.clone().lerp(elbow,t);
  right.tube(elbow,armR(.14),.088,.057,oak);
  right.tube(armR(.16),palm,.06,.035,hide);
  right.tube(armR(.16),armR(.13),.062,.06,horn);
  right.tube(armR(.15),armR(.146),.0625,.062,brass);
  right.oval(palm,.043,.051,.037,hide);
  right.oval(v(-.086,-.028,-.059),.038,.043,.025,hide);
  for(const y of [.021,-.021,-.043]){
    right.finger([v(-.106,y-.013,-.071),v(-.068,y-.008,-.047),v(-.032,y,-.021),v(-.004,y,.013)],.0135);
  }
  right.finger([v(-.101,-.067,-.071),v(-.067,-.066,-.048),v(-.041,-.059,-.024)],.011);
  right.finger([v(-.107,-.034,-.093),v(-.081,-.016,-.079),v(-.059,-.011,-.054)],.016);
  return [left.mesh(mat,'Yew • bracer and grip'),right.mesh(mat,'Yew • drawing glove')];
}

function arrow(mat){
  const b=new Batch();
  const shaft=(z,to,r,s,c,n=10)=>b.tube(v(0,0,z),v(0,0,to),r,s,c,n);
  shaft(-.85,-.069,.00625,.0079,ash);
  shaft(-.078,-.064,.0085,.0094,horn);
  shaft(-.066,-.047,.0096,.0082,iron);
  shaft(-.05,-.045,.0098,.0109,brass);
  for(let k=0;k<5;k++)shaft(-.095+.004*k,-.092+.004*k,.0086,.0086,k===2?brass:flax);
  shaft(-.849,-.825,.0072,.0073,horn);
  for(const x of [-.0038,.0038])b.tube(v(x,0,-length),v(x,0,-.849),.0027,.0039,bone,6,1.4);
  for(let k=0;k<4;k++)shaft(-.837+.004*k,-.834+.004*k,.0077,.0077,k%2===0?brass:red);
  shaft(-.817,-.655,.0069,.0069,black);
  for(let k=0;k<5;k++)shaft(-.659+.003*k,-.6566+.003*k,.0075,.0075,k===3?brass:flax);
  shaft(-.629,-.619,.00715,.00715,red);
  shaft(-.615,-.612,.0072,.0072,brass);
  const flat=b.p.length/3;
  shaft(-.046,-.036,.0118,.0143,bone,4);
  shaft(-.036,0,.0143,0,iron,4);
  // Three split, helical goose feathers. A red cock feather sits opposite the stave.
  for(let j=0;j<3;j++){
    const a=.13+tau*j/3,out=v(cos(a),sin(a)),turn=v(-sin(a),cos(a));
    function vane(u,f,nick=0){
      const h=.031*Math.pow(1-u,.56)*(1-.64*exp(-80*u));
      return v(0,0,-.811+.149*u+f*.006).addScaledVector(out,.0065+(h-nick)*f).addScaledVector(turn,.006*u*f-.0034*f*f);
    }
    for(let k=0;k<27;k++){
      const s=k/27,t=(k+.987)/27, nick=[5,14,19].includes(k)?.006:.0008*abs(sin(k*9.2));
      const colour=(k===9||k===10)?quill:j===1?(k%6===4?rust:red):(k%5===0?oak:slate);
      b.quad(vane(s,0),vane(t,0),vane(t,.912,nick),vane(s,.912),colour);
      b.quad(vane(s,.912),vane(t,.912,nick),vane(t,1,nick),vane(s,1),j===1?rust:quill);
    }
    b.tube(vane(0,0),vane(1,0),.0014,.0011,quill,5);
  }
  return b.mesh(mat,'Yew • ash shaft and bodkin',flat);
}

export function makeBow(camera){
  const root=new T.Group(), mat=material(), {mesh,bend}=longbow(mat), [grip,hand]=gloves(mat),shaft=arrow(mat);
  root.name='Yew • first-person longbow';
  root.add(mesh,grip,hand,shaft);
  camera.add(root);
  let lastDraw=0, arrowZ=length-brace;
  function pose(draw01=0,sinceReleaseSeconds=-1,visible=true){
    root.visible=visible;
    if(!visible)return;
    const t=sinceReleaseSeconds, loose=t>=0&&t<.16, draw=T.MathUtils.clamp(draw01,0,1);
    if(!loose)lastDraw=draw;
    // Release the string before the wrist relaxes, then catch the next arrow.
    const follow=loose?1-T.MathUtils.smoothstep(t,.025,.16):0;
    const reach=mix(draw,lastDraw,follow);
    const pull=!loose?draw:t<.026?lastDraw*cos(t*PI/.052):-.094*lastDraw*sin((t-.026)*158)*exp(-(t-.026)*18);
    const kick=loose?lastDraw*sin(t*48)*exp(-t*21):0;
    const portrait=1-T.MathUtils.smoothstep(camera.aspect,.46,1.2);
    const offset=mix(.157-.052*portrait,.089-.022*portrait,reach);
    root.position.set(-offset,mix(-.17,-.108,reach)+.014*kick,-.96-.025*kick);
    root.rotation.set(mix(.016,.064,reach)+.026*kick,PI+mix(.042,offset*1.12,reach),mix(-.29,-.13,reach)-.042*kick,'YXZ');
    bend(pull);
    arrowZ=length-brace-stroke*pull;
    shaft.position.z=arrowZ;
    shaft.visible=!loose;
    const fly=loose?Math.pow(sin(PI*t/.16),2):0;
    hand.position.set(-.18*fly,-.083*fly,-brace-stroke*reach-.075*fly);
    hand.rotation.y=-.35*fly;
  }
  pose();
  return {root,pose,tip:()=>root.localToWorld(v(0,0,arrowZ))};
}
