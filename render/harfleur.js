// Yew • the walls of Harfleur before the Leure gate, September 1415.
// On record: stone walls with half-round towers, sloped at the foot against shot; three gates, each with a
// drawbridge over a wet moat and an outwork in front; at Leure that was a bulwark of tree trunks bound together
// and backed with earth. Weeks of gunfire broke the walls, brought down the steeple of St Martin's, and the
// townsmen propped the gaps with timber and tubs of earth. The exact look of each tower is our own.
import * as T from '../three.module.min.js';
import { Batch, sampler } from '../world.js?v=5';
import { loadAsset } from '../assets.js';

const { sin, cos, abs, max, min, floor, PI, hypot, exp } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);
const lambert = (color, extra) => new T.MeshLambertMaterial({ color, ...extra });
const canvas = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; return t;
};

// ---------------------------------------------------------------- houses, for Harfleur and Corbie
// Plaster and dark timber on one half of the sheet; roof courses are drawn separately.
const facade = r => canvas(256, 128, x => {
  x.fillStyle = '#d8ccb4'; x.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(${r() < .6 ? '90,72,54' : '255,248,230'},${r(.03, .12)})`; x.fillRect(r(0, 250), r(0, 124), r(2, 16), r(1, 7)); }
  x.strokeStyle = '#4a382b'; x.lineCap = 'butt';
  const beam = (w, a, b, c, d) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  for (const y of [3, 60, 125]) beam(7, 0, y, 256, y);
  for (let i = 0; i <= 8; i++) beam(5, i * 32, 0, i * 32, 128);
  for (const i of [0, 3, 4, 7]) { beam(4, i * 32, 60, i * 32 + 32, 6); beam(4, i * 32 + 32, 124, i * 32, 62); }
  for (const [a, b] of [[40, 18], [74, 18], [168, 18], [200, 18], [42, 76], [170, 78]]) { x.fillStyle = '#1b1614'; x.fillRect(a, b, 15, 24); x.strokeStyle = '#6b5340'; x.lineWidth = 3; x.strokeRect(a, b, 15, 24); x.strokeStyle = '#4a382b'; }
  x.fillStyle = '#2a1e18'; x.fillRect(102, 82, 20, 44); x.fillRect(230, 82, 18, 44);
});
const roofing = r => canvas(128, 128, x => {
  x.fillStyle = '#b9b2a8'; x.fillRect(0, 0, 128, 128);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 17; i++) {
    const v = floor(r(120, 225)); x.fillStyle = `rgb(${v},${floor(v * .96)},${floor(v * .9)})`; x.fillRect(i * 8 + (row % 2) * 4, row * 8, 7.4, 7);
    x.fillStyle = 'rgba(20,14,12,.5)'; x.fillRect(i * 8 + (row % 2) * 4, row * 8 + 6.6, 8, 1.4);
  }
});
// Sawn boards, nailed, their edges dark with weather.
export const planks = r => canvas(256, 256, x => {
  for (let i = 0; i < 6; i++) {
    const v = r(165, 225); x.fillStyle = `rgb(${v},${v * .93},${v * .84})`; x.fillRect(i * 43, 0, 43, 256);
    for (let k = 0; k < 46; k++) { x.fillStyle = `rgba(${r() < .7 ? '50,36,26' : '255,244,225'},${r(.06, .22)})`; x.fillRect(i * 43 + r(0, 41), r(-60, 256), r(1, 2.6), r(30, 170)); }
    x.fillStyle = 'rgba(22,15,11,.9)'; x.fillRect(i * 43, 0, 3, 256); for (const y of [22, 128, 232]) x.fillRect(i * 43 + 20, y, 5, 5);
  }
});
export function houses(scene, r, n, place, { wall = 0xbdb09a, roof = 0x6e6058, street = false, ruined = 0 } = {}) {
  const body = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), lambert(wall, { map: facade(r) }), n);
  // A steep gable with a little overhang: two slopes and two ends.
  const g = new T.BufferGeometry(), a = .56, e = .53, y0 = -.06;
  const v = [[-a, y0, e], [a, y0, e], [0, 1, e], [-a, y0, -e], [a, y0, -e], [0, 1, -e]], p = [], uv = [];
  const quad = (a, b, c, d) => { for (const [q, s, t] of [[a, 0, 0], [b, 3, 0], [c, 3, 2], [a, 0, 0], [c, 3, 2], [d, 0, 2]]) { p.push(...v[q]); uv.push(s, t); } };
  quad(1, 4, 5, 2); quad(3, 0, 2, 5);
  for (const tri of [[0, 1, 2], [4, 3, 5]]) for (const q of tri) { p.push(v[q][0], v[q][1], v[q][2] * .96); uv.push(.03, .03); }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  const top = new T.InstancedMesh(g, lambert(roof, { map: roofing(r), side: T.DoubleSide }), n);
  const stack = new T.InstancedMesh(new T.BoxGeometry(.8, 1, .8).translate(0, .5, 0), lambert(0x77695c), n);
  const m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), c = new T.Color(), tones = [[1, .92, .86], [.72, .80, .92], [1.0, .92, .74], [.95, .74, .62]];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const [x, y, z, s = 1] = place(i), w = r(4.5, 7) * s, d = r(6.5, 11) * s, h = r(3.6, 6.4) * s, rise = r(3.4, 5) * s;
    // Along a street the gable ends face the road and the houses stand nearly square to it.
    const yaw = street ? (r() < .28 ? PI / 2 : 0) + r(-.09, .09) : r(-.5, .5) + (r() < .4 ? PI / 2 : 0);
    q.setFromAxisAngle(up, yaw);
    body.setMatrixAt(i, m.compose(V(x, y, z), q, V(w, h, d))); body.setColorAt(i, c.setScalar(r(.62, 1.05)));
    const broken = r() < ruined, [tr, tg, tb] = tones[floor(r(0, 4))], t = r(.65, 1.1);
    top.setMatrixAt(i, m.compose(V(x, y + h - (broken ? 1.6 : 0), z), q, V(w, broken ? rise * .35 : rise, d))); top.setColorAt(i, broken ? c.setRGB(.2, .17, .16) : c.setRGB(tr * t, tg * t, tb * t));
    if (!broken && r() < .6) stack.setMatrixAt(k++, m.compose(V(x + cos(yaw) * w * .22, y + h + rise * .35, z - sin(yaw) * w * .22), q, V(1, rise * .9, 1)));
  }
  stack.count = k;
  for (const o of [body, top, stack]) { o.frustumCulled = false; scene.add(o); }
}

// A church in one mesh: nave, aisles, buttresses and dark lancet windows.
export function church(scene, at, { stone = 0xa89c86, slate = 0x4d4c52, yaw = 0, towers = [], len = 34, wide = 11, high = 13 }, map) {
  const g = new T.Group(); g.position.copy(at); g.rotation.y = yaw; scene.add(g);
  const rock = lambert(stone, { map }), cover = lambert(slate, { flatShading: true, side: T.DoubleSide }), dark = new T.MeshBasicMaterial({ color: 0x1c1a1e });
  const boxes = [], panes = [];
  const box = (x, y, z, w, h, d) => boxes.push([x, y, z, w, h, d]);
  box(0, 0, 0, wide, high, len); box(0, 0, 0, wide + 8, high * .52, len * .96);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const z = -len / 2 + (i + .5) * len / 6;
    box(s * (wide / 2 + 4.5), 0, z + len / 12, 1.3, high * .6, 1.1);
    panes.push([s * (wide / 2 + .03), high * .77, z, PI / 2, 1.1, high * .3], [s * (wide / 2 + 4.03), high * .28, z, PI / 2, 1.3, high * .28]);
  }
  for (const t of towers) {
    box(t.x, 0, t.z, t.w, t.h, t.w);
    for (const y of [.5, .8]) for (const s of [-1, 1]) for (const o of [-.22, .22]) { panes.push([t.x + o * t.w, t.h * y, t.z + s * (t.w / 2 + .03), 0, t.w * .16, t.h * .16], [t.x + s * (t.w / 2 + .03), t.h * y, t.z + o * t.w, PI / 2, t.w * .16, t.h * .16]); }
  }
  const m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
  const walls = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), rock, boxes.length);
  boxes.forEach(([x, y, z, w, h, d], i) => walls.setMatrixAt(i, m.compose(V(x, y, z), q.identity(), V(w, h, d))));
  const glass = new T.InstancedMesh(new T.BoxGeometry(1, 1, .05), dark, panes.length);
  panes.forEach(([x, y, z, a, w, h], i) => glass.setMatrixAt(i, m.compose(V(x, y, z), q.setFromAxisAngle(up, a), V(w, h, 1))));
  walls.frustumCulled = glass.frustumCulled = false; g.add(walls, glass);
  const s = new Batch(), grey = [new T.Color(1, 1, 1), new T.Color(.8, .8, .84)];
  const slope = (x0, y0, x1, y1, l) => { const k = s.p.length / 3; for (const [x, y, z] of [[x0, y0, -l], [x0, y0, l], [x1, y1, l], [x1, y1, -l]]) s.vertex(V(x, y, z), grey[k % 8 ? 1 : 0]); s.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const L = len / 2 + .4;
  slope(-wide / 2 - .4, high - .1, 0, high + wide * .75, L); slope(wide / 2 + .4, high - .1, 0, high + wide * .75, L);
  slope(-wide / 2 - 4.4, high * .5, -wide / 2, high * .68, L * .96); slope(wide / 2 + 4.4, high * .5, wide / 2, high * .68, L * .96);
  for (const e of [-L + .5, L - .5]) { const k = s.p.length / 3; for (const [x, y] of [[-wide / 2, high - .1], [wide / 2, high - .1], [0, high + wide * .75]]) s.vertex(V(x, y, e), grey[1]); s.i.push(k, k + 1, k + 2); }
  for (const t of towers) if (t.spire) {
    const k = s.p.length / 3, w = t.w / 2 + .3; for (const [x, z] of [[-w, -w], [w, -w], [w, w], [-w, w]]) s.vertex(V(t.x + x, t.h, t.z + z), grey[1]);
    s.vertex(V(t.x, t.h + t.spire, t.z), grey[0]); for (let i = 0; i < 4; i++) s.i.push(k + i, k + (i + 1) % 4, k + 4);
  }
  const roofs = s.draw(g, 'Church roofs', new T.MeshLambertMaterial({ color: new T.Color(slate).multiplyScalar(1.7), map: roofing(sampler(1415)), vertexColors: true, side: T.DoubleSide, flatShading: true })), at_ = roofs.geometry.attributes.position, uv = [];
  for (let i = 0; i < at_.count; i++) uv.push(at_.getZ(i) * .22 + at_.getX(i) * .1, at_.getY(i) * .24);
  roofs.geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}
export const wallTexture = async () => {
  const t = await loadAsset(() => new T.TextureLoader().loadAsync(new URL('../assets/TownWall.jpg', import.meta.url).href));
  t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
};

// ---------------------------------------------------------------- the town
const TILE = 6.4;            // metres of wall in one repeat of the stone
const ROWS = 7;              // steps up the face of the wall
export const MOAT = { from: 2.6, to: 8.4, floor: -1.7, water: -.55 };   // measured out from the wall's line

export async function makeTown(scene, b, r, fx) {
  const gz = b.data.gate.z - 6, stone = await wallTexture(), noise = (a, c) => { const v = sin(a * 127.1 + c * 311.7) * 43758.5453; return v - floor(v); };
  // The whole circuit is one mesh of upright columns. Each knows its line, its height, and how much is shot away.
  const cols = [], runs = [];
  function run(points, closed, H, thick, batter) {
    const from = cols.length; let u = 0;
    points.forEach(([x, z, nx, nz], i) => { if (i) u += hypot(x - points[i - 1][0], z - points[i - 1][1]); cols.push({ x, z, nx, nz, H, h: H, u, thick, batter }); });
    runs.push({ from, n: points.length });
  }
  for (const [x0, x1] of [[-150, -8], [8, 150]]) { const p = []; for (let x = x0; x <= x1 + .01; x += .9467) p.push([x, gz + 1.3, 0, 1]); run(p, false, 9, 2.6, 1.1); }
  const TOWERS = [[-9, 4.6, 14.4], [9, 4.6, 14.4], [-42, 4.2, 12.4], [42, 4.2, 12], [-78, 4.4, 12.6], [78, 4.4, 12.6], [-112, 4.2, 12], [112, 4.2, 12.2]];
  for (const [tx, rad, high] of TOWERS) { const p = []; for (let i = 0; i <= 26; i++) { const a = -PI + i / 26 * 2 * PI; p.push([tx + sin(a) * rad, gz + cos(a) * rad, sin(a), cos(a)]); } run(p, true, high, 1.5, .8); }
  const per = ROWS + 5, N = cols.length * per;
  const pos = new Float32Array(N * 3), uv = new Float32Array(N * 2), col = new Float32Array(N * 3), ix = [];
  for (const { from, n } of runs) for (let i = from; i < from + n - 1; i++) for (let j = 0; j < per - 1; j++) {
    if (j === ROWS || j === ROWS + 2) continue;           // breaks between face, top and back
    const a = i * per + j, c = a + per; ix.push(a, c, c + 1, a, c + 1, a + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.BufferAttribute(uv, 2)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(ix);
  function shape(i) {
    const c = cols[i], hurt = c.H - c.h, broke = min(1, hurt / 1.2);
    // A broken top is ragged, stepping stone by stone.
    const top = c.h + (hurt > .05 ? (floor(noise(i, 3) * 4) - 1.5) * .34 * broke : 0);
    const set = (j, y, out, tint) => {
      const k = i * per + j;
      pos[3 * k] = c.x + c.nx * out; pos[3 * k + 1] = y; pos[3 * k + 2] = c.z + c.nz * out;
      uv[2 * k] = c.u / TILE + (j > ROWS ? out / TILE : 0); uv[2 * k + 1] = y / TILE + (j > ROWS && j < ROWS + 3 ? out / TILE : 0);
      const damp = min(1, max(0, y + .6) / 3.4), run = .84 + .16 * sin(c.u * 1.3 + sin(c.u * .43) * 3), soot = 1 - .42 * exp(-((c.x / 10) ** 2)) * exp(-(((y - 5) / 5) ** 2));
      const core = broke * exp(-max(0, top - y) * .9), l = tint * soot * run;
      // Green and dark at the foot, sooty round the gate, raw pale rubble where shot has torn it.
      col[3 * k] = l * (.50 + .42 * damp) * (1 + .3 * core); col[3 * k + 1] = l * (.55 + .34 * damp) * (1 + .22 * core); col[3 * k + 2] = l * (.44 + .37 * damp) * (1 + .1 * core);
    };
    for (let j = 0; j <= ROWS; j++) {
      const y = -2 + (top + 2) * (j / ROWS), foot = max(0, 1 - max(0, y) / 2.6);
      const bite = hurt > .05 ? broke * exp(-((top - y) ** 2) * .16) * (.35 + .7 * noise(i, j)) : 0;
      set(j, y, foot * c.batter - bite, 1);
    }
    const torn = hurt > .05 ? broke * .5 : 0;
    set(ROWS + 1, top, -torn * noise(i, ROWS), .9); set(ROWS + 2, top - torn * noise(i, 9), -c.thick, .8);
    set(ROWS + 3, top - torn * noise(i, 9), -c.thick, .55); set(ROWS + 4, 0, -c.thick, .45);
  }
  const rebuild = () => { for (let i = 0; i < cols.length; i++) shape(i); for (const n of ['position', 'uv', 'color']) geo.attributes[n].needsUpdate = true; geo.computeVertexNormals(); };
  const face = lambert(0xb3aeb0, { map: stone, vertexColors: true, side: T.DoubleSide });
  const wall = new T.Mesh(geo, face); wall.name = 'The walls of Harfleur'; wall.frustumCulled = false; scene.add(wall);

  // Battlements, corbels, arrow loops: small blocks that go when the wall under them goes.
  const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), tint = new T.Color(), up = V(0, 1, 0);
  const bits = [];
  for (const { from, n } of runs) {
    const tower = n === 27;
    for (let i = from; i < from + n - 1; i += tower ? 2 : 3) {
      const c = cols[i], a = Math.atan2(c.nx, c.nz);
      bits.push({ i, x: c.x - c.nx * .3, y: c.H, z: c.z - c.nz * .3, a, w: tower ? .78 : 1.75, h: 1.25, d: .62, t: r(.62, .86) });
      if (tower) bits.push({ i, x: c.x + c.nx * .12, y: c.H - .5, z: c.z + c.nz * .12, a, w: 1.25, h: .5, d: .5, t: .55 });
    }
  }
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1).translate(0, .5, 0), lambert(0x9c9283, { map: stone }), bits.length + 260);
  bits.forEach((o, i) => { blocks.setMatrixAt(i, m.compose(V(o.x, o.y, o.z), q.setFromAxisAngle(up, o.a), V(o.w, o.h, o.d))); blocks.setColorAt(i, tint.setRGB(o.t, o.t * .97, o.t * .9)); });
  blocks.name = 'Battlements and fallen stone'; blocks.frustumCulled = false; scene.add(blocks);
  let fallen = 0; const lie = [];
  function rubble(x, z, y, s) {
    const k = bits.length + fallen % 260; fallen++;
    blocks.setMatrixAt(k, m.compose(V(x, y, z), q.setFromEuler(e.set(r(-.7, .7), r(0, 6), r(-.7, .7))), V(s * r(.8, 1.5), s * r(.5, .9), s * r(.6, 1)))); const t = r(.55, .9); blocks.setColorAt(k, tint.setRGB(t, t * .95, t * .84));
  }
  for (let i = 0; i < 260; i++) { blocks.setMatrixAt(bits.length + i, m.makeScale(0, 0, 0)); blocks.setColorAt(bits.length + i, tint.setScalar(.7)); }
  const loops = [];
  for (const [tx, rad, high] of TOWERS) for (const a of [-.9, 0, .9]) for (const y of [3.4, high - 4]) loops.push([tx + sin(a) * (rad + (y < 3 ? .1 : .02)), y, gz + cos(a) * (rad + .02), a]);
  for (let x = -106; x <= 106; x += 7.4) if (abs(x) > 15 && !TOWERS.some(t => abs(t[0] - x) < 5)) loops.push([x, 5.4, gz + 1.32, 0]);
  const slits = new T.InstancedMesh(new T.BoxGeometry(.17, 1.35, .06), new T.MeshBasicMaterial({ color: 0x17130f }), loops.length);
  loops.forEach(([x, y, z, a], i) => slits.setMatrixAt(i, m.compose(V(x, y, z), q.setFromAxisAngle(up, a), V(1, 1, 1)))); slits.frustumCulled = false; scene.add(slits);

  // A stone ball strikes: the wall sags where it hit, and what fell lies in the moat below.
  function strike(x, y, radius, loud = true) {
    let hits = 0;
    cols.forEach((c, i) => {
      if (c.nz < .1) return;
      const d = hypot(c.x - x, max(0, c.h - y) * .5) / radius;
      if (d < 1.15 && c.h > 3) { c.h = max(3 + noise(i, 1), c.h - (1.15 - d) * radius * (.45 + .3 * noise(i, 5))); hits++; }
    });
    if (hits) rebuild();
    bits.forEach((o, i) => { if (!o.down && cols[o.i].h < cols[o.i].H - .35) { o.down = true; blocks.setMatrixAt(i, m.makeScale(0, 0, 0)); } });
    for (let i = floor(radius * 4); i > 0; i--) { const far = r() ** .7; rubble(x + r(-1, 1) * radius * 1.1, gz + 2.2 + far * 5.4, far > .75 ? -.35 : -1.1 + r(0, 1.1), r(.45, 1.05)); }
    blocks.instanceMatrix.needsUpdate = true; if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
    if (loud && fx) { fx.burst('dust', x, y, gz + 2.5, 18, 4.4); fx.burst('stone', x, y, gz + 2, 28, 2.2); fx.burst('water', x, 0, gz + 5, 8, 1.6); }
  }
  rebuild();
  for (const [x, y, s] of [[-25, 8.5, 5], [-59, 9, 4.2], [26, 9, 5.4], [61, 8, 4.6], [-9, 14, 3.4], [94, 9, 4.8], [44, 12, 2.6]]) strike(x, y, s, false);

  // ---- the gate: a pointed arch between its two towers, portcullis up, bridge down
  const arch = new T.Shape(); arch.moveTo(-5, -2); arch.lineTo(5, -2); arch.lineTo(5, 10.6); arch.lineTo(-5, 10.6); arch.closePath();
  const hole = new T.Path(); hole.moveTo(-2.7, -1.9); hole.lineTo(-2.7, 3.6); hole.quadraticCurveTo(-2.4, 5.8, 0, 6.9); hole.quadraticCurveTo(2.4, 5.8, 2.7, 3.6); hole.lineTo(2.7, -1.9); hole.closePath(); arch.holes.push(hole);
  const ag = new T.ExtrudeGeometry(arch, { depth: 2.6, bevelEnabled: false, curveSegments: 8 }), auv = ag.attributes.uv;
  for (let i = 0; i < auv.count; i++) auv.setXY(i, auv.getX(i) / TILE, auv.getY(i) / TILE);
  const gate = new T.Mesh(ag, lambert(0xa9a294, { map: stone })); gate.position.set(0, 0, gz + .6); scene.add(gate);
  const passage = new T.Mesh(new T.PlaneGeometry(7, 9), new T.MeshBasicMaterial({ color: 0x0d0b0c })); passage.position.set(0, 3, gz + .4); scene.add(passage);
  const oak = [0x4f4033, 0x3f342b, 0x5c4c3c].map(c => new T.Color(c)), iron = new T.Color(0x26242a), wood = new Batch();
  for (let i = -3; i <= 3; i++) wood.log(V(i * .75, 4.1, gz + 2.3), V(i * .75, 6.9, gz + 2.3), .07, .07, iron, 4);
  for (const y of [4.5, 5.3, 6.1]) wood.log(V(-2.6, y, gz + 2.3), V(2.6, y, gz + 2.3), .06, .06, iron, 4);
  for (let z = gz + 2.7; z < gz + MOAT.to + 1.2; z += .52) wood.log(V(-2.7 + r(-.1, .1), .0, z), V(2.7 + r(-.1, .1), .0, z), .25, .25, oak[floor(r(0, 3))], 4);
  for (const s of [-1, 1]) { wood.log(V(s * 2.6, 6.6, gz + 3.2), V(s * 2.6, .2, gz + MOAT.to), .06, .06, iron, 4); wood.log(V(s * 2.2, -1.6, gz + 5.5), V(s * 2.2, 0, gz + 5.5), .2, .2, oak[1], 5); }
  // Props and planks against the breaches, with tubs of earth on top of the gaps.
  const tubs = [];
  for (const x of [-25, -59, 26, 61]) {
    for (let i = -2; i <= 2; i++) wood.log(V(x + i * 1.7, -.6, gz + 5.8), V(x + i * 1.4, 5 + r(-1, 1), gz + 1.5), .19, .15, oak[(i + 2) % 3], 6);
    for (const y of [1.6, 3.4]) wood.log(V(x - 4, y, gz + 3.4 - y * .3), V(x + 4, y + r(-.3, .3), gz + 3.4 - y * .3), .13, .13, oak[0], 5);
    for (let i = 0; i < 6; i++) tubs.push([x + (i - 2.5) * 1.25, 4.3 + r(0, 1.1), gz + .3]);
  }
  // Timber fighting galleries, hung out over the wall where it still stands.
  for (const [x0, x1] of [[-34, -29.5], [31, 37], [-72, -66], [67, 73]]) {
    for (let x = x0; x <= x1; x += .5) { wood.log(V(x, 8.2, gz + 2.35), V(x, 10.3, gz + 2.4), .26, .26, oak[floor(r(0, 3))], 4); wood.log(V(x, 10.2, gz + 2.8), V(x, 11.5, gz - .6), .27, .27, oak[floor(r(0, 3))], 4); }
    for (let x = x0; x <= x1; x += 1.5) wood.log(V(x, 6.8, gz + 1.3), V(x, 8.3, gz + 2.4), .11, .11, oak[1], 4);
  }
  // ---- the bulwark: trunks set upright, bound with rails, backed by an earth rampart
  const earth = new Batch(), soil = [0x5a4737, 0x4c3c30, 0x69553f].map(c => new T.Color(c));
  for (const side of [-1, 1]) {
    const pt = (a, k = 0) => V(side * sin(a) * (19.5 + k), 0, gz + 8 + cos(a) * (12.5 + k)), a0 = .36, a1 = 1.42, n = 40;
    for (let i = 0; i <= n; i++) {
      const a = a0 + (a1 - a0) * i / n, p = pt(a), h = 4.5 + .5 * sin(i * 2.3) + r(-.35, .45);
      wood.log(V(p.x, -.5, p.z), V(p.x + r(-.1, .1), h, p.z + r(-.1, .1)), .37, .32, oak[i % 3], 6);
      wood.log(V(p.x, h, p.z), V(p.x, h + .42, p.z), .32, .05, oak[2], 6);
      if (i % 5 === 0) { const o = pt(a, 1.7); wood.log(V(o.x, -.3, o.z), V(p.x, 3.1, p.z), .16, .13, oak[1], 5); }
      if (i < n) for (const y of [1.5, 3.4]) { const u = pt(a, .42), w = pt(a0 + (a1 - a0) * (i + 1) / n, .42); wood.log(V(u.x, y, u.z), V(w.x, y, w.z), .11, .11, oak[2], 4); }
    }
    const prof = [[-.3, 3.5], [-2.4, 3.4], [-3, 3], [-5.4, .1]], base = earth.p.length / 3;
    for (let i = 0; i <= 20; i++) for (const [k, y] of prof) { const p = pt(a0 + (a1 - a0) * i / 20, k); earth.vertex(V(p.x + r(-.2, .2), y + r(-.14, .14), p.z + r(-.2, .2)), soil[floor(r(0, 3))]); }
    for (let i = 0; i < 20; i++) for (let j = 0; j < 3; j++) { const u = base + i * 4 + j, w = u + 4; earth.i.push(u, w, w + 1, u, w + 1, u + 1); }
    for (let i = 0; i < 9; i++) { const p = pt(a0 + .08 + (a1 - a0 - .16) * i / 8, -1.2); tubs.push([p.x, 3.4, p.z]); }
  }
  const plain = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  earth.draw(scene, 'Earth behind the bulwark', plain); wood.draw(scene, 'The bulwark and timber of the Leure gate', plain);
  const basket = canvas(256, 128, x => { x.fillStyle = '#2f241a'; x.fillRect(0, 0, 256, 128); for (let j = 0; j < 17; j++) for (let i = 0; i <= 32; i++) { const v = r(110, 200) * ((i + j) % 2 ? 1 : .7); x.fillStyle = `rgb(${v},${v * .82},${v * .58})`; x.beginPath(); x.ellipse(i * 8, j * 7.6 + 4, 6, 3.6, 0, 0, 7); x.fill(); } });
  const G = b.data.standard;
  // Gabions: wicker baskets of earth, in the town's gaps and between the English guns.
  for (const [dx, dz] of [[-6.5, -2], [6.5, -2], [-19.5, -1.5], [19.5, -1.5]]) for (let i = -1; i <= 1; i++) tubs.push([G.x + dx + i * 1.5, 0, G.z + dz + abs(i) * .3]);
  const tub = new T.InstancedMesh(new T.CylinderGeometry(.66, .58, 1.35, 9).translate(0, .67, 0), lambert(0xffffff, { map: basket }), tubs.length);
  tubs.forEach(([x, y, z], i) => { tub.setMatrixAt(i, m.compose(V(x, y, z), q.setFromAxisAngle(up, r(0, 6)), V(1, r(.85, 1.1), 1))); tub.setColorAt(i, tint.setScalar(r(.6, .95))); });
  tub.name = 'Baskets of earth'; tub.frustumCulled = false; scene.add(tub);

  // Tower floors, and slate cones on the towers the guns have not reached.
  const deck = new T.InstancedMesh(new T.CylinderGeometry(1, 1, .3, 16), lambert(0x57493b), TOWERS.length), cones = TOWERS.filter(t => abs(t[0]) > 70);
  TOWERS.forEach(([x, rad, h], i) => deck.setMatrixAt(i, m.compose(V(x, h - 1.9 - (x === -9 ? 2.4 : x === 42 ? 1.6 : 0), gz), q.identity(), V(rad - .5, 1, rad - .5)))); deck.frustumCulled = false; scene.add(deck);
  const slate = new T.InstancedMesh(new T.ConeGeometry(1, 1, 14, 1, true).translate(0, .5, 0), lambert(0x55555e, { map: roofing(r), side: T.DoubleSide }), cones.length);
  slate.material.map.repeat.set(5, 2.5);
  cones.forEach(([x, rad, h], i) => slate.setMatrixAt(i, m.compose(V(x, h + 1.0, gz), q.identity(), V(rad + .5, 6.4, rad + .5)))); slate.frustumCulled = false; scene.add(slate);

  // Streets behind the wall, rising a little so the roofs show over it, and St Martin's without its steeple.
  const rows = 6;
  houses(scene, r, 96, i => { const row = i % rows, x = -122 + floor(i / rows) * 15.6 + r(-2.5, 2.5) + row % 2 * 7, z = gz - 11 - row * 10.5; const nearChurch = abs(x + 34) < 15 && abs(z - gz + 42) < 25; return [nearChurch ? x + (x < -34 ? -17 : 17) : x, row * .5, z, r(.95, 1.25)]; }, { street: true, ruined: .13 });
  church(scene, V(-34, 0, gz - 42), { towers: [{ x: 0, z: 17, w: 8.5, h: 23 }] }, stone);
  const snag = new Batch(); for (const [x, z] of [[-3.9, 3.9], [3.9, 3.9], [3.9, -3.9], [-3.9, -3.9]]) snag.log(V(-34 + x, 23, gz - 25 + z), V(-34 + x * .55, 23 + r(2, 5.5), gz - 25 + z * .55), .22, .16, oak[1], 5);
  snag.draw(scene, 'What is left of the steeple', plain);
  return { strike, gz };
}
