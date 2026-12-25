import {loadAsset} from './assets.js';
// Yew • Black Sun. The combat plane stays at y=0. Height is confined to the banks.
import * as T from './three.module.min.js';

const {sin, cos, PI, abs, max, min, floor, exp, sqrt} = Math;
const sat = x => max(0, min(x, 1));
const smooth = x => x * x * (3 - 2 * x);
const wrap = (v, n) => v - floor(v / n) * n;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);

export function sampler(seed) {
  return (low = 0, high = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return low + (high - low) * (seed / 4294967296);
  };
}

// Interpolated noise shared between CPU earth relief and the moving sky.
export function noiseMap() {
  const r = sampler(291415);
  const a = new Uint8Array(256 * 256);
  for (let i = 0; i < a.length; i++) a[i] = floor(r(0, 256));
  function sample(x, z) { return a[((z & 255) << 8) + (x & 255)] / 255; }
  function n(x, z) {
    const i = floor(x), j = floor(z), u = smooth(x - i), v = smooth(z - j);
    return (sample(i,j) * (1-u) + sample(i+1,j) * u) * (1-v) +
           (sample(i,j+1) * (1-u) + sample(i+1,j+1) * u) * v;
  }
  const tex = new T.DataTexture(a, 256, 256, T.RedFormat);
  tex.magFilter = tex.minFilter = T.LinearFilter;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.needsUpdate = true;
  return { n, tex };
}

// eclipse 0 draws the same storm sky with only a low, cloud-hidden glow where the black sun would be.
// tone recolours the sky: low and high for the open sky, dark for the clouds, horizon, and the glow of the hidden sun.
const DUSK = { low: [.68, .204, .096], high: [.081, .022, .112], dark: [.012, .006, .032], horizon: [.268, .122, .164], glow: [.62, .2, .07], blush: [.28, .037, .083] };
export function sky(scene, time, noise, { eclipse = 1, tone = DUSK } = {}) {
  const mat = new T.ShaderMaterial({
    side:T.BackSide, depthWrite:false,
    uniforms:{ t:time, cloud:{value:noise}, eclipse:{value:eclipse},
      ...Object.fromEntries(Object.keys(DUSK).map(k=>['c_'+k,{value:tone[k]?.isVector3?tone[k]:V(...(tone[k]||DUSK[k]))}])) },
    vertexShader:`
      varying vec3 dir;
      void main(){
        dir=position;
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      uniform sampler2D cloud;
      uniform float t,eclipse;
      uniform vec3 c_low,c_high,c_dark,c_horizon,c_glow,c_blush;
      varying vec3 dir;
      float n(vec2 p){
        vec2 f=fract(p);
        return texture2D(cloud,(floor(p)+f*f*(3.-2.*f)+.5)/256.).r;
      }
      void main(){
        vec3 d=normalize(dir);
        float elevation=asin(clamp(d.y,-1.,1.));
        vec3 axis=normalize(vec3(.062,.154,-1.));
        vec2 q=vec2(dot(d,normalize(vec3(1.,0.,.062))),d.y-axis.y*dot(axis,d));
        float r=length(d-axis), a=atan(q.y,q.x);
        float distanceToEdge=abs(r-.073);
        vec2 tangent=vec2(cos(a),sin(a));
        vec2 p=vec2(d.x*6.7+d.z*3.1-t*.021,elevation*14.5);
        p.y+=(.68*sin(19.*r)+.61*sin(a*3.+.3))*(.25+.75*eclipse)+.43*n(p*1.14);
        p.x+=.54*sin(p.y*1.42-t*.022);
        float textureCloud=n(p)+.50*n(p*2.4)+.23*n(p*5.8)+.13*n(p*13.3);
        vec3 dusk=mix(c_low,c_high,smoothstep(-.05,.35,elevation));
        dusk=mix(dusk,c_dark,.87*smoothstep(.60,1.37,textureCloud));
        dusk+=c_blush*pow(max(0.,1.3-textureCloud),3.);
        float rays=n(12.*tangent+.045*t)*.69+.31*n(31.*tangent-.035*t);
        float flare=n(tangent*17.+r*62.+.13*t);
        float halo=exp(-distanceToEdge*(13.+44.*rays))*(1.45-.49*textureCloud);
        vec3 ring=vec3(1.55,.32,.05)*halo;
        ring+=vec3(2.8,1.47,.49)*exp(-distanceToEdge*(185.+180.*flare));
        ring+=vec3(1.6,.58,.11)*exp(-distanceToEdge*82.)*smoothstep(.51,.92,flare);
        ring+=vec3(3.5,1.17,.29)*exp(-abs(a+2.57)*5.1-distanceToEdge*119.);
        dusk+=ring*eclipse+c_blush*vec3(.464,.595,.205)*exp(-r*4.);
        dusk+=(1.-eclipse)*c_glow*exp(-r*5.5)*(1.25-.5*textureCloud);
        float edge=max(.00045,fwidth(r));
        dusk=mix(dusk,mix(vec3(.006,.002,.012)+.007*textureCloud*vec3(.75,.14,.6),dusk,smoothstep(.072-edge,.072+edge,r)),eclipse);
        dusk=mix(c_horizon,dusk,smoothstep(-.041,.056,elevation));
        gl_FragColor=vec4(dusk,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const skyDome = new T.Mesh(new T.SphereGeometry(1,30,19),mat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = 100; // shade uncovered pixels after the opaque geometry
  skyDome.name = 'Eclipse and scudding cloud';
  scene.add(skyDome);
}

function field(scene, time, n, soil, slope) {
  function bank(x,z) {
    const e = smooth(sat(max((abs(x)-15.8)/8.6,(-z-60)/13,(z-11)/13)));
    return e*(.8+4.54*n(65+x*.091,68-z*.094));
  }
  const nx=108, nz=176, positions=[], uv=[], tint=[], ix=[];
  for(let i=0;i<=nz;i++) for(let j=0;j<=nx;j++){
    const px=(j-nx*.5)*.452, pz=i*.47-8;
    const x=px+Math.sign(px)*max(0,abs(px)-20)**2, z=-pz+max(0,-pz-2)**2;
    const clod=n(43+x*.204,36-z*.131), gully=n(51+x*.86,22-z*.56);
    const rut=sin(x*9.7+clod*5.7-z*.11), rise=bank(x,z);
    const wet=sat((.75*gully+.33*clod-.067*rut-.194)*1.46-rise);
    positions.push(x,rise-.012+.009*gully+.002*rut-.003*wet,z);
    uv.push(x*.275+.155*clod,-z*.26+.055*gully);
    tint.push(sat(.15+clod*.84+rut*.09),wet,sat(1-rise*.38));
    if(i<nz && j<nx){
      const k=i*(nx+1)+j;
      ix.push(k,k+1,k+nx+2,k,k+nx+2,k+nx+1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('dye',new T.Float32BufferAttribute(tint,3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  const mat = new T.ShaderMaterial({
    uniforms:{t:time, clay:{value:soil}, ruts:{value:slope}, fogTint:{value:scene.fog.color}},
    vertexShader:`
      attribute vec3 dye;
      varying vec3 xyz,N,pigment;
      varying vec2 coord;
      void main(){
        xyz=position; N=normal;coord=uv;pigment=dye;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 xyz,N,pigment;
      varying vec2 coord;
      uniform sampler2D clay,ruts;
      uniform vec3 fogTint;
      uniform float t;
      void main(){
        vec3 top=texture2D(clay,coord).rgb;
        vec3 wash=texture2D(clay,mat2(.38,-.21,.19,.36)*coord).rgb;
        vec2 relief=texture2D(ruts,coord).rg-.5;
        float flood=pigment.g+.185-1.68*top.r-.95*wash.r;
        float pool=smoothstep(.704,.756,flood);
        float wet=smoothstep(.32,.71,flood);
        vec3 soil=mix(top,wash,.26)*vec3(.93,.98,1.15)*(.54+.78*pigment.r)*(1.-.35*wet);
        vec3 U=normalize(N+vec3(relief.x,0.,-relief.y)*4.9);
        vec3 V=normalize(cameraPosition-xyz);
        vec3 L=normalize(vec3(-.25,.49,-1.));
        float light=clamp(dot(U,L),0.,1.);
        vec3 colour=soil*(vec3(.61,.66,.98)+light*vec3(1.56,.85,.53));
        float glint=pow(clamp(dot(U,normalize(V+L)),0.,1.),58.)*(.024+.066*wet);
        colour+=glint*vec3(1.,.60,.34);
        float gust=sin(xyz.z*66.+xyz.x*13.+t*3.5)*.011;
        vec3 lake=normalize(vec3(relief.x*.38,1.,relief.y*.41+gust));
        vec3 mirror=reflect(-V,lake);
        float streak=pow(clamp(dot(mirror,normalize(vec3(.062,.154,-1.))),0.,1.),114.);
        float grazing=1.-max(0.,dot(V,lake));
        vec3 water=vec3(.077,.068,.11)+vec3(.124,.084,.113)*grazing*grazing;
        water+=streak*vec3(.74,.27,.073);
        colour=mix(colour,water,.87*pool);
        colour*=.56+.44*pigment.b;
        colour*=1.-.34*smoothstep(12.,18.,abs(xyz.x));
        float mist=smoothstep(11.,78.+min(10.,cameraPosition.y*.54),distance(cameraPosition,xyz));
        gl_FragColor=vec4(mix(colour,fogTint,mist),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const ground=new T.Mesh(geo,mat);ground.name='Agincourt • wet fallow';scene.add(ground);
  return bank;
}

export class Batch {
  constructor(){ this.p=[];this.c=[];this.i=[]; }
  vertex(a,col){ this.p.push(a.x,a.y,a.z);this.c.push(col.r,col.g,col.b); }
  log(a,b,r,s,colour,n=5) {
    const d=b.clone().sub(a).normalize();
    const u=d.clone().cross(abs(d.z)>.84 ? V(1,0,0):V(0,0,1)).normalize();
    const v=d.clone().cross(u),k=this.p.length/3;
    for(let i=0;i<n;i++){
      const t=i*PI*2/n, radial=u.clone().multiplyScalar(cos(t)).addScaledVector(v,sin(t));
      this.vertex(a.clone().addScaledVector(radial,r),colour);
      this.vertex(b.clone().addScaledVector(radial,s),colour);
      const x=k+2*i,y=k+2*((i+1)%n);
      this.i.push(x,y,y+1,y+1,x+1,x);
    }
  }
  draw(scene,name,material){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));
    g.setIndex(this.i);g.computeVertexNormals();
    const m=new T.Mesh(g,material);m.name=name;scene.add(m);return m;
  }
}

function woods(scene,bank,r) {
  const timber = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const bark = [0x231b28,0x36232c,0x29202b,0x402b32].map(c=>new T.Color(c));
  const hedge = new Batch();
  function branch(a,b,w,depth,col) {
    const d=b.clone().sub(a), h=d.length();
    const mid=a.clone().lerp(b,.54).add(V(r(-.22,.22),0,r(-.27,.27)));
    hedge.log(a,mid,w,w*.65,col,depth>1?5:3);
    hedge.log(mid,b,w*.65,w*.24,col,depth>1?5:3);
    if(depth===0) return;
    const side=r()<.5?-1:1;
    const arm=mid.clone().addScaledVector(d,.41).addScaledVector(V(side*r(.25,.65),r(.024,.25),r(-.36,.36)),h);
    const tip=b.clone().addScaledVector(d,.54).addScaledVector(V(-side*r(.19,.47),r(.05,.18),r(-.33,.33)),h);
    branch(mid,arm,w*.47,depth-1,col);
    branch(b,tip,w*.34,depth-1,col);
  }
  for(let i=0;i<135;i++){
    const side=i%2?-1:1, far=i>105;
    const x=far?r(-20,20):side*r(17.25,34),z=far?r(-77,-64):r(-71,15);
    const h=r(3.08,8.36)*(far?.63:1);
    const a=V(x,bank(x,z)-.83,z), b=a.clone().add(V(r(-1.2,1.2),h,r(-1.3,1.3)));
    const col=bark[i%4];
    branch(a,b,.044*h,i%3===0?3:2,col);
    if(i<70){
      const c=a.clone().lerp(b,r(.36,.61));
      branch(c,c.clone().add(V(-side*r(1.8,4),r(1.8,4.3),r(-2.4,2.4))),.021*h,2,col);
    }
  }
  // Low, tangled shoots at the edge of the woods break up the distant ridge.
  for(let i=0;i<305;i++){
    const side=i%2?-1:1,x=side*r(15.6,25),z=r(-65,8);
    const a=V(x,bank(x,z)-.21,z);
    const b=a.clone().add(V(r(-.8,.8),r(.6,2.8),r(-.7,.7)));
    branch(a,b,r(.014,.046),i%4===0?2:1,bark[i%4]);
  }
  hedge.draw(scene,'The two woods',timber);
  const rye=new Batch();
  const russet=[0x836147,0x594130,0x4e3935,0x634233].map(c=>new T.Color(c));
  for(let i=0;i<1150;i++){
    const x=r(3.4,20)*(i%2?-1:1), z=r(-61,4);
    if(abs(x)<10 && z>-4)continue;
    const h=r(.125,.59)*(abs(x)>11?1:.24);
    for(let k=0;k<5;k++){
      const p=V(x+r(-.18,.18),bank(x,z)-.018,z+r(-.12,.12)),w=.014+.022*h;
      const col=russet[(k+i)%4],j=rye.p.length/3;
      rye.vertex(p.clone().add(V(-w,0,-.01)),col);
      rye.vertex(p.clone().addScaledVector(V(-r(.05,.61),r(.4,1.2),r(-.48,.36)),h),col);
      rye.vertex(p.add(V(w,0,.015)),col);
      rye.i.push(j,j+1,j+2);
    }
  }
  rye.draw(scene,'Cut rye',timber);
  const ranks=[],pierced=new T.Color(0xcfa065);
  for(let line=0;line<3;line++){
    const row=new Batch();
    for(let i=0;i<32;i++){
      const x=(i-15.5)*(.92-.044*line)+r(-.15,.15)+line*.15;
      if(abs(x)<.85) continue;
      const a=V(x,-.16,-4.01+r(-.18,.18)-line*.355),d=V(r(-.21,.21),r(.88,1.12),-r(.86,1.13));
      const b=a.clone().add(d),c=russet[(line+i)%4];
      row.log(a,b,.04,.031,c,7);
      if(i%3===1)row.log(a.clone().addScaledVector(d,.62),a.clone().addScaledVector(d,.66).add(V(.075,.032,.003)),.017,.011,c);
      row.log(b,b.clone().addScaledVector(d.normalize(),r(.18,.24)),.031,.0006,pierced,7);
    }
    ranks.push(row.draw(scene,'Stakes • '+(line+1),timber));
  }
  const set = count=>ranks.forEach((m,i)=>{m.visible=i<count;});set(0);return set;
}

export function storm(scene, glow, r, rain=644) {
  const ravens=17,capacity=560, limit=rain+ravens*6+capacity;
  const d=new Float32Array(4*3*limit),tint=new Float32Array(4*4*limit),indices=[];
  for(let i=0;i<limit;i++){
    const j=i*4;indices.push(j,j+1,j+2,j+2,j+3,j);
  }
  const geom=new T.BufferGeometry();
  const pos=new T.BufferAttribute(d,3).setUsage(T.DynamicDrawUsage);
  const colors=new T.BufferAttribute(tint,4).setUsage(T.DynamicDrawUsage);
  geom.setAttribute('position',pos);geom.setAttribute('color',colors);geom.setIndex(indices);
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false});
  mat.forceSinglePass=true;
  const stream=new T.Mesh(geom,mat);stream.name='Crows and rain';stream.frustumCulled=false;
  scene.add(stream);
  let k=0,cursor=0;
  function quad(x,y,z,r,g,b,a,dx,dy,dz,hx,hy,hz){
    pos.setXYZ(k,x-dx,y-dy,z-dz);pos.setXYZ(k+1,x+hx,y+hy,z+hz);
    pos.setXYZ(k+2,x+dx,y+dy,z+dz);pos.setXYZ(k+3,x-hx,y-hy,z-hz);
    for(let j=0;j<4;j++) colors.setXYZW(k++,r,g,b,a);
  }
  function dark(a,b,c,e) {
    for(const v of [a,b,c,e]){
      pos.setXYZ(k,v.x,v.y,v.z);colors.setXYZW(k++,.005,.003,.009,.97);
    }
  }
  function bird(i,t){
    const drift=t*(.132+.008*(i%7))+i*2.13;
    const angle=t*(12.6+i*.14)+i*5.4;
    const beat=sin(angle)*sat(1.2+sin(i+t*1.64)*1.24);
    const radius=6+i*.64;
    const x=radius*sin(drift)+(i%3-1)*3.7;
    const y=6.75+.19*i+sin(drift*4)*.71+.034*beat;
    const z=-37-radius*cos(drift)-4.6*(i%4);
    const sn=sin(drift),cs=cos(drift);
    const p=(f,u,v)=>V(x+f*cs-u*sn,y+v+.05*f,z+f*sn+u*cs);
    dark(p(0,-.074,0),p(.33,0,.028),p(0,.074,0),p(-.317,0,0));
    dark(p(-.10,0,0),p(-.37,-.086,.014),p(-.35,.085,.016),p(-.08,0,0));
    for(let side=-1;side<=1;side+=2){
      const wrist=.259*side,h=.06+beat*.151;
      const end=wrist+side*(.322-.059*abs(beat)),lift=h+.26*beat-.083*cos(angle)-.029;
      const outer=p(.127,wrist,h), inner=p(-.062,wrist,h);
      dark(p(-.142,0,0),p(.114,0,0),outer,inner);
      dark(inner,outer,p(-.095,end,lift),p(-.176,end-side*.146,lift));
    }
  }
  const pool=Array.from({length:capacity},()=>({x:0,y:0,z:0,vx:0,vy:0,vz:0,color:null,remaining:0,size:0,length:0}));
  const violet=[1.27,.47,2.96,1], amber=[3.6,1.25,.38,1], water=[.31,.23,.29,.68],
        dirt=[.079,.032,.016,.98], wood=[.57,.265,.094,1], cloth=[.076,.099,.23,1];
  function splash(p,kind) {
    const hoof=kind===6, mud=hoof||kind===0, crash=kind===4, metal=kind===2, perfect=kind===7;
    const amount=hoof?6:crash?37:perfect?52:kind===3?34:metal?18:mud?7:14;
    if(perfect||metal||kind===3){
      glow.position.set(p.x,p.y,p.z+.36);
      glow.color.setHex(perfect?0xc593ff:0xffb66b);glow.intensity=perfect?7.3:2.84;
    }
    for(let i=0;i<amount;i++){
      const spark=metal||perfect||(!mud&&i%8===1);
      const wet=(mud||crash)&&i%3!==1;
      const angle=r(0,2*PI);
      const speed=hoof?r(.4,1.6):crash?r(1,5):spark?r(1,4.9):r(.5,2.5);
      const s=pool[cursor]; cursor=(cursor+1)%capacity;
      s.x=p.x;s.y=max(p.y,.03);s.z=p.z;
      s.vx=cos(angle)*speed;s.vy=r(.3,.91)*speed+(mud?.94:.33);s.vz=sin(angle)*speed+(hoof?-1.66:mud?0:1.2);
      s.remaining=spark?r(.17,.38):r(.31,.73);
      s.size=r(.007,.019)*(crash?1.98:spark?.72:kind===3?1.38:1);
      s.length=r(.5,1.3)*(spark?2.84:wet?.54:mud?.47:1.6);
      s.color=perfect&&i%3!==1?violet:spark?amber:wet?water:mud?dirt:kind===5?cloth:wood;
    }
  }
  const toward=V(),up=V(),right=V();
  function tick(t,dt,cam) {
    glow.intensity*=exp(-dt*16);
    k=0;
    const eye=cam.position;
    cam.getWorldDirection(toward);
    up.set(0,1,0).applyQuaternion(cam.quaternion);
    right.set(1,0,0).applyQuaternion(cam.quaternion);
    for(let i=0;i<ravens;i++)bird(i,t);
    for(let i=0,n=rain*api.amount|0;i<n;i++){
      const range=i<230?11:24;
      const z=wrap(i*7.1327-eye.z+range,range*2)-range;
      const x=wrap(i*4.2926-eye.x-t*1.76+range,range*2)-range;
      const y=wrap(i*3.7513-t*10-eye.y+8,16)-8;
      const alpha=sat(x*toward.x+y*toward.y+z*toward.z-.58)*sat((range-sqrt(x*x+y*y+z*z))*.23);
      if(!alpha || y+eye.y<0) continue;
      const f=1+.18*(i%5),w=.004*f;
      quad(eye.x+x,eye.y+y,eye.z+z,.49,.41,.59,alpha*.32,right.x*w,right.y*w,right.z*w,.026*f,.141*f,-.009*f);
    }
    for(let i=0;i<capacity;i++){
      const p=pool[i];if(p.remaining<=0)continue;
      p.x+=dt*p.vx;p.y+=dt*p.vy;p.z+=dt*p.vz;
      p.vy-=dt*10.5;p.remaining-=dt;
      if(p.y<0||p.remaining<=0){ p.remaining=0;continue; }
      const size=p.size*sat(p.remaining*8),l=p.length;
      const hx=p.vx*l+up.x*.6,hy=p.vy*l+up.y*.6,hz=p.vz*l+up.z*.6;
      const dx=hy*toward.z-hz*toward.y,dy=hz*toward.x-hx*toward.z,dz=hx*toward.y-hy*toward.x;
      const len=size/max(sqrt(dx*dx+dy*dy+dz*dz),.0001),c=p.color;
      quad(p.x,p.y,p.z,c[0],c[1],c[2],c[3],dx*len,dy*len,dz*len,hx*size,hy*size,hz*size);
    }
    pos.needsUpdate=colors.needsUpdate=true;
    geom.setDrawRange(0,k/4*6);
  }
  const api={ tick,splash,amount:1 };   // amount: how hard it rains, 0 to 1
  return api;
}

export async function makeWorld(scene,renderer){
  const loader=new T.TextureLoader();
  const [soil,bump]=await Promise.all([
    loadAsset(()=>loader.loadAsync(new URL('./assets/Soil.webp',import.meta.url).href)),
    loadAsset(()=>loader.loadAsync(new URL('./assets/FallowBump.webp',import.meta.url).href))
  ]);
  soil.colorSpace=T.SRGBColorSpace;
  for(const map of [soil,bump]){
    map.wrapS=map.wrapT=T.RepeatWrapping;
    map.anisotropy=min(4,renderer.capabilities.getMaxAnisotropy());
  }
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.08;
  scene.fog=new T.Fog(0x855572,13,77);
  const hemi=new T.HemisphereLight(0xd3c9e7,0x74515c,1.53);
  const corona=new T.DirectionalLight(0xffbf8f,3.24);
  corona.position.set(-.25,.54,-1);
  const fill=new T.DirectionalLight(0xeee6ff,1.76);
  fill.position.set(.54,.52,1);
  const glow=new T.PointLight(0xffb66b,0,2.5,1.6);
  scene.add(hemi,corona,fill,glow);
  const clock={value:0}, rain=storm(scene,glow,sampler(1326)), noise=noiseMap();
  sky(scene,clock,noise.tex);
  const bank=field(scene,clock,noise.n,soil,bump);
  const stakes=woods(scene,bank,sampler(1415));
  return {
    stakes,splash:rain.splash,
    tick(time,dt,camera){clock.value=time;rain.tick(time,dt,camera);}
  };
}
