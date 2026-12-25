// Yew • what men carry and wear on top of the shared bodies: weapons, pavises and coat colours.
// Every weapon is built round the shaft joint of the common skeleton (joint 8), so it follows the hands.
import * as T from '../three.module.min.js';

const { sin, cos, PI, floor, max, min } = Math;
const frac = x => x - floor(x);
const pick = (i, s) => frac(sin((i + 1) * 12.9898 + s * 78.233) * 43758.5453);
const GRIP = [-.285, 1.044, -.344];   // where that joint sits in the resting pose
const OAK = [.13, .085, .05], ASH = [.24, .165, .095], STEEL = [.27, .29, .32], DARK = [.05, .04, .035], HEMP = [.38, .33, .24], HIDE = [.12, .065, .035], PITCH = [.10, .07, .05];

class Shape {
  constructor() { this.p = []; this.c = []; this.i = []; }
  // A tapering bar along the shaft from y0 to y1.
  rod(y0, y1, r0, r1, col, n = 5, x = 0, z = 0) {
    const k = this.p.length / 3;
    for (let j = 0; j < n; j++) { const a = j / n * 2 * PI; for (const [y, r] of [[y0, r0], [y1, r1]]) { this.p.push(x + cos(a) * r, y, z + sin(a) * r); this.c.push(...col); } }
    for (let j = 0; j < n; j++) { const a = k + 2 * j, b = k + 2 * ((j + 1) % n); this.i.push(a, a + 1, b + 1, a, b + 1, b); }
    return this;
  }
  // A flat plate seen from both sides: corners as [x, y, z], fanned from the first.
  plate(col, ...v) {
    const k = this.p.length / 3;
    for (const q of v) { this.p.push(...q); this.c.push(...col); }
    for (let j = 1; j + 1 < v.length; j++) this.i.push(k, k + j, k + j + 1);
    return this;
  }
  // A thick wedge: a plate given some depth, for blades and hammer heads.
  slab(col, t, ...v) {
    const n = v.length;
    this.plate(col, ...v.map(([x, y]) => [x, y, t])); this.plate(col, ...v.map(([x, y]) => [x, y, -t]).reverse());
    for (let j = 0; j < n; j++) { const a = v[j], b = v[(j + 1) % n]; this.plate(col, [a[0], a[1], t], [a[0], a[1], -t], [b[0], b[1], -t], [b[0], b[1], t]); }
    return this;
  }
  bar(col, a, b, r) {   // a thin square bar between two points
    const d = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(), u = new T.Vector3(0, 0, 1).cross(d).normalize().multiplyScalar(r), w = new T.Vector3(0, 0, r), k = this.p.length / 3;
    for (const q of [a, b]) for (const [s, t] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { this.p.push(q[0] + u.x * s + w.x * t, q[1] + u.y * s + w.y * t, q[2] + u.z * s + w.z * t); this.c.push(...col); }
    for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; this.i.push(k + j, k + m, k + 4 + m, k + j, k + 4 + m, k + 4 + j); }
    return this;
  }
  build() {
    let g = new T.BufferGeometry();
    const n = this.p.length / 3;
    const { joint = 8, at = GRIP } = this;
    for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) this.p[3 * i + a] += at[a];
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i);
    g = g.toNonIndexed(); g.computeVertexNormals();
    const m = g.attributes.position.count, id = new Uint8Array(4 * m), w = new Uint8Array(4 * m);
    for (let i = 0; i < m; i++) { id[4 * i] = joint; w[4 * i] = 255; }
    g.setAttribute('jointId', new T.BufferAttribute(id, 4)); g.setAttribute('influence', new T.BufferAttribute(w, 4, true));
    return g;
  }
}

// The French men-at-arms cut their lances short to fight on foot; others carried axes and swords.
const MAKE = {
  lance: s => s.rod(-.95, 1.05, .019, .016, ASH).rod(-1.03, -.95, .006, .021, STEEL, 4).rod(1.0, 1.13, .023, .017, STEEL).slab(STEEL, .008, [-.004, 1.38], [-.032, 1.17], [0, 1.1], [.032, 1.17]),
  axe: s => s.rod(-.95, .72, .018, .017, OAK).rod(.5, .74, .024, .024, STEEL).slab(STEEL, .011, [-.02, .62], [-.02, .72], [-.15, .79], [-.18, .67], [-.15, .55]).slab(STEEL, .026, [.02, .64], [.11, .635], [.11, .705], [.02, .70]).rod(.74, 1.0, .017, .001, STEEL, 4),
  sword: s => s.rod(-.10, .12, .015, .014, DARK).rod(-.14, -.10, .024, .024, STEEL).slab(STEEL, .012, [-.11, .12], [.11, .12], [.11, .145], [-.11, .145]).slab(STEEL, .006, [-.027, .14], [.027, .14], [.019, .8], [0, .96], [-.019, .8]),
  falchion: s => s.rod(-.10, .1, .015, .014, DARK).slab(STEEL, .011, [-.08, .10], [.08, .10], [.08, .12], [-.08, .12]).slab(STEEL, .006, [-.018, .12], [.02, .12], [.045, .56], [.012, .74], [-.018, .62]),
  spear: s => s.rod(-.95, .95, .017, .014, ASH).rod(.9, 1.0, .02, .014, STEEL).slab(STEEL, .007, [0, 1.25], [-.026, 1.07], [0, .98], [.026, 1.07]),
  bow: s => { for (let j = 0; j < 8; j++) { const y = -.88 + j * .22, f = q => .16 * (1 - (q / .88) ** 2); s.bar(ASH, [-f(y), y, 0], [-f(y + .22), y + .22, 0], .013); } return s.bar(HEMP, [0, -.86, 0], [0, .86, 0], .003); },
  crossbow: s => s.slab(OAK, .024, [-.026, -.3], [.026, -.3], [.02, .4], [-.02, .4]).bar(DARK, [0, .36, 0], [-.21, .33, 0], .016).bar(DARK, [0, .36, 0], [.21, .33, 0], .016).bar(DARK, [-.21, .33, 0], [-.35, .25, 0], .011).bar(DARK, [.21, .33, 0], [.35, .25, 0], .011)
    .bar(HEMP, [-.35, .25, 0], [0, .08, .02], .004).bar(HEMP, [.35, .25, 0], [0, .08, .02], .004).bar(STEEL, [-.055, .4, 0], [-.055, .54, 0], .006).bar(STEEL, [.055, .4, 0], [.055, .54, 0], .006).bar(STEEL, [-.055, .54, 0], [.055, .54, 0], .006),
  // A crossbowman's quiver of short bolts, hung from the belt at his right hip (joint 1), and the hook he spans the bow with.
  quiver: s => { s.joint = 1; s.at = [.25, .72, .03]; s.rod(-.2, .13, .055, .075, HIDE, 7).rod(.11, .14, .08, .08, DARK, 7); for (let j = 0; j < 7; j++) s.rod(.1, .24 + .02 * (j % 3), .008, .012, j % 2 ? [.5, .46, .38] : ASH, 3, .04 * cos(j * 2.4), .04 * sin(j * 2.4)); return s.bar(STEEL, [-.14, .16, -.2], [-.14, .02, -.21], .008).bar(STEEL, [-.14, .02, -.21], [-.11, .05, -.23], .008); },
  // An archer's sword, in his right hand (joint 33 of his own skeleton) with the point ahead of him.
  sidearm: s => { s.joint = 33; s.at = [.303, .874, -.084]; return s.bar(DARK, [0, -.02, .07], [0, 0, -.05], .014).bar(STEEL, [0, -.08, -.06], [0, .09, -.03], .010).bar(STEEL, [0, 0, -.05], [0, .10, -.66], .012).bar(STEEL, [0, .10, -.66], [0, .115, -.74], .006); },
  torch: s => s.rod(-.35, .5, .016, .02, OAK).rod(.42, .68, .034, .05, PITCH, 6),
  banner: s => s.rod(-.95, 2.35, .022, .016, ASH).rod(2.35, 2.52, .02, .001, STEEL, 4),
};
export const weapon = kind => MAKE[kind](new Shape()).build();

// The cloth of a carried banner, hung from the same joint. It is painted with ChatGPT's arms of France.
export function bannerCloth() {
  const s = new Shape(), n = 6, uv = [];
  for (let j = 0; j < n; j++) for (let q = 0; q < 1; q++) {
    const x0 = j / n, x1 = (j + 1) / n, z = u => .07 * sin(u * 7) * u, w = .92, y0 = 1.35, y1 = 2.28;
    s.plate([1, 1, 1], [.02 + x0 * w, y0, z(x0)], [.02 + x1 * w, y0, z(x1)], [.02 + x1 * w, y1, z(x1)], [.02 + x0 * w, y1, z(x0)]);
    uv.push(x0, 0, x1, 0, x1, 1, x0, 0, x1, 1, x0, 1);
  }
  const g = s.build(); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  return g;
}

export function kitFor(a) {
  const r = pick(a.id, 3);
  switch (a.type) {
    case 'banner': return 'banner';
    case 'footMaa': return r < .5 ? 'lance' : r < .84 ? 'axe' : 'sword';
    case 'thrown': return 'sword';
    case 'crossbow': case 'genoese': return 'crossbow';
    case 'archer': return 'bow';
    case 'torch': return 'torch';
    case 'pavisier': return 'falchion';
    default: return r < .55 ? 'spear' : 'falchion';
  }
}

// ---------------------------------------------------------------- coats
// Illustrative households, not portraits of named lords. The charges are drawn once into a small
// atlas and laid over the coat by the shader, so they stay sharp on the lightest model.
export const CHARGE = { plain: 0, cross: 1, bend: 2, chevron: 3, lilies: 4, fess: 5, pale: 6, saltire: 7 };
// `old`: before about 1376 the lilies of France were strewn all over the blue, not set in a three.
export function chargeAtlas(old = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#000'; x.fillRect(0, 0, 512, 256); x.fillStyle = x.strokeStyle = '#fff';
  const cell = (k, draw) => { x.save(); x.beginPath(); x.rect(k % 4 * 128 + 2, floor(k / 4) * 128 + 2, 124, 124); x.clip(); x.translate(k % 4 * 128, floor(k / 4) * 128); draw(); x.restore(); };
  const line = (w, ...p) => { x.lineWidth = w; x.beginPath(); x.moveTo(...p[0]); for (const q of p.slice(1)) x.lineTo(...q); x.stroke(); };
  const lily = (cx, cy, k) => {
    x.save(); x.translate(cx, cy); x.scale(k, k);
    x.beginPath(); x.moveTo(0, -20); x.quadraticCurveTo(9, -6, 3.5, 6); x.lineTo(-3.5, 6); x.quadraticCurveTo(-9, -6, 0, -20); x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 3.5, 6); x.bezierCurveTo(s * 5, -9, s * 19, -13, s * 18, 1); x.bezierCurveTo(s * 13, -5, s * 9, 0, s * 8, 6); x.fill(); }
    x.fillRect(-11, 6, 22, 4); x.beginPath(); x.moveTo(-4, 10); x.lineTo(4, 10); x.lineTo(0, 20); x.fill(); x.restore();
  };
  cell(1, () => { x.fillRect(54, 0, 20, 128); x.fillRect(0, 36, 128, 20); });
  cell(2, () => line(26, [-10, -6], [138, 128]));
  cell(3, () => line(22, [4, 104], [64, 44], [124, 104]));
  cell(4, () => { if (old) for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) lily(c * 32 + (r % 2 ? 16 : 0), r * 30 + 4, .5); else { lily(36, 34, 1.15); lily(92, 34, 1.15); lily(64, 86, 1.15); } });
  cell(5, () => { x.fillRect(0, 26, 128, 18); x.fillRect(0, 66, 128, 18); });
  cell(6, () => x.fillRect(64, 0, 64, 128));
  cell(7, () => { line(18, [6, 6], [122, 122]); line(18, [122, 6], [6, 122]); });
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}
const C = h => new T.Color(h);
const HOUSES = [
  { field: C(0x2b447f), charge: C(0xc9a040), device: CHARGE.lilies }, { field: C(0x8b2a24), charge: C(0xd9cfb8), device: CHARGE.bend },
  { field: C(0x35333a), charge: C(0xc79a3c), device: CHARGE.chevron }, { field: C(0xc9bfa6), charge: C(0x8b2a24), device: CHARGE.fess },
  { field: C(0x3f5a3c), charge: C(0xcfc3a4), device: CHARGE.saltire }, { field: C(0xb98a34), charge: C(0x2d3c66), device: CHARGE.pale },
  { field: C(0x34588a), charge: C(0xd8d2c4), device: CHARGE.cross }, { field: C(0x6d2f3d), charge: C(0xc9a040), device: CHARGE.fess },
];
const UNDYED = [0xb9ab90, 0x9c8e78, 0xcabfa8, 0x8a7f72].map(h => ({ field: C(h), charge: C(0xe6dfd0), device: CHARGE.cross }));
export const ENGLISH = { field: C(0xc6bca6), charge: C(0xa02a22), device: CHARGE.cross };
export const FRENCH_LORD = HOUSES[0];
// The same eight households on horse cloths, laid out as the horse rig expects: four across, two down.
// `arms` paints other lords' arms in their place (render/arms1346.js).
export function trapperSheet(arms = null) {
  const c = document.createElement('canvas'); c.width = c.height = 1024;
  const x = c.getContext('2d'), atlas = chargeAtlas().image, one = document.createElement('canvas'); one.width = one.height = 128;
  const o = one.getContext('2d', { willReadFrequently: true });
  HOUSES.forEach((h, i) => {
    const X = i % 4 * 256, Y = floor(i / 4) * 512;
    if (arms) { x.save(); x.translate(X, Y); x.beginPath(); x.rect(0, 0, 256, 512); x.clip(); arms(x, i, 256, 512); x.restore(); }
    else {
      x.fillStyle = '#' + h.field.getHexString(); x.fillRect(X, Y, 256, 512);
      // The charge from the atlas, white on black, becomes a stencil in the household's second colour.
      o.globalCompositeOperation = 'source-over'; o.clearRect(0, 0, 128, 128); o.drawImage(atlas, h.device % 4 * 128, floor(h.device / 4) * 128, 128, 128, 0, 0, 128, 128);
      const d = o.getImageData(0, 0, 128, 128), rgb = [h.charge.r, h.charge.g, h.charge.b].map(v => 255 * (v <= .0031 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
      for (let k = 0; k < d.data.length; k += 4) { d.data[k + 3] = d.data[k]; for (let q = 0; q < 3; q++) d.data[k + q] = rgb[q]; }
      o.putImageData(d, 0, 0);
      if (h.device === CHARGE.lilies || h.device === CHARGE.cross) for (const y of [0, 256]) x.drawImage(one, X, Y + y, 256, 256); else x.drawImage(one, X, Y, 256, 512);
    }
    for (let k = 0; k < 90; k++) { const w = pick(k + i * 90, 1) * 256, g = x.createLinearGradient(X + w - 9, 0, X + w + 9, 0), v = pick(k, 2) < .55 ? '0,0,0' : '255,240,215'; g.addColorStop(0, `rgba(${v},0)`); g.addColorStop(.5, `rgba(${v},${.03 + .07 * pick(k, 3)})`); g.addColorStop(1, `rgba(${v},0)`); x.fillStyle = g; x.fillRect(max(X, X + w - 9), Y, min(18, 256 - w), 512); }
    const mud = x.createLinearGradient(0, Y + 330, 0, Y + 512); mud.addColorStop(0, 'rgba(62,42,28,0)'); mud.addColorStop(1, 'rgba(62,42,28,.8)'); x.fillStyle = mud; x.fillRect(X, Y + 330, 256, 182);
    for (let k = 0; k < 70; k++) { x.fillStyle = `rgba(52,35,24,${.2 + .5 * pick(k + i, 4)})`; const r = 1 + 4 * pick(k, 7); x.beginPath(); x.arc(min(X + 252, max(X + 4, X + pick(k + i * 7, 5) * 256)), Y + 512 - pick(k, 6) ** 2 * 260 - 6, min(r, 3.5), 0, 7); x.fill(); }
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 2;
  return t;
}
// Men of one household stand together; about a third wear plain cloth with the white cross of France.
export function coatFor(a) {
  if (a.type === 'banner') return FRENCH_LORD;
  if (pick(a.id, 9) < .3) return UNDYED[floor(pick(a.id, 5) * UNDYED.length)];
  return HOUSES[floor(pick(floor(a.id / 7), 2) * HOUSES.length)];
}
// Russet, madder, woad and undyed wool for the lighter men.
const WOOL = [0xd6a58a, 0xb7c0dc, 0xd9cdb0, 0xb9bda0, 0xe0b48c, 0xc4c0bc].map(h => C(h).multiplyScalar(1.5));
export const woolFor = a => WOOL[floor(pick(a.id, 6) * WOOL.length)];

// ---------------------------------------------------------------- the great shield
export function paviseMesh(max) {
  const g = new T.BufferGeometry(), p = [], uv = [], ix = [];
  const prof = [[-.38, -.05], [-.14, .02], [-.09, .09], [.09, .09], [.14, .02], [.38, -.05]];   // a raised keel down the middle
  for (const y of [.06, 1.36]) for (const [x, z] of prof) { p.push(x, y, z); uv.push((x + .38) / .76, (y - .06) / 1.3); }
  for (let i = 0; i < 5; i++) ix.push(i, i + 1, i + 7, i, i + 7, i + 6);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  const c = document.createElement('canvas'); c.width = 64; c.height = 112;
  const x = c.getContext('2d');
  x.fillStyle = '#7d2a22'; x.fillRect(0, 0, 64, 112); x.fillStyle = '#d6cbb0'; x.fillRect(26, 0, 12, 112); x.fillRect(0, 34, 64, 12);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${pick(i, 1) < .5 ? '30,20,14' : '230,215,190'},${.04 + .1 * pick(i, 2)})`; x.fillRect(pick(i, 3) * 64, pick(i, 4) * 112, 1 + pick(i, 5) * 3, 2 + pick(i, 6) * 12); }
  const mud = x.createLinearGradient(0, 70, 0, 112); mud.addColorStop(0, 'rgba(60,42,28,0)'); mud.addColorStop(1, 'rgba(60,42,28,.85)'); x.fillStyle = mud; x.fillRect(0, 70, 64, 42);
  x.strokeStyle = '#2d211a'; x.lineWidth = 4; x.strokeRect(0, 0, 64, 112);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.InstancedMesh(g, new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }), max);
  m.count = 0; m.frustumCulled = false; m.name = 'Pavises';
  return m;
}
