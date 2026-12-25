// Yew • legs fit to walk on. The models were made to stand still: the billman has a dozen corners to a leg, and the
// man-at-arms has his thigh plates hung from his shins. Once they walk it shows. Here, as each model is read, the light
// men are given hose and shoes, thighs are fitted under the knights' skirts, and every part is hung from the right bone.
import * as T from '../three.module.min.js';

const { PI, sin, cos, min, max, abs } = Math;
const ramp = (a, b, t) => { t = min(1, max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
// The joints of the Bill skeleton, left then right, and where they rest.
const NEW = 99;
const HIPS = 1, THIGH = [15, 18], SHIN = [16, 19], FOOT = [17, 20];
const HIP = [.098, .9, .008], KNEE = [[.121, .497, -.057], [.121, .497, .009]], ANKLE = [[.163, .092, -.063], [.163, .092, .063]];
// Down the leg: height, half its width, half its depth, and how far its middle lies behind the bone.
const HOSE = [[.63, .040, .040, .006], [.58, .050, .050, .004], [.555, .053, .055, .002], [.53, .053, .057, -.004], [.485, .050, .056, -.006], [.41, .051, .060, .012], [.33, .050, .058, .014], [.22, .037, .043, .006], [.13, .033, .038, 0], [.09, .036, .044, 0]];
const HOSE_LIGHT = [0, 3, 5, 7, 9];
// Along the shoe from the heel: how far ahead of the ankle, height of the top, half its width.
const SHOE = [[-.068, .055, .020], [-.045, .100, .034], [.02, .108, .040], [.075, .070, .043], [.135, .046, .044], [.18, .034, .030], [.208, .024, .008]];
const SHOE_LIGHT = [0, 2, 4, 6];
const SPLAY = .16;

// What is done to each file. cut: triangles reaching below this are the old legs. skirt: where the cloth begins to follow
// the thighs, where it does so fully, and by how much. uv: a plain spot of the paint for what is new.
const FIT = {
  Billman: { cut: .45, skirt: [.90, .56, .74], uv: [.3008, .8242], fine: 10 }, BillmanFar: { cut: .45, skirt: [.90, .56, .74], uv: [.4196, .0982], fine: 8 },
  BillmanMini: { cut: .45, skirt: [.90, .56, .74], uv: [.4196, .0982], fine: 5, light: true },
  ManAtArms: { skirt: [.94, .74, .72], uv: [.0508, .8945], fine: 10, thighs: true }, ManAtArmsFar: { skirt: [.94, .74, .72], uv: [.3523, .1477], fine: 8, thighs: true },
  ManAtArmsMini: { skirt: [.94, .74, .72], uv: [.3523, .1477], fine: 5, thighs: true, light: true },
};

// The bone path at height y: the hip to the knee to the ankle.
function middle(i, y) {
  const s = i ? 1 : -1, [a, b] = y > KNEE[i][1] ? [KNEE[i], HIP] : [ANKLE[i], KNEE[i]], u = (y - a[1]) / (b[1] - a[1]);
  return [s * (a[0] + (b[0] - a[0]) * u), a[2] + (b[2] - a[2]) * u];
}
// The knee gives over a hand's breadth, so that the hose does not crease to nothing.
const hang = (i, y) => { const t = ramp(.47, .525, y), f = ramp(.16, .11, y); return y > .3 ? [[THIGH[i], t], [SHIN[i], 1 - t]] : [[FOOT[i], f], [SHIN[i], 1 - f]]; };

export function fitLegs(g, file) {
  const how = FIT[file];
  if (!how) return g;
  const P = g.attributes.position, id = g.attributes.jointId, w = g.attributes.influence;
  const put = (v, list) => { const n = 4 * v; let left = 255; list.sort((a, b) => b[1] - a[1]); for (let k = 0; k < 4; k++) { const [j, share] = list[k] || [0, 0]; id.array[n + k] = j; w.array[n + k] = Math.round(share * 255); left -= w.array[n + k]; } w.array[n] += left; };
  const main = v => { let b = 0; for (let k = 1; k < 4; k++) if (w.array[4 * v + k] > w.array[4 * v + b]) b = k; return id.array[4 * v + b]; };
  const was = Array.from({ length: P.count }, (_, v) => main(v));
  for (let v = 0; v < P.count; v++) {
    const j = was[v], x = P.getX(v), y = P.getY(v), i = x < 0 ? 0 : 1;
    if (how.thighs && (SHIN.includes(j) || FOOT.includes(j))) put(v, hang(FOOT[0] === j || SHIN[0] === j ? 0 : 1, y));
    else if ((j === HIPS || THIGH.includes(j)) && y < how.skirt[0]) {
      // Cloth hangs from the belt and is pushed about by both thighs.
      const go = ramp(how.skirt[0], how.skirt[1], y) * how.skirt[2], left = ramp(.17, -.17, x);
      put(v, [[HIPS, 1 - go], [THIGH[0], go * left], [THIGH[1], go * (1 - left)]]);
    }
  }
  // What is added: corners, then triangles.
  const at = [], bone = [], tri = [], base = P.count;
  function loft(rings, close) {
    const n = rings[0].length, from = base + at.length;
    for (const r of rings) for (const c of r) { at.push(c.at); bone.push(c.on); }
    for (let r = 0; r + 1 < rings.length; r++) for (let k = 0; k < n; k++) { const a = from + r * n + k, b = from + r * n + (k + 1) % n; tri.push(a, b, a + n, b, b + n, a + n); }
    if (close) for (const r of [0, rings.length - 1]) for (let k = 1; k + 1 < n; k++) { const a = from + r * n; tri.push(...(r ? [a, a + k, a + k + 1] : [a, a + k + 1, a + k])); }
  }
  for (let i = 0; i < 2; i++) {
    const s = i ? 1 : -1, round = Array.from({ length: how.fine }, (_, k) => k / how.fine * 2 * PI);
    const rows = how.thighs ? [[.93, .070, .080, .004], [.80, .070, .082, .004], [.62, .056, .064, .002]] : how.light ? HOSE_LIGHT.map(k => HOSE[k]) : HOSE;
    loft(rows.map(([y, a, b, back]) => { const [x, z] = middle(i, min(.9, y)); return round.map(t => ({ at: [x + cos(t) * a, y, z + back + sin(t) * b], on: hang(i, y) })); }));
    if (how.thighs) continue;
    const [ax, , az] = ANKLE[i], c = cos(SPLAY), n = sin(SPLAY) * s;
    loft((how.light ? SHOE_LIGHT.map(k => SHOE[k]) : SHOE).map(([ahead, top, half]) => round.map(t => {
      const side = cos(t) * half, y = max(0, (sin(t) * .62 + .38) * top);
      return { at: [s * ax + n * ahead + c * side, y, az - c * ahead + n * side], on: [[FOOT[i], 1]] };
    })), true);
  }
  const total = base + at.length, out = new T.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes)) {
    const array = new a.array.constructor(total * a.itemSize); array.set(a.array);
    out.setAttribute(name, new T.BufferAttribute(array, a.itemSize, a.normalized));
  }
  const O = out.attributes, N = new Float32Array(3 * at.length), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  at.forEach((p, k) => { O.position.setXYZ(base + k, ...p); O.uv.setXY(base + k, ...how.uv); });
  for (let k = 0; k < tri.length; k += 3) {
    const [a, b, c] = [tri[k], tri[k + 1], tri[k + 2]].map(v => at[v - base]);
    A.fromArray(a); B.fromArray(b).sub(A); C.fromArray(c).sub(A); B.cross(C);
    for (const v of [tri[k], tri[k + 1], tri[k + 2]]) { N[3 * (v - base)] += B.x; N[3 * (v - base) + 1] += B.y; N[3 * (v - base) + 2] += B.z; }
  }
  at.forEach((_, k) => { A.fromArray(N, 3 * k).normalize(); O.normal.setXYZ(base + k, A.x, A.y, A.z); });
  // The spare fourth joint marks the new hose, which render/folk.js dyes to its top.
  at.forEach((_, k) => { const n = 4 * (base + k), list = bone[k].filter(b => b[1] > 0); let left = 255; list.forEach(([j, share], q) => { O.jointId.array[n + q] = j; O.influence.array[n + q] = Math.round(share * 255); left -= O.influence.array[n + q]; }); O.influence.array[n] += left; if (!how.thighs) O.jointId.array[n + 3] = NEW; });
  // The old triangles, less the old legs; the new ones are painted with the first material.
  const from = g.index.array, parts = g.groups.length ? g.groups : [{ start: 0, count: from.length, materialIndex: 0 }], all = [];
  parts.forEach((p, k) => {
    const start = all.length;
    for (let j = p.start; j < p.start + p.count; j += 3) {
      const c = [from[j], from[j + 1], from[j + 2]];
      if (how.cut && c.some(v => P.getY(v) < how.cut && was[v] !== 8)) continue;
      all.push(...c);
    }
    if (!k) all.push(...tri);
    if (g.groups.length) out.addGroup(start, all.length - start, p.materialIndex);
  });
  out.setIndex(all); out.boundingSphere = g.boundingSphere;
  return out;
}
