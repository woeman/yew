// Yew • the painted map of the campaign. One canvas: the painting, the road over it, the two armies, the
// weather and the names. road.js says where the army is; nothing here knows the rules.
// The same painting carries the march of 1415 and the march of 1346: a `land` says which towns, armies and names.
// The painting was made over an exact plan of the coast, so a longitude and latitude falls where it should.
import { PLACES } from '../data/campaign.js';
import { PLACES_1346 } from '../data/march1346.js';
import { livingMap } from './living.js';

const S = 230, K = .643;     // map units to a degree of latitude, and how much narrower a degree of longitude is up here
export const at = ([lon, lat]) => [lon * K * S, (51.14 - lat) * S];
export const EDGE = { x0: -70, y0: -70, size: 600 };     // what the painting covers, in map units
const ART = './assets/road/';

const { min, max, sin, cos, PI, hypot, abs } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), ease = u => u * u * (3 - 2 * u), mix = (a, b, u) => a + (b - a) * u;
const noise = i => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// A smooth road through the points, as many short pieces with the distance to each.
export function smooth(points) {
  const p = points.map(at), out = [], stops = [];
  let len = 0;
  const add = q => { const l = out.at(-1); if (l) len += hypot(q[0] - l[0], q[1] - l[1]); out.push([q[0], q[1], len]); };
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    if (!i) { add(b); stops.push(0); }
    for (let n = 1; n <= 14; n++) {
      const u = n / 14, v = u * u, w = v * u;
      add([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * v + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * w)));
    }
    stops.push(len);
  }
  return { points: out, stops, total: len };
}

const PIECES = ['map.webp', 'living.webp', 'english.webp', 'seal-red.webp', 'rose.webp'];
// names: where each sits beside its town (how far to move it, in screen pixels, and which end is fixed).
// other: towns the army never enters. fields: the battles, in order. goal: where the road ends. built: towns the painter left out.
export const LANDS = {
  1415: {
    pieces: [...PIECES, 'french.webp', 'cog.webp', 'seal-blue.webp'], french: 'french', places: PLACES,
    names: {
      Harfleur: [0, 17, 'center'], Arques: [10, 9, 'left'], Eu: [10, 8, 'left'], Blanchetaque: [-9, -4, 'right'], Boves: [-16, 21, 'center'], Corbie: [12, 15, 'left'],
      Nesle: [-11, 9, 'right'], 'Béthencourt': [12, 8, 'left'], Athies: [11, 3, 'left'], Albert: [0, -23, 'center'], Blangy: [10, 12, 'left'], Agincourt: [-10, -9, 'right'], Calais: [0, 17, 'center'],
    },
    other: [[1.1, 49.44, 'Rouen', 0, 20], [2.3, 49.895, 'Amiens', -26, -24], [1.83, 50.105, 'Abbeville', 44, 2], [2.93, 49.93, 'Péronne', 4, -23], [1.61, 50.72, 'Boulogne', 34, 5], [1.31, 51.128, 'Dover', -36, 0]],
    fields: ['harfleur', 'corbie', 'bethencourt', 'agincourt'], goal: 'calais',
  },
  1346: {
    pieces: [...PIECES, 'french-1346.webp', 'town.webp'], french: 'french-1346', places: PLACES_1346,
    names: { Caen: [0, 18, 'center'], Poissy: [14, -8, 'left'], Acheux: [-10, 8, 'right'], Blanchetaque: [-9, -4, 'right'], 'Crécy': [0, -18, 'center'] },
    other: [[1.1, 49.44, 'Rouen', 0, 20], [2.3, 49.895, 'Amiens', -26, -24], [1.83, 50.105, 'Abbeville', 44, 2], [1.86, 50.95, 'Calais', 0, 17]],
    fields: ['crecy'], built: ['caen'],
  },
};
// Small life on the painting, in map units: the caps of the two windmills, chimneys with a fire under them, and flights of birds.
const MILLS = [[350.8, 72.6], [399.3, 344]], CHIMNEYS = [[244.6, 263.5], [374, 377], [335.4, 417.6], [288, 452.5], [12, 460], [191, 482], [160.5, 341], [437.5, 187.5], [373.5, 43.5], [369.5, 329.5], [494.5, 463.5], [-20.5, -12.5]];
const BIRDS = [{ n: 7, r: 26, at: [40, 230], gull: true }, { n: 5, r: 18, at: [196, 120], gull: true }, { n: 5, r: 15, at: [-8, 372], gull: true }, { n: 9, from: [-90, 90], to: [560, 330], every: 46 }, { n: 7, from: [560, 420], to: [-90, 250], every: 61 }];
// Where the cloth is on each army's picture, in its own pixels: left, top, right, bottom. The pole is on the left.
const CLOTH = { english: [[80, 14, 206, 119]], french: [[146, 26, 253, 146], [262, 96, 320, 182]], 'french-1346': [[146, 26, 253, 146], [262, 96, 320, 182]] };
const WATER = [['The Narrow Sea', .52, 50.42, 19], ['Seine', .74, 49.40, 12], ['Somme', 2.0, 49.945, 13]];
// Light and weather: a wash laid over the painting, how dark it is at the edges, rain, mist, smoke, fires.
const MOODS = {
  summer: { wash: '#fffaf0', edge: .2 }, siege: { wash: '#fbe3c0', edge: .34, siege: 1 }, autumn: { wash: '#fdf0dc', edge: .26 }, grey: { wash: '#dcdfe6', edge: .32, cloud: .8, wind: 1.2 },
  marsh: { wash: '#cfd9dd', edge: .34, cloud: .8, mist: .5, wind: .5 }, dusk: { wash: '#a596c2', wind: 1.3, edge: .55, rain: 1, fires: 1, cloud: .7 }, dawn: { wash: '#e0ccd0', edge: .4, mist: 1, cloud: .4, wind: .35 }, home: { wash: '#fff3d6', edge: .18 },
  july: { wash: '#e9ffc9', edge: .22 }, sunrise: { wash: '#ffe6c4', edge: .34, mist: .45 }, storm: { wash: '#d9dcc6', edge: .42, cloud: 1, wind: 1.6 },
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const full = m => ({ wash: rgb(m.wash), edge: m.edge, rain: m.rain || 0, mist: m.mist || 0, cloud: m.cloud || .3, wind: m.wind || .8, siege: m.siege || 0, fires: m.fires || 0 });
const blend = (a, b, u) => Object.fromEntries(Object.keys(a).map(k => [k, k === 'wash' ? a[k].map((v, i) => mix(v, b[k][i], u)) : mix(a[k], b[k], u)]));

export function makeMap(box, road, land = LANDS[1415]) {
  const { places, names, other, fields, goal, built = [] } = land;
  const cv = document.createElement('canvas'), g = cv.getContext('2d'), art = {};
  cv.setAttribute('aria-hidden', 'true'); box.prepend(cv);
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let living = null, D = 1;     // the painting that moves, once it has loaded, and screen pixels to a page pixel
  let W = 1, H = 1, view = null, shown = 0, clock = 0, last = 0, drawn = 0, moving = 0, busy = false;
  const state = { pos: 0, french: null, here: '', seen: new Set(), chapter: 0, facing: 1, fleet: null, words: null, beside: 1, picked: '' };
  let mood = full(MOODS.summer);
  for (const f of land.pieces) { const i = new Image(); i.onload = () => { art[f.split('.')[0]] = i; drawn = 0; if (!still && !living && art.map && art.living) living = livingMap(art.map, art.living); }; i.src = ART + f; }

  function size() {
    const r = box.getBoundingClientRect(), d = min(devicePixelRatio || 1, 2.5);
    W = max(1, r.width); H = max(1, r.height); D = d; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
    if (view) view = fitted(view); drawn = 0;
  }
  // A view is its middle and its width. It never looks past the edge of the painting.
  function fitted([x, y, w]) {
    w = clamp(w, 130, min(EDGE.size, EDGE.size * W / H)); const h = w * H / W;
    return [clamp(x, EDGE.x0 + w / 2, EDGE.x0 + EDGE.size - w / 2), clamp(y, EDGE.y0 + h / 2, EDGE.y0 + EDGE.size - h / 2), w];
  }
  const point = s => {
    const p = road.points; let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m][2] <= s) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], u = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1);
    return [mix(a[0], b[0], u), mix(a[1], b[1], u)];
  };
  // Hold where the army was and where it has got to.
  function frameFor(a, b) {
    const p = point(a), r = point(b), asp = H / W, w = max(W > 600 ? 300 : 225, abs(p[0] - r[0]) * 1.75, abs(p[1] - r[1]) * 1.75 / asp);
    return fitted([(p[0] + r[0]) / 2 + w * .06, (p[1] + r[1]) / 2 - w * asp * .02, w]);
  }
  const px = (x, y) => [(x - view[0]) * W / view[2] + W / 2, (y - view[1]) * W / view[2] + H / 2];
  const zoom = () => clamp(W / view[2] / 1.7, .6, 1.5);     // the pieces grow a little as the eye comes closer

  function piece(name, x, y, w, { flip, alpha = 1, turn = 0, mid, wave } = {}) {
    const i = art[name]; if (!i) return;
    const h = w * i.height / i.width;
    g.save(); g.globalAlpha *= alpha; g.translate(x, y); if (turn) g.rotate(turn); if (flip) g.scale(-1, 1);
    const top = mid ? -h / 2 : -h, k = w / i.width, cloth = wave !== undefined && !still && CLOTH[name];
    if (!cloth) g.drawImage(i, -w / 2, top, w, h);
    else {     // everything but the banners, then each banner in narrow strips that rise and fall away from the pole
      g.save(); g.beginPath(); g.rect(-w / 2 - 1, top - 1, w + 2, h + 2); for (const [l, t, r, b] of cloth) g.rect(-w / 2 + l * k, top + t * k, (r - l) * k, (b - t) * k); g.clip('evenodd'); g.drawImage(i, -w / 2, top, w, h); g.restore();
      for (const [l, t, r, b] of cloth) for (let s = l; s < r; s += 5) {
        const u = (s - l) / (r - l), n = min(5, r - s), blow = .7 + .3 * mood.wind;
        g.drawImage(i, s, t, n, b - t, -w / 2 + s * k, top + (t + sin(wave * 5.2 * blow - s * .062) * 9 * u * blow) * k, n * k + .35, (b - t) * k);
      }
    }
    g.restore();
  }
  function shadow(x, y, w, a = .42) {
    g.save(); g.translate(x, y); g.scale(1, .24);
    const s = g.createRadialGradient(0, 0, 0, 0, 0, w / 2); s.addColorStop(0, `rgba(24,12,6,${a})`); s.addColorStop(.6, `rgba(24,12,6,${a * .7})`); s.addColorStop(1, 'rgba(24,12,6,0)');
    g.fillStyle = s; g.fillRect(-w / 2, -w / 2, w, w); g.restore();
  }
  function puff(x, y, r, tint, a) {
    const s = g.createRadialGradient(x, y, 0, x, y, r); s.addColorStop(0, `rgba(${tint},${a})`); s.addColorStop(1, `rgba(${tint},0)`);
    g.fillStyle = s; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawRoad() {
    const z = zoom(), gap = 8.2 * view[2] / W * z;     // beads of sealing wax where the army has been, a faint trail where it will go
    for (let s = gap / 2; s < road.total; s += gap) {
      const [x, y] = px(...point(s)); if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue;
      const gone = s <= state.pos, r = (gone ? 2.7 : 1.7) * z;
      g.fillStyle = gone ? '#2b0709b0' : '#2b140a55'; g.beginPath(); g.arc(x + r * .3, y + r * .5, r * 1.12, 0, 7); g.fill();
      g.fillStyle = gone ? '#b01c24' : '#fff0ce9c'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
      if (gone) { g.fillStyle = '#ff9d8ec4'; g.beginPath(); g.arc(x - r * .32, y - r * .35, r * .32, 0, 7); g.fill(); }
    }
  }
  function drawSeals(t) {
    const z = zoom();
    fields.forEach((key, i) => {
      const name = places[key][2], now = i === state.chapter, won = i < state.chapter; if (!won && !now && i !== fields.length - 1) return;
      const [x, y] = px(...at(places[key])), here = state.here === name, w = (now ? 32 : 23) * z;
      const up = y - (now ? 58 : 34) * z + (now && !still ? sin(t * 2) * 2.5 : 0);
      if (now && here) return;     // it hangs from the name instead
      const [ex, ey] = px(...point(state.pos)); if (!here && abs(x - ex) < 34 * z && abs(y - ey) < 62 * z) return;     // the army stands in front of it
      if (now) { g.strokeStyle = '#f6d38dcc'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, up + w * .45); g.lineTo(x, y - 22 * z); g.stroke(); puff(x, up, w * (1.05 + (still ? 0 : .12 * sin(t * 3))), '255,205,120', .55); }
      piece('seal-red', x, up, w, { mid: true, alpha: won ? .9 : now ? 1 : .78 });
    });
    if (!goal) return;
    const [x, y] = px(...at(places[goal])); piece('seal-blue', x, y - 46 * z, 25 * z, { mid: true, alpha: .95 });
  }
  let spots = [];     // the towns named on the map now: a tap finds the nearest
  let taken = [];     // where names already stand, so that none is written over another
  function name(text, x, y, size, side, look) {
    g.font = `${look === 'water' ? 'italic ' : ''}${size}px Fell, Georgia, serif`; g.textBaseline = 'middle';
    const w = g.measureText(text).width, l = side === 'center' ? x - w / 2 : side === 'left' ? x : x - w, r = [l - 3, y - size * .6, l + w + 3, y + size * .6];
    if (l < 4 || l + w > W - 4 || r[1] < 4 || r[3] > H - 6 || taken.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1])) return null;     // whole or not there
    taken.push(r); g.textAlign = 'left'; g.lineJoin = 'round'; g.lineWidth = 3;
    g.strokeStyle = look === 'water' ? '#0b1f3f9c' : '#fae6b8d8'; g.strokeText(text, l, y);
    g.fillStyle = look === 'water' ? '#f3dba4' : look === 'seen' ? '#4a1418' : '#4b3524'; g.fillText(text, l, y);
    return r;
  }
  function banner(text, x, y, sealed, t) {     // where the army is: a slip of vellum, sealed if there is a battle here
    const size = 18, h = size * 1.42; g.font = `${size}px Fell, Georgia, serif`; g.textBaseline = 'middle';
    const pad = sealed ? 24 : 0, w = g.measureText(text).width + 22 + pad, l = clamp(x - w / 2, 14, W - w - 6), top = y - h / 2;
    g.save(); g.shadowColor = '#1a0c06aa'; g.shadowBlur = 6; g.shadowOffsetY = 2;
    const v = g.createLinearGradient(0, top, 0, top + h); v.addColorStop(0, '#fbecc8'); v.addColorStop(1, '#ddbb82');
    g.fillStyle = v; g.beginPath(); g.moveTo(l, top); g.lineTo(l + w, top); g.lineTo(l + w - 5, y); g.lineTo(l + w, top + h); g.lineTo(l, top + h); g.lineTo(l + 5, y); g.closePath(); g.fill(); g.restore();
    g.strokeStyle = '#8a5a2c'; g.lineWidth = 1; g.stroke();
    g.textAlign = 'left'; g.fillStyle = '#7d1822'; g.fillText(text, l + 11 + pad, y + 1);
    if (sealed) { puff(l + 11, y, 32 + (still ? 0 : 4 * sin(t * 3)), '255,196,110', .5); piece('seal-red', l + 11, y, 40, { mid: true, turn: -.12 }); }
    const r = [l - 12, top - 4, l + w + 2, top + h + 4]; taken.push(r); return r;
  }
  function drawNames(t) {
    const z = clamp(zoom(), .85, 1.15), later = []; taken = []; spots = [];
    const spot = (n, x, y, r) => { if (r) spots.push({ n, x, y: y - 8 * z, r }); };
    for (const p of Object.values(places)) {
      const n = p[2], [dx, dy, side] = names[n], [x, y] = px(...at(p)), i = fields.findIndex(k => places[k][2] === n);
      if (n === state.here) spot(n, x, y, banner(n, x, y + 25 * zoom(), i >= 0 && i === state.chapter, t));
      else if (state.seen.has(n) || i >= 0 || p === places[goal]) later.push([n, x, y, dx * z, dy * z, side, 'seen', 14]);     // a place is named once the army has reached it
    }
    for (const [lon, lat, n, dx, dy] of other) later.push([n, ...px(...at([lon, lat])), dx * z, dy * z, 'center', 'other', 13]);
    for (const [n, x, y, dx, dy, side, look, size] of later) spot(n, x, y, name(n, x + dx, y + dy, size * z, side, look));
    for (const [n, lon, lat, s] of WATER) { const [x, y] = px(...at([lon, lat])); name(n, x, y, s * z, 'center', 'water'); }
  }
  function drawArmies(t) {
    const z = zoom(), step = still ? 0 : t, [ex, ey] = px(...point(state.pos));
    if (state.french) {     // the two hosts face each other and never stand on one another
      let [x, y] = px(...state.french); const w = 58 * z, near = clamp(1 - abs(x - ex) / (70 * z), 0, 1);
      if (near && state.fleet === null) y = min(y, mix(y, ey - 50 * z, min(1, near * 2)));
      shadow(x, y - 1, w * 1.15); piece(land.french, x, y + 2 - (moving ? abs(sin(step * 7 + 1)) * 1.6 : 0), w, { wave: t + 2, alpha: state.frenchIn ?? 1 });
    }
    if (state.fleet !== null) return;
    const w = 70 * z, x = ex + 44 * z * state.beside, y = ey, fy = y + 9 * z;     // outside the walls of Harfleur, not on top of them
    if (moving && !still) for (let i = 0; i < 5; i++) { const u = (t * .9 + i / 5) % 1; puff(x - state.facing * w * (.3 + u * .4), fy - 3 - u * 8, 4 + u * 11, '214,184,132', .34 * (1 - u)); }
    shadow(x, fy - 2, w * 1.15); piece('english', x, fy - (moving ? abs(sin(step * 8)) * 2.2 : 0), w, { wave: t, flip: state.facing < 0, turn: moving ? sin(step * 8) * .018 : 0 });
  }
  function drawLife(t) {     // sails, chimney smoke
    if (still) return;
    const k = W / view[2], seen = (x, y, r) => x > -r && y > -r && x < W + r && y < H + r;
    MILLS.forEach(([mx, my], i) => {
      const [x, y] = px(mx, my), r = 11 * k; if (!seen(x, y, r)) return;
      g.save(); g.globalAlpha = shown; g.translate(x, y); g.rotate(t * (.35 + .5 * mood.wind) + i); g.lineCap = 'butt';
      for (let a = 0; a < 4; a++) {
        g.rotate(PI / 2); g.fillStyle = '#b99b6cd9'; g.fillRect(r * .22, 0, r * .76, r * .24); g.strokeStyle = '#4a2d18'; g.lineWidth = max(.5, r * .022); g.beginPath();
        for (let q = 0; q <= 6; q++) { const s = r * (.22 + q * .1267); g.moveTo(s, 0); g.lineTo(s, r * .24); } g.moveTo(r * .22, r * .12); g.lineTo(r * .98, r * .12); g.moveTo(r * .22, r * .24); g.lineTo(r * .98, r * .24); g.stroke();
        g.lineWidth = max(.8, r * .06); g.strokeStyle = '#3d2413'; g.beginPath(); g.moveTo(0, 0); g.lineTo(r, 0); g.stroke();
      }
      g.fillStyle = '#3d2413'; g.beginPath(); g.arc(0, 0, r * .09, 0, 7); g.fill(); g.restore();
    });
    CHIMNEYS.forEach(([mx, my], i) => {
      const [x, y] = px(mx, my); if (!seen(x, y, 30 * k)) return;
      for (let j = 0; j < 7; j++) { const u = (t * .085 + j / 7 + noise(i)) % 1; puff(x + (u * u * 15 * mood.wind + sin(t * .8 + u * 7 + i) * u * 1.6) * k, y - u * 15 * k, (.7 + u * 3.6) * k, '226,220,210', .42 * shown * sin(min(1, u * 1.15) * PI)); }
    });
  }
  function drawBirds(t) {
    if (still) return;
    const k = W / view[2], z = clamp(k * 1.35, 1.7, 5);
    BIRDS.forEach((f, i) => {
      const u = f.every ? (t / f.every + noise(i)) % 1 : 0; g.strokeStyle = f.gull ? '#fffaf0' : '#1f1512'; g.lineCap = 'round'; g.lineWidth = max(.8, z * .34);
      for (let j = 0; j < f.n; j++) {
        let mx, my, size = z * (.75 + noise(i * 9 + j) * .4), beat = sin(t * (7 + noise(j) * 2) + j * 1.7);
        if (f.gull) { const a = t * (.16 + noise(j + i) * .1) * (j % 2 ? 1 : -1) + j * 2.4, r = f.r * (.5 + noise(j + 20) * .6); mx = f.at[0] + cos(a) * r + sin(t * .11 + i) * 14; my = f.at[1] + sin(a) * r * .5 + cos(t * .09 + j) * 6; if (sin(t * .5 + j * 2) > .1) beat = .5; }     // they glide more than they fly
        else { const s = j % 2 ? 1 : -1, o = Math.ceil(j / 2), d = f.to[0] > f.from[0] ? -1 : 1; mx = mix(f.from[0], f.to[0], u) + d * o * 5.2; my = mix(f.from[1], f.to[1], u) + s * o * 3.6 + sin(t * .9 + j) * .8; }
        const [x, y] = px(mx, my); if (x < -20 || y < -20 || x > W + 20 || y > H + 20) continue;
        const up = beat * size * .75; g.globalAlpha = shown * .9;
        g.beginPath(); g.moveTo(x - size * 1.5, y - up); g.quadraticCurveTo(x - size * .6, y - up * .9 - size * .35, x, y); g.quadraticCurveTo(x + size * .6, y - up * .9 - size * .35, x + size * 1.5, y - up); g.stroke();
      }
    });
    g.globalAlpha = 1;
  }
  function drawTowns() {     // a town the painter left out is lifted from another part of the painting
    for (const k of built) { const [x, y] = px(...at(places[k])), w = 52 * W / view[2]; piece('town', x, y + w * .3, w, { alpha: shown }); }
  }
  function drawPicked(t) {     // a ring of gold round the town being read about
    const s = spots.find(o => o.n === state.picked); if (!s) return;
    const r = (17 + (still ? 0 : 1.5 * sin(t * 4))) * zoom(); g.strokeStyle = '#2a140a99'; g.lineWidth = 5; g.beginPath(); g.ellipse(s.x, s.y + 6, r * 1.35, r * .8, 0, 0, 7); g.stroke();
    g.strokeStyle = '#ffdf94'; g.lineWidth = 2; g.stroke();
  }
  // The crossing of August 1415: cogs coming up from the west to the mouth of the Seine.
  function drawFleet(t) {
    if (state.fleet === null) return;
    const z = zoom(), u = state.fleet, ships = [];
    for (let i = 0; i < 13; i++) {
      const k = clamp(u * 1.35 - noise(i + 3) * .3, 0, 1), a = [-98 - noise(i) * 60, 205 + noise(i + 40) * 95], b = [-22 + noise(i + 9) * 34, 378 + (noise(i + 21) - .5) * 26];
      ships.push([mix(a[0], b[0], k), mix(a[1], b[1], k * k * .55 + k * .45), i]);
    }
    for (const [mx, my, i] of ships.sort((p, q) => p[1] - q[1])) {
      const [x, y] = px(mx, my), w = (22 + noise(i + 60) * 9) * z;
      g.strokeStyle = '#dcecf044'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x - w * .5, y); g.quadraticCurveTo(x - w * 1.1, y - 2, x - w * 1.8, y - 7); g.stroke();
      piece('cog', x, y + (still ? 0 : sin(t * 1.7 + i) * 1.4), w, { turn: still ? 0 : sin(t * 1.3 + i * 2) * .045 });
    }
  }
  function drawSea(t) {     // glints that come and go on open water
    if (still) return;
    g.fillStyle = '#ffeebf';
    for (let i = 0; i < 90; i++) {
      const mx = -66 + noise(i) * 250, my = 95 + noise(i + 500) * 265;
      if (mx > 178 - max(0, my - 210) * 1.24) continue;     // the coast runs down to the south-west
      const a = sin(t * (.7 + noise(i + 7)) + i * 2.1); if (a < .55) continue;
      const [x, y] = px(mx + sin(t * .2 + i) * 2, my); g.globalAlpha = (a - .55) * 1.5; g.fillRect(x - 3, y, 6, 1); g.fillRect(x - 1, y - 1, 2, 3);
    }
    g.globalAlpha = 1;
  }
  function drawWeather(t) {
    const z = zoom(), T = still ? 3 : t;
    if (mood.siege > .02) {     // smoke over Harfleur, and the flash of a gun
      const [x, y] = px(...at(places.harfleur)); g.save(); g.globalAlpha = mood.siege;
      for (let i = 0; i < 12; i++) { const u = (T * .09 + i / 12) % 1; puff(x + (noise(i) - .5) * 26 * z + u * 42 * z, y - 14 * z - u * 74 * z, (7 + u * 28) * z, '38,30,30', .5 * sin(u * PI)); }
      for (let i = 0; i < 3; i++) { const u = (T * .31 + i * .37) % 1; if (u < .06) puff(x - (22 + i * 9) * z, y + (2 - i * 6) * z, 17 * z, '255,196,96', .95 * (1 - u / .06)); else if (u < .4) puff(x - (22 + i * 9) * z, y + (2 - i * 6) * z - u * 24 * z, (6 + u * 20) * z, '216,208,196', .5 * (1 - u / .4)); }
      g.restore();
    }
    for (let i = 0; i < 5; i++) {     // shadows of clouds crossing the land
      const mx = EDGE.x0 - 120 + ((noise(i + 80) * 840 + T * 5.5) % 840), my = EDGE.y0 + noise(i + 90) * 600, [x, y] = px(mx, my), r = (60 + noise(i + 70) * 60) * W / view[2];
      if (x > -r && x < W + r) puff(x, y, r, '18,20,38', .26 * mood.cloud + .02);
    }
    const [r, gg, b] = mood.wash.map(Math.round);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${r},${gg},${b})`; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    if (mood.fires > .02) {     // watch fires of the two camps
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 22; i++) {
        const fr = i > 5, c = fr ? state.french : point(state.pos); if (!c || (!fr && state.fleet !== null)) continue;
        const [x, y] = px(c[0] + (noise(i + 11) - .5) * (fr ? 42 : 25), c[1] + (noise(i + 31) - .3) * (fr ? 18 : 13)), f = .7 + .3 * sin(T * (7 + noise(i) * 6) + i);
        puff(x, y, 9 * z * f, '255,140,50', .55 * mood.fires); puff(x, y, 2.4 * z, '255,226,150', .95 * mood.fires);
      }
      g.globalCompositeOperation = 'source-over';
    }
    if (mood.mist > .02) for (let i = 0; i < 9; i++) {
      const x = ((noise(i + 5) * 1.6 + T * .012 * (1 + noise(i))) % 1.6 - .3) * W, y = H * (.12 + noise(i + 15) * .8); g.save(); g.translate(x, y); g.scale(1, .3); puff(0, 0, W * .46, '222,218,220', .3 * mood.mist); g.restore();
    }
    if (mood.rain > .02) {
      g.strokeStyle = `rgba(206,214,232,${.36 * mood.rain})`; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 110; i++) { const v = .9 + noise(i + 2) * .5, y = ((noise(i) + T * v) % 1.1) * H, x = (noise(i + 300) * 1.2) * W - y * .16; g.moveTo(x, y); g.lineTo(x - 2.6, y + 15); }
      g.stroke();
    }
  }
  function paint(t) {
    g.globalAlpha = 1; g.fillStyle = '#12263f'; g.fillRect(0, 0, W, H);
    if (!view || !art.map) return;
    const [x, y] = px(EDGE.x0, EDGE.y0), w = EDGE.size * W / view[2];
    g.globalAlpha = shown; g.imageSmoothingQuality = 'high';
    // only the part in sight is drawn
    if (living?.draw(W * D, H * D, [-x / w, -y / w, W / w, H / w], t, { wind: mood.wind })) g.drawImage(living.canvas, 0, 0, W, H);
    else { const k = art.map.width / w; g.drawImage(art.map, -x * k, -y * k, W * k, H * k, 0, 0, W, H); }
    g.globalAlpha = 1;
    { const [rx, ry] = px(8, 168); piece('rose', rx, ry, 58 * W / view[2], { mid: true, alpha: .85 * shown }); }
    if (!living) drawSea(t);
    drawTowns(); drawLife(t); drawRoad(); drawFleet(t); drawArmies(t); drawBirds(t); drawWeather(t);
    if (state.fleet === null) drawSeals(t);
    drawNames(t); drawPicked(t);
    const e = g.createRadialGradient(W / 2, H * .46, min(W, H) * .36, W / 2, H * .5, hypot(W, H) * .6); e.addColorStop(0, 'rgba(14,8,14,0)'); e.addColorStop(1, `rgba(14,8,14,${mood.edge + .14})`);
    g.fillStyle = e; g.fillRect(0, 0, W, H);
    if (state.words) {
      const [over, main, a] = state.words; g.save(); g.globalAlpha = a;
      const v = g.createLinearGradient(0, H * .13, 0, H * .36); v.addColorStop(0, '#0b0a1400'); v.addColorStop(.5, '#0b0a14b8'); v.addColorStop(1, '#0b0a1400'); g.fillStyle = v; g.fillRect(0, H * .13, W, H * .23);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#000'; g.shadowBlur = 8;
      g.fillStyle = '#f5d08d'; g.font = '600 13px Cinzel, Georgia, serif'; g.fillText(over, W / 2, H * .215); g.fillStyle = '#fff1d4'; g.font = `${min(27, W / 14)}px Fell, Georgia, serif`; g.fillText(main, W / 2, H * .265); g.restore();
    }
  }

  // ---- moving: one journey at a time; a new one takes over from wherever the last had got to
  let trip = null;
  function travel(T, each, done) { trip = { T: still ? 0 : T, t: 0, each, done }; drawn = 0; }
  function settleTrip() { if (!trip) return; const j = trip; trip = null; j.each(1); moving = 0; j.done?.(); }
  function go(to, { french, here, mood: m = 'autumn', quick }) {
    settleTrip(); size();
    const from = state.pos, v0 = view || frameFor(from, to), v1 = frameFor(from, to), v2 = frameFor(to, to), f0 = state.french, f1 = french ? at(french) : null, m0 = mood, m1 = full(MOODS[m]);
    const far = to !== from; if (!view) view = v0;
    state.here = far ? '' : here;
    travel(quick ? .01 : far ? min(5.2, 2 + (to - from) / 60) : 1.1, u => {
      const e = ease(u), k = ease(min(1, u * 3)), n = ease(max(0, (u - .62) / .38)), a = v0.map((x, i) => mix(x, v1[i], k));
      const p0 = point(max(0, state.pos - 2)); state.pos = mix(from, to, e); const p1 = point(state.pos);
      if (far && abs(p1[0] - p0[0]) > .25) state.facing = p1[0] >= p0[0] ? 1 : -1;
      moving = far && u < .97 ? 1 : 0; state.beside = clamp(1 - state.pos / 14, 0, 1); view = fitted(a.map((x, i) => mix(x, v2[i], n))); mood = blend(m0, m1, e);
      state.french = f1 ? (f0 ? [mix(f0[0], f1[0], e), mix(f0[1], f1[1], e)] : f1) : u < .5 ? f0 : null; state.frenchIn = f1 && !f0 ? clamp(u * 2 - 1, 0, 1) : f0 && !f1 ? clamp(1 - u * 2, 0, 1) : 1;
      if (u >= 1) state.here = here;
    });
  }
  // Bring a town into the part of the picture its note leaves free. `covered` is the share of the height the note takes.
  // Returns true if the town still stands low, near the edge of the painting, so that the note goes above it.
  function look(name, covered) {
    const p = placeOf(name); if (!p || !view) return;
    settleTrip(); const v0 = view, w = min(view[2], 260), v1 = fitted([p[0], p[1] + w * H / W * covered / 2, w]);
    travel(.7, u => { const e = ease(u); view = fitted(v0.map((x, i) => mix(x, v1[i], e))); });
    return (p[1] - v1[1]) / (v1[2] * H / W) + .5 > .9 - covered;
  }
  const placeOf = n => { const p = Object.values(places).find(q => q[2] === n) || other.find(q => q[2] === n); return p && at(p); };
  // Every town that has a name on the map so far, from west to east.
  const known = () => [...Object.values(places).filter(p => p[2] === state.here || state.seen.has(p[2]) || fields.some(k => places[k] === p) || p === places[goal]), ...other].sort((a, b) => a[0] - b[0]).map(p => p[2]);
  // The first sight of the map: the whole Channel, the fleet, then down to Harfleur.
  function crossing(over, main, done) {
    if (still) return done();
    const v0 = fitted([110, 230, 600]), v1 = frameFor(0, 0); view = v0; state.fleet = 0; mood = full(MOODS.summer);
    travel(7.5, u => {
      state.fleet = ease(min(1, u * 1.12)); const e = ease(clamp((u - .28) / .72, 0, 1)); view = fitted(v0.map((x, i) => mix(x, v1[i], e)));
      state.words = [over, main, clamp(min(u * 8, (.55 - u) * 8), 0, 1)];
      if (u >= 1) { state.fleet = null; state.words = null; }
    }, done);
  }

  // ---- looking about: drag, pinch or wheel; a tap picks a town
  const fingers = new Map(); let spread = 0, tap = null, onPick = () => {};
  function townAt(x, y) {
    let best = null, d = 30;
    for (const s of spots) {
      const [a, b, c, e] = s.r, inside = hypot(max(a - x, 0, x - c), max(b - y, 0, y - e)), r = min(inside, hypot(s.x - x, s.y - y));
      if (r < d) { d = r; best = s.n; }
    }
    return best;
  }
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); spread = 0; tap = !trip && fingers.size === 1 ? [e.clientX, e.clientY] : null; if (trip) settleTrip(); });
  cv.addEventListener('pointermove', e => {
    const f = fingers.get(e.pointerId); if (!f || !view) return;
    if (tap && hypot(e.clientX - tap[0], e.clientY - tap[1]) < 9) return;     // a finger is never quite still
    tap = null;
    const s = view[2] / W, n = fingers.size; view = fitted([view[0] - (e.clientX - f[0]) * s / n, view[1] - (e.clientY - f[1]) * s / n, view[2]]);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (n === 2) { const [a, b] = [...fingers.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (spread) view = fitted([view[0], view[1], view[2] * spread / d]); spread = d; }
    busy = true;
  });
  cv.addEventListener('pointerup', () => { if (!tap) return; const r = cv.getBoundingClientRect(); onPick(townAt(tap[0] - r.left, tap[1] - r.top)); tap = null; });
  for (const k of ['pointerup', 'pointercancel']) cv.addEventListener(k, e => { fingers.delete(e.pointerId); spread = 0; busy = fingers.size > 0; });
  cv.addEventListener('wheel', e => { e.preventDefault(); if (view && !trip) { view = fitted([view[0], view[1], view[2] * (1 + clamp(e.deltaY, -120, 120) / 700)]); drawn = 0; } }, { passive: false });

  let raf = 0;
  function tick(now) {
    if (!box.isConnected || box.closest('[hidden]')) { raf = 0; living?.end(); living = null; return; }
    raf = requestAnimationFrame(tick);
    const dt = min(.1, (now - last) / 1000 || 0); last = now; clock += dt;
    const ready = !!art.map; if (ready) shown = still ? 1 : min(1, shown + dt * 1.6);
    if (trip && ready) { trip.t += dt; const j = trip, u = j.T ? min(1, j.t / j.T) : 1; if (u >= 1) settleTrip(); else j.each(u); }
    // At rest the sea and the weather are drawn 30 times a second, to spare the battery.
    if (drawn && !trip && !busy && now - drawn < (still ? 500 : 31)) return;
    drawn = now; paint(clock);
  }
  size(); new ResizeObserver(size).observe(box); document.fonts?.ready.then(() => { drawn = 0; });
  raf = requestAnimationFrame(tick);
  return { state, go, crossing, skip: settleTrip, look, known, set onPick(f) { onPick = f; } };
}
