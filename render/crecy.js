// Yew • the ridge at Crécy: a post mill, the ring of wagons, August woods in leaf, three small guns,
// and the day going out wave by wave (`light` in the battle's data).
import * as T from '../three.module.min.js';
import { Batch } from '../world.js?v=4';
import { lift } from './ridge.js';

const { sin, cos, abs, max, min, floor, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const lambert = (color, extra) => new T.MeshLambertMaterial({ color, ...extra });

// Evening after a storm: washed gold low in the west, slate cloud above.
export const RIDGE = {
  sky: { low: [.92, .58, .28], high: [.13, .16, .25], dark: [.07, .07, .10], horizon: [.46, .36, .28], glow: [.75, .42, .16] },
  horizon: [.40, .33, .29], fog: [170, 640], rain: 0, brown: 1, grass: .8, meadow: [.23, .19, .075], trees: 0, farTrees: 0, wide: 40,
  hemi: [0xe9dcc8, 0x74664e, 1.75], sun: [0xffcf98, 3.3], fill: [0xffecd6, 2.8],
};
const NIGHT = { sky: { low: [.06, .075, .13], high: [.012, .018, .045], dark: [.008, .01, .022], horizon: [.045, .058, .10], glow: [.05, .06, .10] },
  horizon: [.040, .052, .092], hemi: [0x8fa6d8, 0x262b3c, .8], sun: [0x9db4e6, .85], fill: [0xa9bce8, 1.05] };

// A tree in full leaf: a trunk, a few boughs, and masses of leaf made of small loose triangles.
function woods(scene, b, r, bank) {
  const wood = new Batch(), leaf = new Batch();
  const bark = [0x3a2c22, 0x463528].map(c => new T.Color(c)), greens = [0x3c4a1f, 0x4c5a26, 0x2c3a1b, 0x5d6430].map(c => new T.Color(c));
  const tree = (x, z, h) => {
    const y = bank(x, z) - .4, top = V(x + r(-.6, .6), y + h * .62, z + r(-.6, .6));
    wood.log(V(x, y, z), top, .035 * h, .02 * h, bark[floor(r(0, 2))], 5);
    const crowns = 5 + floor(r(0, 3));
    for (let i = 0; i < crowns; i++) {
      const a = i / crowns * PI * 2 + r(0, 1), out = h * r(.1, .27), cx = x + cos(a) * out, cz = z + sin(a) * out, cy = y + h * r(.5, .9), rad = h * r(.15, .24);
      wood.log(V(x, y + h * .4, z), V(cx, cy, cz), .012 * h, .005 * h, bark[0], 3);
      for (let k = 0; k < 34; k++) {
        const u = r(0, PI * 2), v = r(-.7, 1), s = Math.sqrt(max(0, 1 - v * v)), px = cx + cos(u) * s * rad, py = cy + v * rad * .8, pz = cz + sin(u) * s * rad;
        // Lit from above, dark underneath.
        const c = greens[floor(r(0, 4))].clone().multiplyScalar(.55 + .55 * (v + .7) / 1.7 + r(-.08, .12)), j = leaf.p.length / 3, w = rad * r(.3, .5);
        for (let q = 0; q < 3; q++) { const g = u + q * 2.1 + r(-.4, .4); leaf.vertex(V(px + cos(g) * w * .8, py + r(-.5, .5) * w, pz + sin(g) * w * .8), c); }
        leaf.i.push(j, j + 1, j + 2);
      }
    }
  };
  const f = b.field, depth = f.def.depth;
  for (let i = 0; i < 74; i++) {
    const s = i % 2 ? 1 : -1, z = r(-depth - 30, 88), wall = z > -30 ? 9 : 4;
    tree(s * (f.halfWidth(z) + r(wall, 50)), z, r(8, 15));
  }
  for (let i = 0; i < 42; i++) tree(r(-130, 130), -depth - r(22, 60), r(8, 14));
  wood.draw(scene, 'Trunks and boughs', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  leaf.draw(scene, 'August leaves', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
}

// The mill Edward watched from: a boarded box turning on one post, with four cloth sails.
function windmill(scene, x, y, z) {
  const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = -.5; g.name = 'The windmill';
  const oak = lambert(0x5c4a3a), dark = lambert(0x3a2d22), roof = lambert(0x54463a, { flatShading: true }), cloth = lambert(0xcdbf9f, { side: T.DoubleSide });
  const add = (geo, mat, px, py, pz, rx = 0, ry = 0, rz = 0, to = g) => { const m = new T.Mesh(geo, mat); m.position.set(px, py, pz); m.rotation.set(rx, ry, rz); to.add(m); return m; };
  add(new T.CylinderGeometry(.35, .45, 6, 8), dark, 0, 3, 0);
  for (let i = 0; i < 4; i++) add(new T.CylinderGeometry(.17, .2, 5.4, 5), dark, cos(i * PI / 2 + PI / 4) * 1.5, 2.1, sin(i * PI / 2 + PI / 4) * 1.5, sin(i * PI / 2 + PI / 4) * -.62, 0, cos(i * PI / 2 + PI / 4) * .62);
  add(new T.BoxGeometry(4.2, 6.2, 5), oak, 0, 7.4, 0);
  for (let i = -3; i <= 3; i++) { add(new T.BoxGeometry(.07, 6.2, .06), dark, i * .6, 7.4, -2.53); add(new T.BoxGeometry(.06, 6.2, .07), dark, 2.13, 7.4, i * .7); add(new T.BoxGeometry(.06, 6.2, .07), dark, -2.13, 7.4, i * .7); }
  const top = add(new T.CylinderGeometry(3, 3, 5.5, 3, 1).rotateX(PI / 2).rotateZ(PI), roof, 0, 11.3, 0); top.scale.set(.92, .82, 1); top.rotation.z = PI;
  add(new T.BoxGeometry(1.1, 1.7, .1), dark, 0, 6, 2.55);
  add(new T.BoxGeometry(.2, .2, 6.5), dark, .9, 3.2, 5.2, .55);
  const sails = new T.Group(); sails.position.set(0, 9.4, -3.1); g.add(sails);
  add(new T.CylinderGeometry(.2, .2, 1.6, 8).rotateX(PI / 2), dark, 0, 0, .5, 0, 0, 0, sails);
  for (let i = 0; i < 4; i++) {
    const arm = new T.Group(); arm.rotation.z = i * PI / 2; sails.add(arm);
    add(new T.BoxGeometry(.18, 7.6, .14), dark, 0, 3.8, 0, 0, 0, 0, arm);
    add(new T.PlaneGeometry(1.5, 5.6), cloth, .8, 4.6, .05, 0, .14, 0, arm);
    for (let k = 0; k < 6; k++) add(new T.BoxGeometry(1.7, .06, .06), dark, .8, 2 + k * 1.05, 0, 0, .14, 0, arm);
  }
  scene.add(g);
  return sails;
}

// The carts drawn up in a ring behind the army, with the horses inside.
function wagons(scene, r, bank) {
  const n = 26, wood = new Batch(), browns = [0x5b4431, 0x6b513a, 0x4a3829].map(c => new T.Color(c)), hoop = new T.Color(0xc9b894);
  for (let i = 0; i < n; i++) {
    const a = PI * (.06 + .88 * i / (n - 1)), x = -cos(a) * 62, z = 58 + sin(a) * 30, y = bank(x, z), yaw = a + r(-.12, .12), c = cos(yaw), s = sin(yaw);
    if (abs(x) < 7) continue;
    const at = (u, h, w) => V(x + u * s + w * c, y + h, z + u * -c * -1 + w * s), col = browns[i % 3];
    for (let k = -2; k <= 2; k++) wood.log(at(-1.9, 1.05, k * .36), at(1.9, 1.05, k * .36), .18, .18, col, 4);
    for (const w of [-.95, .95]) { for (const h of [1.35, 1.7]) wood.log(at(-1.9, h, w), at(1.9, h, w), .08, .08, col, 4); for (const u of [-1.8, 0, 1.8]) wood.log(at(u, 1, w), at(u, 1.9, w), .06, .06, col, 4); }
    for (const w of [-1.15, 1.15]) for (let k = 0; k < 9; k++) { const p = k / 9 * PI * 2, q = (k + 1) / 9 * PI * 2; wood.log(at(cos(p) * .72, .74 + sin(p) * .72, w), at(cos(q) * .72, .74 + sin(q) * .72, w), .07, .07, browns[2], 4); if (k % 2) wood.log(at(0, .74, w), at(cos(p) * .72, .74 + sin(p) * .72, w), .04, .04, browns[2], 3); }
    if (i % 3 === 0) for (let u = -1.6; u <= 1.7; u += .55) for (let k = 0; k < 6; k++) { const p = k / 6 * PI, q = (k + 1) / 6 * PI; wood.log(at(u, 1.8 + sin(p) * 1.15, -cos(p) * 1), at(u, 1.8 + sin(q) * 1.15, -cos(q) * 1), .3, .3, hoop, 4); }
  }
  wood.draw(scene, 'The ring of wagons', new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
}

function guns(scene, at) {
  const iron = lambert(0x47444a), oak = lambert(0x5d432f);
  return at.map(([x, z]) => {
    const g = new T.Group(); g.position.set(x, 0, z);
    const body = new T.Group(); g.add(body);
    const bed = new T.Mesh(new T.BoxGeometry(.7, .3, 2.2), oak); bed.position.set(0, .62, .2); body.add(bed);
    for (const s of [-.17, .17]) { const t = new T.Mesh(new T.CylinderGeometry(.11, .14, 1.7, 9).rotateX(PI / 2), iron); t.position.set(s, .88, -.35); body.add(t); }
    for (const s of [-.55, .55]) { const w = new T.Mesh(new T.CylinderGeometry(.46, .46, .1, 12).rotateZ(PI / 2), oak); w.position.set(s, .46, 0); g.add(w); }
    scene.add(g);
    return { x, z, body, kick: 0, wait: -1 };
  });
}

export function ridgeScenery(scene, b, r, bank, fx, lights) {
  woods(scene, b, r, bank);
  const sails = windmill(scene, 27, bank(27, 66), 66);
  wagons(scene, r, bank);
  const pieces = b.data.guns ? guns(scene, b.data.guns.at) : [];
  const flash = new T.PointLight(0xffb45e, 0, 50, 1.4); scene.add(flash);
  // Lanterns and a fire or two among the wagons, seen only once the light has gone.
  const fires = [[-34, 52], [40, 50], [4, 74]], hearth = new T.PointLight(0xff9a48, 0, 46, 1.3); hearth.position.set(-6, 5, 34); scene.add(hearth);

  // ------------------------------------------------ the light going
  const day = [], dusk = [], colour = c => new T.Color(c), dome = scene.getObjectByName('Eclipse and scudding cloud').material.uniforms;
  const pair = (put, a, z) => { day.push(a); dusk.push(z); return put; };
  const puts = [
    ...['hemi', 'sun', 'fill'].map((k, i) => pair((v, z, u) => { lights[k].intensity = v + (z - v) * u; }, RIDGE[k][RIDGE[k].length - 1], NIGHT[k][NIGHT[k].length - 1])),
    ...['hemi', 'sun', 'fill'].map(k => pair((v, z, u) => lights[k].color.lerpColors(v, z, u), colour(RIDGE[k][0]), colour(NIGHT[k][0]))),
    pair((v, z, u) => lights.hemi.groundColor.lerpColors(v, z, u), colour(RIDGE.hemi[1]), colour(NIGHT.hemi[1])),
    pair((v, z, u) => { scene.fog.color.setRGB(...v.map((q, i) => q + (z[i] - q) * u), T.LinearSRGBColorSpace); }, RIDGE.horizon, NIGHT.horizon),
    ...Object.keys(RIDGE.sky).map(k => pair((v, z, u) => dome['c_' + k].value.set(...v.map((q, i) => q + (z[i] - q) * u)), RIDGE.sky[k], NIGHT.sky[k])),
  ];
  puts.push(pair((v, z, u) => { dome.blush.value = v + (z - v) * u; }, 1, .05));
  let now = -1, ash = 0;
  function setLight(k) {
    if (abs(k - now) < .002) return;
    now = k;
    const u = min(1, (1 - k) * 1.2);
    puts.forEach((put, i) => put(day[i], dusk[i], u));
    lights.ground.uniforms.day.value = k;
  }
  const want = () => { const L = b.data.light; return L ? L[min(L.length - 1, max(0, b.phase === 'between' ? b.wave + 1 : b.wave))] : 1; };
  setLight(want());
  return {
    setLight,
    fireGuns(shots, onShot) { pieces.forEach((g, i) => { if (shots[i]) { g.wait = .1 + shots[i].wait; g.shot = shots[i]; g.on = onShot; } }); },
    tick(dt, t) {
      sails.rotation.z = -t * .22;
      const k = want(); setLight(now + max(-dt * .12, min(dt * .5, k - now)));
      flash.intensity *= Math.exp(-dt * 9);
      const dark = max(0, 1 - now * 1.6);
      hearth.intensity = dark * (150 + 26 * sin(t * 9) + 18 * sin(t * 23));
      ash -= dt;
      if (ash <= 0 && dark > .05) { ash = .07; const [x, z] = fires[floor(Math.random() * 3)]; fx.burst('fire', x + Math.random() - .5, .4 + bank(x, z), z, 1, .8); }
      for (const g of pieces) {
        g.kick *= Math.exp(-dt * 4); g.body.position.z = g.kick * .5;
        if (g.wait >= 0 && (g.wait -= dt) < 0) {
          g.kick = 1; flash.position.set(g.x, 1.6, g.z - 2.5); flash.intensity = 420;
          fx.burst('fire', g.x, 1, g.z - 1.6, 10, 1.3); fx.burst('powder', g.x, 1.1, g.z - 2.4, 14, 1.5);
          fx.burst('mud', g.shot.x, .2, g.shot.z, 16, 1.8); fx.burst('dust', g.shot.x, .5, g.shot.z, 6, 1.5);
          g.on?.(g.x);
        }
      }
    },
    lift,
  };
}
