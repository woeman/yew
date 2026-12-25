// Yew • what makes each field its own place: light, ground, and the things that stand around it.
// A battle's data names its `look`. The battle rules never read any of this.
import * as T from '../three.module.min.js';
import { Batch } from '../world.js?v=5';
import { loadCrowd } from '../line.js?v=5';
import { makeMan, tread } from './gait.js';
import { folk, headOf, loadHeads } from './folk.js';
import { makeTown, houses, church, planks, wallTexture, MOAT } from './harfleur.js';
import { ridgeScenery } from './crecy.js';
import { RIVER } from './ground.js';
import { AT, Kit, kitMaterial, makeGrass, makeTrees, plantSheet } from './plants.js';
import { makeDrift, stripAt } from './wind.js';
import { makeFarLand, makeLand, makeWater } from './horizon.js';
import { barrel, basket, burntHouse, campfire, cart, cog, hurdle, logPile, rick, ridgeTent, roundTent, shotPile, stook, stump } from './camp.js';

const { sin, cos, abs, max, min, floor, PI, hypot } = Math;
const frac = x => x - floor(x);
const V = (x, y, z) => new T.Vector3(x, y, z), C = (r, g, b) => new T.Color(r, g, b);

// The light itself, and how it changes through a battle, is in mood.js.
// ground: the colours each field is painted in (ground.js), as linear light. strips: open fields cut into narrow
// crops. furrows: wet ploughland. litter: fallen leaves under the trees. damp: how readily puddles lie.
export const LOOKS = {
  siege: { fog: [150, 620], season: 'september', plots: [[23, -88, 4.6, 3.4, .3], [21, -66, 3.6, 5, -.2], [-23, -72, 4.4, 3.4, .5], [-22, -94, 3.4, 4.6, .1], [-62, -64, 4.6, 3.4, -.3], [64, -76, 3.6, 5, .2], [-60, -112, 3.6, 4.4, .4], [62, -112, 4.6, 3.6, -.4], [27, -46, 4, 3.2, .9], [-28, -44, 3.4, 4, -.6]],
    ground: { green1: [.150, .152, .050], green2: [.078, .104, .034], straw: [.275, .215, .092], soil1: [.140, .100, .064], soil2: [.235, .180, .118], leaf: [.12, .08, .04], mud: [.115, .080, .052], craters: .13, damp: .10, woods: .60 } },
  fields: { fog: [130, 520], season: 'october',
    ground: { green1: [.135, .165, .050], green2: [.072, .115, .034], straw: [.300, .235, .100], soil1: [.125, .082, .052], soil2: [.215, .150, .096], leaf: [.27, .145, .045], mud: [.090, .060, .040], strips: .85, litter: .75, damp: .34 } },
  river: { fog: [100, 430], season: 'october',
    ground: { green1: [.135, .155, .054], green2: [.070, .104, .036], straw: [.270, .215, .100], soil1: [.105, .074, .048], soil2: [.185, .135, .088], leaf: [.25, .145, .05], mud: [.075, .053, .036], strips: .62, litter: .7, damp: .42 } },
  ridge: { fog: [170, 640], wide: 40, season: 'summer',
    ground: { green1: [.205, .185, .062], green2: [.112, .128, .040], straw: [.345, .250, .095], soil1: [.165, .120, .074], soil2: [.275, .215, .140], leaf: [.12, .10, .045], mud: [.150, .108, .068], strips: .9, corn: .13, litter: .5, damp: .12, woods: .54 } },
  agincourt: { fog: [130, 560], season: 'late',
    ground: { green1: [.130, .140, .050], green2: [.075, .100, .034], straw: [.250, .190, .090], soil1: [.105, .068, .042], soil2: [.190, .128, .080], leaf: [.29, .135, .045], mud: [.072, .047, .031], furrows: 1, litter: .95, damp: .52, wood: [.10, .066, .036], woods: .47 } },
};
export const lookOf = data => ({ name: data.look || 'agincourt', ...LOOKS[data.look || 'agincourt'] });

const lambert = (color, extra) => new T.MeshLambertMaterial({ color, ...extra });
// ---------------------------------------------------------------- Harfleur
async function siege(scene, b, r, bank, fx, { kit, fires }) {
  const { strike, gz } = await makeTown(scene, b, r, fx);

  // The guns: hooped iron barrels bedded in timber, each behind a wooden screen that swings up to fire.
  const iron = lambert(0x4b474c), boards = planks(r), bed = lambert(0x7c6049, { map: boards }), screenMat = lambert(0xa08564, { map: boards });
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
  siegeWorks(kit, r, bank, G, fires);
  const chimneys = [[-52, 9, gz - 26], [38, 8, gz - 20], [84, 8, gz - 34]];
  for (const f of fires.slice(0, 3)) chimneys.push(f);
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
          g.kick = 1; flash.position.set(g.x, 2.4, g.z - 5); flash.intensity = 650;
          fx.gun(g.x, 1.6, g.z - 4.2, 1.5);
          const [x, y] = g.aim; strike(x + r(-5, 5), y + r(-1.5, 1.5) - g.shots * .7, 2.5 + g.shots * .35); g.shots++;
          g.on?.(g.x);
        }
      }
    },
  };
}

// ---------------------------------------------------------------- the fields by Corbie
async function fields(scene, b, r, bank, { kit }) {
  const z0 = -b.field.def.depth - 62;
  houses(scene, r, 46, i => { const x = r(-70, 62); return [x, bank(x, z0) + 1, z0 - r(0, 34), 1.15]; }, { wall: 0xa9a294, roof: 0x5c5250, street: true });
  // The abbey church, with the twin towers of its west front towards us.
  church(scene, V(8, 0, z0 - 20), { stone: 0x9d978c, slate: 0x43454d, len: 38, wide: 12, high: 17, towers: [{ x: -7, z: 19, w: 6.8, h: 31, spire: 7 }, { x: 7, z: 19, w: 6.8, h: 31, spire: 7 }] }, await wallTexture());
  // Ricks, hurdles and a cart left at the field's edges, and the baggage drawn up behind.
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = r(-165, 30), x = s * (b.field.halfWidth(z) + r(3, 9)); rick(kit, r, x, bank(x, z), z, r(.8, 1.2)); }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, z = -150 + i * 19, x = s * (b.field.halfWidth(z) + 1.5); for (let k = 0; k < 4; k++) hurdle(kit, V(x + r(-.3, .3), bank(x, z + k * 3), z + k * 3), V(x + r(-.3, .3), bank(x, z + k * 3 + 2.8), z + k * 3 + 2.8), 1.15, r); }
  baggage(kit, r, bank, 60);
  return { tick() {} };
}

// ---------------------------------------------------------------- the Somme
async function river(scene, b, r, bank, fx, look, clock) {
  const oak = [0x6b523b, 0x57422f, 0x7b6146].map(c => new T.Color(c)), mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const way = new Batch(), mend = new Batch();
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
  houses(scene, r, 12, i => { let x, z; do { x = (i % 2 ? 1 : -1) * r(16, 80); z = r(76, 104); } while (flown('river', x, z, 3)); return [x, bank(x, z), z, .9]; }, { wall: 0xa89a86, roof: 0x7a6440 });
  // The army crossing: it waits on the far side until the break is mended, then never stops coming.
  const N = 48, men = await loadCrowd('Longbow', true, N, { folk: folk('Longbow', true), kit: (await loadHeads())('Longbow') });
  const column = [];
  for (let i = 0; i < N; i++) { men.is(i, 9000 + i); men.walk(i, column[i] = makeMan(9000 + i)); column[i].slope = 0; men.cap(i, headOf(9000 + i, 'archer')); }
  const doing = { run: 0, flee: false, fight: 0, tired: .5, mud: .2, duck: 0, ready: 0 };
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
        const man = column[i], size = (.97 + .06 * off) * big;
        if (men.place(i, x, y, z, man.yaw, size)) { tread(man, x, z, PI + (go && z < 27 ? (i % 4 < 2 ? -.9 : .9) : 0), size, t, 1, doing); men.place(i, x, y, z, man.yaw, size); }
        fx.shadow(x, z, big);
        men.animate(i, floor(off * 4), t / 5 + off, 5, 0, 0);
      }
      men.commit(N);
    },
    get open() { return over; },
  };
}

// ---------------------------------------------------------------- what the armies have set up
// The gunners' ground before Harfleur, and the camp on the slope behind it.
function siegeWorks(kit, r, bank, G, fires) {
  const cream = [C(.98, .95, .88), C(.88, .84, .76), C(.94, .88, .78)];
  for (const [dx, dz] of [[-13, 1], [13, 1], [0, 8]]) {
    const x = G.x + dx, z = G.z + dz;
    // A platform of planks, an earth bank held by hurdles on each side, and the gun's own store.
    for (let i = 0; i < 9; i++) kit.box(x, -.02, z - 2.6 + i * .82, 4.6, .1, .76, AT.plank, C(.30, .23, .16).multiplyScalar(r(.8, 1.15)), r(-.02, .02));
    for (const s of [-1, 1]) {
      hurdle(kit, V(x + s * 3.0, 0, z - 3.0), V(x + s * 3.2, 0, z + 1.2), 1.15, r);
      for (let i = 0; i < 4; i++) basket(kit, x + s * (3.7 + r(-.1, .1)), 0, z - 3 + i * 1.32, .95, r);
    }
    shotPile(kit, x + (dx >= 0 ? 2.1 : -2.1), .08, z + 3.4); barrel(kit, x + (dx >= 0 ? -2.0 : 2.0), 0, z + 3.6); barrel(kit, x + (dx >= 0 ? -2.7 : 2.7), 0, z + 3.2, .9);
    kit.rod(V(x + 1.9, .1, z + 1.8), V(x + 2.6, 2.3, z + 1.4), .035, .03, AT.bark, C(.4, .3, .2), 4);
  }
  // The camp: a street up the middle, soldiers' tents in loose rows, lords' pavilions, and the king's in silk on the rise.
  const taken = [], free = (x, z, d) => abs(x) > 6 && taken.every(([a, c, e]) => hypot(a - x, c - z) > d + e) && taken.push([x, z, d]);
  taken.push([22, 78, 9]); { const x = 22, z = 78, y = bank(x, z); roundTent(kit, r, x, y, z, 2.1, AT.stripe, C(1, .98, .92), 1.2, C(.50, .05, .04)); roundTent(kit, r, x + 7.5, y, z + 3, 1.3, AT.stripe, C(1, .98, .92), 1.2, C(.05, .08, .30)); }
  for (let i = 0; i < 260 && taken.length < 62; i++) {
    const row = floor(r(0, 6)), x = r(-104, 104), z = 47 + row * 9.5 + r(-1.6, 1.6); if (!free(x, z, 3.1)) continue;
    const y = bank(x, z), s = r(.85, 1.15);
    if (r() < .32) roundTent(kit, r, x, y, z, s * 1.05, r() < .2 ? AT.stripe : AT.canvas, cream[floor(r(0, 3))], r(0, 6), r() < .5 ? [C(.5, .05, .04), C(.05, .08, .3), C(.55, .42, .1)][floor(r(0, 3))] : null);
    else ridgeTent(kit, r, x, y, z, s, cream[floor(r(0, 3))].clone().multiplyScalar(r(.8, 1)), r(-.35, .35) + (r() < .25 ? PI / 2 : 0));
  }
  for (const [x, z] of [[-14, 44], [17, 58], [-33, 52], [40, 48], [-9, 70], [-58, 56]]) { const y = bank(x, z); campfire(kit, r, x, y, z); fires.push([x, y + 1, z]); logPile(kit, r, x + 2.6, bank(x + 2.6, z + 1), z + 1, r(0, 3), 4); if (r() < .7) barrel(kit, x - 2.2, y, z + .8); }
  for (const [x, z, a, l] of [[-24, 42, .4, 'barrels'], [26, 41, -.5, 'hay'], [48, 40, 1.3, 'cover'], [-46, 43, -1.1, 'cover'], [9, 50, .2, 'barrels'], [-70, 44, .8, 'hay']]) cart(kit, r, x, bank(x, z), z, a, l);
  logPile(kit, r, -8, 0, 33, .2, 6); logPile(kit, r, 10, 0, 36, 1.4, 6);
}
// Pack-saddles, carts and a few fires where the baggage waits.
function baggage(kit, r, bank, z) {
  for (let i = 0; i < 9; i++) { const x = -42 + i * 10.5 + r(-2, 2), w = z + r(-4, 6); if (abs(x) < 5) continue; cart(kit, r, x, bank(x, w), w, r(-.5, .5) + (i % 2 ? PI : 0), ['cover', 'barrels', 'hay'][i % 3]); if (i % 2) barrel(kit, x + 2.4, bank(x, w), w + 1); }
}

// ---------------------------------------------------------------- what grows
// The camera flies low along these lines as a battle opens (SIGHTS in play.js, and the shots in data/openings.js), so
// nothing tall may stand in them. Each is the metres to keep clear, then x and z of point after point.
const FLIGHTS = {
  agincourt: [[7, 42, -184, 14, -186, -18, -184], [7, -26, -84, -12, -38, 12, -21, 26, -15], [7, -32, -52, -8, -28]],
  siege: [[11, 26, -112, -7, 33], [7, 15, -108, 1, -115], [7, -30, 30, 2, 42]],
  fields: [[11, -30, -178, 14, 36], [7, 16, -150, 18, -128], [7, -34, 14, -12, 19, 10, 34]],
  river: [[11, 26, 82, 10, 58], [9, 86, 44, 52, 48, 22, 53], [7, 10, 92, 5, 64], [7, 34, 14, -6, 34]],
  ridge: [[11, 50, 128, 8, 44], [9, 52, 92, 48, 80, 38, 62], [7, -28, -162, 10, -157], [7, 26, -100, -2, -94], [7, -20, -64, 6, -17, 20, -15]],
};
function flown(look, x, z, more = 0) {
  return (FLIGHTS[look] || []).some(([room, ...p]) => {
    for (let i = 0; i < p.length - 2; i += 2) {
      const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], u = max(0, min(1, ((x - p[i]) * dx + (z - p[i + 1]) * dz) / (dx * dx + dz * dz)));
      if (hypot(x - p[i] - dx * u, z - p[i + 1] - dz * u) < room + more) return true;
    }
    return false;
  });
}

// What gives the open ground its height when it is seen from above. All of it keeps off the tracks and out of the English
// line, and none of it is known to the rules: men walk through it.
function standing(look, r, f, clear, y, tufts, trees, kit) {
  const depth = f.def.depth, name = look.name, room = (x, z, d) => clear(x, z) > d && !flown(name, x, z);
  if (look.ground.strips) {
    const corn = look.ground.corn || 0;
    for (let z = -depth - 4; z < -30; z += 1.18) for (let x = -f.half - 14; x < f.half + 14; x += 1.18) {
      const px = x + r(-.6, .6), pz = z + r(-.6, .6), s = stripAt(px, pz);
      if (corn && pz < -40 + 4 * sin(px * .37) + 2.5 * sin(px * 1.1 + 1) && s.crop > .345 && s.crop < .335 + corn && s.u > .07 && s.u < .93 && s.head > 3 && clear(px, pz) > 0) tufts.push({ x: px, y: y(px, pz), z: pz, kind: 'corn', need: .80 });
    }
    // Sheaves stooked in rows down the stubble in August. By October they are in, and thorn and bramble mark the baulks.
    const set = [];
    for (let z = -depth; z < -36; z += .8) for (let x = -f.half - 8; x < f.half + 8; x += .8) {
      const s = stripAt(x, z); if (s.head < 5) continue;
      if (corn) {
        if (s.crop < .345 + corn || s.crop > .61 || abs(s.u - .5) > .09 || !room(x, z, 1.2) || set.some(([a, b]) => hypot(a - x, b - z) < 8.5)) continue;
        set.push([x, z]); stook(kit, r, x, y(x, z), z, s.turn);
      } else if (min(s.u, 1 - s.u) < .05 && r() < .035 && clear(x, z) > 3) trees.push({ x, y: y(x, z) - .1, z, h: r(.6, 1.5), kind: 'shrub' });
    }
  }
  if (name === 'siege') for (const [px, pz, w, d, a] of look.plots) {
    // Each burnt house had its garden: a wattle fence, rows of cabbages and beans, an apple tree or two.
    const s = px > 0 ? 1 : -1, gx = px + s * (w + 6.5), W = 4.6, D = 5.6, P = (u, v) => V(gx + u * cos(a) + v * sin(a), 0, pz - u * sin(a) + v * cos(a)); if (clear(gx, pz) < 5) continue;
    for (const [q, e] of [[[-W, -D], [W, -D]], [[W, -D], [W, D]], [[W, D], [-W * .2, D]], [[-W, D * .5], [-W, -D]]]) for (let k = 0; k < 3; k++) { if (r() < .15) continue; const m = u => { const v = P(q[0] + (e[0] - q[0]) * u, q[1] + (e[1] - q[1]) * u); v.y = y(v.x, v.z); return v; }; hurdle(kit, m(k / 3), m((k + .96) / 3), .95, r); }
    for (let u = -W + 1; u < W - .5; u += 1.15) for (let v = -D + .8; v < D - .5; v += .62) if (r() < .82) { const c = P(u + r(-.08, .08), v); tufts.push({ x: c.x, y: y(c.x, c.z), z: c.z, kind: 'weed', need: -1, s: r(1, 1.45) }); }
    for (const v of [-D - 2.5, D + 3]) { const c = P(r(-3, 3), v); if (room(c.x, c.z, 3)) trees.push({ x: c.x, y: y(c.x, c.z) - .1, z: c.z, h: r(3.6, 5), kind: 'oak' }); }
  }
  if (name === 'siege') for (let i = 0; i < 46; i++) { const x = r(-1, 1) * f.halfWidth(-60), z = r(-depth, -34); if (clear(x, z) > 2) for (let k = floor(r(1, 4)); k > 0; k--) trees.push({ x: x + r(-1.6, 1.6), y: -.1, z: z + r(-1.6, 1.6), h: r(.5, 1.25), kind: 'shrub' }); }
}

function planting(scene, b, look, r, land, sheet, mat, ground, kit) {
  const f = b.field, depth = f.def.depth, behind = f.def.behind, trees = [], tufts = [], y = land.at, name = look.name;
  const routes = Object.values(b.routes || {}), clear = (x, z) => routes.reduce((m, rt) => min(m, rt.project(x, z).d - rt.half), 99);
  const tree = (x, z, h, kind) => { if (kind === 'shrub' || !flown(name, x, z)) trees.push({ x, y: y(x, z) - .15, z, h, kind }); }, side = i => (i % 2 ? -1 : 1), KIND = ['oak', 'elm', 'ash'];
  const edge = z => f.halfWidth(z);
  // Bushes in a broken line where the open ground ends, thick at the foot of the wood.
  const brush = (n, from, to, lo, hi) => { for (let i = 0; i < n; i++) { const z = r(from, to), x = side(i) * (edge(z) + r(lo, hi)); tree(x, z, r(.8, 2.1), 'shrub'); } };
  if (name === 'agincourt') {
    for (let i = 0; i < 300; i++) { const z = r(-depth - 40, behind + 34), deep = r() ** 1.5; tree(side(i) * (edge(z) + 6 + deep * 42), z, r(9, 17), r() < .3 ? 'bare' : KIND[floor(r(0, 3))]); }
    brush(210, -depth - 20, behind + 10, -.5, 12);
    for (let i = 0; i < 190; i++) tree(r(-120, 120), r(-depth - 86, -depth - 46), r(8, 15), 'far');
  } else if (name === 'fields') {
    for (let i = 0; i < 120; i++) { const z = r(-depth - 20, behind + 34); tree(side(i) * (edge(z) + 7 + r() ** 1.4 * 42), z, r(8, 15), r() < .12 ? 'bare' : KIND[floor(r(0, 3))]); }
    brush(170, -depth, behind, 1.5, 9);
    for (let i = 0; i < 80; i++) { const x = r(-130, 130), z = -depth - r(40, 88); tree(x, z, r(7, 13), 'far'); }
  } else if (name === 'river') {
    for (let i = 0; i < 86; i++) { const z = r(-depth - 10, behind + 40); if (z > RIVER.from - 8 && z < RIVER.to + 8) continue; tree(side(i) * (edge(z) + 7 + r() ** 1.4 * 44), z, r(8, 14), r() < .2 ? 'bare' : KIND[floor(r(0, 3))]); }
    // Pollard willows and alders along the water.
    for (let i = 0; i < 46; i++) { const s = i % 4 < 2, z = s ? RIVER.from - r(5, 9) : RIVER.to + r(5, 10), x = side(i) * r(s ? 40 : 14, 150); tree(x, z, r(4.5, 8.5), i % 3 ? 'ash' : 'oak'); }
    brush(120, -depth, 14, 1, 10);
    for (let i = 0; i < 110; i++) tree(r(-125, 125), r(-depth - 86, -depth - 34), r(7, 14), 'far');
  } else if (name === 'ridge') {
    for (let i = 0; i < 130; i++) { const z = r(-depth - 30, 92); tree(side(i) * (edge(z) + (z > -30 ? 9 : 5) + r() ** 1.3 * 46), z, r(8, 15), KIND[floor(r(0, 3))]); }
    brush(150, -depth, 40, 3, 12);
    for (let i = 0; i < 110; i++) tree(r(-150, 150), -depth - r(24, 84), r(8, 14), 'far');
  } else if (name === 'siege') {
    // Orchard trees the townsmen did not reach, drowned willows in the flood, and scrub along both shores.
    for (let i = 0; i < 15; i++) { const z = r(-120, 40), x = -edge(z) - r(5, 21); tree(x, z, r(4, 7), 'bare'); }
    for (let i = 0; i < 40; i++) { const z = r(48, 126), x = side(i) * r(62, 128); tree(x, z, r(6, 12), KIND[floor(r(0, 3))]); }
    brush(120, -depth + 14, 44, 1, 7);
    for (let i = 0; i < 60; i++) { const x = r(-120, 120), z = r(112, 129); tree(x, z, r(6, 11), i % 3 ? 'oak' : 'elm'); }
  }
  // Woods on the hills beyond, in clumps, with a few trees strung out along the hedges.
  for (let i = 0; i < 74; i++) {
    const a = r(0, 2 * PI), d = r(190, 520), x = cos(a) * d, z = -80 + sin(a) * d, lone = i % 5 === 0, turn = r(0, PI);
    if (abs(x) < land.W + 20 && z > land.z0 - 20 && z < land.z1 + 20 || y(x, z) < 1.5) continue;
    for (let k = lone ? 3 : 9; k > 0; k--) {
      const u = r(-1, 1) * (lone ? 26 : 20), v = r(-1, 1) * (lone ? 2 : 9), px = x + cos(turn) * u - sin(turn) * v, pz = z + sin(turn) * u + cos(turn) * v;
      if (y(px, pz) > 1) tree(px, pz, r(8, 15), 'far');
    }
  }
  const add = (kind, x, z, need, s) => { const h = y(x, z); if (h > -.25) tufts.push({ x, y: h, z, kind, need, s }); };
  const plough = name === 'agincourt', dry = name === 'siege' || name === 'ridge';
  for (let i = 0; i < 9500; i++) {
    const z = r(-depth - 12, 60), x = r(-1, 1) * (edge(z) + 24), out = abs(x) - edge(z), k = r();
    if (plough && out < -4 && r() < .55) continue;
    if (z > -14 && out < -6 && r() < .55) continue;              // the army stands here
    add(plough ? (out > 0 ? (k < .5 ? 'fern' : 'grass') : k < .7 ? 'grass' : 'weed') : k < .60 ? 'grass' : k < (dry ? .86 : .78) ? 'meadow' : k < .92 ? 'weed' : 'flower', x, z, plough ? .30 : .5, out > 0 ? 1.15 : k < .6 ? .9 : .75);
  }
  // Taller growth hugs the edges of the roads, where no scythe or hoof goes.
  for (let i = 0; i < 2600; i++) { const z = r(-depth, -8), x = r(-1, 1) * edge(z), d = clear(x, z); if (d < -1.5 || d > 3.5) continue; add(r() < .55 ? 'meadow' : 'grass', x, z, .4, 1); }
  if (name === 'river') for (let i = 0; i < 2600; i++) { const s = i % 2, z = s ? RIVER.to + r(-4, 5) : RIVER.from + r(-4.5, 4), x = r(-1, 1) ** 3 * 150 + r(-20, 20); if (abs(x) > 4 && y(x, z) > -1.1) tufts.push({ x, y: max(-.75, y(x, z)), z, kind: 'reeds', need: -1, s: r(.7, 1.1) }); }
  if (name === 'siege') for (let i = 0; i < 2600; i++) { const s = side(i), z = r(-depth + 4, 46), x = s * (edge(z) + r(2, 22)), h = y(x, z); if (h < -.1 && h > -1.0) tufts.push({ x, y: h, z, kind: 'reeds', need: -1, s: r(.6, 1) }); }
  standing(look, r, f, clear, y, tufts, trees, kit);
  makeTrees(scene, mat, r, look.season, trees);
  return makeGrass(scene, ground, sheet, r, tufts);
}

export async function makeScenery(scene, b, look, r, ground, fx, clock, noise) {
  const bank = ground.bank, before = new Set(); scene.traverse(o => before.add(o));
  const land = makeLand(b, look, bank, noise), sheet = plantSheet(r), mat = kitMaterial(sheet, clock, ground.air.uniforms), kit = new Kit(), fires = [], own = { kit, fires, mat, sheet };
  makeFarLand(scene, land, look, ground);
  const thin = planting(scene, b, look, r, land, sheet, mat, ground, kit), drift = makeDrift(scene, ground, { siege: 'ash', ridge: 'chaff' }[look.name] || 'leaves');
  let place;
  if (look.name === 'siege') {
    const gz = b.data.gate.z - 6;
    makeWater(scene, land, ground, clock, [-620, -b.field.halfWidth(0) - 1, -330, 210], -.35, { calm: .55, grain: 5 });
    makeWater(scene, land, ground, clock, [b.field.halfWidth(0) + 1, 1150, -330, 260], -.35, { calm: 1.1, grain: 5 });
    makeWater(scene, land, ground, clock, [-190, 190, gz + MOAT.from - 1, gz + MOAT.to + 1], MOAT.water, { calm: .3, grain: 1.4 });
    // The suburb, burned in the first days, and the stumps of the trees that stood among it.
    for (const [x, z, w, d, a] of look.plots) burntHouse(kit, r, x, bank(x, z), z, w * 1.8, d * 1.8, a);
    for (let i = 0; i < 60; i++) { const z = r(-138, -34), x = r(-1, 1) * b.field.halfWidth(z); if (Object.values(b.routes).every(rt => rt.project(x, z).d > rt.half + .5)) stump(kit, r, x, bank(x, z), z); }
    // Hurdles run down into the flood, where there were meadows.
    for (let i = 0; i < 9; i++) { const z = -112 + i * 17; for (let k = 0; k < 5; k++) { const x = -b.field.halfWidth(z) - 5 - k * 3.1; hurdle(kit, V(x, max(-.8, bank(x, z)), z + k * .3), V(x - 2.9, max(-.8, bank(x - 2.9, z)), z + (k + 1) * .3), 1.2, r); } }
    // The king's ships in the mouth of the Seine.
    for (const [x, z, s, a] of [[165, -60, 1, .5], [215, -118, 1, .9], [240, -20, 1.1, .3], [300, -84, 1, 1.3], [330, -170, 1.05, .7], [410, -60, 1.1, 1], [190, 40, 1, .2], [470, -190, 1.1, .4]]) cog(kit, r, x, -.6, z, s, a);
    // Clarence's camp on the hill behind the town.
    for (let i = 0; i < 46; i++) { const x = r(-150, 170), z = r(-520, -400); roundTent(kit, r, x, land.at(x, z), z, 2.2, AT.canvas, C(1, .97, .9), 0); }
    place = await siege(scene, b, r, bank, fx, own);
  } else if (look.name === 'ridge') place = ridgeScenery(scene, b, r, bank, fx, look.live, own);
  else if (look.name === 'fields') place = await fields(scene, b, r, bank, own);
  else if (look.name === 'river') {
    makeWater(scene, land, ground, clock, [-900, 900, RIVER.from - 9, RIVER.to + 9], -.32, { calm: .8, grain: 3 });
    for (const [x, z, a, l] of [[-9, 74, .6, 'cover'], [10, 80, -.7, 'barrels'], [-22, 82, 1.4, 'cover'], [24, 73, 2, 'hay']]) cart(kit, r, x, bank(x, z), z, a, l);
    place = await river(scene, b, r, bank, fx, look, clock);
  } else { baggage(kit, r, bank, 52); place = { tick() {} }; }
  if (kit.count) kit.draw(scene, 'What stands on the field', mat);
  // All of it that is solid throws a shadow on the painted ground.
  scene.traverse(o => { if (o.isMesh && !before.has(o) && o.userData.casts === undefined && !o.material.isShaderMaterial && !o.material.transparent && o.name !== 'The army crossing') o.userData.casts = true; });
  const tick = place.tick; place.tick = (...a) => tick.apply(place, a); place.thin = camera => { thin(camera); drift(camera); }; place.mat = mat;
  return place;
}
