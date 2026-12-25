// Yew • the arms and armour of 1346. Until about 1376 the French royal shield was strewn with many small
// lilies, not three, and Edward III quartered that older coat with the lions of England from 1340.
// The lords here are real ones who fell at Crécy or fought there. docs/crecy-history.md gives each blazon.
import * as T from '../three.module.min.js';
import { chargeAtlas, CHARGE } from './arms.js';

const { sin, cos, PI, floor, max, hypot } = Math;
const S = 256;
function strewn(x, img, ox, oy, size, n, high = size) {
  // A patch of the painted blue cloth, then small lilies in staggered rows, cut off at the edges.
  const w = img.width, step = size / n;
  x.save(); x.beginPath(); x.rect(ox, oy, size, high); x.clip();
  x.drawImage(img, 0, w * .8, w, w * .19, ox, oy, size, high);
  x.globalCompositeOperation = 'lighten';
  for (let r = -1; r <= n * 1.2; r++) for (let c = -1; c <= n; c++) {
    x.drawImage(img, w * .345, w * .43, w * .31, w * .39, ox + (c + (r % 2 ? .5 : 0)) * step, oy + (r * .86 - .1) * step, step * .74, step * .93);
  }
  x.restore();
}
export function ancientArms(france, royal) {
  if (!france || !royal) return { france, royal };
  const make = paint => { const c = document.createElement('canvas'); c.width = c.height = S; paint(c.getContext('2d')); return new T.CanvasTexture(c); };
  return {
    france: make(x => strewn(x, france.image, 0, 0, S, 4)),
    royal: make(x => { x.drawImage(royal.image, 0, 0, S, S); strewn(x, france.image, 0, 0, S * .5, 3, S * .44); strewn(x, france.image, S * .5, S * .44, S * .5, 3, S * .56); }),
  };
}

// ---------------------------------------------------------------- the lords
const RED = '#8f2a22', BLUE = '#2b447f', GOLD = '#c9a040', WHITE = '#d9d2c0', BLACK = '#211d1c';
// A lion rampant facing the pole, in a box 100 by 120. Drawn as separate strokes so it still reads when small.
function lion(x, X, Y, w, h, fill, crown, forked) {
  x.save(); x.translate(X, Y); x.scale(w / 100, h / 120);
  x.strokeStyle = x.fillStyle = fill; x.lineCap = x.lineJoin = 'round';
  const limb = (t, ...p) => { x.lineWidth = t; x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.stroke(); };
  const claws = (px, py, a) => { for (const d of [-.6, 0, .6]) limb(3.4, px, py, px + cos(a + d) * 5, py + sin(a + d) * 5, px + cos(a + d) * 9, py + sin(a + d) * 9); };
  x.beginPath(); x.moveTo(34, 40); x.bezierCurveTo(58, 34, 72, 52, 71, 78); x.bezierCurveTo(70, 92, 56, 94, 50, 84); x.bezierCurveTo(44, 72, 30, 64, 31, 48); x.fill();      // the body
  x.beginPath(); x.ellipse(37, 27, 15, 14, 0, 0, 7); x.fill();                                                                                                                      // mane and head
  for (let a = -.9; a < 2.6; a += .5) limb(5, 40, 28, 40 + cos(a) * 14, 28 + sin(a) * 14, 40 + cos(a + .2) * 21, 28 + sin(a + .2) * 20);
  limb(7, 28, 25, 20, 23, 15, 26); limb(4.5, 28, 33, 22, 35, 17, 34);                                                                                                              // open jaws
  limb(9, 36, 46, 22, 42, 11, 48); claws(10, 48, PI); limb(9, 38, 56, 26, 64, 13, 66); claws(12, 66, PI);                                                                          // forepaws
  limb(14, 62, 82, 46, 88, 42, 98); limb(8, 42, 98, 38, 106, 26, 109); claws(25, 109, PI); limb(14, 66, 84, 76, 94, 66, 104); limb(8, 66, 104, 66, 114, 52, 115); claws(51, 115, PI);   // hind legs
  limb(5, 68, 82, 92, 84, 84, 62, 76, 44, 88, 28); limb(8, 86, 32, 92, 22, 84, 16);                                                                                                // tail
  if (forked) { limb(5, 84, 62, 98, 50, 95, 36); limb(8, 95, 38, 100, 30, 95, 24); }
  if (crown) { x.fillStyle = crown; x.beginPath(); x.moveTo(26, 17); x.lineTo(23, 3); x.lineTo(31, 10); x.lineTo(36, 1); x.lineTo(41, 10); x.lineTo(49, 4); x.lineTo(47, 18); x.fill(); }
  x.restore();
}
let lilies = null;
function france(x, w, h) {
  if (!lilies) {      // the strewn lilies of the coat atlas, made into gold on nothing
    lilies = document.createElement('canvas'); lilies.width = lilies.height = 124;
    const l = lilies.getContext('2d', { willReadFrequently: true }); l.drawImage(chargeAtlas(true).image, CHARGE.lilies % 4 * 128 + 2, floor(CHARGE.lilies / 4) * 128 + 2, 124, 124, 0, 0, 124, 124);
    const d = l.getImageData(0, 0, 124, 124);
    for (let k = 0; k < d.data.length; k += 4) { d.data[k + 3] = d.data[k]; d.data[k] = 201; d.data[k + 1] = 160; d.data[k + 2] = 64; }
    l.putImageData(d, 0, 0);
  }
  x.fillStyle = BLUE; x.fillRect(0, 0, w, h);
  const n = max(1, Math.round(h / w)); for (let i = 0; i < n; i++) x.drawImage(lilies, 0, i * h / n, w, h / n);
}
function luxembourg(x, w, h) {
  x.fillStyle = WHITE; x.fillRect(0, 0, w, h); x.fillStyle = BLUE;
  for (let i = 1; i < 10; i += 2) x.fillRect(0, i * h / 10, w, h / 10);
  lion(x, w * .08, h * .07, w * .84, h * .86, RED, GOLD, true);
}
const LORDS = [
  { name: 'France', paint: france },
  { name: 'Alençon', paint(x, w, h) {
    france(x, w, h); const e = w * .13; x.strokeStyle = RED; x.lineWidth = 2 * e; x.strokeRect(0, 0, w, h); x.fillStyle = WHITE;
    for (const [u, v] of [[0, 0], [.5, 0], [1, 0], [0, .5], [1, .5], [0, 1], [.5, 1], [1, 1]]) { x.beginPath(); x.arc(e / 2 + u * (w - e), e / 2 + v * (h - e), e * .34, 0, 7); x.fill(); }
  } },
  { name: 'Bohemia', paint(x, w, h) {      // the king's own shield: Bohemia quartered with Luxembourg
    for (const [i, j] of [[0, 0], [1, 1], [1, 0], [0, 1]]) {
      x.save(); x.translate(i * w / 2, j * h / 2); x.beginPath(); x.rect(0, 0, w / 2, h / 2); x.clip();
      if (i === j) { x.fillStyle = RED; x.fillRect(0, 0, w / 2, h / 2); lion(x, w * .03, h * .03, w * .44, h * .44, WHITE, GOLD, true); } else luxembourg(x, w / 2, h / 2);
      x.restore();
    }
  } },
  { name: 'Luxembourg', paint: luxembourg },
  { name: 'Flanders', paint(x, w, h) { x.fillStyle = GOLD; x.fillRect(0, 0, w, h); lion(x, w * .07, h * .06, w * .86, h * .88, BLACK); } },
  { name: 'Lorraine', paint(x, w, h) {
    x.fillStyle = GOLD; x.fillRect(0, 0, w, h); x.strokeStyle = RED; x.lineWidth = w * .34; x.beginPath(); x.moveTo(-w * .1, -h * .1); x.lineTo(w * 1.1, h * 1.1); x.stroke();
    x.fillStyle = WHITE;      // three alerions: small eagles without beak or feet
    for (const u of [.2, .5, .8]) { x.save(); x.translate(u * w, u * h); x.rotate(-PI / 5); const k = w * .1; x.beginPath(); x.moveTo(0, -k * .9); x.quadraticCurveTo(k * .5, -k * .4, k * 1.3, -k * .8); x.quadraticCurveTo(k * 1.1, k * .5, k * .3, k * .35); x.lineTo(k * .4, k); x.lineTo(-k * .4, k); x.lineTo(-k * .3, k * .35); x.quadraticCurveTo(-k * 1.1, k * .5, -k * 1.3, -k * .8); x.quadraticCurveTo(-k * .5, -k * .4, 0, -k * .9); x.fill(); x.restore(); }
  } },
  { name: 'Harcourt', paint(x, w, h) { x.fillStyle = RED; x.fillRect(0, 0, w, h); x.fillStyle = GOLD; x.fillRect(0, h * .2, w, h * .2); x.fillRect(0, h * .6, w, h * .2); } },
  { name: 'Blois', paint(x, w, h) {
    x.fillStyle = RED; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 3; i++) {      // pales of vair: blue and white bells in rows
      const X = w * (.1 + .3 * i), W = w * .2; x.fillStyle = WHITE; x.fillRect(X, h * .24, W, h * .76); x.fillStyle = BLUE;
      for (let j = 0; j < 7; j++) { const Y = h * (.24 + j * .11), H = h * .11; x.beginPath(); x.moveTo(X, Y + H); x.lineTo(X + W * .25, Y + H * .25); x.lineTo(X + W * .5, Y); x.lineTo(X + W * .75, Y + H * .25); x.lineTo(X + W, Y + H); x.fill(); }
    }
    x.fillStyle = GOLD; x.fillRect(0, 0, w, h * .24);
  } },
];
const [FRANCE, ALENCON, BOHEMIA, LUXEMBOURG, FLANDERS, LORRAINE, HARCOURT, BLOIS] = LORDS.keys();
const LATER = [FLANDERS, LORRAINE, HARCOURT, BLOIS, FRANCE], ANY = [ALENCON, LUXEMBOURG, ...LATER];
// Whose man this is. On the day itself Alençon leads the second attack and King John's household the third.
export function houseOf(a, b) {
  const g = a.group, band = floor(a.id / 6);
  if (a.leader?.name === 'John of Bohemia') return BOHEMIA;
  if (b.data.id !== 'crecy' || !g) return ANY[band % ANY.length];
  const centre = g.route === b.routes.centre;
  if (g.mounted && g.wave === 1) return centre ? ALENCON : FLANDERS;
  if (g.mounted && g.wave === 2 && centre) return LUXEMBOURG;
  return LATER[band % LATER.length];
}
const flat = h => { const c = new T.Color(h); return { field: c, charge: c, device: 0 }; };
const COATS = LORDS.map((_, device) => ({ field: new T.Color(0, 0, 0), charge: new T.Color(1, 1, 1), device }));      // the picture's own colours
const PLAIN = [0x8b7a5e, 0x6e5a48, 0x9b9078, 0x5d5a50].map(flat);
export function coat1346(a, b) {
  if (a.type === 'banner') return COATS[FRANCE];
  if (a.type === 'footMaa' && a.id * 7 % 10 < 3) return PLAIN[a.id % PLAIN.length];
  return COATS[houseOf(a, b)];
}
// The lords' coats, four across and two down, laid out as chargeAtlas is but in full colour.
export function lordsAtlas() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  LORDS.forEach((l, i) => { x.save(); x.translate(i % 4 * 256, floor(i / 4) * 256); x.beginPath(); x.rect(0, 0, 256, 256); x.clip(); l.paint(x, 256, 256); x.restore(); });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const paintTrapper = (x, i, w, h) => LORDS[i].paint(x, w, h);

// ---------------------------------------------------------------- banners over the French companies
// The Genoese came under Carlo Grimaldi and Antonio Doria. Theirs is Grimaldi's shield, red and white lozenges:
// the red cross of Genoa itself would look like an English flag.
function grimaldi(x, w, h) {
  x.fillStyle = WHITE; x.fillRect(0, 0, w, h); x.fillStyle = RED;
  for (let r = 0; r <= 4; r++) for (let c = 0; c <= 4; c++) { const X = c * w / 4, Y = r * h / 4; x.beginPath(); x.moveTo(X, Y - h / 8); x.lineTo(X + w / 8, Y); x.lineTo(X, Y + h / 8); x.lineTo(X - w / 8, Y); x.fill(); }
}
export function banners1346(make) {
  const made = new Map();
  const get = (key, paint) => {
    if (!made.has(key)) { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); paint(x, S, S); x.strokeStyle = 'rgba(20,12,8,.55)'; x.lineWidth = 5; x.strokeRect(0, 0, S, S); made.set(key, make(new T.CanvasTexture(c))); }
    return made.get(key);
  };
  return (g, b) => {
    if (g.type === 'genoese') return get('genoa', grimaldi);
    if (!g.mounted) return null;
    const h = g.house ??= houseOf(g.agents[0], b), own = h === LUXEMBOURG && b.data.id === 'crecy' ? BOHEMIA : h;      // the king's banner over the king's men
    return get(own, LORDS[own].paint);
  };
}

// ---------------------------------------------------------------- what men wear and carry
// The Genoese: quilted coats in rust, ochre and grey-green, as in the loading painting.
const GENOA = [0xd98a62, 0xd9b06a, 0xa9b48c, 0xb98f74, 0xc2a98a].map(h => new T.Color(h).multiplyScalar(1.5));
export const genoeseCoat = a => GENOA[(a.id * 7 + floor(a.id / 5)) % GENOA.length];

// The knight's small wooden shield, slung at the left arm. `face` is where each corner lies on his arms.
export function heater() {
  const p = [], face = [], ix = [], rows = 7, cols = 5, w = .21, high = .56;
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const v = j / rows, u = i / cols * 2 - 1, half = w * (v < .35 ? 1 : Math.sqrt(max(0, 1 - ((v - .35) / .65) ** 1.9)));
    const across = u * half, bow = .3 * across * across / w;      // curved round the arm
    p.push(-.425 + bow * 1.6, 1.36 - v * high, -.05 + across); face.push(across / w / 2 + .5, v);
    if (j < rows && i < cols) { const k = j * (cols + 1) + i; ix.push(k, k + cols + 2, k + 1, k, k + cols + 1, k + cols + 2); }
  }
  const g = new T.BufferGeometry(), n = p.length / 3, id = new Uint8Array(4 * n), weight = new Uint8Array(4 * n);
  for (let i = 0; i < n; i++) { id[4 * i] = 5; weight[4 * i] = 255; }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('face', new T.Float32BufferAttribute(face, 2)); g.setIndex(ix); g.computeVertexNormals();
  g.setAttribute('jointId', new T.BufferAttribute(id, 4)); g.setAttribute('influence', new T.BufferAttribute(weight, 4, true));
  return g;
}

// The reins that Froissart says tied King John's horse to those of his knights.
export function makeReins(scene) {
  const N = 9, line = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x2a1a10 }));
  const at = new T.BufferAttribute(new Float32Array(2 * (N - 1) * 2 * 3), 3).setUsage(T.DynamicDrawUsage);
  line.geometry.setAttribute('position', at); line.frustumCulled = line.visible = false; line.name = 'The tied reins'; scene.add(line);
  const bit = (a, size) => [a.x + sin(a.face) * 1.2 * size, 1.45 * size, a.z + cos(a.face) * 1.2 * size];
  return function update(b, size) {
    const king = b.agents.find(a => a.mounted && a.leader?.name === 'John of Bohemia' && (a.state === 'advance' || a.state === 'melee'));
    line.visible = false;
    if (!king || king.face === undefined) return;
    const near = king.group.agents.filter(a => a !== king && a.mounted && a.state === king.state && a.face !== undefined && hypot(a.x - king.x, a.z - king.z) < 9)
      .sort((p, q) => hypot(p.x - king.x, p.z - king.z) - hypot(q.x - king.x, q.z - king.z)).slice(0, 2);
    let k = 0;
    for (const man of near) {
      const p = bit(king, size), q = bit(man, size), dot = i => { const u = i / (N - 1); at.setXYZ(k++, p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u - sin(u * PI) * .4 * size, p[2] + (q[2] - p[2]) * u); };
      for (let i = 0; i < N - 1; i++) { dot(i); dot(i + 1); }
    }
    line.geometry.setDrawRange(0, k); at.needsUpdate = true; line.visible = k > 0;
  };
}
