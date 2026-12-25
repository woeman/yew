// Yew • the ground itself. Each field is painted once, while the loading screen is up, into two pictures of the
// whole field seen from above: its colours, and its relief with the shadows of everything that stands on it.
// From then on the ground costs little to draw, however much there is on it: worn roads and cart ruts,
// ploughed strips, craters, scorched earth. A close grain of grass and trodden earth is laid over that.
// The battle rules never read any of this.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';
import { AIR, makeAir } from './wind.js';
import { MOAT } from './harfleur.js';

const { abs, max, min } = Math;
const sat = x => max(0, min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const v3 = a => new T.Vector3(...a);
export const SUN = v3([-.25, .54, -1]).normalize();      // where the light in battle3d.js comes from
export const RIVER = { from: 29, to: 58, way: 2.6 };     // the Somme and its marsh lie behind the English at Béthencourt

// ---------------------------------------------------------------- the lie of the land
// Flat where men fight, banks rising into the woods and behind the French.
export function makeBank(field, look, n) {
  const f = field, depth = f.def.depth, behind = f.def.behind;
  return function bank(x, z) {
    const hw = f.halfWidth(z);
    const e = smooth(sat(max((abs(x) - hw + 2) / 18, (-z - depth - 10) / 30, (z - behind) / 30)));
    const hill = n(65 + x * .041, 68 - z * .044);
    if (look.name === 'siege') {
      // The town's side of the field is flat; the flooded valley lies along both edges.
      const out = z - (f.def.moatLine ?? -depth - 18);
      if (out < MOAT.to + 3) return MOAT.floor * smooth(sat((out - MOAT.from + 2) / 2)) * smooth(sat((MOAT.to + 2 - out) / 2));
      const side = smooth(sat((abs(x) - hw + 2) / 14)), camp = smooth(sat((z - 40) / 30));
      return side * (1 - camp) * (-1.5 + 2.1 * hill * hill) + camp * (.6 + 2.2 * hill);
    }
    if (look.name === 'river' && z > 10) {
      const wet = smooth(sat((z - RIVER.from + 5) / 6)) * smooth(sat((RIVER.to + 5 - z) / 6));
      return (1 - wet) * (.25 + (z > RIVER.to ? 1.4 * hill : e * 4 * hill)) - 1.3 * wet - .2;
    }
    if (look.name !== 'agincourt') return e * (.6 + 4.5 * hill);
    return e * (1.2 + 7 * hill) + .25 * sat(z / behind) * 2;
  };
}

// ---------------------------------------------------------------- the painter
const SEGS = 72, PLOTS = 14;
const NOISE = `
  float h1(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.3; a*=.5; } return s/.97; }`;
const PAINT = `
  precision highp float;
  varying vec2 vUv;
  uniform vec4 area; uniform vec4 seg[${SEGS}]; uniform float segHalf[${SEGS}]; uniform int segs;
  uniform vec4 plot[${PLOTS}]; uniform float plotTurn[${PLOTS}]; uniform int plots;
  uniform vec3 field; uniform float strips,corn,furrows,litter,relief,craters,gateZ,river,damp;
  uniform vec3 green1,green2,straw,soil1,soil2,leaf;
  uniform int mode;
  ${NOISE}
  void main(){
    vec2 p=area.xy+vUv*area.zw, o=p+500.;
    float slow=fbm(o*.027), mid=fbm(o*.11+31.), quick=fbm(o*.7+9.), rough=fbm(o*2.3);
    // ---- meadow: green in the hollows, bleached where it is thin
    vec3 col=mix(green1,green2,smoothstep(.36,.62,slow));
    col=mix(col,straw,smoothstep(.50,.72,mid*.75+quick*.25)*.72);
    float tussock=smoothstep(.62,.78,fbm(o*.42+77.)); col=mix(col,green2*.62,tussock*.55);
    col*=.72+.56*quick;
    float grass=1., high=.10*mid+.05*quick+.10*tussock, hollow=.35*(1.-mid);

    // ---- open fields: furlongs cut into long narrow strips, each with its own crop
    if(strips>0.){
      vec2 q=mat2(.985,-.174,.174,.985)*o+(vec2(fbm(o*.013),fbm(o*.013+40.))-.5)*26.;
      vec2 block=floor(q/vec2(84.,104.)), in_=q-block*vec2(84.,104.);
      bool across=h1(block+3.)<.34; vec2 s=across?in_.yx:in_; vec2 size=across?vec2(104.,84.):vec2(84.,104.);
      s.x+=sin(s.y/size.y*3.14159)*3.4;                              // the long bend an ox team leaves
      float wide=7.4, id=floor(s.x/wide), u=fract(s.x/wide), crop=h1(vec2(id,block.x*7.+block.y*13.));
      vec3 c=col; float g=1.,h=high;
      float comb=sin(s.x*6.2832/.62), ridge=sin((u)*3.14159);
      if(crop<.34){ c=mix(soil1,soil2,fbm(o*vec2(.5,.09)+id))*(.86+.3*quick); g=.10+.25*smoothstep(.55,.75,mid); h=ridge*.16+comb*.045; }
      else if(crop<.62){ c=straw*vec3(1.12,1.04,.86)*(.8+.4*quick); g=.62; h=ridge*.10+comb*.02; c*=.93+.09*comb;
        if(crop<.34+corn){ c=mix(vec3(.36,.225,.060),vec3(.47,.315,.095),quick)*(.38+.5*rough); g=1.; h=.16+.10*rough; } }
      else if(crop<.78){ c=mix(green1,green2,.3)*vec3(.92,1.12,.80)*(.8+.4*quick); g=.86; h=ridge*.12+comb*.015; }
      float baulk=smoothstep(.055,.0,min(u,1.-u)+(quick-.5)*.05); c=mix(c,green2*.8,baulk*.8); g=mix(g,1.,baulk);
      float head=smoothstep(3.6,1.2,min(min(in_.x,84.-in_.x),min(in_.y,104.-in_.y))+(mid-.5)*3.); c=mix(c,mix(green1,straw,.4)*(.8+.4*quick),head); g=mix(g,1.,head); h=mix(h,high,head);
      col=mix(col,c,strips); grass=mix(grass,g,strips); high=mix(high,h,strips);
    }
    // ---- autumn ploughland, sown and rained on
    if(furrows>0.){
      vec2 q=mat2(.995,-.0998,.0998,.995)*o; q.x+=sin(q.y*.021)*3.+(mid-.5)*1.6;
      float land=floor(q.x/9.), comb=sin(q.x*6.2832/.78+h1(vec2(land,2.))*6.), u=fract(q.x/9.);
      vec3 c=mix(soil1,soil2,smoothstep(.3,.7,slow*.4+mid*.4+.35*(h1(vec2(land,5.))-.3)+.1));
      float cut=smoothstep(.30,.62,fbm(o*.05+90.))*.75+.25; comb*=cut; c*=(.72+.52*quick)*(1.+.10*comb);
      c=mix(c,green2*1.1,.20*smoothstep(.52,.70,fbm(o*.19+12.))*(.5+.5*comb));   // the first blades of the new wheat
      float edge=smoothstep(.07,.0,min(u,1.-u)+(quick-.5)*.05); 
      col=mix(col,c,furrows); grass=mix(grass,.06+.42*edge,furrows); col=mix(col,mix(green2,straw,.45),edge*.55*furrows);
      high=mix(high,comb*.075*(.6+.8*mid)+.10*mid-.09*edge,furrows); hollow=mix(hollow,.55-.13*comb-.75*(mid-.5)-.3*(slow-.5)+.35*edge,furrows);
    }
    // ---- under the trees
    float hw=field.x+(field.y-field.x)*clamp(-p.y/field.z,0.,1.);
    float under=litter*smoothstep(-3.,9.,abs(p.x)-hw+(mid-.5)*12.);
    under=max(under,litter*smoothstep(12.,34.,-p.y-field.z+(mid-.5)*14.));
    vec3 floor_=mix(leaf,soil1*.8,smoothstep(.4,.66,quick*.6+rough*.4))*(.7+.6*rough);
    col=mix(col,floor_,under*.86); grass=mix(grass,.16,under*.8); high=mix(high,.08*quick+.12*mid,under);

    // ---- roads: two wheel ruts, a worn bed, and the ground feet have spread out over on both sides
    float d=99.,hf=6.; vec2 w=p+(vec2(fbm(o*.09),fbm(o*.09+60.))-.5)*4.4;
    for(int i=0;i<${SEGS};i++){ if(i>=segs) break; vec4 s=seg[i]; vec2 e=s.zw-s.xy, r=w-s.xy; float k=length(r-e*clamp(dot(r,e)/dot(e,e),0.,1.)); if(k<d){ d=k; hf=segHalf[i]; } }
    vec3 dirt=mix(soil1,soil2,smoothstep(.34,.74,mid*.5+quick*.5))*(.68+.40*rough);
    float spread=1.-smoothstep(hf*.35,hf*1.15,d+(mid-.5)*9.+(quick-.5)*4.);
    float bed=1.-smoothstep(1.9,3.5,d+(quick-.5)*2.6);
    float rut=0.; for(int i=0;i<3;i++){ float at=.78+float(i)*.62+(vn(o*.06+float(i)*19.)-.5)*.8; float a=(d-at)/.17; rut=max(rut,exp(-a*a)*(i==0?1.:.55*step(.45,vn(o*.05+float(i)*7.)))); }
    float crown=(1.-smoothstep(.12,.5,d))*smoothstep(.35,.6,vn(o*.3));
    // The army has trodden its own ground bare.
    float camp=smoothstep(-34.,-6.,p.y)*(1.-smoothstep(26.,64.,p.y))*(1.-smoothstep(field.x*.72,field.x+4.,abs(p.x)));
    float tread=smoothstep(.44,.74,camp*.46+(mid-.5)*.95+(quick-.5)*.55+.10);
    if(gateZ<0.){ float g=length((p-vec2(0.,gateZ+4.))*vec2(.62,1.)); tread=max(tread,smoothstep(.45,.7,1.-g/44.+(mid-.5)*.8+(quick-.5)*.4)); }
    float bare=max(max(bed,spread*.78*smoothstep(.36,.6,quick*.5+mid*.5+spread*.22)),tread*.80);
    bare*=1.-.6*crown*bed;
    col=mix(col,dirt*mix(vec3(1.),vec3(1.10,1.06,1.),bed),bare); grass*=1.-bare;
    high=mix(high,.05*rough+.04*quick,max(bed,bare*.7))-rut*bed*.15+exp(-pow((d-3.3)/.8,2.))*.05*bed; hollow=mix(hollow,.42,bare)+rut*bed*.55;
    col*=1.-.36*rut*bed;

    // ---- scars of the siege: shot holes, and the plots of the burnt suburb
    if(craters>0.){
      for(int k=0;k<2;k++){ float size=k==0?17.:9.; vec2 c=floor(o/size),f=o-c*size; vec2 r=h2(c+float(k)*50.); if(h1(c+9.)>craters) continue;
        float rad=mix(.5,k==0?1.9:.9,r.x); vec2 at=vec2(rad*1.9)+(size-rad*3.8)*h2(c+21.); float e=length(f-at)/rad*(1.+.35*(quick-.5));
        e+=(mid-.5)*.9+(rough-.5)*.5; float pit=1.-smoothstep(.45,1.05,e), rim=exp(-pow((e-1.15)/.3,2.))*step(.4,vn(o*1.9)), spray=1.-smoothstep(.9,2.9,e+(rough-.5)*2.2+(quick-.5)*2.);
        col=mix(col,dirt*.72,spray*.8); grass*=1.-spray*.9; col*=1.-.5*pit; high+=rim*.09-pit*.22*rad; hollow+=pit*.5; }
    }
    for(int i=0;i<${PLOTS};i++){ if(i>=plots) break; float a=plotTurn[i]; vec2 r=p-plot[i].xy; r=vec2(cos(a)*r.x-sin(a)*r.y,sin(a)*r.x+cos(a)*r.y);
      vec2 e=abs(r)-plot[i].zw; float s=max(e.x,e.y)+(quick-.5)*1.7, in_=1.-smoothstep(-.5,.5,s), halo=1.-smoothstep(0.,6.,s+(mid-.5)*5.), sill=exp(-pow((s-.1)/.45,2.));
      vec3 ash=mix(vec3(.022,.019,.018),vec3(.13,.12,.108),smoothstep(.45,.72,fbm(o*.9+3.)))*(.6+.8*rough);
      col=mix(col,dirt*.42,halo*.62); col=mix(col,ash,in_*.92); col=mix(col,vec3(.20,.185,.16)*(.5+rough),sill*.38*step(.45,quick)); grass*=1.-max(in_,halo*.55); high=mix(high,.10*rough,in_)+sill*.16*step(.35,quick); hollow+=in_*.1; }
    // ---- inside the town: trodden streets, with weeds along the walls
    if(gateZ<0.){ float town=smoothstep(gateZ-6.,gateZ-9.,p.y); col=mix(col,mix(dirt*.55,dirt*.95,smoothstep(.35,.65,quick)),town*(1.-.35*tussock)); grass*=1.-town*.92; }
    // ---- the wet edge of the river
    if(river>0.){ float bankside=smoothstep(8.,0.,min(abs(p.y-${(RIVER.from - 4).toFixed(1)}),abs(p.y-${(RIVER.to + 4).toFixed(1)}))+(mid-.5)*7.)*(1.-bed);
      float bedOf=step(${(RIVER.from - 3).toFixed(1)},p.y)*step(p.y,${(RIVER.to + 3).toFixed(1)}); col=mix(col,green2*vec3(.72,.9,.6)*(.6+.7*quick),bankside*.7); col=mix(col,soil1*.35,bedOf); grass*=1.-bedOf; hollow+=bankside*.5; }

    col*=.90+.20*rough;
    if(mode==0) gl_FragColor=vec4(sqrt(clamp(col,0.,1.)),clamp(grass,0.,1.));
    else { float h=clamp(high*relief*.8+.5,0.,.9999)*255.; gl_FragColor=vec4(floor(h)/255.,fract(h),clamp(hollow,0.,1.),1.); }
  }`;
const JOIN = `
  precision highp float;
  varying vec2 vUv; uniform sampler2D raw,shade_; uniform vec2 metre;
  float high(vec2 o){ vec2 t=texture2D(raw,vUv+o).rg; return (t.x*255.+t.y)/255./.8; }
  void main(){
    vec2 e=1./vec2(textureSize(raw,0));
    float x=(high(vec2(e.x,0.))-high(vec2(-e.x,0.)))/(2.*metre.x), z=(high(vec2(0.,e.y))-high(vec2(0.,-e.y)))/(2.*metre.y);
    // Shadows soften with distance from whatever throws them; a small even blur does for all.
    float s=0.; for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++) s+=texture2D(shade_,vUv+vec2(i,j)*e*1.5).r*(3.-abs(float(i)))*(3.-abs(float(j)));
    gl_FragColor=vec4(clamp(vec2(x,z)*.5+.5,0.,1.),s/81.,texture2D(raw,vUv).b);
  }`;
// The grain picture holds two tiles, one above the other. This gives each its own channel, and its slope.
const GRAIN = `
  precision highp float; uniform sampler2D both; uniform int mode; varying vec2 vUv;
  float at(ivec2 p,int tile){ ivec2 s=textureSize(both,0); int n=s.x; p=(p+n)%n; return texelFetch(both,ivec2(p.x,p.y+(tile==0?s.y-n:0)),0).r; }
  void main(){ int n=textureSize(both,0).x; ivec2 p=ivec2(vUv*float(n));
    if(mode==0){ gl_FragColor=vec4(at(p,0),at(p,1),0.,1.); return; }
    ivec2 x=ivec2(1,0),y=ivec2(0,1);
    gl_FragColor=vec4(at(p+x,0)-at(p-x,0),at(p+y,0)-at(p-y,0),at(p+x,1)-at(p-x,1),at(p+y,1)-at(p-y,1))*.8+.5; }`;

// Two rounds of cutting corners: the tracks in the rules are straight between their turnings, no real road is.
function rounded(points) {
  for (let k = 0; k < 2; k++) points = points.flatMap(([x, z], i) => {
    if (!i) return [[x, z]];
    const [a, c] = points[i - 1], q = [a * .75 + x * .25, c * .75 + z * .25], w = [a * .25 + x * .75, c * .25 + z * .75];
    return i === points.length - 1 ? [q, w, [x, z]] : [q, w];
  });
  return points;
}

export function makeGround(scene, renderer, b, clock, noise, look, grain) {
  const f = b.field, depth = f.def.depth, behind = f.def.behind, bank = makeBank(f, look, noise), live = look.live, g = look.ground;
  const W = f.half + 60 + (look.wide || 0), z0 = -depth - 90, z1 = behind + 60;
  const area = new T.Vector4(-W, z0, 2 * W, z1 - z0);

  // ---- the mesh: coarse where it is flat, finer where the banks fall into water
  const rows = []; for (let z = z0; z < z1;) { rows.push(z); const wet = look.name === 'siege' && z > -depth - 22 && z < -depth - 4 || look.name === 'river' && z > 20 && z < 66; z += wet ? .8 : 2.4; } rows.push(z1);
  const nx = 104, pos = [], ix = [];
  rows.forEach((z, i) => { for (let j = 0; j <= nx; j++) {
    // The outermost columns reach far into the distance, so a wide screen never sees past the edge.
    const x = j === 0 ? -W - 420 : j === nx ? W + 420 : -W + 2 * W * j / nx;
    pos.push(x, bank(x, z), z);
    if (i < rows.length - 1 && j < nx) { const k = i * (nx + 1) + j; ix.push(k, k + nx + 2, k + 1, k, k + nx + 1, k + nx + 2); }
  } });
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setIndex(ix); geo.computeVertexNormals();

  // ---- the simulation's wetness grid, uploaded a few times a second. Red: wetness. Green: standing water.
  const wetTex = new T.DataTexture(new Uint8Array(f.cols * f.rows * 2), f.cols, f.rows, T.RGFormat);
  wetTex.magFilter = wetTex.minFilter = T.LinearFilter; wetTex.unpackAlignment = 1;
  let version = -1;
  function upload() {
    if (version === f.version) return;
    version = f.version;
    const d = wetTex.image.data;
    for (let k = 0; k < f.wet.length; k++) { d[2 * k] = f.wet[k] * 255; d[2 * k + 1] = f.pool ? f.pool[k] * 255 : 0; }
    wetTex.needsUpdate = true;
  }
  upload();

  // ---- the painted pictures
  const big = min(2048, renderer.capabilities.maxTextureSize), aniso = min(4, renderer.capabilities.getMaxAnisotropy());
  const target = (w, h, o) => new T.WebGLRenderTarget(w, h, { depthBuffer: false, ...o });
  const kept = { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, anisotropy: aniso };
  const paintA = target(big, big, kept), paintB = target(big, big, kept);
  const side = grain.image.width, tile = { ...kept, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping };
  const grainL = target(side, side, tile), grainN = target(side, side, tile);
  const segs = [], halves = [];
  for (const rt of Object.values(b.data.routes || {})) {
    const p = rt.points, [ex, ez] = p[p.length - 1], line = rounded([...p, [ex * .92, 6], [ex * .55, 44], [ex * .4, z1]]);
    for (let i = 1; i < line.length && segs.length < SEGS; i++) { segs.push(new T.Vector4(...line[i - 1], ...line[i])); halves.push(rt.width / 2); }
  }
  const n = segs.length, plots = look.plots || [];
  while (segs.length < SEGS) { segs.push(new T.Vector4()); halves.push(1); }
  const plot = Array.from({ length: PLOTS }, (_, i) => new T.Vector4(...(plots[i] || [0, 0, 1, 1]).slice(0, 4))), turns = Array.from({ length: PLOTS }, (_, i) => plots[i]?.[4] || 0);
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)), flat = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; flat.add(quad);
  const pass = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader, uniforms, depthTest: false, depthWrite: false });
  function draw(mat, to) { quad.material = mat; renderer.setRenderTarget(to); renderer.render(flat, eye); }

  // Everything that stands on the field, flattened onto it along the light.
  function shadows(to) {
    const cam = new T.OrthographicCamera(); cam.matrixAutoUpdate = false;
    // x and z on the ground, sheared by height: a point y up lands y / tan(sun) further from the sun.
    const kx = -SUN.x / SUN.y, kz = -SUN.z / SUN.y, sx = 2 / area.z, sz = 2 / area.w;
    cam.projectionMatrix.set(sx, sx * kx, 0, -1 - area.x * sx, 0, sz * kz, sz, -1 - area.y * sz, 0, -1 / 200, 0, 0, 0, 0, 0, 1);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    // Its own plain shader, so the bend of the ridge (ridge.js) is left out: the shadow lies on the ground wherever that is.
    const inks = new Map(), ink = map => {
      if (!inks.has(map)) inks.set(map, new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { map: { value: map } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelMatrix*p; }',
        fragmentShader: `varying vec2 vUv; uniform sampler2D map; void main(){ ${map ? 'if(texture2D(map,vUv).a<.4) discard;' : ''} gl_FragColor=vec4(1.); }` }));
      return inks.get(map);
    };
    // A mesh throws a shadow if its userData.casts is set: to true, or to a picture whose clear parts let light through.
    const back = [];
    scene.traverse(o => {
      if (!o.isMesh && !o.isPoints && !o.isSprite) return;
      back.push([o, o.visible, o.material]);
      if (o.userData.casts) o.material = ink(o.userData.casts === true ? null : o.userData.casts); else o.visible = false;
    });
    const colour = new T.Color(), a = renderer.getClearAlpha(), fog = scene.fog, bg = scene.background; renderer.getClearColor(colour);
    renderer.setRenderTarget(to); renderer.setClearColor(0, 1); renderer.clear(); scene.fog = null; scene.background = null;
    renderer.render(scene, cam);
    scene.fog = fog; scene.background = bg; renderer.setClearColor(colour, a);
    for (const [o, v, m] of back) { o.visible = v; o.material = m; }
    for (const k of inks.values()) k.dispose();
  }
  function paint() {
    const tone = renderer.toneMapping, out = renderer.outputColorSpace, auto = renderer.autoClear;
    renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace;
    const raw = target(big, big), dark = target(big / 2, big / 2);
    const brush = pass(PAINT, {
      area: { value: area }, seg: { value: segs }, segHalf: { value: halves }, segs: { value: n }, plot: { value: plot }, plotTurn: { value: turns }, plots: { value: plots.length },
      field: { value: new T.Vector3(f.def.halfWidthNear, f.def.halfWidthFar, depth) }, mode: { value: 0 }, gateZ: { value: b.data.gate ? b.data.gate.z : 0 }, river: { value: look.name === 'river' ? 1 : 0 },
      strips: { value: g.strips || 0 }, corn: { value: g.corn || 0 }, furrows: { value: g.furrows || 0 }, litter: { value: g.litter || 0 }, craters: { value: g.craters || 0 }, relief: { value: 1 }, damp: { value: g.damp || 0 },
      ...Object.fromEntries(['green1', 'green2', 'straw', 'soil1', 'soil2', 'leaf'].map(k => [k, { value: v3(g[k]) }])),
    });
    draw(brush, paintA); brush.uniforms.mode.value = 1; draw(brush, raw);
    shadows(dark);
    const join = pass(JOIN, { raw: { value: raw.texture }, shade_: { value: dark.texture }, metre: { value: new T.Vector2(area.z / big, area.w / big) } });
    draw(join, paintB);
    const split = pass(GRAIN, { both: { value: grain }, mode: { value: 0 } });
    draw(split, grainL); split.uniforms.mode.value = 1; draw(split, grainN);
    renderer.setRenderTarget(null); renderer.toneMapping = tone; renderer.outputColorSpace = out; renderer.autoClear = auto;
    for (const m of [brush, join, split]) m.dispose(); raw.dispose(); dark.dispose();
  }
  // A phone may throw its pictures away while another app is open. These have no file to come back from.
  renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(paint));

  const air = makeAir(renderer, clock, area);
  const uniforms = {
    ...air.uniforms, t: clock, paintA: { value: paintA.texture }, paintB: { value: paintB.texture }, grainL: { value: grainL.texture }, grainN: { value: grainN.texture }, churn: { value: wetTex },
    area: { value: area }, grid: { value: new T.Vector4(-f.half, f.zMin, f.cols * f.cell, f.rows * f.cell) },
    fogTint: { value: scene.fog.color }, fogNear: { value: scene.fog.near }, fogFar: { value: scene.fog.far },
    key: { value: live.key }, shade: { value: live.shade }, skyLow: { value: live.low }, skyHigh: { value: live.high }, day: { value: live.day },
    mud: { value: v3(g.mud || g.soil1) }, damp: { value: g.damp || 0 }, sun: { value: SUN },
  };
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 xyz,N; varying float rise;${bend()}
      void main(){ xyz=vec3(position.x,position.y+ridge(position.z),position.z); N=normal; rise=position.y; gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.); }`,
    fragmentShader: `
      varying vec3 xyz,N; varying float rise;
      uniform sampler2D paintA,paintB,grainL,grainN,churn; uniform vec4 area,grid; uniform vec3 fogTint,key,shade,mud,skyLow,skyHigh,sun; uniform float day,t,fogNear,fogFar,damp;${AIR}
      float hash_(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float cloud_(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash_(i),hash_(i+vec2(1,0)),f.x),mix(hash_(i+vec2(0,1)),hash_(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 p=xyz.xz, uv=(p-area.xy)/area.zw;
        vec4 A=texture2D(paintA,uv), B=texture2D(paintB,uv);
        // The grain is laid twice, large and small and turned, so that the eye finds no repeat.
        const mat2 TURN=mat2(.809,-.588,.588,.809);
        vec2 a=p*.37, c=TURN*p*.087;
        vec2 l1=texture2D(grainL,a).rg, l2=texture2D(grainL,c).rg;
        vec4 n1=texture2D(grainN,a)-.5, n2=texture2D(grainN,c)-.5;
        float green=A.a;

        // The wetness grid is coarse, so its edge is broken up by the lie of the ground.
        vec2 wander=vec2(sin(p.y*.31+sin(p.x*.23)*1.3),sin(p.x*.27+sin(p.y*.37)*1.6));
        vec2 mc=(p-grid.xy)/grid.zw, rim=mc+wander*.012+(l2-.5)*.02;
        vec2 edge=smoothstep(vec2(.01),vec2(.07,.13),rim)*smoothstep(vec2(.01),vec2(.07,.13),1.-rim);
        vec2 wetness=texture2D(churn,mc+wander*.007+(l2-.5)*.022).rg*edge.x*edge.y;
        float churned=smoothstep(.35,.95,wetness.r+.10*(B.a-.4));
        float low=B.a-.55*(mix(l2.g,l1.g,.4)-.5);
        // Water finds the furrows and hollows first, and the crowns of the ridges stand out of it.
        float deep=wetness.g*.92+1.15*(B.a-.46)-.30*(mix(l2.g,l1.g,.3)-.5); deep*=max(smoothstep(.02,.14,wetness.g),smoothstep(.36,.5,damp)); float flooded=smoothstep(.44,.54,deep);
        float pool=max(flooded*.95,smoothstep(.80,.98,low*.72+damp*.55+churned*.34)*.85*smoothstep(.15,.32,damp));
        pool*=1.-smoothstep(.04,.30,rise);                // water lies on the flat, not on the banks
        float wet=max(max(churned*.9,damp*.6*(1.-green*.7)),smoothstep(.10,.42,deep));
        green*=1.-.85*churned;

        float grain=mix(mix(l1.g,l2.g,.45),mix(l1.r,l2.r,.42),smoothstep(.12,.55,green+.5*(l1.r-.5)));
        vec3 base=A.rgb*A.rgb;
        vec3 turned=mud*(.72+.6*l2.g); base=mix(base,turned,churned*.72);
        vec3 colour=base*mix(vec3(.20,.24,.30),vec3(1.46,1.36,1.16),grain);
        colour*=1.-.40*wet;

        vec2 near_=mix(n1.zw,n1.xy,green), far_=mix(n2.zw,n2.xy,green); far_=vec2(dot(far_,vec2(.809,-.588)),dot(far_,vec2(.588,.809)));
        vec2 slope=(B.rg-.5)*2.*1.7+near_*1.5+far_*1.3;
        vec3 U=normalize(N+vec3(-slope.x,0.,-slope.y)*(1.-.5*pool)), V=normalize(cameraPosition-xyz);
        float light=clamp(dot(U,sun),0.,1.);
        // Cloud shadow drifting over the field.
        float cloud=cloudAt(p), gust=gustAt(p), lit=(1.-.86*B.b)*cloud;
        // A gust lays the blades over and they flash their paler sides.
        float lick=green*(1.-pool)*smoothstep(.25,.85,gust+.55*(l2.r-.5)); colour*=1.-.10*green+.42*lick; colour+=vec3(.030,.032,.012)*lick;
        colour*=shade*(1.-.22*B.b)*(.80+.20*cloud)+light*key*lit*1.05;
        colour+=pow(clamp(dot(U,normalize(V+sun)),0.,1.),46.)*(.010+.055*wet)*key*lit*(1.-pool);

        // Standing water: the sky in it, brighter towards the horizon, and the sun's track.
        float close=1./(1.+distance(cameraPosition,xyz)*.05);
        if(pool>.004){
        float chop=.35+gust; vec2 run=vec2(p.x*1.9+p.y*.8,p.y*2.3-p.x*.5);
        vec3 lake=normalize(vec3(n2.z*.05+(sin(run.x-t*2.6+l2.g*5.)+.6*sin(run.x*2.7-t*4.+l1.r*4.))*.020*chop,1.,n2.w*.05+(sin(run.y+t*1.9+l2.r*5.)+.6*sin(run.y*2.3-t*3.4))*.020*chop));
        vec3 back=reflect(-V,lake); float fres=.04+.96*pow(1.-max(0.,dot(V,lake)),4.);
        // Broken cloud lies in the water and slides across it.
        vec2 up=back.xz/(back.y+.35)*2.6+p*.075+vec2(t*.06,t*.024); up+=.7*vec2(cloud_(up*.6),cloud_(up*.6+9.));
        float torn=smoothstep(.34,.72,cloud_(up)*.62+cloud_(up*vec2(2.1,2.9)+4.)*.38);
        vec3 sky=mix(mix(skyHigh*1.25,mix(skyHigh,skyLow,.62),torn),skyLow*.62,smoothstep(.42,.05,back.y));
        // Low down, the far wood stands on its head in it.
        sky=mix(mud*.55+shade*.05,sky,smoothstep(.03,.17,back.y+.05*sin(p.x*.23)+.03*sin(p.x*.71)));
        float blaze=pow(clamp(dot(back,sun),0.,1.),9.), spark=pow(clamp(dot(back,sun),0.,1.),60.)*smoothstep(.55,.85,l1.g*.5+l2.r*.5);
        float shallow=1.-smoothstep(.50,.78,deep);
        vec3 bed=mud*vec3(1.05,.92,.74)*(.6+.6*l2.g)*(shade+key*.35);
        vec3 water=mix(mix(bed*.62,bed*1.15,shallow),sky,clamp(.40+.12*torn-.26*shallow+fres+.10*(gust-.5),0.,1.));
        water+=(blaze*.07+spark*.5)*key*cloud*(1.-.8*B.b);
        // A lit lip where the water meets the mud.
        colour*=1.-.35*smoothstep(.30,.46,deep)*(1.-pool)*step(.02,wetness.g);
        water+=(1.-smoothstep(.0,.35,abs(pool-.5)))*.035*(shade+key)*step(.05,wetness.g);
        colour=mix(colour,water,pool);
        }
        // From high above, the field is lifted out of the dusk so men stand out against it.
        colour*=1.+.18*smoothstep(10.,50.,cameraPosition.y);
        colour*=mix(vec3(.2,.27,.44),vec3(1.),day);      // night takes the light and leaves it blue
        float mist=smoothstep(fogNear,fogFar,distance(cameraPosition,xyz));
        gl_FragColor=vec4(mix(colour,fogTint,mist),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ground = new T.Mesh(geo, mat); ground.name = 'The ground'; ground.frustumCulled = false; scene.add(ground);
  return { bank, upload, mat, paint, uniforms, area, air };
}
