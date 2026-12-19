// Yew • the 3D battlefield for the tower defence view. It reads the simulation
// (sim/battle.js) and never changes it. World units are metres; the English
// face -z, the French come from far -z.
import * as T from '../three.module.min.js';
import { loadMounts } from '../mount.js?v=3';
import { loadCrowd, loadProp } from '../line.js?v=4';
import { makeSalvo } from '../salvo.js?v=3';
import { sky, storm, noiseMap, sampler, Batch } from '../world.js?v=3';
import { loadAsset } from '../assets.js';
import { companySlots, isActive } from '../sim/battle.js';

const { sin, cos, abs, max, min, floor, PI, hypot, atan2, exp } = Math;
const sat = x => max(0, min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const frac = x => x - floor(x);
const hash = (i, s) => frac(sin((i + 1) * 52.127 + s * 31.19) * 2381.07);

// ---------------------------------------------------------------- terrain
function makeTerrain(scene, field, clock, n, soil, bump) {
  const f = field, depth = f.def.depth, behind = f.def.behind;
  // Height: flat where men fight, banks rising into the woods and behind the French.
  function bank(x, z) {
    const hw = f.halfWidth(z);
    const e = smooth(sat(max((abs(x) - hw + 2) / 18, (-z - depth - 10) / 30, (z - behind) / 30)));
    return e * (1.2 + 7 * n(65 + x * .041, 68 - z * .044)) + .25 * sat(z / behind) * 2;
  }
  const W = f.half + 60, z0 = -depth - 90, z1 = behind + 60;
  const nx = 150, nz = 220, pos = [], uv = [], dye = [], ix = [], mud = [];
  for (let i = 0; i <= nz; i++) for (let j = 0; j <= nx; j++) {
    const x = -W + 2 * W * j / nx, z = z0 + (z1 - z0) * i / nz;
    const clod = n(43 + x * .204, 36 - z * .131), gully = n(51 + x * .86, 22 - z * .56);
    const rut = sin(x * 9.7 + clod * 5.7 - z * .11), rise = bank(x, z);
    const wet = sat((.75 * gully + .33 * clod - .067 * rut - .194) * 1.46 - rise);
    pos.push(x, rise, z);
    uv.push(x * .275 + .155 * clod, -z * .26 + .055 * gully);
    dye.push(sat(.15 + clod * .84 + rut * .09), wet, sat(1 - rise * .25));
    mud.push((x + f.half) / (f.cols * f.cell), (z - f.zMin) / (f.rows * f.cell));
    if (i < nz && j < nx) { const k = i * (nx + 1) + j; ix.push(k, k + nx + 2, k + 1, k, k + nx + 1, k + nx + 2); }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute('dye', new T.Float32BufferAttribute(dye, 3));
  geo.setAttribute('mudUv', new T.Float32BufferAttribute(mud, 2));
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
      fogNear: { value: scene.fog.near }, fogFar: { value: scene.fog.far } },
    vertexShader: `
      attribute vec3 dye; attribute vec2 mudUv;
      varying vec3 xyz,N,pigment; varying vec2 coord,mc;
      void main(){ xyz=position; N=normal; coord=uv; pigment=dye; mc=mudUv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
      varying vec3 xyz,N,pigment; varying vec2 coord,mc;
      uniform sampler2D clay,ruts,churn; uniform vec3 fogTint; uniform float t,fogNear,fogFar;
      void main(){
        vec3 top=texture2D(clay,coord).rgb;
        vec3 wash=texture2D(clay,mat2(.38,-.21,.19,.36)*coord).rgb;
        vec2 relief=texture2D(ruts,coord).rg-.5;
        vec2 fieldTex=texture2D(churn,mc).rg;
        float field=fieldTex.r, flooded=smoothstep(.25,.75,fieldTex.g);
        float churned=smoothstep(.35,.95,field);
        float flood=pigment.g*.6+.12-1.68*top.r-.95*wash.r+.5*churned;
        float pool=max(smoothstep(.72,.82,flood)*.6,flooded*.92);
        float wet=max(smoothstep(.30,.72,flood),churned);
        vec3 soil=mix(top,wash,.26)*vec3(.93,.98,1.15)*(.54+.78*pigment.r)*(1.-.38*wet);
        soil*=1.-.32*churned;
        vec3 U=normalize(N+vec3(relief.x,0.,-relief.y)*3.5);
        vec3 V=normalize(cameraPosition-xyz);
        vec3 L=normalize(vec3(-.25,.49,-1.));
        float light=clamp(dot(U,L),0.,1.);
        vec3 colour=soil*(vec3(.61,.66,.98)+light*vec3(1.56,.85,.53));
        colour+=pow(clamp(dot(U,normalize(V+L)),0.,1.),58.)*(.024+.066*wet)*vec3(1.,.6,.34);
        vec3 lake=normalize(vec3(relief.x*.38,1.,relief.y*.41+sin(xyz.z*6.+xyz.x*1.3+t*3.5)*.011));
        float streak=pow(clamp(dot(reflect(-V,lake),normalize(vec3(.062,.154,-1.))),0.,1.),114.);
        float grazing=1.-max(0.,dot(V,lake));
        vec3 water=vec3(.06,.05,.07)+vec3(.09,.06,.08)*grazing*grazing+streak*vec3(.5,.2,.06);
        colour=mix(colour,water,.8*pool);
        colour*=.56+.44*pigment.b;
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
function makeWoods(scene, field, bank, r) {
  const timber = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const bark = [0x231b28, 0x36232c, 0x29202b, 0x402b32].map(c => new T.Color(c));
  const wood = new Batch();
  const V = (x, y, z) => new T.Vector3(x, y, z);
  function branch(a, b, w, depth, col) {
    const d = b.clone().sub(a), h = d.length();
    const mid = a.clone().lerp(b, .54).add(V(r(-.3, .3), 0, r(-.3, .3)));
    wood.log(a, mid, w, w * .65, col, depth > 1 ? 5 : 3);
    wood.log(mid, b, w * .65, w * .24, col, depth > 1 ? 4 : 3);
    if (depth === 0) return;
    const side = r() < .5 ? -1 : 1;
    branch(mid, mid.clone().addScaledVector(d, .41).addScaledVector(V(side * r(.25, .65), r(.02, .25), r(-.36, .36)), h), w * .47, depth - 1, col);
    branch(b, b.clone().addScaledVector(d, .54).addScaledVector(V(-side * r(.19, .47), r(.05, .18), r(-.33, .33)), h), w * .34, depth - 1, col);
  }
  const depth = field.def.depth, behind = field.def.behind;
  for (let i = 0; i < 520; i++) {
    const side = i % 2 ? -1 : 1, z = r(-depth - 40, behind + 30);
    const x = side * (field.halfWidth(z) + r(1, 45));
    const h = r(7, 17);
    const a = V(x, bank(x, z) - .8, z), b = a.clone().add(V(r(-1.5, 1.5), h, r(-1.5, 1.5)));
    branch(a, b, .045 * h, i % 3 === 0 ? 3 : 2, bark[i % 4]);
  }
  for (let i = 0; i < 260; i++) {
    const x = r(-90, 90), z = r(-depth - 80, -depth - 40);
    const h = r(6, 14), a = V(x, bank(x, z) - .8, z);
    branch(a, a.clone().add(V(r(-1, 1), h, r(-1, 1))), .045 * h, 2, bark[i % 4]);
  }
  wood.draw(scene, 'The woods of Tramecourt and Agincourt', timber);
}

// ---------------------------------------------------------------- small props
function makeStakes(scene, max, prop) {
  // The stake model is a single sharpened pole from the Meshy community library (CC0), cut down to 1k triangles.
  const mesh = new T.InstancedMesh(prop.geometry, prop.material, max);
  mesh.castShadow = true;
  mesh.name = 'Sharpened stakes';
  mesh.count = 0; mesh.frustumCulled = false;
  scene.add(mesh);
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), p = new T.Vector3(), s = new T.Vector3();
  return function update(stakes) {
    let k = 0;
    for (const st of stakes) {
      // Planted leaning towards the enemy, about 40 degrees off upright.
      e.set(-.7 + hash(st.id, 1) * .15, st.lean + (hash(st.id, 2) - .5) * .3, (hash(st.id, 3) - .5) * .12, 'YXZ');
      q.setFromEuler(e);
      m.compose(p.set(st.x, -.1, st.z), q, s.set(1, st.alive ? 1 : .35, 1));
      mesh.setMatrixAt(k++, m);
    }
    mesh.count = k;
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function bannerTexture(colours, cross) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = colours[0]; x.fillRect(0, 0, 64, 96);
  x.fillStyle = colours[1];
  if (cross) { x.fillRect(26, 0, 12, 96); x.fillRect(0, 30, 64, 12); }
  else for (const [px, py] of [[16, 20], [44, 20], [30, 52], [16, 80], [44, 80]]) { x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 88, 64, 8);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Banners over each French group and the English royal standard, painted from ChatGPT's heraldry
// (assets/heraldry). The vanguard flies the arms of Charles d'Albret, Constable of France, who led it;
// the rest fly the royal arms of France. Without the pictures, plain painted flags stand in.
function armsMaterial(tex, colours, cross) {
  if (tex) { tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; }
  const map = tex || bannerTexture(colours, cross);
  const m = new T.SpriteMaterial({ map, fog: true });
  m.userData.aspect = tex && tex.image ? tex.image.width / tex.image.height : 64 / 96;
  return m;
}
function makeBanners(scene, arms = {}) {
  const french = armsMaterial(arms.france, ['#1d2f6b', '#c9a33b']);
  const albret = arms.albret ? armsMaterial(arms.albret) : french;
  const royal = armsMaterial(arms.royal, ['#a3221c', '#d8b247']);
  const VANGUARD = 2;   // wave index of the vanguard on foot
  const pool = [];
  const pole = new T.Mesh(new T.CylinderGeometry(.04, .05, 5, 5), new T.MeshLambertMaterial({ color: 0x3b2a1e }));
  pole.position.y = 2.5;
  const standard = new T.Group(); standard.add(pole);
  const flag = new T.Sprite(royal); flag.scale.set(1.8, 1.8 / royal.userData.aspect, 1); flag.position.y = 4.6; standard.add(flag);
  scene.add(standard);
  function get(i) {
    if (!pool[i]) { pool[i] = new T.Sprite(french); scene.add(pool[i]); }
    return pool[i];
  }
  return function update(b, cam) {
    let k = 0;
    const far = cam.position.y;
    const size = max(2, far * .045);
    for (const g of b.groups) {
      if (g.alive <= 0 || g.broken) continue;
      let x = 0, z = 0, n = 0;
      for (const a of g.agents) if (isActive(a) && a.state !== 'rout') { x += a.x; z += a.z; n++; }
      if (!n) continue;
      const s = get(k++);
      s.visible = true;
      s.material = g.wave === VANGUARD ? albret : french;
      const w = size * .8, h = w / s.material.userData.aspect;
      s.position.set(x / n, 4 + h * .9, z / n);
      s.scale.set(w, h, 1);
    }
    for (let i = k; i < pool.length; i++) pool[i].visible = false;
    standard.position.set(b.standard.x, 0, b.standard.z);
    standard.visible = b.standard.alive;
    const fw = max(1.8, size * .7);
    flag.scale.set(fw, fw / royal.userData.aspect, 1);
    flag.position.y = 4.6 + max(0, size * .45 - 1.3);
  };
}

// ---------------------------------------------------------------- the scene
export async function makeBattlefield(canvas, b) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x855572, 90, 520);
  const camera = new T.PerspectiveCamera(45, 1, .5, 1600);
  scene.add(camera);
  const hemi = new T.HemisphereLight(0xd3c9e7, 0x74515c, 1.53);
  const corona = new T.DirectionalLight(0xffbf8f, 3.24); corona.position.set(-.25, .54, -1);
  const fill = new T.DirectionalLight(0xeee6ff, 1.76); fill.position.set(.54, .52, 1);
  const glow = new T.PointLight(0xffb66b, 0, 2.5, 1.6);
  scene.add(hemi, corona, fill, glow);
  const loader = new T.TextureLoader();
  const [soil, bump] = await Promise.all([
    loadAsset(() => loader.loadAsync(new URL('../assets/Soil.png', import.meta.url).href)),
    loadAsset(() => loader.loadAsync(new URL('../assets/FallowBump.png', import.meta.url).href)),
  ]);
  soil.colorSpace = T.SRGBColorSpace;
  for (const map of [soil, bump]) { map.wrapS = map.wrapT = T.RepeatWrapping; map.anisotropy = min(4, renderer.capabilities.getMaxAnisotropy()); }
  const clock = { value: 0 }, noise = noiseMap();
  // No eclipse over the battle: the black sun is a painted mood, not an event of the day.
  sky(scene, clock, noise.tex, { eclipse: 0 });
  const rain = storm(scene, glow, sampler(1326));
  const terrain = makeTerrain(scene, b.field, clock, noise.n, soil, bump);
  makeWoods(scene, b.field, terrain.bank, sampler(1415));
  const stakes = makeStakes(scene, 400, await loadProp('Stake'));
  const heraldry = name => loadAsset(() => loader.loadAsync(new URL(`../assets/heraldry/${name}.jpg`, import.meta.url).href)).catch(() => null);
  const [france, albret, royalArms] = await Promise.all(['france-shield', 'albret-surcoat', 'royal-shield'].map(heraldry));
  const banners = makeBanners(scene, { france, albret, royal: royalArms });

  // Men and horses.
  // Billman and Knight are Meshy community models (CC0) fitted to the Arrowstorm skeleton, so
  // they share its idle, walk and fighting clips.
  const [archers, english, french, frenchLight, fallen, fallenEnglish, mounts] = await Promise.all([
    loadCrowd('Longbow', true, 220),
    loadCrowd('Billman', false, 60, { palette: true, normal: true, tint: new T.Color(0xa89c8a) }),
    loadCrowd('Knight', false, 420, { palette: true, normal: true }),
    loadCrowd('Billman', false, 320, { palette: true, normal: true, tint: new T.Color(0x8290b8) }),
    loadCrowd('Knight', false, 300, { palette: true, normal: true, tint: new T.Color(0xb8b8b8) }),
    loadCrowd('Bill', false, 120, { tint: new T.Color(0xd8c8b0) }),
    loadMounts(),
  ]);
  for (const c of [archers, english, french, frenchLight, fallen, fallenEnglish]) scene.add(c.mesh);
  const HEAVY = new Set(['footMaa', 'banner', 'thrown']);
  // Stand-in pavises: a painted board carried before each pavise-bearer.
  const paviseMat = new T.MeshLambertMaterial({ color: 0x3a4f86 });
  const pavises = new T.InstancedMesh(new T.BoxGeometry(.75, 1.35, .07).translate(0, .78, 0), paviseMat, 200);
  pavises.count = 0; pavises.frustumCulled = false; scene.add(pavises);
  const pm = new T.Matrix4(), pq = new T.Quaternion(), pUp = new T.Vector3(0, 1, 0), pOne = new T.Vector3(1, 1, 1), pPos = new T.Vector3();
  const pool = new Map(), spare = [], MAXH = 80;
  let made = 0;
  function mountFor(id) {
    let m = pool.get(id);
    if (m) return m;
    if (spare.length) m = spare.pop();
    else if (made < MAXH) { m = mounts(made++); scene.add(m.root); }
    else {
      // Out of horses: recycle the oldest corpse.
      for (const [k, v] of pool) if (v.dead) { pool.delete(k); m = v; break; }
      if (!m) return null;
    }
    m.dist = 0; m.dead = 0; m.root.visible = true;
    pool.set(id, m);
    return m;
  }
  const salvo = makeSalvo(scene, { origin: () => new T.Vector3() }, () => {});
  const deadMen = [];       // [x, z, yaw, french]
  const slots = [];
  const tmpA = [], tmpB = [];
  let lastWave = -1;

  function readEvents(b) {
    for (const e of b.events) {
      if (e.type === 'loose') {
        const f = e.flight, c = b.companies.find(k => k.id === f.from);
        if (!c) continue;
        companySlots(c, slots);
        const n = min(f.n, 60, slots.length * 3);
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
        if (c) for (let i = 0; i < e.n; i++) deadMen.push([c.x + (Math.random() - .5) * c.front, c.z - Math.random() * 2, Math.random() * 6.3, 0]);
      } else if (e.type === 'death') {
        deadMen.push([e.x, e.z, Math.random() * 6.3, 1]);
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
      const shooting = c.unit === 'archers' && c.state === 'line' && b.t - c.lastShot < 3;
      for (let i = 0; i < slots.length; i++) {
        // The player stands in this place: the camera is his eyes, so he is not drawn.
        if (hide && hide.company === c.id && hide.slot === i) continue;
        const s = slots[i], id = c.id * 100 + i;
        const off = hash(id, 1);
        if (c.unit === 'archers') {
          if (ka >= archers.max) continue;
          archers.place(ka, s.x, 0, s.z, c.face + PI + (off - .5) * .1, .96 + .08 * off);
          if (shooting) {
            const ph = frac(t / (c.order === 'rapid' ? 4 : 6) + off);
            archers.animate(ka, floor(off * 5), t / 4 + off, 5 + floor(hash(id, 4) * 3), ph, 1);
          } else archers.animate(ka, floor(off * 5), t / 5 + off, 5, 0, 0);
          ka++;
        } else {
          if (ke >= english.max) continue;
          english.place(ke, s.x, 0, s.z, c.face + PI + (off - .5) * .1, .98 + .06 * off);
          const fighting = c.engaged > 0;
          english.animate(ke, floor(off * 5), t / 5 + off, fighting ? 6 + (i & 1) : 5, fighting ? frac(t * .5 + off) : 0, fighting ? 1 : 0);
          ke++;
        }
      }
    }
    archers.commit(ka); english.commit(ke);
  }

  function drawFrench(b, t, dt) {
    let kf = 0, kl = 0, kp = 0;
    const seen = new Set();
    for (const a of b.agents) {
      if (!isActive(a)) continue;
      if (a.mounted) {
        const m = mountFor(a.id);
        if (!m) continue;
        seen.add(a.id);
        m.dist += a.speed * dt;
        m.root.position.set(a.x, 0, a.z);
        m.root.rotation.y = a.heading;
        m.pose(m.dist, t, a.speed, a.state === 'refuse' ? 1 : 0, 0);
        continue;
      }
      const heavy = HEAVY.has(a.type), crowd = heavy ? french : frenchLight, k = heavy ? kf : kl;
      if (k >= crowd.max) continue;
      const off = hash(a.id, 1);
      const yaw = a.state === 'melee' ? 0 : a.heading;
      crowd.place(k, a.x, 0, a.z, yaw, .97 + .07 * off, a.state === 'down' ? .9 : 0);
      if (a.state === 'melee') crowd.animate(k, floor(off * 5), t / 4 + off, 6 + (a.id & 1), frac(t * .5 + off), 1);
      else if (a.speed > .3) crowd.animate(k, floor(off * 5), t / 4 + off, 5, frac(t * .6 + off), sat(a.speed));
      else crowd.animate(k, floor(off * 5), t / 4 + off, 5, 0, 0);
      if (a.type === 'pavisier' && kp < 200 && a.state !== 'rout') {
        const h = a.heading;
        pavises.setMatrixAt(kp++, pm.compose(pPos.set(a.x + sin(h) * .55, 0, a.z + cos(h) * .55), pq.setFromAxisAngle(pUp, h), pOne));
      }
      if (heavy) kf++; else kl++;
    }
    french.commit(kf); frenchLight.commit(kl);
    pavises.count = kp; pavises.instanceMatrix.needsUpdate = true;
    // Horses that fell stay where they fell.
    for (const c of b.corpses) {
      if (c.kind !== 'horse') continue;
      const m = pool.get(c.id) || mountFor(c.id);
      if (!m) continue;
      seen.add(c.id);
      if (!m.dead) { m.dead = .001; m.root.position.set(c.x, 0, c.z); m.root.rotation.y = c.heading; }
      m.dead = min(1.3, m.dead + dt);
      m.pose(m.dist, t, 0, 0, min(1, m.dead / 1.3));
    }
    for (const [id, m] of pool) if (!seen.has(id)) { m.root.visible = false; pool.delete(id); spare.push(m); }
  }

  function drawDead() {
    let k = 0, ke = 0;
    for (const [x, z, yaw, fr] of deadMen) {
      const crowd = fr ? fallen : fallenEnglish, i = fr ? k : ke;
      if (i >= crowd.max) continue;
      crowd.place(i, x, .05, z, yaw, 1, 1);
      crowd.animate(i, 0, 0, 5, 0, 0);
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
    v.dist = max(22, min(320, v.dist)); v.yaw = max(-.55, min(.55, v.yaw)); v.pitch = max(.5, min(1.35, v.pitch));
  }
  let fpOn = false;
  function placeCamera(dt) {
    const fp = api.fp;
    if (fp) {
      // First person: the eyes of one archer in the line.
      camera.position.set(fp.x, fp.y, fp.z);
      camera.rotation.set(fp.pitch, fp.yaw, 0, 'YXZ');
      if (!fpOn || abs(camera.fov - fp.fov) > .05) { camera.fov = fp.fov; camera.near = .03; camera.far = 900; camera.updateProjectionMatrix(); }
      fpOn = true;
      camera.updateMatrixWorld();
      return;
    }
    if (fpOn) { fpOn = false; camera.near = .5; camera.far = 1600; size(); }
    clampView(goal);
    const k = 1 - exp(-dt * 10);
    for (const key of ['x', 'z', 'yaw', 'pitch', 'dist']) view[key] += (goal[key] - view[key]) * k;
    const h = sin(view.pitch) * view.dist, back = cos(view.pitch) * view.dist;
    camera.position.set(view.x + sin(view.yaw) * back, h, view.z + cos(view.yaw) * back);
    camera.lookAt(view.x, 0, view.z);
    camera.updateMatrixWorld();
  }
  function ground(px, py) {
    const r = canvas.getBoundingClientRect();
    ndc.set((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null;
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
      m.position.set(k.x, 0, k.z); m.visible = true; seen.add(k.id);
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
    renderer.setPixelRatio(min(devicePixelRatio || 1, 1.75, Math.sqrt(2600000 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < .9 ? 55 : 42;
    camera.updateProjectionMatrix();
  }
  size();
  let mudT = 0;
  function render(b, dt, t) {
    clock.value = t;
    readEvents(b);
    salvo.tick(dt, []);
    drawEnglish(b, t);
    drawFrench(b, t, dt);
    drawDead();
    stakes(b.stakes);
    drawCarts(b);
    drawOverlay();
    if (api.beforeCamera) api.beforeCamera();
    placeCamera(dt);
    banners(b, camera);
    rain.tick(t, dt, camera);
    mudT -= dt;
    if (mudT <= 0) { terrain.upload(); mudT = .5; }
    renderer.render(scene, camera);
  }
  const api = { renderer, scene, camera, render, size, view: goal, ground, showZone, overlay, fp: null, hideSlot: null, beforeCamera: null };
  return api;
}
