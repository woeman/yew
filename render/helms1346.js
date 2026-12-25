// Yew • heads of 1346, worn only at Crécy. The snouted visor of the 1415 model came in about 1380. In the 1340s a
// knight wore a pointed, open-faced bascinet with a curtain of mail hung from its edge, sometimes with a great helm
// over the top for the charge; plainer men wore a broad-brimmed kettle hat over a mail hood.
// The faces and the kettle hat come from the archer's model, which every battle has already loaded. The rest is drawn here.
import * as T from '../three.module.min.js';
import { modelOf, skin } from '../line.js?v=6';

export { Head, on, angle, smooth, face, cup, aventail, kettle, helmMaterial, OPEN, BROW };
const { sin, cos, abs, PI, min, max } = Math;
const HEAD = 14, CHEST = 3;                      // joints of the men on foot, who look towards -z
const RIDER = { [HEAD]: 16, [CHEST]: 14 }, UP = 2.278 - 1.566, BIG = 1.04;      // the same head on the horse's rig, which looks towards +z
const STEEL = [.30, .315, .34], DULL = [.21, .215, .225], MAIL = [.075, .075, .082], BRASS = [.50, .31, .10], LEATHER = [.075, .04, .022], DARK = [.004, .004, .005], SKIN = [1, 1, 1];
// How each surface takes the light: painted by the archer's picture, roughness, metal, rings of mail.
const PLATE = [0, .36, .62, 0], RINGS = [0, .62, .42, 1], CLOTH = [0, .85, .02, 0], PAINT = [1, .74, 0, 0];
const smooth = (a, b, x) => { const u = max(0, min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const OPEN = .9, BROW = 1.700;                   // half the width of the face opening, in radians, and its top edge

class Head {
  constructor(fine) { this.fine = fine; this.p = []; this.n = []; this.uv = []; this.c = []; this.f = []; this.s = []; this.i = []; }
  vertex(p, n, uv, c, f, s) { this.p.push(...p); this.n.push(...n); this.uv.push(...uv); this.c.push(...c); this.f.push(...f.map(v => v * 255)); this.s.push(s); return this.p.length / 3 - 1; }
  // Angles round the head, 0 at the nose, with a column on each edge of the face opening.
  round() {
    const front = this.fine ? 8 : 2, rest = this.fine ? 16 : 5, a = [];
    for (let i = 0; i <= front; i++) a.push(-OPEN + 2 * OPEN * i / front);
    for (let i = 1; i <= rest; i++) a.push(OPEN + (2 * PI - 2 * OPEN) * i / rest);
    return a;
  }
  // A sheet over the columns `a` and rows 0..rows. at(angle, row) gives the point; keep says which cells are there;
  // sag is how much each row follows the chest and not the head.
  sheet(a, rows, at, colour, finish, { keep = () => true, sag = () => 0 } = {}) {
    const w = a.length, P = [], N = [], cells = [], whole = abs(a[w - 1] - a[0] - 2 * PI) < 1e-6;
    for (let j = 0; j <= rows; j++) for (const t of a) { P.push(at(t, j)); N.push([0, 0, 0]); }
    for (let j = 0; j < rows; j++) for (let i = 0; i + 1 < w; i++) {
      if (!keep((a[i] + a[i + 1]) / 2, j)) continue;
      const k = j * w + i; cells.push([k, k + 1, k + w + 1], [k, k + w + 1, k + w]);
    }
    for (const t of cells) {
      const [A, B, C] = t.map(k => P[k]), u = [0, 1, 2].map(k => B[k] - A[k]), v = [0, 1, 2].map(k => C[k] - A[k]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const k of t) for (let q = 0; q < 3; q++) N[k][q] += n[q];
    }
    if (whole) for (let j = 0; j <= rows; j++) { const p = N[j * w], q = N[j * w + w - 1], m = p.map((v, k) => v + q[k]); N[j * w] = m; N[j * w + w - 1] = m; }
    const from = this.p.length / 3;
    P.forEach((p, k) => { const l = Math.hypot(...N[k]) || 1; this.vertex(p, N[k].map(v => v / l), [0, 0], colour, finish, sag(k / w | 0)); });
    for (const t of cells) this.i.push(...t.map(k => k + from));
    return this;
  }
  // Triangles taken from the archer's own head.
  take(g, want, colour, finish) {
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, J = g.attributes.jointId, ix = g.index.array, seen = new Map();
    const groups = g.groups.length ? g.groups : [{ start: 0, count: ix.length, materialIndex: 0 }];
    for (const part of groups) for (let k = part.start; k < part.start + part.count; k += 3) {
      const t = [ix[k], ix[k + 1], ix[k + 2]];
      if (!t.every(v => J.getX(v) >= 34 && J.getX(v) <= 35 && want(P.getX(v), P.getY(v), P.getZ(v), U.getX(v), U.getY(v)))) continue;
      for (const v of t) {
        if (!seen.has(v)) seen.set(v, this.vertex([P.getX(v), P.getY(v), P.getZ(v)], [N.getX(v), N.getY(v), N.getZ(v)], [U.getX(v), U.getY(v)], colour, finish, 0));
        this.i.push(seen.get(v));
      }
    }
    return this;
  }
  // joints: which are the head and the chest, where the model is not the billman's.
  build(rider, joints = null) {
    const n = this.s.length, g = new T.BufferGeometry(), id = new Uint8Array(4 * n), w = new Uint8Array(4 * n), to = j => (rider ? RIDER[j] : joints ? joints[j] : j);
    let { p, n: normal } = this;
    if (rider) {      // turned about to face the other way, and lifted into the saddle
      p = p.map((v, k) => (k % 3 === 1 ? (v - 1.566) * BIG + 1.566 + UP : -v * BIG)); normal = normal.map((v, k) => (k % 3 === 1 ? v : -v));
    }
    this.s.forEach((s, i) => { id[4 * i] = to(HEAD); id[4 * i + 1] = to(CHEST); w[4 * i + 1] = 255 * s; w[4 * i] = 255 - w[4 * i + 1]; });
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('finish', new T.BufferAttribute(new Uint8Array(this.f), 4, true));
    g.setAttribute('jointId', new T.BufferAttribute(id, 4)); g.setAttribute('influence', new T.BufferAttribute(w, 4, true));
    g.setIndex(this.i); g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.2, 0), 2.3);
    return g;
  }
}
const angle = t => abs(t > PI ? t - 2 * PI : t);
const on = (t, y, x, z, back = 0) => [sin(t) * x, y, back - cos(t) * z];

// The face, inside whatever is worn. The archer's hat is the only part of him painted from the right of his picture.
const HAT = u => u > .44;
const face = (h, g) => h.take(g, (x, y, z, u, v) => !HAT(u) && v > .13 && z < .03 && y > 1.53 && y < 1.76 && abs(x) < .082, SKIN, PAINT);
const cup = (h, mail) => {      // the bascinet, or the same shape as a mail hood
  const a = h.round(), crown = h.fine ? 8 : 4, low = h.fine ? 3 : 1, top = mail ? 1.745 : 1.852, k = mail ? .97 : 1;
  h.sheet(a, crown + low, (t, j) => {
    if (j >= crown) { const u = (j - crown) / low; return on(t, BROW - .112 * u, (.096 - .004 * u) * k, (.115 - .006 * u) * k); }
    const u = j / crown, r = sin(u * PI / 2) ** .92 * (.80 + .20 * u), y = top - (top - BROW) * u ** 1.25;
    return on(t, y, .096 * r * k, .115 * r * k, .022 * (1 - u));      // the point stands a little behind the middle
  }, mail ? MAIL : STEEL, mail ? RINGS : PLATE, { keep: (t, j) => j < crown || angle(t) > OPEN });
  if (mail || !h.fine) return h;
  // The leather that holds the mail runs round the edge, under a row of brass staples.
  const edge = a.filter(t => angle(t) >= OPEN - 1e-6 && t > 0);
  h.sheet(edge, 1, (t, j) => on(t, 1.588 + .013 * (1 - j), .0945, .1115), LEATHER, CLOTH);
  for (const s of [-1, 1]) h.sheet([0, .075], 1, (t, j) => on(s * (OPEN + t), j ? 1.588 : BROW, .0975, .1165), LEATHER, CLOTH);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) h.sheet([0, .035], 1, (t, j) => on(s * (OPEN + .02 + t), 1.69 - i * .019 - .006 * j, .099, .118), BRASS, PLATE);
  for (let i = 0; i < 16; i++) h.sheet([0, .06], 1, (t, j) => on(OPEN + .1 + i * .268 + t, 1.597 - .006 * j, .0965, .1135), BRASS, PLATE);
  return h.sheet(a.filter(t => angle(t) <= OPEN + 1e-6), 1, (t, j) => on(t, BROW + .010 * (1 - j), .0975, .1165), DULL, PLATE);
};
// The curtain of mail, from the chin and the edge of the helmet down over the shoulders.
const aventail = (h, colour = MAIL, finish = RINGS) => {
  const rows = h.fine ? 6 : 2;
  return h.sheet(h.round(), rows, (t, j) => {
    const u = j / rows, s = abs(sin(t)), b = angle(t), top = 1.556 + .048 * smooth(OPEN * .72, OPEN * 1.1, b), hem = 1.432 + .052 * s * s + (h.fine ? .004 * sin(t * 9) : 0), out = u ** 2.1;
    return on(t, top + (hem - top) * u, .090 + .108 * out, (b < 1.2 ? .112 : .106) + .040 * out);
  }, colour, finish, { sag: j => smooth(.15, 1, j / rows) });
};
const kettle = (h, g) => h.take(g, (x, y, z, u) => HAT(u), DULL, PLATE);
const helm = h => {
  // Height, breadth, and how much of the keel down the front is left there.
  const cut = h.fine ? [[1.535, 1.10, 1], [1.60, 1.15, 1], [1.69, 1.15, 1], [1.71, 1.13, 1], [1.76, 1.04, .8], [1.805, .84, .5], [1.835, .50, .2], [1.848, .02, 0]] : [[1.535, 1.10, 1], [1.70, 1.15, 1], [1.80, .87, .5], [1.848, .02, 0]];
  const skin = (t, y, out = 1) => {
    let j = 0; while (j < cut.length - 2 && y > cut[j + 1][0]) j++;
    const [p, q] = [cut[j], cut[j + 1]], u = (y - p[0]) / (q[0] - p[0]), k = (p[1] + (q[1] - p[1]) * u) * out, keel = (p[2] + (q[2] - p[2]) * u) * .020 * max(0, 1 - angle(t) / .75);
    return on(t, y, .100 * k, .122 * k + keel);
  };
  const last = cut.length - 1;
  h.sheet(h.round(), last, (t, j) => skin(t, cut[last - j][0]), DULL, PLATE);
  const strip = (a, hi, lo, colour, finish, out) => h.sheet(a, 1, (t, j) => skin(t, j ? lo : hi, out), colour, finish);
  const arc = (from, to, n) => Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n);
  for (const s of [-1, 1]) strip(arc(s > 0 ? .07 : -.86, s > 0 ? .86 : -.07, h.fine ? 5 : 1), 1.697, h.fine ? 1.684 : 1.678, DARK, CLOTH, 1.012);      // the sights
  if (!h.fine) return h;
  strip(arc(-.9, .9, 10), 1.706, 1.699, BRASS, PLATE, 1.014); strip(arc(-.9, .9, 10), 1.682, 1.675, BRASS, PLATE, 1.014);
  h.sheet([-.05, 0, .05], 6, (t, j) => skin(t, 1.80 - .04 * j, 1.016), BRASS, PLATE);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) strip([.20 + c * .13, .20 + c * .13 + .045], 1.655 - r * .022, 1.648 - r * .022, DARK, CLOTH, 1.012);      // breaths
  return h;
};
const crown = h => h.sheet(h.round(), 1, (t, j) => on(t, j ? 1.704 : 1.728 + .012 * cos(t * 8), .099, .119), [.85, .55, .17], [0, .3, .45, 0]);

const KINDS = {
  bascinet: (h, g) => aventail(cup(face(h, g))),
  king: (h, g) => crown(aventail(cup(face(h, g)))),
  kettle: (h, g) => kettle(aventail(cup(face(h, g), true)), g),
  helm: h => helm(aventail(h)),
};
// Every kind in three weights: near, far and small.
export async function loadHelms() {
  const { near, far, map } = await modelOf('Longbow', true), sets = {};
  const make = (kind, rider) => {
    const at = (fine, g) => KINDS[kind](new Head(fine), g).build(rider);
    return { helm: kind, material: texture => helmMaterial(map, texture), near: at(true, near), geometry: at(true, far), small: at(false, far) };
  };
  for (const kind of Object.keys(KINDS)) sets[kind] = { foot: make(kind, false), rider: make(kind, true) };
  const pick = (kinds, who, close) => Object.fromEntries(kinds.map(k => { const s = sets[k][who]; return ['helm ' + k, close ? { ...s, geometry: s.near, small: null } : s]; }));
  return { foot: close => pick(['bascinet', 'kettle', 'helm'], 'foot', close), rider: () => pick(Object.keys(KINDS), 'rider', false) };
}
// folk: each man has a skin, a build of face, a beard and a dyed cap of his own (render/folk.js).
// Paint above .9 is the archer's picture, .4 is hair and .2 is dyed cloth.
function helmMaterial(map, texture, folk = null) {
  const m = skin(new T.MeshStandardMaterial({ map, vertexColors: true, side: T.DoubleSide }), texture), before = m.onBeforeCompile;
  m.customProgramCacheKey = () => 'yew-helm-v2' + !!folk;
  m.onBeforeCompile = s => {
    before(s);
    s.vertexShader = 'attribute vec4 finish; varying vec4 vFinish; varying vec3 vRest;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFinish=finish; vRest=position;');
    s.fragmentShader = 'varying vec4 vFinish; varying vec3 vRest;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `diffuseColor.rgb*=mix(vec3(1.),texture2D(map,vMapUv).rgb,step(.9,vFinish.x));
        ${folk ? folk.fragment : ''}
        // Rows of rings, each row shifted by half a ring.
        vec2 link=vec2(atan(vRest.x,vRest.z)*17.,vRest.y*150.); link.x+=.5*mod(floor(link.y),2.);
        float blur=smoothstep(.3,.9,max(fwidth(vRest.y)*150.,fwidth(vRest.x)*150.)), ring=length(fract(link)-.5);
        float rings=(smoothstep(.12,.26,ring)*(1.-smoothstep(.40,.52,ring))*1.9-.75)*(1.-blur);
        diffuseColor.rgb*=1.+.85*rings*vFinish.w;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vFinish.y;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vFinish.z;');
    if (folk) folk.head(s);
  };
  return m;
}
// Who wears what. Great helms are kept for riders, and few of them: by the middle of the century they were going out.
export function helmOf(a) {
  const n = a.id * 13 % 10;
  if (a.mounted && a.type !== 'varlet') return a.leader?.name === 'John of Bohemia' ? 'king' : n < 3 ? 'helm' : 'bascinet';
  if (a.type === 'thrown') return n < 3 ? 'helm' : 'bascinet';      // he came off a horse
  if (['footMaa', 'banner'].includes(a.type)) return n < 2 ? 'kettle' : 'bascinet';
  return n < 7 ? 'kettle' : 'bascinet';
}
