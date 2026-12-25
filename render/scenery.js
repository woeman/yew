// Yew • what makes each field its own place: light, ground, and the things that stand around it.
// A battle's data names its `look`. The battle rules never read any of this.
import * as T from '../three.module.min.js';
import { Batch } from '../world.js?v=4';
import { loadCrowd } from '../line.js?v=4';
import { RIDGE, ridgeScenery } from './crecy.js';

const { sin, cos, abs, max, min, floor, PI, hypot } = Math;
const frac = x => x - floor(x);
const V = (x, y, z) => new T.Vector3(x, y, z);

// Colours are linear light. `horizon` is also the colour of the mist.
export const LOOKS = {
  ridge: RIDGE,
  agincourt: { horizon: [.235, .091, .168], fog: [140, 600], rain: 644, grass: 0, trees: 520, farTrees: 260 },
  siege: { sky: { low: [.86, .5, .24], high: [.17, .17, .26], dark: [.10, .08, .10], horizon: [.42, .29, .21], glow: [.7, .38, .14] },
    horizon: [.40, .28, .21], fog: [150, 620], rain: 0, grass: .72, meadow: [.21, .17, .07], trees: 0, farTrees: 0,
    hemi: [0xf0dcc0, 0x7a6248, 1.7], sun: [0xffd09a, 3.5], fill: [0xffeedd, 2.9] },
  fields: { sky: { low: [.40, .40, .40], high: [.11, .14, .19], dark: [.06, .07, .09], horizon: [.27, .29, .31], glow: [.24, .22, .18] },
    horizon: [.25, .27, .29], fog: [130, 520], rain: 420, grass: .85, meadow: [.15, .17, .07], trees: 210, farTrees: 90,
    hemi: [0xd4dce6, 0x5f6a58, 1.9], sun: [0xf2e6d2, 2.6], fill: [0xf0f2ff, 2.6] },
  river: { sky: { low: [.70, .46, .40], high: [.15, .17, .28], dark: [.09, .09, .15], horizon: [.42, .36, .40], glow: [.55, .30, .20] },
    horizon: [.38, .33, .38], fog: [100, 430], rain: 0, grass: .7, meadow: [.17, .165, .08], trees: 130, farTrees: 120,
    hemi: [0xe2dcec, 0x6d6470, 1.8], sun: [0xffcfae, 3], fill: [0xffeef0, 2.7] },
};
export const lookOf = data => ({ name: data.look || 'agincourt', ...LOOKS[data.look || 'agincourt'] });

export const RIVER = { from: 29, to: 58, way: 2.6 };   // the Somme and its marsh lie behind the English at Béthencourt

// Still water with the sky in it.
function makeWater(scene, look, clock, x0, x1, z0, z1, y) {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: clock, near: { value: V(...look.sky.high) }, far: { value: V(...look.sky.low) }, fogTint: { value: scene.fog.color }, a: { value: scene.fog.near }, z: { value: scene.fog.far } },
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float t,a,z; uniform vec3 near,far,fogTint;
      void main(){ vec3 V=normalize(cameraPosition-p);
        float w=sin(p.x*.9+t*.7+sin(p.z*1.7))*.5+sin(p.z*2.3-t*.9+sin(p.x*.6)*2.)*.5;
        vec3 N=normalize(vec3(w*.05,1.,cos(p.x*1.3+p.z*1.9+t)*.05));
        float g=pow(1.-max(0.,dot(V,N)),2.5);
        vec3 c=mix(near*.45,far*.9,g)+far*.12*smoothstep(.8,1.,w);
        gl_FragColor=vec4(mix(c,fogTint,smoothstep(a,z,distance(cameraPosition,p))),.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1], 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
  const m = new T.Mesh(g, mat); m.renderOrder = 1; m.name = 'Water'; scene.add(m);
}

const lambert = (color, extra) => new T.MeshLambertMaterial({ color, ...extra });
function houses(scene, r, n, place, { wall = 0xb8a488, roof = 0x5b4238 } = {}) {
  const body = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), lambert(wall), n);
  const g = new T.CylinderGeometry(.58, .58, 1.12, 3, 1).rotateX(PI / 2).rotateZ(PI / 2).rotateY(PI / 2);
  g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0);
  const top = new T.InstancedMesh(g, lambert(roof, { flatShading: true }), n);
  const m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), c = new T.Color();
  for (let i = 0; i < n; i++) {
    const [x, y, z, k = 1] = place(i), w = r(4.5, 7) * k, d = r(6, 10) * k, h = r(3, 6) * k;
    q.setFromAxisAngle(up, r(-.5, .5) + (r() < .4 ? PI / 2 : 0));
    body.setMatrixAt(i, m.compose(V(x, y, z), q, V(w, h, d))); body.setColorAt(i, c.setScalar(r(.6, 1)));
    top.setMatrixAt(i, m.compose(V(x, y + h, z), q, V(w, r(3.2, 4.6) * k, d))); top.setColorAt(i, c.setScalar(r(.6, 1.1)));
  }
  body.frustumCulled = top.frustumCulled = false;
  scene.add(body, top);
}

// Rough-dressed stone: grain, pits and a dark joint round the edge.
function stoneTexture(r) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#c9c2b4'; x.fillRect(0, 0, 128, 64);
  for (let i = 0; i < 900; i++) { const v = floor(r(90, 235)); x.fillStyle = `rgba(${v},${v - 6},${v - 18},${r(.08, .3)})`; x.fillRect(r(0, 126), r(0, 62), r(1, 9), r(1, 4)); }
  for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(40,32,28,${r(.15, .5)})`; x.beginPath(); x.ellipse(r(4, 124), r(4, 60), r(1, 4), r(.6, 2), r(0, 3), 0, 7); x.fill(); }
  for (const [w, a] of [[7, .16], [4, .3], [2, .55]]) { x.strokeStyle = `rgba(28,22,20,${a})`; x.lineWidth = w; x.strokeRect(0, 0, 128, 64); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------- Harfleur
function siege(scene, b, r, bank, fx) {
  const gz = b.data.gate.z - 6, blocks = [], rubble = [];
  const add = (x, y, z, yaw, w, h, d, tone) => blocks.push({ x, y, z, yaw, w, h, d, tone });
  const H = 9, ch = 1.15;
  // The curtain wall, course by course, with the gate left open.
  for (let row = 0; row * ch < H; row++) for (let x = -124; x < 124; x += 2.4) {
    const cx = x + (row % 2) * 1.2;
    if (abs(cx) < 4.2 && row * ch < 6.2) continue;
    add(cx, row * ch, gz, 0, 2.36, ch * .97, 2.6, r(.72, 1.05));
  }
  for (let x = -124; x < 124; x += 2.9) add(x, H + .1, gz + .9, 0, 1.6, 1.5, .7, r(.7, 1));
  // Drum towers: two at the gate, more along the wall.
  for (const [tx, rad, high] of [[-9, 4.6, 14], [9, 4.6, 14], [-42, 4.2, 12], [42, 4.2, 12], [-78, 4.4, 12.5], [78, 4.4, 12.5], [-112, 4.2, 12], [112, 4.2, 12]]) {
    const n = 14;
    for (let row = 0; row * ch < high; row++) for (let i = 0; i < n; i++) {
      const a = (i + (row % 2) * .5) / n * PI * 2;
      add(tx + sin(a) * rad, row * ch, gz + cos(a) * rad, a, rad * 2 * PI / n * 1.04, ch * .97, 1.3, r(.7, 1.05));
    }
    for (let i = 0; i < n; i += 2) { const a = i / n * PI * 2; add(tx + sin(a) * (rad + .3), high + .3, gz + cos(a) * (rad + .3), a, 1.3, 1.4, .8, r(.7, 1)); }
  }
  const wall = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), lambert(0xa3947c, { map: stoneTexture(r) }), blocks.length);
  wall.name = 'The walls of Harfleur'; wall.frustumCulled = false;
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), col = new T.Color();
  const put = (o, i) => {
    q.setFromEuler(e.set(o.tilt || 0, o.yaw, o.roll || 0));
    wall.setMatrixAt(i, m.compose(V(o.x, o.y, o.z), q, V(o.w, o.h, o.d)));
  };
  blocks.forEach((o, i) => {
    put(o, i);
    // Damp and moss at the foot, soot near the gate, and streaks where the rain runs down.
    const damp = min(1, o.y / 4), soot = 1 - .4 * Math.exp(-((o.x / 9) ** 2)) * (o.y < 9 ? 1 : .4), streak = .86 + .14 * sin(o.x * 1.7 + sin(o.x * .6) * 3), k = o.tone * soot * streak;
    wall.setColorAt(i, col.setRGB(k * (.62 + .38 * damp), k * (.68 + .3 * damp), k * (.56 + .4 * damp)));
  });
  scene.add(wall);
  const dark = new T.Mesh(new T.PlaneGeometry(9, 7), new T.MeshBasicMaterial({ color: 0x120d10 })); dark.position.set(0, 3.2, gz - 1.6); scene.add(dark);
  // A stone ball strikes: stones fall out of the wall and lie at its foot.
  function strike(x, y, radius, loud = true) {
    blocks.forEach((o, i) => {
      if (o.down || hypot(o.x - x, o.y + .5 - y) > radius * r(.75, 1.15) || o.z < gz - 3) return;
      o.down = true;
      if (loud && fx) fx.burst('dust', o.x, o.y, o.z + 1.5, 2, 2.2);
      Object.assign(o, { x: o.x + r(-2.5, 2.5), y: r(-.3, .5), z: gz + r(2.5, 8), yaw: r(0, 6), tilt: r(-.6, .6), roll: r(-.6, .6), w: o.w * r(.4, .9), d: o.d * r(.3, .7) });
      put(o, i);
    });
    wall.instanceMatrix.needsUpdate = true;
    if (loud && fx) { fx.burst('dust', x, y, gz + 2.5, 14, 4); fx.burst('stone', x, y, gz + 2, 26, 2.2); }
  }
  // Weeks of it already: gaps propped with timber and filled with earth.
  for (const [x, y, s] of [[-24, 8.5, 5], [-58, 9, 4.4], [26, 9, 5.4], [60, 8, 5], [-9, 13.6, 3], [94, 9, 5]]) strike(x, y, s, false);
  const oak = [0x5b4330, 0x4a3728, 0x6a5038].map(c => new T.Color(c)), logs = new Batch();
  for (const x of [-24, -58, 26, 60]) for (let i = -2; i <= 2; i++) logs.log(V(x + i * 1.7, 0, gz + 6), V(x + i * 1.4, 7 + r(-1, 1), gz + 1.4), .19, .15, oak[(i + 2) % 3], 6);
  // The bulwark: tree trunks set upright and backed with earth, in two horns before the gate.
  for (const side of [-1, 1]) for (let i = 0; i < 34; i++) {
    const a = .38 + i / 33 * 1.05, x = side * sin(a) * 19, z = gz + 4 + cos(a) * 15;
    logs.log(V(x, -.4, z), V(x + r(-.1, .1), 4.2 + r(-.4, .5), z + r(-.1, .1)), .36, .3, oak[i % 3], 6);
  }
  logs.draw(scene, 'The bulwark before the Leure gate', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  houses(scene, r, 70, i => [r(-118, 118), 0, gz - r(9, 62), r(.9, 1.35)]);
  const tower = new T.Mesh(new T.BoxGeometry(8, 25, 8), lambert(0xa3927a)); tower.position.set(-34, 12.5, gz - 34);
  const cap = new T.Mesh(new T.ConeGeometry(6.2, 7, 4).rotateY(PI / 4), lambert(0x4c4148, { flatShading: true })); cap.position.set(-34, 28.5, gz - 34);
  scene.add(tower, cap);

  // The guns: hooped iron barrels bedded in timber, each behind a wooden screen that swings up to fire.
  const iron = lambert(0x4b474c), bed = lambert(0x5d432f), screenMat = lambert(0x7d6246);
  const G = b.data.standard, guns = [[-13, 1], [13, 1], [0, 8]].map(([dx, dz], i) => {
    const g = new T.Group(); g.position.set(G.x + dx, 0, G.z + dz); g.rotation.y = -dx * .006;
    const barrel = new T.Group(); barrel.position.set(0, 1.05, 0); barrel.rotation.x = .16;
    const tube = new T.Mesh(new T.CylinderGeometry(.62, .7, 3.4, 14).rotateX(PI / 2), iron), breech = new T.Mesh(new T.CylinderGeometry(.42, .46, 1.5, 12).rotateX(PI / 2), iron);
    tube.position.z = -1; breech.position.z = 1.4; barrel.add(tube, breech);
    for (let k = 0; k < 6; k++) { const h = new T.Mesh(new T.TorusGeometry(.69, .075, 6, 16), iron); h.position.z = -2.6 + k * .62; barrel.add(h); }
    const mouth = new T.Mesh(new T.CircleGeometry(.43, 14).rotateY(PI), new T.MeshBasicMaterial({ color: 0x050405 })); mouth.position.z = -2.72; barrel.add(mouth);
    g.add(barrel);
    for (const x of [-.95, .95]) { const beam = new T.Mesh(new T.BoxGeometry(.45, .7, 5), bed); beam.position.set(x, .35, .2); g.add(beam); }
    for (const z of [-1.6, .3, 2.3]) { const beam = new T.Mesh(new T.BoxGeometry(2.3, .35, .4), bed); beam.position.set(0, .3, z); g.add(beam); }
    const back = new T.Mesh(new T.BoxGeometry(2.2, 1.5, .6), bed); back.position.set(0, .8, 2.6); g.add(back);
    const hinge = new T.Group(); hinge.position.set(0, 2.9, -3.4);
    const board = new T.Mesh(new T.BoxGeometry(4.4, 2.6, .16).translate(0, -1.3, 0), screenMat); hinge.add(board); g.add(hinge);
    for (const x of [-2.4, 2.4]) { const post = new T.Mesh(new T.BoxGeometry(.24, 3.2, .24), bed); post.position.set(x, 1.6, -3.4); g.add(post); }
    scene.add(g);
    return { g, barrel, hinge, kick: 0, lift: 0, wait: -1, x: g.position.x, z: g.position.z, aim: [[-20, 6], [21, 7], [-9, 11]][i], shots: 0 };
  });
  const flash = new T.PointLight(0xffb45e, 0, 60, 1.4); scene.add(flash);
  // Camp: tents behind the guns.
  const n = 46, tents = new T.InstancedMesh(new T.ConeGeometry(1, 1, 8, 1, true).translate(0, .5, 0), lambert(0xd9c9a8, { side: T.DoubleSide, flatShading: true }), n);
  for (let i = 0; i < n; i++) {
    const x = r(-100, 100), z = r(46, 108), s = r(2.4, 4);
    tents.setMatrixAt(i, m.compose(V(x, bank(x, z) - .1, z), q.setFromAxisAngle(V(0, 1, 0), r(0, 3)), V(s, s * r(1, 1.35), s)));
    tents.setColorAt(i, i % 9 === 0 ? col.setRGB(.75, .32, .26) : col.setScalar(r(.65, 1)));
  }
  tents.frustumCulled = false; scene.add(tents);
  const chimneys = [[-52, 9, gz - 26], [38, 8, gz - 20], [84, 8, gz - 34]];
  let ash = 0;
  return {
    fire(onShot) { guns.forEach((g, i) => { g.wait = .35 + i * 1.1; g.on = onShot; }); },
    tick(dt) {
      flash.intensity *= Math.exp(-dt * 9);
      ash -= dt;
      if (ash <= 0) { ash = .5; for (const [x, y, z] of chimneys) fx.burst('smoke', x, y, z, 1, 1.4); }
      for (const g of guns) {
        g.kick *= Math.exp(-dt * 3); g.lift += ((g.wait >= 0 || g.kick > .1 ? 1 : 0) - g.lift) * min(1, dt * 5);
        g.hinge.rotation.x = -g.lift * 1.35;
        g.barrel.position.z = g.kick * .9;
        if (g.wait >= 0 && (g.wait -= dt) < 0) {
          g.kick = 1; flash.position.set(g.x, 2.4, g.z - 5); flash.intensity = 900;
          fx.burst('fire', g.x, 1.6, g.z - 4.5, 16, 2.2); fx.burst('powder', g.x, 1.8, g.z - 5.5, 20, 2);
          const [x, y] = g.aim; strike(x + r(-5, 5), y + r(-1.5, 1.5) - g.shots * .7, 2.5 + g.shots * .35); g.shots++;
          g.on?.(g.x);
        }
      }
    },
  };
}

// ---------------------------------------------------------------- the fields by Corbie
function fields(scene, b, r, bank) {
  const z0 = -b.field.def.depth - 62;
  houses(scene, r, 46, i => { const x = r(-70, 62); return [x, bank(x, z0) + 1, z0 - r(0, 34), 1.15]; }, { wall: 0x8d877c, roof: 0x4a444a });
  const stone = lambert(0x8f8a82), slate = lambert(0x3f4149, { flatShading: true });
  const nave = new T.Mesh(new T.BoxGeometry(12, 17, 38), stone); nave.position.set(8, 9, z0 - 20);
  scene.add(nave);
  for (const x of [1, 15]) {
    const t = new T.Mesh(new T.BoxGeometry(6.5, 31, 6.5), stone); t.position.set(x, 15.5, z0); scene.add(t);
    const c = new T.Mesh(new T.ConeGeometry(4.8, 6, 4).rotateY(PI / 4), slate); c.position.set(x, 34, z0); scene.add(c);
  }
  // Ricks and hurdles at the field's edges.
  const rick = lambert(0xa58a55, { flatShading: true });
  for (let i = 0; i < 9; i++) {
    const s = i % 2 ? 1 : -1, z = r(-150, 30), x = s * (b.field.halfWidth(z) + r(3, 9)), g = new T.Mesh(new T.ConeGeometry(2.6, 4.2, 9), rick);
    g.position.set(x, bank(x, z) + 1.9, z); scene.add(g);
  }
  return { tick() {} };
}

// ---------------------------------------------------------------- the Somme
async function river(scene, b, r, bank, fx, look, clock) {
  makeWater(scene, look, clock, -340, 340, RIVER.from - 7, RIVER.to + 7, -.32);
  const oak = [0x6b523b, 0x57422f, 0x7b6146].map(c => new T.Color(c)), mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const way = new Batch(), mend = new Batch(), reeds = new Batch();
  const z0 = RIVER.from - 4, z1 = RIVER.to + 4, gap = [38, 47];
  for (let z = z0; z < z1; z += .42) {
    const cut = z > gap[0] && z < gap[1], to = cut ? mend : way, w = RIVER.way + r(-.25, .25);
    const y = .34 + r(-.03, .03);
    to.log(V(-w, y, z), V(w, y + r(-.05, .05), z + r(-.08, .08)), .19, .18, oak[floor(r(0, 3))], 5);
  }
  for (const s of [-1, 1]) for (let z = z0 + 1; z < z1; z += 3) if (z < gap[0] || z > gap[1]) way.log(V(s * RIVER.way, -1.6, z), V(s * RIVER.way, .7, z), .16, .14, oak[1], 6);
  // Doors, shutters and ladders laid over the break.
  for (let i = 0; i < 9; i++) { const z = gap[0] + .6 + i, x = r(-1.2, 1.2); mend.log(V(x - 1.1, .56, z), V(x + 1.1, .58, z + r(-.4, .4)), .12, .12, oak[2], 4); }
  way.draw(scene, 'The causeway', mat);
  const patch = mend.draw(scene, 'The break, mended with doors', mat);
  const rush = [0x8a8350, 0x6d6b42, 0xa08e58].map(c => new T.Color(c));
  for (let i = 0; i < 1500; i++) {
    const side = i % 2, z = side ? RIVER.to + r(-4, 5) : RIVER.from + r(-4.5, 4), x = r(-130, 130);
    if (abs(x) < 4) continue;
    const h = r(.9, 2.3), k = reeds.p.length / 3, c = rush[i % 3], y = -.6;
    reeds.vertex(V(x - .06, y, z), c); reeds.vertex(V(x + r(-.4, .4), y + h, z + r(-.2, .2)), c); reeds.vertex(V(x + .06, y, z), c); reeds.i.push(k, k + 1, k + 2);
  }
  reeds.draw(scene, 'Reeds', mat);
  houses(scene, r, 12, i => { const x = (i % 2 ? 1 : -1) * r(16, 80), z = r(76, 104); return [x, bank(x, z), z, .9]; }, { wall: 0xa89a86, roof: 0x7a6440 });
  // The army crossing: it waits on the far side until the break is mended, then never stops coming.
  const N = 48, men = await loadCrowd('Billman', false, N, { palette: true, normal: true, tint: new T.Color(0xa89c8a) });
  men.mesh.name = 'The army crossing'; scene.add(men.mesh);
  let walked = 0, over = false;
  return {
    tick(dt, t, big) {
      const open = b.wave >= 1 || (b.wave === 0 && b.phase !== 'battle');
      patch.visible = open;
      if (open) walked += dt * 1.35;
      over = open;
      for (let i = 0; i < N; i++) {
        const file = i % 2 ? .75 : -.75, off = frac(sin(i * 91.7) * 437.5);
        let z = 100 - i * .62, x = file + (off - .5) * .5, go = 0;
        if (open) { const span = 82; z = 101 - ((walked + (N - i) * .62 + 8) % span); go = 1; if (z < 27) x += (27 - z) * (i % 4 < 2 ? 1.5 : -1.5); }
        else z += 0;
        const y = z > z0 && z < z1 ? .5 : max(0, bank(x, z));
        men.place(i, x, y, z, PI + (go && z < 27 ? (i % 4 < 2 ? -.9 : .9) : 0), (.97 + .06 * off) * big);
        fx.shadow(x, z + .3, big, 1.6 * big);
        if (go) men.animate(i, floor(off * 5), t / 4 + off, 5, frac(t * .6 + off), .8); else men.animate(i, floor(off * 5), t / 5 + off, 5, 0, 0);
      }
      men.commit(N);
    },
    get open() { return over; },
  };
}

// Tufts of long grass everywhere feet have not gone.
function makeTufts(scene, b, look, r, bank) {
  const grass = new Batch(), f = b.field, routes = Object.values(b.routes), [mr, mg, mb] = look.meadow;
  const tone = [[2.3, 2.1, 1.7], [1.5, 1.65, 1.3], [3, 2.6, 2]].map(([p, q, s]) => new T.Color(mr * p, mg * q, mb * s));
  for (let i = 0; i < 3400; i++) {
    const z = r(-f.def.depth - 8, 26), x = r(-1, 1) * (f.halfWidth(z) + 10), y = bank(x, z);
    if (y < -.2 || (z > -12 && r() < .8)) continue;
    let d = 99; for (const rt of routes) d = min(d, rt.project(x, z).d - rt.half);
    if (d < r(-1, 3)) continue;
    const h = r(.25, .75), c = tone[i % 3];
    for (let k = 0; k < 7; k++) {
      const px = x + r(-.45, .45), pz = z + r(-.45, .45), w = .022 + .03 * h, j = grass.p.length / 3, a = r(0, 6);
      grass.vertex(V(px - w * cos(a), y - .02, pz - w * sin(a)), c); grass.vertex(V(px + r(-.35, .35), y + h, pz + r(-.35, .35)), c); grass.vertex(V(px + w * cos(a), y - .02, pz + w * sin(a)), c); grass.i.push(j, j + 1, j + 2);
    }
  }
  grass.draw(scene, 'Long grass', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
}

export async function makeScenery(scene, b, look, r, bank, fx, clock, lights) {
  if (look.grass) makeTufts(scene, b, look, r, bank);
  if (look.name === 'siege') {
    makeWater(scene, look, clock, -340, -b.field.halfWidth(0) - 1, -240, 130, -.35);
    makeWater(scene, look, clock, b.field.halfWidth(0) + 22, 340, -240, 130, -.35);
    return siege(scene, b, r, bank, fx);
  }
  if (look.name === 'ridge') return ridgeScenery(scene, b, r, bank, fx, lights);
  if (look.name === 'fields') return fields(scene, b, r, bank);
  if (look.name === 'river') return river(scene, b, r, bank, fx, look, clock);
  return { tick() {} };
}
