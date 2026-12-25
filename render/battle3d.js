// Yew • the 3D battlefield for the tower defence view. It reads the simulation
// (sim/battle.js) and never changes it. World units are metres; the English
// face -z, the French come from far -z.
import * as T from '../three.module.min.js';
import { loadCrowd, fetchCrowd, loadProp, SPRAWLS } from '../line.js?v=5';
import { makeSalvo } from '../salvo.js?v=5';
import { sky, storm, noiseMap, sampler, Batch } from '../world.js?v=5';
import { loadAsset } from '../assets.js';
import { companySlots, isActive } from '../sim/battle.js';
import { makeFx, MAN, HORSE, LYING } from './fx.js';
import { setGrade } from './grade.js';
import { makeRain } from './rain.js';
import { armsMaterial, makeBanners } from './banners.js';
import { makeHorses, fetchHorses } from './horses.js';
import { see, level, UNSEEN, SMALL } from './view.js';
import { makePacer, warm } from './pace.js';
import { weapon, bannerCloth, chargeAtlas, coatFor, woolFor, kitFor, paviseMesh, trapperSheet, ENGLISH } from './arms.js';
import { lookOf, makeScenery, RIVER } from './scenery.js';
import { makeMood } from './mood.js';
import { MOAT } from './harfleur.js';
import { bend, lift, setHill, slope } from './ridge.js';
import { GROUND } from '../fps/ballistics.js';
import { helmOf, loadHelms } from './helms1346.js';
import { ancientArms, banners1346, coat1346, genoeseCoat, heater, houseOf, lordsAtlas, makeReins, paintTrapper } from './arms1346.js';

const { sin, cos, abs, max, min, floor, ceil, PI, hypot, atan2, exp } = Math;
const sat = x => max(0, min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const frac = x => x - floor(x);
const NEAR = 18;      // men drawn in full detail when the camera is down among them
const hash = (i, s) => frac(sin((i + 1) * 52.127 + s * 31.19) * 2381.07);

// ---------------------------------------------------------------- terrain
function makeTerrain(scene, field, clock, n, soil, bump, look, routes) {
  const f = field, depth = f.def.depth, behind = f.def.behind;
  // Height: flat where men fight, banks rising into the woods and behind the French.
  function bank(x, z) {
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
  }
  const W = f.half + 60 + (look.wide || 0), z0 = -depth - 90, z1 = behind + 60;
  const nx = 150, nz = 220, pos = [], uv = [], dye = [], ix = [], mud = [], path = [];
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
    // The outermost columns reach far into the woods, so a wide screen never sees past the edge.
    const x = j === 0 ? -W - 220 : j === nx ? W + 220 : -W + 2 * W * j / nx, z = z0 + (z1 - z0) * i / nz;
    const clod = n(43 + x * .204, 36 - z * .131), gully = n(51 + x * .86, 22 - z * .56);
    const rut = sin(x * 9.7 + clod * 5.7 - z * .11), rise = bank(x, z);
    const wet = sat((.75 * gully + .33 * clod - .067 * rut - .194) * 1.46 - rise);
    pos.push(x, rise, z);
    uv.push(x * .275 + .155 * clod, -z * .26 + .055 * gully);
    let trod = 0;
    if (look.grass) for (const rt of routes) trod = max(trod, 1 - smooth(sat((rt.project(x, z).d - rt.half + 3.5) / 4)));
    path.push(max(trod, .62 * smooth(sat((z + 52) / 40)) * smooth(sat((34 - z) / 10)) * smooth(sat((70 - abs(x)) / 12))));
    dye.push(sat(.15 + clod * .84 + rut * .09), wet, sat(1 - rise * .25));
    mud.push((x + f.half) / (f.cols * f.cell), (z - f.zMin) / (f.rows * f.cell));
    if (i < nz && j < nx) { const k = i * (nx + 1) + j; ix.push(k, k + nx + 2, k + 1, k, k + nx + 1, k + nx + 2); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('dye', new T.Float32BufferAttribute(dye, 3));
  geo.setAttribute('mudUv', new T.Float32BufferAttribute(mud, 2));
  geo.setAttribute('path', new T.Float32BufferAttribute(path, 1));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  // The simulation's wetness grid, uploaded a few times a second.
  // Red: wetness. Green: standing water in the flooded hollows off the tracks.
  const wetTex = new T.DataTexture(new Uint8Array(f.cols * f.rows * 2), f.cols, f.rows, T.RGFormat);
  wetTex.magFilter = wetTex.minFilter = T.LinearFilter;
  let version = -1;
  function upload() {
    if (version === f.version) return;
    version = f.version;
    const d = wetTex.image.data;
    for (let k = 0; k < f.wet.length; k++) { d[2 * k] = f.wet[k] * 255; d[2 * k + 1] = f.pool ? f.pool[k] * 255 : 0; }
    wetTex.needsUpdate = true;
  }
  upload();
  const mat = new T.ShaderMaterial({
    uniforms: { t: clock, clay: { value: soil }, ruts: { value: bump }, fogTint: { value: scene.fog.color }, churn: { value: wetTex },
      fogNear: { value: scene.fog.near }, fogFar: { value: scene.fog.far },
      key: { value: look.live.key }, shade: { value: look.live.shade },
      day: { value: look.live.day }, brown: { value: look.brown || 0 }, grass: { value: look.grass }, meadow: { value: new T.Vector3(...(look.meadow || [0, 0, 0])) } },
    vertexShader: `
      attribute vec3 dye; attribute vec2 mudUv; attribute float path; varying float trod;
      varying vec3 xyz,N,pigment; varying vec2 coord,mc;${bend()}
      void main(){ xyz=vec3(position.x,position.y+ridge(position.z),position.z); N=normal; coord=uv; pigment=dye; mc=mudUv; trod=path;
        gl_Position=projectionMatrix*viewMatrix*vec4(xyz,1.); }`,
    fragmentShader: `
      varying vec3 xyz,N,pigment; varying vec2 coord,mc;
      uniform sampler2D clay,ruts,churn; uniform vec3 fogTint,meadow,key,shade; uniform float day,brown,t,fogNear,fogFar,grass; varying float trod;
      void main(){
        vec3 top=texture2D(clay,coord).rgb;
        vec3 wash=texture2D(clay,mat2(.38,-.21,.19,.36)*coord).rgb;
        vec2 relief=texture2D(ruts,coord).rg-.5;
        // The wetness grid is coarse, so its edge is broken up by the lie of the ground.
        vec2 wander=vec2(sin(xyz.z*.31+sin(xyz.x*.23)*1.3),sin(xyz.x*.27+sin(xyz.z*.37)*1.6));
        vec2 rim=mc+wander*.012+(wash.rg-.22)*.05;
        vec2 edge=smoothstep(vec2(.01),vec2(.07,.13),rim)*smoothstep(vec2(.01),vec2(.07,.13),1.-rim);
        vec2 fieldTex=texture2D(churn,mc+wander*.007+relief*.016+(wash.rg-.22)*.05).rg*edge.x*edge.y;
        float field=fieldTex.r, flooded=smoothstep(.42,.60,fieldTex.g+.9*(.2-top.r)+.35*relief.x);
        float churned=smoothstep(.35,.95,field);
        float flood=pigment.g*.6+.12-1.68*top.r-.95*wash.r+.5*churned;
        float pool=max(smoothstep(.72,.82,flood)*.6,flooded*.92);
        float wet=max(smoothstep(.30,.72,flood),churned);
        vec3 clod=mix(top,wash,.26); clod=mix(vec3(dot(clod,vec3(.35,.5,.15))),clod,.45)*vec3(.98,1.02,.87);
        vec3 soil=clod*(.54+.78*pigment.r)*(1.-.38*wet);
        soil*=1.-.32*churned;
        soil=mix(soil,dot(soil,vec3(.5,.4,.1))*vec3(1.12,.98,.72),brown);      // chalk country, not red clay
        // Meadow and stubble, worn to earth where feet and hooves have gone.
        float green=grass*(1.-smoothstep(.3,.8,trod+.35*(top.r*2.-1.)))*(1.-.75*churned);
        float blade=texture2D(clay,coord*mat2(3.1,1.2,-1.4,2.9)).g, tuft=texture2D(ruts,coord*.31).r;
        float mid=texture2D(clay,coord*.47+.3).g, patchy=smoothstep(.25,.75,tuft*.3+mid*.5+pigment.r*.25);
        vec3 turf=mix(meadow*vec3(1.05,.98,.9),meadow*vec3(.74,.86,.74),patchy)*(.14+.2*pigment.r+2.6*blade*blade+1.2*top.r+1.7*mid*mid);
        turf=mix(turf,soil*vec3(.85,.9,.85),smoothstep(.42,.6,wash.r+.3*relief.x+.2*relief.y)*.45);
        soil=mix(soil,turf,green);
        vec3 U=normalize(N+vec3(relief.x,0.,-relief.y)*3.5);
        vec3 V=normalize(cameraPosition-xyz);
        vec3 L=normalize(vec3(-.25,.49,-1.));
        float light=clamp(dot(U,L),0.,1.);
        // Cloud shadow drifting over the field.
        float cloud=sin(xyz.x*.021+t*.05+sin(xyz.z*.017)*1.7)*sin(xyz.z*.026-t*.034+sin(xyz.x*.013)*2.1);
        vec3 colour=soil*(shade+light*key*(1.+.28*cloud));
        colour+=pow(clamp(dot(U,normalize(V+L)),0.,1.),58.)*(.024+.066*wet)*key;
        vec3 lake=normalize(vec3(relief.x*.38,1.,relief.y*.41+sin(xyz.z*6.+xyz.x*1.3+t*3.5)*.011));
        float streak=pow(clamp(dot(reflect(-V,lake),normalize(vec3(.062,.154,-1.))),0.,1.),114.);
        float grazing=1.-max(0.,dot(V,lake));
        vec3 water=fogTint*(.13+.62*grazing*grazing*grazing)+soil*.10+streak*.35*key;
        colour=mix(colour,water,.8*pool);
        colour*=.56+.44*pigment.b;
        // From high above, the field is lifted out of the dusk so men stand out against it.
        colour*=1.+.45*smoothstep(10.,50.,cameraPosition.y);
        colour*=mix(vec3(.2,.27,.44),vec3(1.),day);      // night takes the light and leaves it blue
        float mist=smoothstep(fogNear,fogFar,distance(cameraPosition,xyz));
        gl_FragColor=vec4(mix(colour,fogTint,mist),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const ground = new T.Mesh(geo, mat);
  ground.name = 'Agincourt • the ploughland';
  scene.add(ground);
  return { bank, upload, mat };
}

// Bare October woods along both edges, baked into one mesh.
function makeWoods(scene, field, bank, r, look) {
  const timber = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const bark = [0x2b2622, 0x3a312a, 0x302b28, 0x453a30].map(c => new T.Color(c));
  const wood = new Batch();
  const V = (x, y, z) => new T.Vector3(x, y, z);
  // The last russet leaves of late October, a few flecks on each twig.
  const leaf = [0x6b4a26, 0x7c5a2a, 0x59402a, 0x6d5f30].map(c => new T.Color(c));
  function leaves(at, h) {
    for (let i = 0; i < 2; i++) {
      const c = leaf[floor(r(0, 4))], k = wood.p.length / 3, x = at.x + r(-.5, .5) * h, y = at.y + r(-.45, .3) * h, z = at.z + r(-.5, .5) * h, s = r(.25, .6);
      wood.vertex(V(x - s, y, z + r(-s, s)), c); wood.vertex(V(x + s, y + r(-.2, .3), z + r(-s, s)), c); wood.vertex(V(x + r(-s, s), y + s * 1.3, z + r(-s, s)), c); wood.i.push(k, k + 1, k + 2);
    }
  }
  function branch(a, b, w, depth, col) {
    const d = b.clone().sub(a), h = d.length();
    const mid = a.clone().lerp(b, .54).add(V(r(-.3, .3), 0, r(-.3, .3)));
    wood.log(a, mid, w, w * .65, col, depth > 1 ? 5 : 3);
    wood.log(mid, b, w * .65, w * .24, col, depth > 1 ? 4 : 3);
    if (depth === 0) { if (r() < .75) leaves(b, h); return; }
    const side = r() < .5 ? -1 : 1;
    branch(mid, mid.clone().addScaledVector(d, .41).addScaledVector(V(side * r(.25, .65), r(.02, .25), r(-.36, .36)), h), w * .47, depth - 1, col);
    branch(b, b.clone().addScaledVector(d, .54).addScaledVector(V(-side * r(.19, .47), r(.05, .18), r(-.33, .33)), h), w * .34, depth - 1, col);
  }
  const depth = field.def.depth, behind = field.def.behind;
  for (let i = 0; i < look.trees; i++) {
    const side = i % 2 ? -1 : 1, z = r(-depth - 40, behind + 30);
    if (look.name === 'river' && z > RIVER.from - 6 && z < RIVER.to + 6) continue;
    const x = side * (field.halfWidth(z) + r(1, 45));
    const h = r(7, 17);
    const a = V(x, bank(x, z) - .8, z), b = a.clone().add(V(r(-1.5, 1.5), h, r(-1.5, 1.5)));
    branch(a, b, .045 * h, i % 3 === 0 ? 3 : 2, bark[i % 4]);
  }
  for (let i = 0; i < look.farTrees; i++) {
    const x = r(-90, 90), z = r(-depth - 80, -depth - 40);
    const h = r(6, 14), a = V(x, bank(x, z) - .8, z);
    branch(a, a.clone().add(V(r(-1, 1), h, r(-1, 1))), .045 * h, 2, bark[i % 4]);
  }
  wood.draw(scene, 'The woods of Tramecourt and Agincourt', timber);
}

// ---------------------------------------------------------------- small props
function makeStakes(scene, max, prop) {
  // The stake model is a single sharpened pole from the Meshy community library (CC0), cut down to 1k triangles,
  // and to a hundred for stakes seen from high up.
  const batch = (geometry, name) => {
    const mesh = new T.InstancedMesh(geometry, prop.material, max);
    mesh.name = name; mesh.count = 0; mesh.frustumCulled = false;
    scene.add(mesh); return mesh;
  };
  const full = batch(prop.geometry, 'Sharpened stakes'), small = batch(prop.far, 'Sharpened stakes • small');
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
  return function update(stakes) {
    full.count = small.count = 0;
    for (const st of stakes) {
      const seen = level(st.x, 0, st.z, 1.5, 2, 46);
      if (seen === UNSEEN) continue;
      // Planted leaning towards the enemy, about 40 degrees off upright.
      e.set(-.7 + hash(st.id, 1) * .15, st.lean + (hash(st.id, 2) - .5) * .3, (hash(st.id, 3) - .5) * .12, 'YXZ');
      q.setFromEuler(e);
      m.compose(p.set(st.x, -.1, st.z), q, s.set(1, st.alive ? 1 : .35, 1));
      const mesh = seen === SMALL ? small : full;
      mesh.setMatrixAt(mesh.count++, m);
    }
    for (const mesh of [full, small]) {
      mesh.visible = mesh.count > 0;
      mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16); mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

// The small pits dug on the slope at Crécy: a dark hole with the spoil thrown up on the uphill side.
function makePits(scene, max) {
  const hole = new T.InstancedMesh(new T.CircleGeometry(.62, 9).rotateX(-PI / 2), new T.MeshBasicMaterial({ color: 0x0d0806 }), max);
  const heap = new T.InstancedMesh(new T.ConeGeometry(.62, .3, 7).scale(1.25, 1, .6), new T.MeshLambertMaterial({ color: 0x5a4029, flatShading: true }), max);
  hole.name = 'Pits'; hole.frustumCulled = heap.frustumCulled = false; hole.renderOrder = 1; scene.add(hole, heap);
  const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  return function update(pits) {
    let k = 0;
    for (const o of pits) {
      if (k >= max) break;
      const w = (.85 + .3 * hash(o.id, 1)) * (o.alive ? 1 : .55);
      q.setFromAxisAngle(up, hash(o.id, 2) * 6);
      hole.setMatrixAt(k, m.compose(p.set(o.x, .07, o.z), q, s.set(w, 1, w)));
      heap.setMatrixAt(k++, m.compose(p.set(o.x + .1, .1, o.z + .85), q.setFromAxisAngle(up, (hash(o.id, 3) - .5) * .8), s.set(w, 1, w)));
    }
    hole.count = heap.count = k; hole.instanceMatrix.needsUpdate = heap.instanceMatrix.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- the scene
export async function makeBattlefield(canvas, b) {
  setHill(b.data.hill); GROUND.lift = lift;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = T.SRGBColorSpace;
  setGrade(renderer);
  renderer.toneMappingExposure = 1.3;
  const scene = new T.Scene();
  const look = lookOf(b.data);
  const mood = makeMood(look.name, b); look.live = mood.live;
  scene.fog = new T.Fog(0, ...look.fog);
  const camera = new T.PerspectiveCamera(45, 1, .5, 1600);
  scene.add(camera);
  const hemi = new T.HemisphereLight(0xd3c9e7, 0x74515c, 1.53);
  const corona = new T.DirectionalLight(0xffbf8f, 3.24); corona.position.set(-.25, .54, -1);
  const fill = new T.DirectionalLight(0xffeedd, 2.7); fill.position.set(.54, .52, 1);
  function daylight() {
    const m = mood.live;
    scene.fog.color.setRGB(m.mist.x, m.mist.y, m.mist.z, T.LinearSRGBColorSpace);
    hemi.color.copy(m.hemi); hemi.groundColor.copy(m.under); hemi.intensity = m.hemiI;
    corona.color.copy(m.sun); corona.intensity = m.sunI; fill.color.copy(m.fill); fill.intensity = m.fillI;
  }
  daylight();
  const glow = new T.PointLight(0xffb66b, 0, 2.5, 1.6);
  scene.add(hemi, corona, fill);     // glow belongs to Arrowstorm's sparks. Here it never shines, so no shader need reckon with it
  const loader = new T.TextureLoader();
  // Everything is asked for at once; each part is then built as soon as its files are in.
  fetchCrowd('Longbow', true); fetchCrowd('Bill', false); fetchHorses();
  for (const name of ['ManAtArms', 'Billman']) fetchCrowd(name, false, { palette: true });
  const stakeModel = b.data.pits ? null : loadProp('Stake'), heraldry = name => loadAsset(() => loader.loadAsync(new URL(`../assets/heraldry/${name}.jpg`, import.meta.url).href)).catch(() => null);
  const shields = Promise.all(['france-shield', 'albret-surcoat', 'royal-shield'].map(heraldry));
  stakeModel?.catch(() => { /* reported where it is used */ });
  const [soil, bump] = await Promise.all([
    loadAsset(() => loader.loadAsync(new URL('../assets/Soil.webp', import.meta.url).href)),
    loadAsset(() => loader.loadAsync(new URL('../assets/FallowBump.webp', import.meta.url).href)),
  ]);
  soil.colorSpace = T.SRGBColorSpace;
  for (const map of [soil, bump]) { map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = min(4, renderer.capabilities.getMaxAnisotropy()); }
  const clock = { value: 0 }, noise = noiseMap();
  // No eclipse over the battle: the black sun is a painted mood, not an event of the day.
  sky(scene, clock, noise.tex, { eclipse: 0, tone: mood.live });
  const rain = storm(scene, glow, sampler(1326), 0), shower = makeRain(scene, clock, mood.live);      // the crows, and the rain
  const terrain = makeTerrain(scene, b.field, clock, noise.n, soil, bump, look, Object.values(b.routes));
  makeWoods(scene, b.field, terrain.bank, sampler(1415), look);
  const stakes = b.data.pits ? makePits(scene, 500) : makeStakes(scene, 400, await stakeModel);
  const [france, albret, royalArms] = await shields, old = b.data.arms === 'ancient';
  const arms = old ? ancientArms(france, royalArms) : { france, albret, royal: royalArms };
  const banners = makeBanners(scene, clock, mood.live, arms, look.name === 'agincourt', old ? banners1346(tex => armsMaterial(tex)) : null);

  // Men and horses.
  // The man-at-arms (made with Meshy for Yew) and the billman (Meshy community, CC0) are fitted to the
  // Arrowstorm skeleton, so they share its idle, walk and fighting clips.
  const MAXH = 80;
  const coat = chargeAtlas(old), lords = old ? lordsAtlas() : coat, mail = old;
  const dressOf = a => (old ? coat1346(a, b) : coatFor(a));
  const flag = { geometry: bannerCloth(), map: arms.france, held: 'banner' };
  const helms = old ? await loadHelms() : null, headgear = close => (old ? helms.foot(close) : {});
  const heavyKit = close => ({ ...headgear(close), lance: weapon('lance'), axe: weapon('axe'), sword: weapon('sword'), banner: weapon('banner'), ...(arms.france ? { flag } : {}), ...(old ? { shield: { geometry: heater(), arms: true, held: 'all' } } : {}) });
  const lightKit = close => ({ ...headgear(close), ...Object.fromEntries(['spear', 'falchion', 'crossbow', 'bow', 'torch'].map(k => [k, weapon(k)])), ...(old ? { quiver: { geometry: weapon('quiver'), held: 'crossbow' } } : {}) });
  const [archers, english, french, frenchLight, fallen, fallenEnglish, horses] = await Promise.all([
    loadCrowd('Longbow', true, 220),
    loadCrowd('ManAtArms', false, 60, { palette: true, coat, mail, kit: { ...headgear(), lance: weapon('lance'), axe: weapon('axe') } }),
    loadCrowd('ManAtArms', false, 420, { palette: true, coat: lords, mail, kit: heavyKit() }),
    loadCrowd('Billman', false, 320, { palette: true, normal: true, bare: true, kit: lightKit() }),
    loadCrowd('ManAtArms', false, 300, { palette: true, coat: lords, mail, still: true, kit: headgear() }),
    loadCrowd('Bill', false, 120, { tint: new T.Color(0xd8c8b0), still: true }),
    makeHorses(trapperSheet(old ? paintTrapper : null), MAXH, old, helms?.rider()),
  ]);
  for (const c of [archers, english, french, frenchLight, fallen, fallenEnglish]) scene.add(c.mesh);
  // The same men in full detail, for the few who stand right before the camera. That can only happen once a
  // battle is under way, so their pictures are fetched after the field has opened. Until then, or if they
  // fail to come, the distant models serve.
  let knightsNear = null, lightNear = null;
  async function loadNear() {
    const pair = await Promise.all([
      loadCrowd('ManAtArms', false, NEAR, { near: true, normal: true, coat: lords, mail, kit: heavyKit(true) }),
      loadCrowd('Billman', false, NEAR, { near: true, normal: true, bare: true, kit: lightKit(true) }),
    ]);
    const wings = new T.Group(); for (const c of pair) wings.add(c.mesh);
    await warm(renderer, wings, camera, scene);
    scene.add(...pair.map(c => c.mesh)); [knightsNear, lightNear] = pair;
  }
  const nearest = new Set(), byDistance = [];
  function pickNear(b) {
    nearest.clear(); byDistance.length = 0;
    if (!knightsNear || camera.position.y > 12) return;
    for (const a of b.agents) if (!a.mounted && isActive(a)) {
      const d = hypot(a.x - camera.position.x, a.z - camera.position.z);
      if (d < 26) byDistance.push([d, a]);
    }
    byDistance.sort((p, q) => p[0] - q[0]);
    for (let i = 0; i < min(NEAR, byDistance.length); i++) nearest.add(byDistance[i][1]);
  }
  const HEAVY = new Set(['footMaa', 'banner', 'thrown']);
  const pavises = paviseMesh(200); scene.add(pavises);
  const pm = new T.Matrix4(), pq = new T.Quaternion(), pUp = new T.Vector3(0, 1, 0), pOne = new T.Vector3(1, 1, 1), pPos = new T.Vector3();
  scene.add(horses.root);
  const pool = new Map(), spare = [];
  let made = 0;
  const reins = old ? makeReins(scene) : null;
  function mountFor(id, squire, house = floor(id / 5)) {
    let m = pool.get(id);
    if (m) { if (house !== m.house && old && !m.dead) m.dress(m.house = house, squire); return m; }
    if (spare.length) m = spare.pop();
    else if (made < MAXH) m = horses.makeHorse(made++);
    else {
      // Out of horses: take back the oldest that lies dead, one out of sight if there is one.
      let old = null;
      for (const [k, v] of pool) if (v.dead && (!old || v.seen === UNSEEN)) { old = k; if (v.seen === UNSEEN) break; }
      if (old !== null) { m = pool.get(old); pool.delete(old); }
      if (!m) return null;
    }
    m.dist = 0; m.dead = 0; m.dress(m.house = house, squire);
    pool.set(id, m);
    return m;
  }
  const fx = makeFx(scene, renderer, { live: mood.live, ground: terrain.bank, dry: { agincourt: .1, river: .35, fields: .6, siege: .85, ridge: .75 }[look.name] ?? .5 });
  const wetAt = (x, z) => b.field.inPool(x, z);
  const place3d = await makeScenery(scene, b, look, sampler(1066), terrain.bank, fx, clock);
  const salvo = makeSalvo(scene, { origin: () => new T.Vector3() }, () => {}, { capacity: 760, ground: 900, plain: true, landed: (x, z) => fx.arrow(x, z, wetAt(x, z)) });
  const deadMen = [];       // [x, z, yaw, french, seconds since he fell]
  // The sim steps 20 times a second. Men and horses are drawn part-way between their last two
  // places, so they glide, most of all beside a slowed arrow.
  const at = { x: 0, z: 0 };
  const between = a => {
    const k = api.between;
    at.x = a.px === undefined ? a.x : a.px + (a.x - a.px) * k; at.z = a.pz === undefined ? a.z : a.pz + (a.z - a.pz) * k;
    return at;
  };
  const place = a => {
    between(a);
    let d = a.heading - (a.face ?? a.heading); d = atan2(sin(d), cos(d));
    a.face = (a.face ?? a.heading) + d * api.turn;
    return at;
  };
  // From high above, men and horses are drawn a little larger than life so the fight can be read on a phone.
  let big = 1;
  const slots = [];
  const tmpA = [], tmpB = [];
  let lastWave = -1;

  // A man goes down: [x, z, yaw, french, seconds since he fell, coat, how he lies, onto his face or his back].
  function fall(x, z, yaw, fr, coat, helm) {
    deadMen.push([x, z, yaw, fr, 0, coat, floor(Math.random() * SPRAWLS), Math.random() < .55 ? 1 : -1, helm]);
    if (fr && Math.random() < .5) salvo.plant(x + (Math.random() - .5) * .5, .42 * big, z + (Math.random() - .5) * .5);
  }
  function readEvents(b) {
    for (const e of b.events) {
      if (e.type === 'loose') {
        const f = e.flight, c = b.companies.find(k => k.id === f.from);
        if (!c) continue;
        companySlots(c, slots);
        const n = min(ceil(f.n * 1.5), 90, slots.length * 4);
        tmpA.length = tmpB.length = 0;
        const ux = (f.x - f.sx) / max(1, f.range), uz = (f.z - f.sz) / max(1, f.range);
        for (let i = 0; i < n; i++) {
          const s = slots[i % slots.length];
          tmpA.push(new T.Vector3(s.x, 1.45, s.z));
          // Pick a landing point inside the beaten zone.
          const ang = Math.random() * PI * 2, rr = Math.sqrt(Math.random());
          const al = cos(ang) * rr * f.a, ac = sin(ang) * rr * f.w;
          tmpB.push(new T.Vector3(f.x + ux * al - uz * ac, 0, f.z + uz * al + ux * ac));
        }
        salvo.shower(tmpA, tmpB, f.t);
      } else if (e.type === 'englishDown') {
        const c = b.companies.find(k => k.id === e.company);
        if (c) for (let i = 0; i < e.n; i++) { const x = c.x + (Math.random() - .5) * c.front, z = c.z - Math.random() * 2; fall(x, z, PI + Math.random() - .5, 0); }
      } else if (e.type === 'death') {
        const man = b.agents.find(o => o.id === e.id) || e;
        fall(e.x, e.z, e.heading + (Math.random() - .5) * 1.4, 1, dressOf(man), old && helmOf(man).replace('king', 'bascinet'));
      } else if (e.type === 'land') {
        // Each arrow throws up its own mud as it strikes (salvo.landed), and each man hit shows it (drawFrench).
        if (e.flight.n > 20) api.shake = min(1, api.shake + .05);
      } else if (e.type === 'impale') {
        fx.burst('chip', e.x, 1.2, e.z, 16, 1.5); fx.crash(e.x, e.z, 0, 1.25);
        api.shake = min(1, api.shake + .5);
      } else if (e.type === 'horseDown') {
        fx.crash(e.x, e.z, b.agents.find(o => o.id === e.id)?.heading || 0, 1); for (let i = 0; i < 2; i++) salvo.plant(e.x + Math.random() - .5, .9, e.z + Math.random() * 1.6 - .8);
        api.shake = min(1, api.shake + .16);
      } else if (e.type === 'contact') {
        const a = b.agents.find(o => o.id === e.id);
        if (a) { fx.crash(a.x, a.z, 0, a.mounted ? 1.2 : .7); fx.steel(a.x, 1.3 * big, a.z + .6, 8, 1.2); }
        api.shake = min(1, api.shake + .4);
      } else if (e.type === 'stakeBroken') {
        const st = b.stakes.find(o => o.id === e.id); if (st && !b.data.pits) fx.burst('chip', st.x, .8, st.z, 14, 1.2);
      } else if (e.type === 'bolt' && e.from !== undefined) {
        const a = b.agents.find(o => o.id === e.from); if (a) salvo.shower([new T.Vector3(a.x, 1.4, a.z)], [new T.Vector3(e.x, .6, e.z)], e.t);
      } else if (e.type === 'wave' && e.wave !== lastWave) {
        lastWave = e.wave;
      }
    }
    if (deadMen.length > 480) deadMen.splice(0, deadMen.length - 480);
  }

  // Archers draw and loose in a ragged rhythm while their company shoots.
  function drawEnglish(b, t) {
    let ka = 0, ke = 0;
    const hide = api.hideSlot;
    for (const c of b.companies) {
      companySlots(c, slots);
      const stride = b.march && c.z - c.homeZ > .05 ? 1 : 0;   // the line walking forward
      const shooting = c.unit === 'archers' && c.state === 'line' && b.t - c.lastShot < 3;
      for (let i = 0; i < slots.length; i++) {
        // The player stands in this place: the camera is his eyes, so he is not drawn.
        if (hide && hide.company === c.id && hide.slot === i) continue;
        const s = slots[i], id = c.id * 100 + i;
        if (hide && inTheWay(s.x, s.z, 2.6)) continue;
        const off = hash(id, 1);
        if (c.unit === 'archers') {
          if (ka >= archers.max) continue;
          archers.place(ka, s.x, 0, s.z, c.face + PI + (off - .5) * .1, (.96 + .08 * off) * big);
          fx.shadow(s.x, s.z, big);
          if (shooting) {
            const ph = frac(t / (c.order === 'rapid' ? 4 : 6) + off);
            archers.animate(ka, floor(off * 5), t / 4 + off, 5 + floor(hash(id, 4) * 3), ph, 1);
          } else archers.animate(ka, floor(off * 5), t / 5 + off, 5, stride ? frac(t * .6 + off) : 0, stride);
          ka++;
        } else {
          if (ke >= english.max) continue;
          english.dress(ke, ENGLISH); english.arm(ke, i % 3 ? 'axe' : 'lance'); if (old) english.cap(ke, i % 4 ? 'bascinet' : 'kettle');
          const fighting = c.engaged > 0, blow = fighting ? lunge(t, off) : 0;
          english.place(ke, s.x - sin(c.face) * blow * .5, 0, s.z - cos(c.face) * blow * .5, c.face + PI + (off - .5) * .1, (.98 + .06 * off) * big, blow * .16);
          fx.shadow(s.x, s.z, big);
          english.animate(ke, floor(off * 5), t / 5 + off, fighting ? 6 + (i & 1) : 5, fighting ? frac(t * .5 + off) : stride ? frac(t * .6 + off) : 0, fighting ? 1 : stride);
          ke++;
        }
      }
    }
    archers.commit(ka); english.commit(ke);
  }

  // A man fighting throws his weight in behind each blow and steps back out of reach.
  const lunge = (t, off) => { const u = frac(t * .5 + off); return u < .3 ? smooth(u / .3) : u < .75 ? 1 - smooth((u - .3) / .45) : -.35 * sin((u - .75) * 4 * PI); };

  // From your own bow: a comrade or a cart right in front of the eye would hide the field, so it is left out.
  function inTheWay(x, z, reach) {
    const f = api.fp;
    if (!f) return false;
    const dx = x - f.x, dz = z - f.z, d = hypot(dx, dz);
    return d < reach && -dx * sin(f.yaw) - dz * cos(f.yaw) > d * .25;
  }

  // An arrow has just found this man or horse.
  function struck(a, w) {
    if (a.hit === a.shown) return;
    a.shown = a.hit;
    if (a.hit) { if (a.def.armour === 'plate') fx.steel(w.x, (a.mounted ? 1.9 : 1.25) * big, w.z + .3, 5, 1); else fx.burst('chip', w.x, 1.1 * big, w.z + .3, 3, .5); }
  }
  function drawFrench(b, t, dt) {
    let kf = 0, kl = 0, kp = 0, nf = 0, nl = 0;
    pickNear(b);
    const seen = new Set();
    for (const a of b.agents) {
      if (!isActive(a)) continue;
      if (a.mounted) {
        const m = mountFor(a.id, a.type === 'varlet', old ? houseOf(a, b) : undefined);
        if (!m) continue;
        seen.add(a.id);
        if (old) m.helm = helmOf(a);
        m.dist += a.speed * dt;
        const w = place(a), hurt = a.hit ? max(0, 1 - (b.t - a.hit) * 2.2) : 0;
        m.place(w.x, w.z, a.face, 1 + (big - 1) * .8);
        m.pose(m.dist, t, a.speed, max(a.state === 'refuse' ? 1 : 0, hurt), 0);
        if (m.seen === UNSEEN) continue;
        fx.shadow(w.x, w.z, 1 + (big - 1) * .8, HORSE);
        struck(a, w);
        // Hooves throw up the wet plough, or the dust of dry fields.
        if (a.speed > 3.5 && Math.random() < dt * a.speed * .5) fx.hoof(w.x, w.z, a.face, a.speed, wetAt(w.x, w.z) ? 1 : mood.rain * .5);
        continue;
      }
      const heavy = HEAVY.has(a.type), close = nearest.has(a);
      const crowd = close ? (heavy ? knightsNear : lightNear) : heavy ? french : frenchLight, k = close ? (heavy ? nf : nl) : heavy ? kf : kl;
      if (k >= crowd.max) continue;
      const off = hash(a.id, 1);
      if (heavy) crowd.dress(k, dressOf(a)); else crowd.colour(k, a.type === 'genoese' ? genoeseCoat(a) : woolFor(a));
      crowd.arm(k, kitFor(a)); if (old) crowd.cap(k, helmOf(a));
      const w = place(a), yaw = a.state === 'melee' ? 0 : a.face;
      // A man thrown or beaten down rises again as he finds his feet.
      a.lie = (a.lie || 0) + ((a.state === 'down' ? .9 : 0) - (a.lie || 0)) * api.turn;
      const flinch = a.hit ? max(0, .4 - (b.t - a.hit)) * .9 : 0, melee = a.state === 'melee', going = sat(a.speed / 1.2), blow = melee ? lunge(t, off) : 0;
      // On the march they lean into the mud and roll with each heavy step. A blow or an arrow rocks them back.
      const step = frac(t * .6 + off) * 2 * PI, lean = a.lie * (1 - going * .1) + going * (.05 + .035 * sin(step * 2)) + blow * .16 - flinch;
      crowd.place(k, w.x, a.lie * .13, w.z + blow * .5, yaw, (.97 + .07 * off) * big, lean, going * sin(step) * (heavy ? .07 : .045));
      fx.shadow(w.x, w.z, big, a.lie > .4 ? LYING : MAN, yaw);
      struck(a, w);
      if (melee && Math.random() < dt * 1.1) fx.steel(w.x + (Math.random() - .5) * .6, (1 + Math.random() * .6) * big, w.z + .7 * big, 4, .8);
      if (going > .5 && Math.random() < dt * 1.3) { if (wetAt(w.x, w.z)) fx.arrow(w.x, w.z, true); else { fx.burst(fx.dry > .5 ? 'dust' : 'mud', w.x, .1, w.z, 1, .5); if (Math.random() < .3) fx.mark(1, w.x, w.z, .3 * big, .5, 0, -yaw); } }
      if (a.state === 'melee') crowd.animate(k, floor(off * 5), t / 4 + off, 6 + (a.id & 1), frac(t * .5 + off), 1);
      else if (a.speed > .3) crowd.animate(k, floor(off * 5), t / 4 + off, 5, frac(t * .6 + off), sat(a.speed));
      else crowd.animate(k, floor(off * 5), t / 4 + off, 5, 0, 0);
      if (a.type === 'torch' && a.state !== 'rout' && Math.random() < dt * 16) fx.burst('fire', w.x + .4 * big, 1.75 * big, w.z + .3, 1, .55);
      if (a.type === 'pavisier' && kp < 200 && a.state !== 'rout') {
        const h = a.heading;
        pavises.setMatrixAt(kp++, pm.compose(pPos.set(w.x + sin(h) * .55 * big, 0, w.z + cos(h) * .55 * big), pq.setFromAxisAngle(pUp, h), pOne.setScalar(big)));
      }
      if (close) { if (heavy) nf++; else nl++; } else if (heavy) kf++; else kl++;
    }
    french.commit(kf); frenchLight.commit(kl); knightsNear?.commit(nf); lightNear?.commit(nl);
    pavises.count = kp; pavises.instanceMatrix.needsUpdate = true;
    // Horses that fell stay where they fell.
    for (const c of b.corpses) {
      if (c.kind !== 'horse') continue;
      // One whose horse was taken back for a living man is gone. It must not take another's.
      const m = pool.get(c.id);
      if (!m) continue;
      seen.add(c.id);
      if (!m.dead) m.dead = .001;
      // They fall every way, not in the ranks they rode in.
      const fell = min(1, m.dead / 1.3), turn = (hash(c.id, 3) - .5) * 2.6 * fell;
      m.place(c.x + (hash(c.id, 5) - .5) * 1.6 * fell, c.z + (hash(c.id, 7) - .5) * 2.4 * fell, c.heading + turn, 1 + (big - 1) * .8);
      m.dead = min(1.3, m.dead + dt); fx.shadow(c.x, c.z, 1.9 * big, LYING, 0, .8 * fell);
      if (m.dead > 1 && !m.soiled) m.soil();
      m.pose(m.dist, t, 0, 0, min(1, m.dead / 1.3));
    }
    for (const [id, m] of pool) if (!seen.has(id)) { pool.delete(id); spare.push(m); }
    horses.commit(pool.values());
    reins?.(b, 1 + (big - 1) * .8);
  }

  const soiled = new T.Color(), MUDDY = new T.Color(.62, .53, .44);
  function drawDead(dt) {
    let k = 0, ke = 0;
    for (const man of deadMen) {
      const [x, z, yaw, fr, was, , lies, way] = man;
      man[4] += dt;
      // The knees go, then the weight of the man takes him over, and he settles into the mud.
      const u = min(1, man[4] / .8), over = u < .35 ? .16 * smooth(u / .35) : .16 + .84 * ((u - .35) / .65) ** 2.2;
      const knees = .3 * smooth(min(1, u / .4)) * (1 - over), rock = man[4] > .8 && man[4] < 1.1 ? .05 * sin((man[4] - .8) / .3 * PI) : 0;
      if (was < .78 && man[4] >= .78) fx.fallen(x + sin(yaw) * way * .8, z + cos(yaw) * way * .8, .3);
      const crowd = fr ? fallen : fallenEnglish, i = fr ? k : ke;
      if (i >= crowd.max) continue;
      if (fr) { crowd.dress(i, man[5]); if (old) crowd.cap(i, man[8]); }
      crowd.colour(i, soiled.setRGB(1, 1, 1).lerp(MUDDY, min(1, max(0, man[4] - .7) / 2.5)));
      crowd.sprawl(i, lies);
      crowd.place(i, x, .15 * over * big - knees * big, z, yaw, big, way * (over - rock));
      fx.shadow(x + sin(yaw) * way * .85 * over * big, z + cos(yaw) * way * .85 * over * big, big, over > .6 ? LYING : MAN, yaw, over > .6 ? .75 : 1);
      if (fr) k++; else ke++;
    }
    fallen.commit(k); fallenEnglish.commit(ke);
  }

  // ------------------------------------------------------------ camera
  const view = { x: 0, z: -22, yaw: 0, pitch: .78, dist: 70 };
  const goal = { ...view };
  const ray = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), ndc = new T.Vector2();
  function clampView(v) {
    v.x = max(-90, min(90, v.x)); v.z = max(-b.field.def.depth - 30, min(60, v.z));
    v.dist = max(22, min(320, v.dist)); v.yaw = max((v.base || 0) - .55, min((v.base || 0) + .55, v.yaw)); v.pitch = max(.5, min(1.35, v.pitch));
  }
  let fpOn = false, swoop = 0, swoopFor = 1, shakeT = 0;
  const fromP = new T.Vector3(), fromQ = new T.Quaternion(), toP = new T.Vector3(), toQ = new T.Quaternion();
  let fromFov = 45;
  // Every change of viewpoint is flown, not cut: down into the archer's eyes, up again, along the French line.
  function fly(sec) { fromP.copy(camera.position); fromQ.copy(camera.quaternion); fromFov = camera.fov; swoop = swoopFor = sec; }
  function lens(fov, near, far) {
    if (abs(camera.fov - fov) < .02 && camera.near === near) return;
    camera.fov = fov; camera.near = near; camera.far = far; camera.updateProjectionMatrix();
  }
  function finish(dt, fov) {
    if (swoop > 0) {
      swoop = max(0, swoop - dt);
      const u = smooth(1 - swoop / swoopFor);
      toP.copy(camera.position); toQ.copy(camera.quaternion);
      camera.position.lerpVectors(fromP, toP, u); camera.quaternion.slerpQuaternions(fromQ, toQ, u);
      fov = fromFov + (fov - fromFov) * u;
      api.settled = swoop < .12;
    } else api.settled = true;
    if (api.shake > .003) {
      shakeT += dt; api.shake *= exp(-dt * 6);
      const k = api.shake * .012;
      camera.rotateX(sin(shakeT * 61) * k); camera.rotateY(sin(shakeT * 47 + 1) * k); camera.rotateZ(sin(shakeT * 39 + 2) * k * .8);
    }
    lens(fov, camera.position.y < 12 ? .03 : .5, 1600);
    camera.updateMatrixWorld();
    // 1 at a man's height, up to about half as large again from high over the field.
    big = api.fp ? 1 : 1 + .5 * sat((camera.position.y - lift(camera.position.z) - 6) / 45);
  }
  function placeCamera(dt) {
    const fp = api.fp, shot = api.shot;
    if (fp || shot) {
      // First person, or a set shot such as the opening of a wave.
      const s = fp || shot;
      if (!!fp !== fpOn && fp) fly(.65);
      fpOn = !!fp;
      camera.position.set(s.x, s.y + lift(s.z), s.z);
      camera.rotation.set(s.pitch + (fp ? (s.snap ? slope(s.z) : 0) : slope(s.z) * cos(s.yaw)), s.yaw, s.roll || 0, 'YXZ');
      finish(dt, s.fov);
      return;
    }
    if (fpOn) { fpOn = false; fly(.65); }
    clampView(goal);
    const k = 1 - exp(-dt * 10);
    for (const key of ['x', 'z', 'yaw', 'pitch', 'dist']) view[key] += (goal[key] - view[key]) * k;
    const h = sin(view.pitch) * view.dist, back = cos(view.pitch) * view.dist;
    camera.position.set(view.x + sin(view.yaw) * back, h + lift(view.z), view.z + cos(view.yaw) * back);
    camera.lookAt(view.x, lift(view.z), view.z);
    finish(dt, tdFov());
  }
  const tdFov = () => (camera.aspect < .9 ? 55 : 42);
  // Where a point in the world falls on the page, for labels. Null when it is behind the eye.
  const proj = new T.Vector3();
  function screen(x, y, z) {
    proj.set(x, y + lift(z), z).project(camera);
    if (proj.z > 1) return null;
    return { x: (proj.x + 1) / 2 * canvas.clientWidth, y: (1 - proj.y) / 2 * canvas.clientHeight };
  }
  function ground(px, py) {
    const r = canvas.getBoundingClientRect();
    ndc.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    plane.constant = 0;
    let on = ray.ray.intersectPlane(plane, hit);
    // On a slope, step to where the ray meets the ground at that height.
    if (b.data.hill) for (let i = 0; on && i < 8; i++) { plane.constant = -lift(hit.z); on = ray.ray.intersectPlane(plane, hit); }
    return on ? { x: hit.x, z: hit.z } : null;
  }
  // The beaten zone preview, painted on the ground.
  const ring = new T.Mesh(new T.RingGeometry(.92, 1, 48).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0xe8c58a, transparent: true, opacity: .75, depthWrite: false, fog: false }));
  ring.visible = false; ring.renderOrder = 3; scene.add(ring);
  function showZone(p, a, w, yaw) {
    ring.visible = !!p;
    if (!p) return;
    ring.position.set(p.x, .15, p.z); ring.scale.set(w, 1, a); ring.rotation.y = yaw;
  }

  // ------------------------------------------------------------ overlays for deployment and selection
  const ink = (color, opacity) => new T.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, side: T.DoubleSide });
  const flat = (mat, order = 2) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2), mat); m.renderOrder = order; m.visible = false; scene.add(m); return m; };
  function band(z0, z1, mat) {
    // A strip of ground between the woods, from z0 to z1.
    const g = new T.BufferGeometry(), p = [], ix = [];
    const n = 24;
    for (let i = 0; i <= n; i++) {
      const z = z0 + (z1 - z0) * i / n, hw = b.field.halfWidth(z);
      p.push(-hw, .08, z, hw, .08, z);
      if (i < n) ix.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
    }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix);
    const m = new T.Mesh(g, mat); m.renderOrder = 1; m.visible = false; scene.add(m); return m;
  }
  const D = b.data.deploy;
  const zoneArmy = band(D.zone[0], D.zone[1], ink(0xe8c58a, .2));
  const zoneStakes = band(D.stakeZone[0], D.zone[0], ink(0xc9763a, .18));
  const ghost = flat(ink(0xe8c58a, .35), 3);
  const stroke = flat(ink(0xe8c58a, .7), 3);
  const select = flat(ink(0xf5d08d, .28), 3);
  const arcs = [60, 120, 220].map((r, i) => {
    const m = new T.Mesh(new T.RingGeometry(r - .4 - i * .3, r + .4 + i * .3, 64, 1, PI * .5 - .9, 1.8).rotateX(-PI / 2), ink(0xf5d08d, .5 - i * .12));
    m.renderOrder = 2; m.visible = false; scene.add(m); return m;
  });
  const cartMeshes = new Map();
  const wood = new T.MeshLambertMaterial({ color: 0x5a3d2a }), sheaf = new T.MeshLambertMaterial({ color: 0xb59a6b });
  function cartMesh() {
    const g = new T.Group();
    const bed = new T.Mesh(new T.BoxGeometry(1.6, .35, 2.8), wood); bed.position.y = .9; g.add(bed);
    for (const x of [-.9, .9]) { const w = new T.Mesh(new T.CylinderGeometry(.6, .6, .12, 12).rotateZ(PI / 2), wood); w.position.set(x, .6, .2); g.add(w); }
    const load = new T.Mesh(new T.BoxGeometry(1.3, .5, 2.2), sheaf); load.position.y = 1.3; g.add(load);
    const shaft = new T.Mesh(new T.BoxGeometry(.1, .1, 2.4), wood); shaft.position.set(0, .8, -2.4); g.add(shaft);
    g.userData.load = load;
    scene.add(g); return g;
  }
  function drawCarts(b) {
    const seen = new Set();
    for (const k of b.carts) {
      let m = cartMeshes.get(k.id);
      if (!m) { m = cartMesh(); cartMeshes.set(k.id, m); }
      m.position.set(k.x, 0, k.z); m.visible = !(api.hideSlot && inTheWay(k.x, k.z, 9)); seen.add(k.id);
      m.userData.load.scale.y = max(.05, min(1, k.arrows / 2000));
    }
    for (const [id, m] of cartMeshes) if (!seen.has(id)) m.visible = false;
  }
  // The French tracks, drawn as chevrons pointing toward the English line during deployment and the council.
  const chevrons = [];
  for (const rt of Object.values(b.routes || {})) {
    for (let s = 6; s < rt.total - 2; s += 7) {
      const p = rt.at(s);
      chevrons.push({ x: p.x, z: p.z, yaw: atan2(p.ux, p.uz) });
    }
  }
  const chevGeo = new T.BufferGeometry();
  chevGeo.setAttribute('position', new T.Float32BufferAttribute([-1.6, 0, -1, 0, 0, .9, 0, 0, -.1, 1.6, 0, -1, 0, 0, -.1, 0, 0, .9], 3));
  const chevMesh = new T.InstancedMesh(chevGeo, ink(0xe8c58a, .45), chevrons.length);
  chevMesh.renderOrder = 2; chevMesh.visible = false; chevMesh.frustumCulled = false;
  {
    const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), one = new T.Vector3(1, 1, 1);
    chevrons.forEach((c, i) => chevMesh.setMatrixAt(i, m.compose(new T.Vector3(c.x, .2, c.z), q.setFromAxisAngle(up, c.yaw), one)));
  }
  scene.add(chevMesh);
  const overlay = { zones: false, ghost: null, line: null, selected: null, arcs: false, routes: false };
  function drawOverlay() {
    zoneArmy.visible = zoneStakes.visible = overlay.zones;
    chevMesh.visible = overlay.routes;
    const g = overlay.ghost;
    ghost.visible = !!g;
    if (g) {
      ghost.position.set(g.x, .12, g.z + g.d / 2 - .5); ghost.scale.set(g.w, 1, g.d); ghost.rotation.y = g.face || 0;
      ghost.material.color.set(g.ok ? 0xe8c58a : 0xd0402a);
    }
    const l = overlay.line;
    stroke.visible = !!l;
    if (l) {
      const len = max(.5, hypot(l.x2 - l.x1, l.z2 - l.z1));
      stroke.position.set((l.x1 + l.x2) / 2, .13, (l.z1 + l.z2) / 2);
      stroke.scale.set(len, 1, 2.2); stroke.rotation.y = -atan2(l.z2 - l.z1, l.x2 - l.x1);
      stroke.material.color.set(l.ok ? 0xe8c58a : 0xd0402a);
    }
    const c = overlay.selected;
    select.visible = !!c && (c.men > 0 || c.piece === 'cart');
    if (select.visible) {
      const w = c.front ? c.front + 2 : 4, d = c.front ? 4.2 : 4.5;
      select.position.set(c.x, .12, c.z + (c.front ? 1 : 0)); select.scale.set(w, 1, d); select.rotation.y = c.face || 0;
    }
    const showArcs = overlay.arcs && c && c.unit === 'archers';
    for (const a of arcs) { a.visible = !!showArcs; if (showArcs) { a.position.set(c.x, .1, c.z); a.rotation.y = c.face || 0; } }
  }

  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(min(devicePixelRatio || 1, 1.75, Math.sqrt(2600000 / (w * h))) * pacer.sharpness);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (!api.fp) camera.fov = w / h < .9 ? 55 : 42;
    camera.updateProjectionMatrix();
  }
  const pacer = makePacer(() => size());
  let mudT = 0, airT = 0;
  function render(b, dt, t, real = dt) {
    pacer.tick(real);
    api.turn = 1 - exp(-real * 9);
    clock.value = t;
    readEvents(b);
    salvo.fat = api.fp ? .8 : 2.3; salvo.wake = api.fp ? .8 : 1.6 + 2.2 * sat((camera.position.y - 8) / 50);
    fx.scale = 1 + (big - 1) * 1.5;
    salvo.tick(dt, []);
    // The camera first: what it cannot see is neither posed nor drawn.
    if (api.beforeCamera) api.beforeCamera();
    placeCamera(real);
    see(camera, canvas.height);
    drawEnglish(b, t);
    drawFrench(b, t, dt);
    drawDead(dt);
    place3d.tick(dt, t, big);
    // Mist creeps over the wet ground, and dust hangs over the dry.
    airT -= dt;
    if (airT <= 0 && !api.fp) { airT = .7; fx.add(fx.dry > .5 ? 'haze' : 'mist', api.view.x + (Math.random() - .5) * 90, 1.2, api.view.z - 45 * Math.random() - 5, .4, 0, .1, fx.dry > .5 ? 2 : 1); }
    fx.commitShadows(mood.rain); fx.tick(dt);
    stakes(b.stakes);
    drawCarts(b);
    drawOverlay();
    banners(b, camera);
    if (mood.tick(b, dt)) { daylight(); terrain.mat.uniforms.day.value = mood.live.day; salvo.day(.38 + .62 * mood.live.day); }
    rain.amount = 0; shower(mood.rain, camera); scene.fog.far = look.fog[1] * (1 - .3 * mood.rain);
    terrain.mat.uniforms.fogFar.value = scene.fog.far;
    rain.tick(t, dt, camera);
    mudT -= dt;
    if (mudT <= 0) { terrain.upload(); mudT = .5; }
    renderer.render(scene, camera);
  }
  // between: how far the drawing stands between the sim's last two steps. shot: a set camera, or null.
  const api = { look, scenery: place3d, renderer, scene, camera, render, size, view: goal, ground, showZone, overlay, fx, screen, fly, at: between,
    fp: null, shot: null, hideSlot: null, beforeCamera: null, between: 1, turn: 1, shake: 0, settled: true };
  size();
  api.pacer = pacer;
  await warm(renderer, scene, camera);
  loadNear().catch(() => { /* the distant models serve */ });
  return api;
}
