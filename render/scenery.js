// Yew • what makes each field its own place: light, ground, and the things that stand around it.
// A battle's data names its `look`. The battle rules never read any of this.
import * as T from '../three.module.min.js';
import { Batch } from '../world.js?v=5';
import { loadCrowd } from '../line.js?v=5';
import { makeTown, houses, church, wallTexture, MOAT } from './harfleur.js';
import { ridgeScenery } from './crecy.js';

const { sin, cos, abs, max, min, floor, PI, hypot } = Math;
const frac = x => x - floor(x);
const V = (x, y, z) => new T.Vector3(x, y, z);

// The light itself, and how it changes through a battle, is in mood.js.
export const LOOKS = {
  ridge: { fog: [170, 640], brown: 1, grass: .8, meadow: [.23, .19, .075], trees: 0, farTrees: 0, wide: 40 },
  agincourt: { fog: [130, 560], grass: 0, trees: 520, farTrees: 260 },
  siege: { fog: [150, 620], grass: .72, meadow: [.17, .165, .085], trees: 0, farTrees: 0 },
  fields: { fog: [130, 520], grass: .85, meadow: [.15, .17, .07], trees: 210, farTrees: 90 },
  river: { fog: [100, 430], grass: .7, meadow: [.16, .165, .08], trees: 130, farTrees: 120 },
};
export const lookOf = data => ({ name: data.look || 'agincourt', ...LOOKS[data.look || 'agincourt'] });

export const RIVER = { from: 29, to: 58, way: 2.6 };   // the Somme and its marsh lie behind the English at Béthencourt

// Still water with the sky in it.
function makeWater(scene, look, clock, x0, x1, z0, z1, y) {
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: clock, near: { value: look.live.high }, far: { value: look.live.low }, fogTint: { value: scene.fog.color }, a: { value: scene.fog.near }, z: { value: scene.fog.far } },
    vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float t,a,z; uniform vec3 near,far,fogTint;
      void main(){ vec3 V=normalize(cameraPosition-p);
        float w=sin(p.x*.9+t*.7+sin(p.z*1.7))*.5+sin(p.z*2.3-t*.9+sin(p.x*.6)*2.)*.5;
        vec3 N=normalize(vec3(w*.05,1.,cos(p.x*1.3+p.z*1.9+t)*.05));
        float g=pow(1.-max(0.,dot(V,N)),2.5);
        vec3 c=mix(near*.3+vec3(.012,.016,.01),mix(near,far,.45)*.72,g)+far*.05*smoothstep(.8,1.,w);
        gl_FragColor=vec4(mix(c,fogTint,smoothstep(a,z,distance(cameraPosition,p))),.86);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute([x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1], 3)); g.setIndex([0, 2, 1, 1, 2, 3]);
  mat.onBeforeRender = () => { mat.uniforms.a.value = scene.fog.near; mat.uniforms.z.value = scene.fog.far; };
  const m = new T.Mesh(g, mat); m.renderOrder = 1; m.name = 'Water'; scene.add(m);
}

const lambert = (color, extra) => new T.MeshLambertMaterial({ color, ...extra });
// ---------------------------------------------------------------- Harfleur
async function siege(scene, b, r, bank, fx) {
  const { strike, gz } = await makeTown(scene, b, r, fx);
  const m = new T.Matrix4(), q = new T.Quaternion(), col = new T.Color();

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
async function fields(scene, b, r, bank) {
  const z0 = -b.field.def.depth - 62;
  houses(scene, r, 46, i => { const x = r(-70, 62); return [x, bank(x, z0) + 1, z0 - r(0, 34), 1.15]; }, { wall: 0xa9a294, roof: 0x5c5250, street: true });
  // The abbey church, with the twin towers of its west front towards us.
  church(scene, V(8, 0, z0 - 20), { stone: 0x9d978c, slate: 0x43454d, len: 38, wide: 12, high: 17, towers: [{ x: -7, z: 19, w: 6.8, h: 31, spire: 7 }, { x: 7, z: 19, w: 6.8, h: 31, spire: 7 }] }, await wallTexture());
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

export async function makeScenery(scene, b, look, r, bank, fx, clock) {
  if (look.grass) makeTufts(scene, b, look, r, bank);
  if (look.name === 'siege') {
    makeWater(scene, look, clock, -340, -b.field.halfWidth(0) - 1, -240, 130, -.35);
    makeWater(scene, look, clock, b.field.halfWidth(0) + 22, 340, -240, 130, -.35);
    const gz = b.data.gate.z - 6;
    makeWater(scene, look, clock, -190, 190, gz + MOAT.from - 1, gz + MOAT.to + 1, MOAT.water);
    return siege(scene, b, r, bank, fx);
  }
  if (look.name === 'ridge') return ridgeScenery(scene, b, r, bank, fx, look.live);
  if (look.name === 'fields') return fields(scene, b, r, bank);
  if (look.name === 'river') return river(scene, b, r, bank, fx, look, clock);
  return { tick() {} };
}
