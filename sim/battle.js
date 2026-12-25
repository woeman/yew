// Yew • battle simulation. Plain JavaScript with no drawing: the 3D renderer,
// the first-person bow and the tests all read the same state object.
// Units are metres and seconds. The English line stands near z = 0, facing -z.
import { ARROWHEADS, ARCHERY, SOIL, CAVALRY, MELEE, MORALE, FRENCH, ENGLISH, RANKS, SEASONS, ECONOMY, LEADERS } from '../data/agincourt.js';

const { abs, sqrt, min, max, floor, ceil, hypot, atan2, sin, cos, exp, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function poisson(r, lambda) {
  if (lambda <= 0) return 0;
  if (lambda > 30) return max(0, Math.round(lambda + sqrt(lambda) * (r() + r() + r() - 1.5) * 2));
  const L = exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L);
  return k - 1;
}

// ---------------------------------------------------------------- the field
// A route is a polyline of firm ground. Precompute lengths so men can follow it by distance.
function makeRoute(def) {
  const pts = def.points.map(([x, z]) => ({ x, z })), seg = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1], len = hypot(c.x - a.x, c.z - a.z);
    seg.push({ a, c, len, s0: total, ux: (c.x - a.x) / len, uz: (c.z - a.z) / len });
    total += len;
  }
  const at = s => {
    s = clamp(s, 0, total);
    let k = 0; while (k < seg.length - 1 && seg[k].s0 + seg[k].len < s) k++;
    const g = seg[k], t = s - g.s0;
    return { x: g.a.x + g.ux * t, z: g.a.z + g.uz * t, ux: g.ux, uz: g.uz };
  };
  // Distance along the route of the point nearest (x, z), searching near a hint.
  const project = (x, z, hint = null) => {
    let best = 1e9, bs = 0, bd = 0;
    for (const g of seg) {
      if (hint !== null && (g.s0 > hint + 40 || g.s0 + g.len < hint - 40)) continue;
      const t = clamp((x - g.a.x) * g.ux + (z - g.a.z) * g.uz, 0, g.len);
      const px = g.a.x + g.ux * t, pz = g.a.z + g.uz * t, d = hypot(x - px, z - pz);
      if (d < best) { best = d; bs = g.s0 + t; bd = d; }
    }
    return { s: bs, d: bd };
  };
  return { ...def, points: def.points, pts, seg, total, at, project, half: def.width / 2, end: pts[pts.length - 1] };
}

function makeField(def, r, routes = []) {
  const cell = SOIL.cell, half = max(def.halfWidthNear, def.halfWidthFar) + 10;
  const cols = ceil(2 * half / cell), zMin = -def.depth - 20, zMax = def.behind;
  const rows = ceil((zMax - zMin) / cell);
  const wet = new Float32Array(cols * rows);
  // Low-frequency wetness: wetter in the ploughed middle, drier near the woods.
  const waves = Array.from({ length: 6 }, () => [r() * 6.3, .02 + r() * .05, .02 + r() * .05]);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -half + (i + .5) * cell, z = zMin + (j + .5) * cell;
    let n = 0;
    for (const [p, a, b] of waves) n += sin(p + x * a + z * b) / waves.length;
    const centre = 1 - clamp(abs(x) / 60, 0, 1);
    wet[j * cols + i] = clamp(def.wetBase + def.wetNoise * n + def.centreWet * centre, 0, 1);
  }
  // Off the tracks the ploughland is flooded: deep mud, and standing water in the hollows.
  const pool = new Uint8Array(cols * rows), track = new Float32Array(cols * rows).fill(99);
  if (routes.length && def.flood !== false) for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = -half + (i + .5) * cell, z = zMin + (j + .5) * cell, k = j * cols + i;
    if (z > -32 - (def.ragged ? 4 + 4 * sin(x * .13) + 3 * sin(x * .37) : 0)) continue;  // the ground in front of the English line is open
    let d = 99;
    for (const rt of routes) d = min(d, rt.project(x, z).d - rt.half);
    track[k] = d;
    if (d > 0) {
      let n = 0;
      for (const [p, a, b] of waves) n += sin(p * 2 + x * a * 3 + z * b * 3) / waves.length;
      wet[k] = clamp(max(wet[k], .62 + .1 * d + .12 * n), 0, .97);
      if (d > 7 && n > .12) pool[k] = 1;
    } else wet[k] = min(wet[k], .3);
  }
  const f = {
    def, cell, half, cols, rows, zMin, zMax, wet, pool, track, version: 0,
    inPool(x, z) { const k = f.index(x, z); return k >= 0 && pool[k] === 1; },
    halfWidth: z => def.halfWidthNear + (def.halfWidthFar - def.halfWidthNear) * clamp(-z / def.depth, 0, 1),
    index(x, z) {
      const i = floor((x + half) / cell), j = floor((z - zMin) / cell);
      return i < 0 || j < 0 || i >= cols || j >= rows ? -1 : j * cols + i;
    },
    wetness(x, z) { const k = f.index(x, z); return k < 0 ? 0 : wet[k]; },
    soil(x, z) {
      const w = f.wetness(x, z);
      return w >= SOIL.deepAt ? 3 : w >= SOIL.mudAt ? 2 : w >= SOIL.softAt ? 1 : 0;
    },
    churn(x, z, amount) {
      const k = f.index(x, z);
      if (k >= 0) { wet[k] = min(1, wet[k] + amount); f.version++; }
    },
    inWoods: (x, z) => abs(x) > f.halfWidth(z),
  };
  return f;
}

// A simple spatial hash, rebuilt every step.
function makeHash(size) {
  const cells = new Map();
  const key = (i, j) => i * 73856093 ^ j * 19349663;
  return {
    clear() { cells.clear(); },
    add(o) {
      const k = key(floor(o.x / size), floor(o.z / size));
      let a = cells.get(k);
      if (!a) cells.set(k, a = []);
      a.push(o);
    },
    near(x, z, radius, out) {
      out.length = 0;
      const i0 = floor((x - radius) / size), i1 = floor((x + radius) / size);
      const j0 = floor((z - radius) / size), j1 = floor((z + radius) / size);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
        const a = cells.get(key(i, j));
        if (a) for (const o of a) if ((o.x - x) ** 2 + (o.z - z) ** 2 <= radius * radius) out.push(o);
      }
      return out;
    },
  };
}

// ---------------------------------------------------------------- creation
export function createBattle(data, { seed = 1415, army = data.army, deploy = false, host = null } = {}) {
  if (deploy) army = [];
  const r = rng(seed);
  const b = {
    data, r, t: 0, wave: -1, phase: 'deploy', result: null, events: [], ids: 1,
    routes: Object.fromEntries(Object.entries(data.routes || {}).map(([k, v]) => [k, makeRoute(v)])),
    gold: data.start ?? ECONOMY.start, earned: 0, stakeBought: 0,
    companies: [], stakes: [], carts: [], pages: [], agents: [], groups: [], flights: [], corpses: [],
    standard: { ...data.standard, wounds: data.standard.wounds ?? ENGLISH.standard.wounds, alive: true },
    baggage: { ...data.baggage, raided: 0 },
    frenchMorale: 1, frenchStart: 0, frenchLost: 0, captured: 0,
    stats: { arrows: 0, hits: 0, wounds: 0, impaled: 0, englishLost: 0, frenchKilled: 0, routed: 0 },
    hash: makeHash(4), stakeHash: makeHash(3), obstacleHash: makeHash(4), _near: [], _near2: [],
    weather: data.weather[0], pending: [],
  };
  b.field = makeField(data.field, r, Object.values(b.routes));
  for (const c of army) addCompany(b, c);
  // The king's household stands with the royal standard.
  const guard = addCompany(b, { unit: 'menAtArms', x: data.standard.x, z: data.standard.z - 2, men: data.standard.household ?? ENGLISH.standard.household });
  guard.household = true; guard.sector = 1;
  if (!deploy) for (const c of data.carts) b.carts.push({ id: b.ids++, x: c.x, z: c.z, arrows: ENGLISH.cart.arrows, alive: true });
  b.pool = deploy ? { ...data.deploy.pool } : { archers: 0, menAtArms: 0, cart: 0 };
  b.stakeTotal = (deploy ? data.deploy.pool.archers : army.filter(c => c.unit === 'archers').length) * ENGLISH.archers.men * stakesPerMan(b);
  if (deploy && host) muster(b, host);
  rebuildStakes(b);
  return b;
}
// How many stakes each archer carries: none before the order went out on the march to Agincourt.
const stakesPerMan = b => b.data.stakesPerMan ?? ENGLISH.archers.stakesPerMan;

// Bring a campaign army to the field. `host` holds the named companies with the men, training and
// experience they have left, their crowns, and every arrow still in the bags and carts.
// Units the battle names in `arrivals` stay behind until the wave given there is beaten.
export function muster(b, host) {
  b.host = host; b.gold = host.gold;
  b.reserve = { archers: [], menAtArms: [] }; b.late = { archers: [], menAtArms: [] };
  for (const c of host.companies) if (c.men > 0) (b.data.arrivals && b.data.arrivals[c.unit] !== undefined ? b.late : b.reserve)[c.unit].push(c);
  b.pool = { archers: b.reserve.archers.length, menAtArms: b.reserve.menAtArms.length, cart: b.data.deploy.pool.cart };
  const archers = host.companies.filter(c => c.unit === 'archers');
  // Quivers first, in equal shares; what is over rides in the carts.
  const full = archers.reduce((n, c) => n + c.men * (RANKS[c.rank] || RANKS.archer).quiver, 0);
  b.share = full ? min(1, host.arrows / full) : 0;
  b.cartLoad = b.pool.cart ? floor(max(0, host.arrows - full) / b.pool.cart) : 0;
  b.stakeTotal = Math.round(archers.reduce((n, c) => n + c.men, 0) * stakesPerMan(b) * (host.stakes ?? 1)) + (stakesPerMan(b) ? host.extraStakes || 0 : 0);
}

export const stakesPlanted = b => rebuildStakes(b);
function rebuildStakes(b) {
  b.stakeHash.clear();
  for (const s of b.stakes) b.stakeHash.add(s);
}

// ---------------------------------------------------------------- deployment
// The player places the army before the first wave. Everything here is undoable.
const faceFor = x => clamp(x / 190, -.35, .35);
export const stakesLeft = b => b.stakeTotal - b.stakes.length;

export function canPlace(b, unit, x, z, ignore = null) {
  const D = b.data.deploy, f = b.field;
  if (unit === 'stakes') {
    if (!b.stakeTotal) return 'The archers carry no stakes yet.';
    if (z < D.stakeZone[0] || z > D.stakeZone[1]) return b.data.pits ? 'Pits go in front of the line, on the slope.' : 'Stakes go in front of the line, between 60 m out and the line itself.';
    if (abs(x) > f.halfWidth(z)) return 'That is in the woods.';
    return null;
  }
  if ((b.pool[unit] ?? 0) <= 0 && !ignore) return 'None left to place.';
  if (z < D.zone[0] || z > D.zone[1]) return 'Keep the army within the English end of the field.';
  const def = ENGLISH[unit], half = def && def.men ? ceil(def.men / def.ranks) * def.spacing / 2 : 2;
  if (abs(x) + half > f.halfWidth(z) + 2) return 'That is in the woods.';
  for (const c of b.companies) {
    if (c === ignore || c.household) continue;
    if (abs(c.x - x) < (c.front / 2 + half + D.gap) && abs(c.z - z) < 4) return 'Too close to another company.';
  }
  for (const k of b.carts) if (k !== ignore && hypot(k.x - x, k.z - z) < 4) return 'Too close to a cart.';
  return null;
}

export function place(b, unit, x, z, face = faceFor(x)) {
  if (canPlace(b, unit, x, z)) return null;
  b.pool[unit]--;
  if (unit === 'cart') {
    const k = { id: b.ids++, x, z, arrows: b.host ? b.cartLoad : ENGLISH.cart.arrows, alive: true, piece: 'cart' };
    b.carts.push(k);
    return k;
  }
  const c = addCompany(b, { unit, x, z, face, stakes: false, from: b.reserve?.[unit].shift() });
  c.homeFace = face;
  return c;
}

export function movePiece(b, piece, x, z, face) {
  const unit = piece.piece === 'cart' ? 'cart' : piece.unit;
  if (canPlace(b, unit, x, z, piece)) return false;
  piece.x = x; piece.z = z;
  if (piece.piece !== 'cart') {
    piece.homeX = x; piece.homeZ = z;
    piece.face = piece.homeFace = face ?? faceFor(x);
    piece.sector = x < -12 ? 0 : x > 12 ? 2 : 1;
  }
  return true;
}

export function removePiece(b, piece) {
  if (piece.household) return false;
  if (piece.piece === 'cart') { b.carts = b.carts.filter(k => k !== piece); b.pool.cart++; return true; }
  b.companies = b.companies.filter(c => c !== piece);
  b.pool[piece.unit]++;
  if (piece.from) { b.reserve[piece.unit].push(piece.from); b.reserve[piece.unit].sort((p, q) => b.host.companies.indexOf(p) - b.host.companies.indexOf(q)); }
  return true;
}

// Plant a double row of stakes along a drawn line, as far as the stakes last.
export function stakeLine(b, x1, z1, x2, z2, gap = b.data.deploy.stakeSpacing) {
  const len = hypot(x2 - x1, z2 - z1);
  const n = max(1, floor(len / gap) + 1);
  const ux = len ? (x2 - x1) / len : 1, uz = len ? (z2 - z1) / len : 0;
  // Rows sit one behind the other, offset by half a gap; the second row is towards the English.
  let nx = -uz, nz = ux;
  if (nz < 0) { nx = -nx; nz = -nz; }
  const lean = atan2(nx, nz);
  const placed = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    if (stakesLeft(b) <= 0) break;
    const t = (i + row * .5) * gap;
    if (t > len + gap * .5 + .01 && n > 1) continue;
    const x = x1 + ux * t + nx * row * 1.1, z = z1 + uz * t + nz * row * 1.1;
    if (canPlace(b, 'stakes', x, z)) continue;
    if (b.stakes.some(o => abs(o.x - x) < .45 && abs(o.z - z) < .45)) continue;
    const st = { id: b.ids++, x, z, hits: 0, alive: true, lean: clamp(lean, -.6, .6) };
    b.stakes.push(st); placed.push(st);
  }
  rebuildStakes(b);
  return placed;
}

export function removeStakes(b, list) {
  const gone = new Set(list);
  b.stakes = b.stakes.filter(s => !gone.has(s));
  rebuildStakes(b);
}

export function removeStakesNear(b, x, z, r = 2) {
  const before = b.stakes.length;
  b.stakes = b.stakes.filter(s => hypot(s.x - x, s.z - z) > r);
  rebuildStakes(b);
  return before - b.stakes.length;
}

// The historical layout: archers on the wings and between the divisions, stakes in front.
export function historicalDeployment(b) {
  for (const c of [...b.companies]) if (!c.household) removePiece(b, c);
  for (const k of [...b.carts]) removePiece(b, k);
  b.stakes.length = 0;
  for (const spec of b.data.army) {
    const c = place(b, spec.unit, spec.x, spec.z, spec.face || 0);
    if (c && spec.unit === 'archers') {
      const w = c.front + 8, z = c.z - b.data.stakeGap;
      const per = ceil(c.men * stakesPerMan(b) * (b.host?.stakes ?? 1) / 2);
      if (per && b.stakeTotal) stakeLine(b, c.x - w / 2, z, c.x + w / 2, z, w / per);
    }
  }
  for (const k of b.data.carts) place(b, 'cart', k.x, k.z);
}

export function deployReady(b) {
  if (b.companies.filter(c => !c.household).length === 0) return 'Place at least one company.';
  return null;
}

// Selecting a piece on the field.
export function pieceAt(b, x, z) {
  let best = null, bd = 6;
  for (const c of b.companies) {
    if (c.men <= 0) continue;
    const d = hypot(c.x - x, (c.z + .7) - z) - c.front / 2 * .6;
    if (d < bd) { bd = d; best = c; }
  }
  for (const k of b.carts) { const d = hypot(k.x - x, k.z - z); if (d < min(bd, 3)) { bd = d; best = k; } }
  return best;
}

function addCompany(b, spec) {
  // A company from the campaign roll comes as it is: its name, its men, its training and its years.
  const from = spec.from, rank = from?.rank || 'archer';
  const def = from && spec.unit === 'archers' ? { ...ENGLISH.archers, skill: RANKS[rank].skill } : ENGLISH[spec.unit];
  const men = from?.men ?? spec.men ?? def.men, start = from ? def.men : men;
  const c = {
    id: b.ids++, unit: spec.unit, def, x: spec.x, z: spec.z, face: spec.face || 0,
    men, start, from, name: from?.name, shire: from?.shire, season: from?.season || 0, kills: 0, morale: 1, state: 'line', order: 'atWill', arrowhead: 'broadhead',
    arrows: def.arrows ? def.arrows * men : 0, maxArrows: def.arrows ? def.arrows * men : 0,
    stamina: ARCHERY.stamina.max, carry: 0, volleyCooldown: 0, lastShot: -99, target: null,
    sector: spec.x < -12 ? 0 : spec.x > 12 ? 2 : 1, engaged: 0, swing: 0, paged: false,
    meleeTarget: null, homeX: spec.x, homeZ: spec.z, rank,
  };
  if (from && def.arrows) {
    c.arrows = floor(men * RANKS[rank].quiver * b.share); c.maxArrows = men * RANKS[rank].quiver;
    c.wind = b.host.vigour ?? 1; c.stamina *= c.wind;
  }
  c.front = ceil(start / def.ranks) * def.spacing;
  c.homeFace = c.face;
  b.companies.push(c);
  if (spec.unit === 'archers' && spec.stakes !== false) plantStakes(b, c, men * stakesPerMan(b));
  return c;
}

// Two staggered rows of stakes across the company's front.
function plantStakes(b, c, n) {
  const gap = b.data.stakeGap, perRow = ceil(n / 2), w = c.front + 8;
  for (let k = 0; k < n; k++) {
    const row = k % 2, i = floor(k / 2);
    const x = c.x - w / 2 + (i + .25 + row * .5) * (w / perRow);
    b.stakes.push({ id: b.ids++, x, z: c.z - gap - row * 1.1, hits: 0, alive: true, company: c.id, lean: c.face });
  }
}

// Where each man of a company stands, for drawing and melee. Dead men are dropped from the back.
export function companySlots(c, out = []) {
  out.length = 0;
  const per = ceil(c.start / c.def.ranks), sp = c.def.spacing;
  const ca = cos(c.face), sa = sin(c.face);
  for (let i = 0; i < c.men; i++) {
    const rank = floor(i / per), file = i % per;
    const lx = (file - (per - 1) / 2) * sp + (rank % 2) * sp * .5, lz = rank * 1.4;
    out.push({ x: c.x + lx * ca + lz * sa, z: c.z - lx * sa + lz * ca });
  }
  return out;
}

// ---------------------------------------------------------------- waves
// Calling the next wave while the last is still on the field is allowed once every man of it
// has come on; it earns a few crowns for the nerve.
// The held wave still pays, and spent shafts still come in: only the council is given up for the nerve.
// Not offered while friends are due to join when this wave is beaten.
const joining = (b, unit) => b.late?.[unit].length && b.data.arrivals[unit] <= b.wave;
export const canCallEarly = b => b.phase === 'battle' && !b.pending.length && !!b.data.waves[b.wave + 1] && !Object.keys(b.late || {}).some(u => joining(b, u));
export function startWave(b) {
  if (b.phase === 'over') return false;
  if (b.phase === 'battle' && !canCallEarly(b)) return false;
  const early = b.phase === 'battle';
  b.wave++;
  const w = b.data.waves[b.wave];
  if (!w) return false;
  if (early) { earn(b, ECONOMY.earlyBonus + ECONOMY.waveBonus); gather(b); b.stats.early = (b.stats.early || 0) + 1; }
  b.phase = 'battle';
  rebuildStakes(b);
  for (const c of b.companies) c.sector = c.household ? 1 : c.x < -12 ? 0 : c.x > 12 ? 2 : 1;
  b.weather = b.data.weather[b.wave] || b.weather;
  b.waveStart = b.t;
  b.pending = w.groups.map((g, i) => ({ ...g, index: i, at: b.t + (g.delay || 0) }));
  // Riders caught away from their places by a sudden advance (sim/choices.js) make a thinner charge.
  if (b.riders) for (const g of b.pending) if (g.type === 'mountedMaa') g.count = Math.round(g.count * b.riders);
  b.rush = null;
  b.events.push({ type: 'wave', wave: b.wave, name: w.name, early });
  return true;
}

function spawnGroup(b, spec, attachTo) {
  let def = FRENCH[spec.type];
  // `grit` makes tougher men of the same kind, for a battle that goes on past its history (data/endless.js).
  if (spec.grit > 1) def = { ...def, skill: def.skill * spec.grit, wounds: Math.round(def.wounds * (1 + (spec.grit - 1) * .7)) };
  const g = {
    id: b.ids++, type: spec.type, def, mounted: def.mounted, agents: [], x: spec.x ?? (spec.rear ? b.data.baggage.x : 0), z: 0,
    cohesion: 1, gait: 0, gaitT: 0, speed: 0, broken: false, drift: 0, aim: spec.aim || 'auto', targetX: spec.x ?? 0,
    rear: !!spec.rear, wave: b.wave, alive: 0, grit: max(1, spec.grit || 1),
  };
  const n = spec.count;
  let cols = def.mounted ? min(n, 12) : min(n, ceil(sqrt(n * 2.2)));
  // On a track the column narrows to fit it.
  if (spec.route && b.routes[spec.route]) cols = min(cols, floor((b.routes[spec.route].width - 2) / (def.mounted ? 2.1 : 1.05)));
  const dx = def.mounted ? 2.1 : 1.05, dz = def.mounted ? 4 : 1.25;
  const z0 = spec.rear ? b.data.baggage.z + 25 : -(spec.start ?? b.data.field.depth);
  g.z = z0;
  g.route = !spec.rear && spec.route ? b.routes[spec.route] : null;
  if (g.route) { g.x = g.route.pts[0].x; g.z = g.route.pts[0].z; g.targetX = g.route.end.x; }
  if (attachTo) { g.x = attachTo.x; g.z = attachTo.z; }
  for (let k = 0; k < n; k++) {
    const row = floor(k / cols), col = k % cols, inRow = min(cols, n - row * cols);
    let sx = (col - (inRow - 1) / 2) * dx + (r01(b) - .5) * .4;
    let sz = -row * dz - (r01(b)) * .5;
    if (attachTo) { sx = (k - (n - 1) / 2) * 6; sz = -1.5; }
    if (spec.rear) sz = -sz;
    const a = {
      id: b.ids++, group: g, def, type: spec.type, mounted: def.mounted, x: g.x + sx, z: g.z + sz, sx, sz,
      vx: 0, vz: 0, speed: 0, heading: spec.rear ? PI : 0, wounds: def.wounds, horseWounds: def.mounted ? Math.round(CAVALRY.horseWounds * (1 + (g.grit - 1) * .7)) : 0,
      stamina: 100, morale: 1, supp: 0, state: 'advance', t: 0, swing: r01(b) * MELEE.interval, reload: r01(b) * 5,
      lastObstacle: 0, crowd: 0, hit: 0, rs: sz,
    };
    if (g.route) {
      // Stand in column on the track, the front rank `from` metres along it, the rest strung back behind.
      const s = (spec.from || 0) + sz, p = g.route.at(max(0, s)), back = min(0, s);
      a.x = p.x + sx * p.uz + back * p.ux; a.z = p.z - sx * p.ux + back * p.uz;
      a.heading = atan2(p.ux, p.uz); a.rs = s;
      // Men in plate who join partway down the track have already slogged through the mud to get there.
      if (def.weight === 'plate' && !def.mounted) a.stamina -= (spec.from || 0) * SOIL.slog;
    }
    if (spec.tired) a.stamina = max(10, a.stamina - spec.tired);
    g.agents.push(a); b.agents.push(a);
  }
  g.alive = n;
  g.halfFront = max(1, ...g.agents.map(a => abs(a.sx)));
  b.frenchStart += n;
  b.groups.push(g);
  if (!g.route) chooseTarget(b, g);
  b.events.push({ type: 'group', id: g.id, kind: spec.type, count: n });
  return g;
}
const r01 = b => b.r();
// Prisoners who take up arms behind the line (sim/choices.js).
export const spawnRising = (b, count) => spawnGroup(b, { type: 'risen', count, rear: true });

// The French plan: riders aim at the strongest archer company on their wing,
// foot aim at the English men-at-arms, raiders at the baggage.
function chooseTarget(b, g) {
  if (g.rear) { g.targetX = b.baggage.x; return; }
  const live = b.companies.filter(c => c.state !== 'broken' && c.men > 0);
  let pick = null;
  if (g.mounted && (g.aim === 'left' || g.aim === 'right')) {
    const side = g.aim === 'left' ? -1 : 1;
    for (const c of live) if (c.unit === 'archers' && Math.sign(c.x) === side && (!pick || c.men > pick.men)) pick = c;
  } else if (g.aim !== 'centre' && g.route) {
    for (const c of live) if (!c.household && (!pick || abs(c.x - g.x) < abs(pick.x - g.x))) pick = c;
  } else {
    for (const c of live) if (c.unit === 'menAtArms' && (!pick || abs(c.x - g.x) < abs(pick.x - g.x))) pick = c;
    if (!pick) for (const c of live) if (!pick || abs(c.x - g.x) < abs(pick.x - g.x)) pick = c;
  }
  g.targetX = pick ? pick.x : 0;
}

// ---------------------------------------------------------------- orders
export function setOrder(b, which, order) {
  for (const c of b.companies) if ((which === 'all' || which === c.id) && c.unit === 'archers' && c.state === 'line') c.order = order;
}
export function setArrowhead(b, which, head) {
  for (const c of b.companies) if ((which === 'all' || which === c.id) && c.unit === 'archers') c.arrowhead = head;
}

// A commanded volley: every ready archer company in range looses on one point.
export function volleyAt(b, x, z) {
  let total = 0;
  for (const c of b.companies) {
    if (c.unit !== 'archers' || c.state !== 'line' || c.volleyCooldown > 0 || c.arrows <= 0 || c.men <= 0) continue;
    const range = hypot(x - c.x, z - c.z);
    if (range > maxRange(c)) continue;
    const n = min(c.men, c.arrows);
    loose(b, c, x, z, n, 'volley');
    c.volleyCooldown = ARCHERY.volleyRecover;
    total += n;
  }
  if (total) b.events.push({ type: 'volley', x, z, arrows: total });
  return total;
}

// Where a volley would do most good now: the leading French of the kind asked for, led by the
// arrows' flight. One tap on a phone, so the player need not chase horsemen with a thumb.
export function volleyTarget(b, want = () => true) {
  let lead = null;
  for (const a of b.agents) {
    if (!isActive(a) || a.state === 'rout' || a.state === 'down' || a.z < -190 || a.z > -20 || !want(a)) continue;
    if (!lead || a.z > lead.z) lead = a;
  }
  if (!lead) return null;
  // The middle of the men around the leader, not the leader alone.
  let x = 0, z = 0, vx = 0, vz = 0, n = 0;
  for (const a of b.agents) {
    if (!isActive(a) || a.state === 'rout' || !want(a) || hypot(a.x - lead.x, a.z - lead.z) > 14) continue;
    x += a.x; z += a.z; vx += a.vx; vz += a.vz; n++;
  }
  x /= n; z /= n; vx /= n; vz /= n;
  const t = ARCHERY.flightTime(hypot(x, z));
  return { x: x + vx * t, z: min(-8, z + vz * t), n };
}
export const volleyReady = b => b.companies.some(c => c.unit === 'archers' && c.state === 'line' && c.men > 0 && c.arrows > 0 && c.volleyCooldown <= 0);

// One company looses together where its best archer has just shot.
export function companyVolley(b, c, x, z) {
  if (!c || c.unit !== 'archers' || c.state !== 'line' || c.volleyCooldown > 0 || c.arrows <= 0 || c.men <= 1) return 0;
  const range = hypot(x - c.x, z - c.z);
  if (range > maxRange(c)) return 0;
  const n = min(c.men - 1, c.arrows);
  loose(b, c, x, z, n, 'volley');
  c.volleyCooldown = ARCHERY.volleyRecover;
  return n;
}

// The archers drop their bows and go in with mallets and swords.
export function meleeAvailable(b) {
  for (const g of b.groups) {
    if (g.mounted || g.alive === 0) continue;
    let sum = 0, n = 0, contact = 0;
    for (const a of g.agents) if (isActive(a)) { sum += a.stamina; n++; if (a.state === 'melee') contact++; }
    if (n && contact && sum / n < MELEE.chargeUnlock) return g;
  }
  return null;
}
// `press` sends them at men who still have breath, which costs them dear.
export function meleeCharge(b, which = 'all', press = null) {
  const g = meleeAvailable(b) || press;
  if (!g) return 0;
  let n = 0;
  for (const c of b.companies) {
    if (c.unit !== 'archers' || c.state !== 'line' || c.men <= 0) continue;
    if (which !== 'all' && which !== c.id) continue;
    c.state = 'melee'; c.meleeTarget = g; n++;
  }
  if (n) {
    let breath = 0, m = 0;
    for (const a of g.agents) if (isActive(a) && a.state !== 'rout') { breath += a.stamina; m++; }
    b.rush ??= { breath: breath / max(1, m), lost: 0, felled: 0 };
    b.events.push({ type: 'charge', companies: n });
  }
  return n;
}
export function recall(b, which = 'all') {
  for (const c of b.companies) if ((which === 'all' || which === c.id) && c.state === 'melee') { c.state = 'line'; c.meleeTarget = null; }
}

// ---------------------------------------------------------------- archery
const rankOf = c => RANKS[c.rank] || RANKS.archer;
const quiverOf = c => (c.def.arrows ? (RANKS[c.rank] || RANKS.archer).quiver : 0);
const maxRange = c => rankOf(c).range;

function loose(b, c, x, z, n, mode) {
  const range = max(5, hypot(x - c.x, z - c.z));
  const tired = c.stamina < ARCHERY.stamina.tiredBelow;
  const spread = tired ? ARCHERY.stamina.tiredSpread : 1;
  const t = ARCHERY.flightTime(range);
  const flight = {
    id: b.ids++, from: c.id, sx: c.x, sz: c.z, x, z, range, n, head: c.arrowhead, mode, pen: rankOf(c).pen,
    a: (mode === 'volley' ? ARCHERY.zoneDepth(range) : ARCHERY.aimedDepth(range)) / 2 * spread,
    w: (mode === 'volley' ? ARCHERY.zoneWidth(min(c.front, 20), range) : ARCHERY.aimedWidth(range)) / 2 * spread,
    land: b.t + t, t,
  };
  b.flights.push(flight);
  c.arrows -= n;
  c.stamina = max(0, c.stamina - ARCHERY.stamina.cost[mode] * n / max(1, c.men));
  c.lastShot = b.t;
  b.stats.arrows += n;
  b.events.push({ type: 'loose', flight });
}

function nearestTarget(b, c) {
  let best = null, bd = maxRange(c);
  for (const a of b.agents) {
    if (!isActive(a) || a.state === 'rout') continue;
    const d = hypot(a.x - c.x, a.z - c.z);
    if (d < bd) { bd = d; best = a; }
  }
  return best;
}

function archery(b, c, dt) {
  c.volleyCooldown = max(0, c.volleyCooldown - dt);
  const resting = b.t - c.lastShot > 1.5;
  if (resting) c.stamina = min(ARCHERY.stamina.max * (c.wind ?? 1), c.stamina + ARCHERY.stamina.recoverPerSec * dt);
  if (c.order === 'hold' || c.order === 'volley' || c.arrows <= 0 || c.men <= 0) { c.carry = 0; return; }
  if (!c.target || !isActive(c.target) || c.target.state === 'rout' || b.r() < dt * .5) c.target = nearestTarget(b, c);
  if (!c.target) { c.carry = 0; return; }
  let interval = (ARCHERY.interval[c.order] || ARCHERY.interval.atWill) * rankOf(c).interval * SEASONS[c.season || 0].interval;
  if (c.stamina < ARCHERY.stamina.tiredBelow) interval /= ARCHERY.stamina.tiredRate;
  if (c.morale < MORALE.waverAt) interval /= MORALE.waverRate;
  c.carry += c.men * dt / interval;
  const batch = max(3, floor(c.men / 5));
  if (c.carry < batch) return;
  const n = min(floor(c.carry), c.arrows);
  c.carry -= n;
  const a = c.target, range = hypot(a.x - c.x, a.z - c.z), t = ARCHERY.flightTime(range);
  loose(b, c, a.x + a.vx * t, a.z + a.vz * t, n, c.order === 'rapid' ? 'rapid' : 'atWill');
}

function penetration(head, a, range, fromX, fromZ, horse) {
  const T = ARROWHEADS[head];
  if (horse) {
    if (a.def.barding === 'none') return T.horseFlank;
    // Head-on: the arrow travels against the horse's motion.
    const dx = a.x - fromX, dz = a.z - fromZ, d = hypot(dx, dz) || 1;
    const v = hypot(a.vx, a.vz);
    if (v < .5) return T.horseFlank;
    const along = -(dx * a.vx + dz * a.vz) / (d * v);
    return along > .82 ? T.horseFront : T.horseFlank;
  }
  if (a.def.armour === 'plate') return range < ARCHERY.nearRange ? T.plateNear : range > ARCHERY.farRange ? T.plateFar : (T.plateNear + T.plateFar) / 2;
  return T[a.def.armour] ?? T.jack;
}

function land(b, f) {
  const near = b.hash.near(f.x, f.z, max(f.a, f.w) + 2, b._near);
  const zoneArea = PI * f.a * f.w;
  // The zone's long axis follows the line of the shot.
  const dx = f.x - f.sx, dz = f.z - f.sz, d = hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
  const srcX = f.sx;
  b.by = f.from;
  let hits = 0, wounds = 0;
  for (const a of near) {
    if (!isActive(a)) continue;
    const rx = a.x - f.x, rz = a.z - f.z;
    const along = rx * ux + rz * uz, across = -rx * uz + rz * ux;
    const e = (along / f.a) ** 2 + (across / f.w) ** 2;
    if (e > 1.6) continue;
    // Suppression reaches a little past the zone's edge.
    const sup = f.n * PI * ARCHERY.suppressRadius ** 2 / zoneArea * ARCHERY.suppressPerArrow * (e > 1 ? .4 : 1);
    a.supp = min(2, a.supp + sup);
    const side = Math.sign(a.x - srcX);
    a.group.drift += side * sup * ARCHERY.drift / max(1, a.group.alive) * 6;
    // Arrows falling all around shake men; plate on foot shrugs most of it off.
    const nerve = a.mounted ? 1 : a.def.armour === 'plate' ? .15 : 1;
    a.morale -= MORALE.hitShock * min(4, f.n * .5 / zoneArea * 10) * nerve;
    if (e > 1) continue;
    const area = a.mounted ? ARCHERY.targetArea.horse : ARCHERY.targetArea.man;
    const k = poisson(b.r, f.n * area / zoneArea);
    for (let i = 0; i < k && isActive(a); i++) {
      hits++;
      const onHorse = a.mounted && b.r() > ARCHERY.riderShare;
      // A marked leader is ringed by his household and hard to reach with a falling volley.
      const kept = a === b.leader ? LEADERS.household : 1;
      let pen = kept * min(.95, penetration(f.head, a, f.range, f.sx, f.sz, onHorse) * (f.pen || 1));
      // A pavise turns arrows that come from in front of the man carrying it.
      if (a.def.pavise && a.state !== 'rout') {
        const hx = sin(a.heading), hz = cos(a.heading), sx = f.sx - a.x, sz = f.sz - a.z, sd = hypot(sx, sz) || 1;
        if ((sx * hx + sz * hz) / sd > .5) pen *= a.def.pavise;
      }
      if (b.r() < pen) {
        wounds++;
        if (onHorse) woundHorse(b, a); else woundMan(b, a, 'arrow');
      }
    }
  }
  b.stats.hits += hits; b.stats.wounds += wounds;
  b.spent = (b.spent || 0) + f.n - hits;
  // Shafts that miss stick in the ground; the renderer draws a few of them.
  b.events.push({ type: 'land', flight: f, hits, wounds });
}

// ---------------------------------------------------------------- the player's own bow
// The player stands in one company's front rank and shoots one arrow at a time. The flight is
// flown by the caller (fps/ballistics.js); these two functions take the arrow from the company's
// quiver and apply a hit. One aimed arrow from a full draw does what several random volley
// arrows do: two wounds, three at close range with a bodkin or a heavy bow, so a knight in
// plate falls to one or two good shots. A short draw wounds once, and broadheads glance off
// plate at range.
export function playerLoose(b, c) {
  if (!c || c.unit !== 'archers' || c.men <= 0 || c.arrows <= 0 || c.state === 'broken') return false;
  c.arrows--;
  b.stats.arrows++;
  b.stats.ownArrows = (b.stats.ownArrows || 0) + 1;
  return true;
}
export function playerHit(b, c, a, { draw = 1, range = 50, height = 1.2, perfect = false } = {}) {
  if (!isActive(a)) return 'miss';
  b.stats.hits++;
  const head = c ? c.arrowhead : 'bodkin', pen = c ? rankOf(c).pen : 1;
  const onHorse = a.mounted && height < 1.75;
  b.by = c?.id;
  const full = draw >= .85, close = range < ARCHERY.nearRange;
  let result;
  if (onHorse) {
    // Barding turns a glancing shot from the front, never a full draw.
    if (a.def.barding === 'front' && !full && b.r() > ARROWHEADS[head].horseFront * 1.6) result = 'glance';
    else {
      a.horseWounds -= perfect ? 4 : full ? 2 : 1; a.hit = b.t;
      if (a.horseWounds <= 0) { a.horseWounds = 1; woundHorse(b, a); result = a.state === 'bolt' ? 'bolt' : 'horse'; }
      else result = 'wound';
    }
  } else {
    const plate = a.def.armour === 'plate';
    let n = full ? 2 : 1;
    if (close && full && (head === 'bodkin' || pen >= 1.5)) n++;
    if (plate && head === 'broadhead' && !close && b.r() < .5) n = 0;
    if (plate && range > ARCHERY.farRange && b.r() < .5) n = 0;
    if (a.def.pavise && a.state !== 'rout') {
      const hx = sin(a.heading), hz = cos(a.heading), sx = c ? c.x - a.x : 0, sz = c ? c.z - a.z : 1, sd = hypot(sx, sz) || 1;
      if ((sx * hx + sz * hz) / sd > .5 && b.r() > .3) n = 0;
    }
    // Loosed at the very top of the draw, the arrow flies clean and strikes with all the bow's weight.
    if (perfect && !a.def.pavise) n = max(n, 2) + 2;
    if (!n) result = 'glance';
    else {
      for (let i = 0; i < n && isActive(a) && a.state !== 'dead'; i++) woundMan(b, a, 'arrow');
      result = a.state === 'dead' ? 'kill' : 'wound';
      a.morale -= MORALE.hitShock * 8;
    }
  }
  if (result !== 'glance') { b.stats.wounds++; b.stats.ownHits = (b.stats.ownHits || 0) + 1; }
  if (result === 'kill' || result === 'horse') b.stats.ownKills = (b.stats.ownKills || 0) + 1;
  b.events.push({ type: 'playerHit', id: a.id, result, x: a.x, z: a.z });
  if (result === 'kill' || result === 'horse' || result === 'bolt') {
    if (c) c.morale = min(1, c.morale + LEADERS.cheer);
    if (a === b.leader) leaderDown(b, true);
  }
  return result;
}

// ---------------------------------------------------------------- the men who lead each attack
// Each wave has one or two leaders, listed in the data. When one comes into bowshot he is marked
// for the player's own bow. Bring him down and the men he leads lose heart; miss the chance and
// the attack comes on as it would have. Only the game calls these, so the sim runs the same without them.
export function callLeader(b) {
  if (b.phase !== 'battle' || b.leader) return null;
  const list = b.data.waves[b.wave].leaders || [];
  if (b.leaderWave !== b.wave) { b.leaderWave = b.wave; b.leaderNext = 0; }
  const spec = list[b.leaderNext];
  if (!spec) return null;
  let best = null;
  for (const a of b.agents) {
    if (!isActive(a) || a.type !== spec.type || a.state !== 'advance' || a.group.wave !== b.wave) continue;
    if (spec.route && a.group.route?.points !== b.data.routes[spec.route].points) continue;
    if (a.z < -LEADERS.from || a.z > -LEADERS.tooClose) continue;
    if (!best || a.z > best.z) best = a;
  }
  if (!best) return null;
  b.leaderNext++;
  b.leader = best; best.leader = spec;
  // Better horsed than the men behind him, but one perfect arrow is still enough.
  if (best.mounted) { best.horseWounds += LEADERS.extraWounds; best.wounds += LEADERS.extraWounds; }
  b.events.push({ type: 'leader', id: best.id, name: spec.name });
  return best;
}
// Has the marked man fallen to someone else, reached the line, or turned back?
export function watchLeader(b) {
  const a = b.leader;
  if (!a) return;
  if (!isActive(a) || a.type === 'thrown' || a.state === 'bolt') leaderDown(b, false);
  else if (a.state === 'rout' || a.state === 'melee' || a.state === 'refuse' || b.phase !== 'battle') {
    b.events.push({ type: 'leaderGone', id: a.id, name: a.leader.name, reached: a.state === 'melee' });
    b.leader = null;
  }
}
function leaderDown(b, own) {
  const a = b.leader, g = a.group;
  b.leader = null;
  if (own) {
    earn(b, LEADERS.bounty);
    b.stats.leaders = (b.stats.leaders || 0) + 1;
    // The men beside him see it happen. The rest of the column rides on with a little less heart.
    for (const o of g.agents) if (isActive(o) && o !== a) {
      const felt = (hypot(o.x - a.x, o.z - a.z) < LEADERS.near ? 1 : LEADERS.far) / (g.grit || 1);
      o.morale -= LEADERS.shock * felt; o.supp = min(2, o.supp + .5 * felt);
    }
    g.cohesion = max(0, g.cohesion - LEADERS.cohesion);
  }
  b.events.push({ type: 'leaderDown', id: a.id, name: a.leader.name, own, x: a.x, z: a.z, crowns: own ? LEADERS.bounty : 0 });
}

function woundHorse(b, a) {
  a.horseWounds--;
  a.hit = b.t;
  if (a.horseWounds > 0) return;
  if (b.r() < CAVALRY.boltChance && a.state !== 'refuse') {
    a.state = 'bolt'; a.t = CAVALRY.boltTime;
    const ang = (b.r() < .5 ? -1 : 1) * (PI * .5 + b.r() * PI * .5);
    a.boltX = sin(ang); a.boltZ = -cos(ang);
    b.events.push({ type: 'bolt', id: a.id });
  } else horseFalls(b, a, 'arrow');
}

function horseFalls(b, a, cause) {
  const g = a.group;
  b.corpses.push({ id: a.id, x: a.x, z: a.z, heading: a.heading, kind: 'horse', cause });
  b.obstacleHash.add({ x: a.x, z: a.z, r: 1.6, id: a.id });
  b.events.push({ type: 'horseDown', id: a.id, x: a.x, z: a.z, cause });
  g.cohesion = max(0, g.cohesion - CAVALRY.cohesionLossPerRider);
  shock(b, a.x, a.z, MORALE.impaleRadius, cause === 'stake' ? MORALE.impaleShock : MORALE.impaleShock * .5);
  // The rider is thrown and gets up on foot, unless the fall killed him.
  if (cause === 'stake' && b.r() < .35) { a.mounted = false; killMan(b, a, 'thrown'); return; }
  a.mounted = false; a.def = FRENCH.thrown; a.type = 'thrown'; a.state = 'down'; a.t = CAVALRY.thrownStand;
  a.stamina = a.group.def.weight === 'plate' ? CAVALRY.thrownStamina : 70; a.speed = 0; a.vx = a.vz = 0;
  a.wounds = min(a.wounds, a.group.def.wounds);
}

function woundMan(b, a, cause) {
  a.wounds--; a.hit = b.t;
  if (a.wounds <= 0) killMan(b, a, cause);
}

function killMan(b, a, cause) {
  if (a.mounted) {  // horse and rider both down
    b.corpses.push({ id: a.id, x: a.x, z: a.z, heading: a.heading, kind: 'horse', cause });
    b.obstacleHash.add({ x: a.x, z: a.z, r: 1.6, id: a.id });
    a.mounted = false;
  }
  a.state = 'dead';
  a.group.alive--;
  if (cause === 'arrow' || cause === 'melee') credit(b);
  b.stats.frenchKilled++;
  b.frenchLost++;
  earn(b, max(ECONOMY.minKill, a.def.ransom * ECONOMY.perKill));
  b.corpses.push({ id: -a.id, x: a.x, z: a.z, heading: a.heading, kind: 'man', cause });
  bodyHeap(b, a.x, a.z);
  b.events.push({ type: 'death', id: a.id, x: a.x, z: a.z, heading: a.heading, plate: a.def.armour === 'plate', cause });
  shock(b, a.x, a.z, MORALE.deathRadius, MORALE.deathShock);
}

// Three or more men down in one 2 m cell make a heap that horses go around.
function bodyHeap(b, x, z) {
  const k = b.field.index(x, z);
  if (k < 0) return;
  b.heaps = b.heaps || new Map();
  const n = (b.heaps.get(k) || 0) + 1;
  b.heaps.set(k, n);
  if (n === 3) {
    const cx = floor(x / 2) * 2 + 1, cz = floor(z / 2) * 2 + 1;
    b.obstacleHash.add({ x: cx, z: cz, r: 1.2, id: -k });
  }
}

function shock(b, x, z, radius, amount) {
  for (const o of b.hash.near(x, z, radius, b._near2)) if (isActive(o)) o.morale -= amount * (1 - hypot(o.x - x, o.z - z) / (radius + .01));
}

export const isActive = a => a.state !== 'dead' && a.state !== 'gone' && a.state !== 'captured';

// ---------------------------------------------------------------- movement
function soilSpeed(b, a) {
  const w = a.mounted ? 'horse' : a.def.weight === 'plate' ? 'plate' : 'light';
  return SOIL.speed[w][b.field.soil(a.x, a.z)] * (climbing(b, a) ? b.data.hill.speed[w] : 1);
}
// On the slope below a ridge (`hill` in the battle's data), and going up it.
const climbing = (b, a) => { const h = b.data.hill; return !!h && a.state !== 'rout' && a.z < h.top && a.z > h.foot; };

function moveAgent(b, a, dt) {
  const g = a.group, f = b.field;
  if (a.state === 'down') {
    a.t -= dt;
    // A man thrown far out in the field struggles back to his own lines, as the survivors of the charges did.
    if (a.t <= 0) a.state = a.type === 'thrown' && a.z < -CAVALRY.thrownWalkBack ? 'rout' : 'advance';
    return;
  }
  if (a.state === 'refuse') {
    a.t -= dt; a.speed = max(0, a.speed - 6 * dt);
    if (a.t <= 0) {
      // Turn along the stakes to look for a gap, or give up and go back.
      if (a.morale < .5 || b.r() < .3) a.state = 'rout';
      else { a.state = 'advance'; a.sx += (a.x < g.targetX ? -1 : 1) * 8; g.gait = min(g.gait, 1); }
    }
  }
  let tx, tz, top;
  if (a.state === 'rout') {
    // Men who come out of a town's gate run back in by it.
    const gate = b.data.gate;
    tx = gate && !g.rear && a.z < gate.z + 45 ? gate.x : a.x; tz = g.rear ? b.data.field.behind + 30 : -b.data.field.depth - 30;
    top = a.mounted ? 11 : 1.8;
  } else if (a.state === 'bolt') {
    a.t -= dt;
    tx = a.x + a.boltX * 20; tz = a.z + a.boltZ * 20; top = 12;
    if (a.t <= 0) { horseFalls(b, a, 'bolt'); return; }
  } else if (a.state === 'melee' || a.state === 'refuse') {
    tx = a.x; tz = a.z; top = 0;
  } else {
    // Keep station in the group's formation while it closes on its target.
    const lead = a.mounted ? 25 : 6;
    tx = g.x + a.sx; tz = a.z + (g.rear ? -lead : lead);
    let onRoute = false;
    if (g.route && !a.offRoute) {
      // Follow the track: aim a little way ahead along it, keeping this man's place across it.
      const rt = g.route, pr = rt.project(a.x, a.z, a.rs);
      a.rs = pr.s;
      if (pr.s >= rt.total - 1.5) { a.offRoute = true; if (!g.routeDone) { g.routeDone = true; g.x = rt.end.x; chooseTarget(b, g); } }
      else {
        // Offset across the track square to the chord from here to the aim point, so a sharp
        // bend never puts a man's aim point beside or behind him.
        const here = rt.at(pr.s), p = rt.at(pr.s + (a.mounted ? 12 : 5)), squeeze = min(1, (rt.half - .7) / g.halfFront);
        const lat = clamp(a.sx * squeeze, -rt.half + .7, rt.half - .7);
        let cx = p.x - here.x, cz = p.z - here.z;
        const cl = hypot(cx, cz) || 1; cx /= cl; cz /= cl;
        tx = p.x + lat * cz; tz = p.z - lat * cx; onRoute = true;
      }
    }
    if (onRoute) { /* the track decides */ }
    else if (g.rear) { tx = b.baggage.x + a.sx * .5; tz = b.baggage.z; }
    else if ((a.z > -1 || a.def.burner) && b.standard.alive) { tx = b.standard.x; tz = b.standard.z; }
    else if (a.z > -1) { tx = b.baggage.x; tz = b.baggage.z; }
    top = a.mounted ? CAVALRY.gaits[g.gait] : a.def.walk;
    if (a.def.shoot && a.z > -a.def.shoot.range * .85 - 8 * (a.id % 3)) top = 0;  // stand and shoot, inside their range of our line
    if (!a.mounted && a.def.weight === 'plate' && a.stamina < 15) top *= .6;
  }
  top *= soilSpeed(b, a);
  if (a.supp > .3 && !a.mounted) top *= .85;
  if (f.inWoods(a.x, a.z)) top *= a.mounted ? .2 : .5;
  if (f.inPool(a.x, a.z)) top *= a.mounted ? .4 : .35;
  // Steering: seek, plus separation from neighbours.
  let dx = tx - a.x, dz = tz - a.z;
  const d = hypot(dx, dz);
  if (d > .01) { dx /= d; dz /= d; } else { dx = dz = 0; }
  const near = b.hash.near(a.x, a.z, a.mounted ? 2.2 : 1.1, b._near);
  let px = 0, pz = 0, crowd = 0;
  for (const o of near) {
    if (o === a || !isActive(o)) continue;
    crowd++;
    const ox = a.x - o.x, oz = a.z - o.z, od = hypot(ox, oz) || .01;
    const want = (a.mounted || o.mounted) ? 2 : .9;
    if (od < want) { px += ox / od * (want - od); pz += oz / od * (want - od); }
  }
  a.crowd = crowd / (PI * (a.mounted ? 4.84 : 1.21));
  // Gait changes take longer in mud.
  const accel = a.mounted ? (CAVALRY.gaits[3] - CAVALRY.gaits[0]) / (3 * CAVALRY.gaitTime) * soilSpeed(b, a) : 1.5;
  a.speed = a.speed < top ? min(top, a.speed + accel * dt) : max(top, a.speed - 4 * dt);
  a.vx = dx * a.speed + px * 2; a.vz = dz * a.speed + pz * 2;
  if (!g.rear && a.state !== 'rout' && a.state !== 'bolt') a.vx += g.drift;
  const ox = a.x, oz = a.z;
  a.x += a.vx * dt; a.z += a.vz * dt;
  if (a.speed > .3) a.heading = atan2(a.vx, a.vz);
  // Stay out of the woods' interior; the edge is passable but slow.
  const hw = f.halfWidth(a.z) + 6;
  if (abs(a.x) > hw) a.x = Math.sign(a.x) * hw;
  // Churn the ground and pay for the walk.
  const moved = hypot(a.x - ox, a.z - oz);
  if (moved > 0) {
    const kind = a.mounted ? 'horse' : a.def.weight === 'plate' ? 'plate' : 'light';
    if (f.index(a.x, a.z) !== f.index(ox, oz)) f.churn(a.x, a.z, SOIL.churn[kind]);
    if (!a.mounted && a.def.weight === 'plate') {
      let drain = SOIL.stamina[f.soil(a.x, a.z)] * moved;
      if (a.supp > .3) drain *= 1.5;
      if (climbing(b, a)) drain += b.data.hill.breath * moved;
      a.stamina = max(0, a.stamina - drain);
    }
  }
  if (a.crowd > MELEE.crowdDensity) a.stamina = max(0, a.stamina - MELEE.crowdDrain * dt);
  // A spent man whose company has melted away gives up and wades back.
  if (a.state === 'advance' && a.stamina < 8 && (g.fighting ?? 99) < g.agents.length * .2 && b.r() < dt * .2) a.state = 'rout';
  // Any man stuck spent in the mud far from the English line gives up sooner or later.
  else if (a.state === 'advance' && !a.mounted && a.stamina < 4 && a.z < -35 && b.r() < dt * .08) a.state = 'rout';
  if (a.state === 'rout' && (a.z < -b.data.field.depth - 20 || a.z > b.data.field.behind + 20)) {
    a.state = 'gone'; g.alive--; b.stats.routed++; b.frenchLost++;
  }
  if (a.mounted) cavalryHazards(b, a, ox, oz);
}

function cavalryHazards(b, a, ox, oz) {
  if (!isActive(a) || !a.mounted) return;
  // Dead horses and heaps of men: swerve, or stumble at speed.
  for (const o of b.obstacleHash.near(a.x, a.z, 2.2, b._near2)) {
    if (o.id === a.id || o.id === a.lastObstacle) continue;
    a.lastObstacle = o.id;
    const chance = a.speed >= CAVALRY.gaits[2] ? CAVALRY.stumble.gallop : a.speed >= CAVALRY.gaits[1] ? CAVALRY.stumble.trot : 0;
    a.group.cohesion = max(0, a.group.cohesion - CAVALRY.cohesionLossPerSwerve);
    if (b.r() < chance) { b.events.push({ type: 'stumble', id: a.id }); horseFalls(b, a, 'stumble'); return; }
  }
  // Bolting horses barge through their own side.
  if (a.state === 'bolt') {
    for (const o of b.hash.near(a.x, a.z, 1.8, b._near2)) {
      if (o === a || !o.mounted || !isActive(o) || o.lastBarge === a.id) continue;
      o.lastBarge = a.id;
      if (b.r() < (o.speed >= CAVALRY.gaits[2] ? CAVALRY.stumble.gallop : CAVALRY.stumble.trot)) { horseFalls(b, o, 'barged'); }
    }
    return;
  }
  if (b.data.rideDown && a.speed > CAVALRY.gaits[1] && a.state === 'advance') rideDown(b, a);
  // Stakes, or the small pits dug at Crécy: a horse sees a stake and may refuse it, but never sees a pit.
  for (const s of b.stakeHash.near(a.x, a.z, 1.1, b._near2)) {
    if (!s.alive || a.state === 'refuse') continue;
    if (b.data.pits) {
      if (a.speed < CAVALRY.gaits[1] || a.state === 'rout' || a.lastPit === s.id) continue;
      a.lastPit = s.id;
      if (b.r() > b.data.pits.trip) continue;
      if (++s.hits >= b.data.pits.fills) { s.alive = false; b.events.push({ type: 'stakeBroken', id: s.id }); }
      b.stats.impaled++;
      b.events.push({ type: 'impale', id: a.id, stake: s.id, x: a.x, z: a.z });
      horseFalls(b, a, 'stake');
      return;
    }
    if (a.speed >= CAVALRY.stakeSpeed && a.state !== 'rout') {
      s.hits++; if (s.hits >= CAVALRY.stakeHits) { s.alive = false; b.events.push({ type: 'stakeBroken', id: s.id }); }
      b.stats.impaled++;
      b.events.push({ type: 'impale', id: a.id, stake: s.id, x: a.x, z: a.z });
      horseFalls(b, a, 'stake');
      return;
    }
    a.state = 'refuse'; a.t = CAVALRY.refuseTime[0] + b.r() * (CAVALRY.refuseTime[1] - CAVALRY.refuseTime[0]);
    a.x = ox; a.z = oz;
    return;
  }
}

// Riders who come up behind their own foot go over them, and lose their order doing it.
function rideDown(b, a) {
  for (const o of b.hash.near(a.x, a.z, 1.5, b._near2)) {
    if (o.mounted || !isActive(o) || o.type === 'thrown' || o.group === a.group || o.ridden === a.group.id) continue;
    o.ridden = a.group.id;
    a.group.cohesion = max(0, a.group.cohesion - CAVALRY.cohesionLossPerSwerve);
    a.speed *= .8;
    b.stats.ridden = (b.stats.ridden || 0) + 1;
    b.events.push({ type: 'ridden', id: o.id, x: o.x, z: o.z });
    if (b.r() < b.data.rideDown) woundMan(b, o, 'trampled');
    if (isActive(o)) o.morale -= .5;
  }
}
// A blow that falls on a patch of ground, such as a gun-stone: it hurts whoever is there and frightens far more.
export function blast(b, x, z, { radius = 3, wounds = 2, fear = .3, reach = 14 } = {}) {
  let hit = 0;
  for (const a of b.agents) {
    if (!isActive(a)) continue;
    const d = hypot(a.x - x, a.z - z);
    if (d < reach) { a.morale -= fear * (1 - d / reach) * (a.mounted ? 1.4 : 1); a.group.cohesion = max(0, a.group.cohesion - .01); }
    if (d > radius) continue;
    hit++;
    if (a.mounted) { a.horseWounds = 1; woundHorse(b, a); } else for (let i = 0; i < wounds && a.state !== 'dead'; i++) woundMan(b, a, 'gun');
  }
  return hit;
}

// ---------------------------------------------------------------- contact and melee
function companyAt(b, x, z, pad) {
  for (const c of b.companies) {
    if (c.men <= 0 || c.state === 'broken') continue;
    const lx = (x - c.x) * cos(c.face) - (z - c.z) * sin(c.face);
    const lz = (x - c.x) * sin(c.face) + (z - c.z) * cos(c.face);
    if (abs(lx) < c.front / 2 + pad && lz > -pad - .5 && lz < 3 + pad) return c;
  }
  return null;
}

function contact(b, a) {
  if (!isActive(a) || a.state === 'rout' || a.state === 'bolt' || a.state === 'melee' || a.state === 'down') return;
  const c = companyAt(b, a.x, a.z, a.mounted ? 1.2 : .8);
  if (!c) {
    // Past the line: go for the standard.
    const guard = b.companies.find(k => k.household);
    if (!a.group.rear && a.z > 4 && b.standard.alive && (a.def.burner || !guard || guard.men <= 0 || guard.state === 'broken') &&
      hypot(a.x - b.standard.x, a.z - b.standard.z) < 3) { a.state = 'melee'; a.foe = 'standard'; a.speed = 0; }
    return;
  }
  a.state = 'melee'; a.foe = c;
  if (a.mounted && a.speed >= CAVALRY.gaits[2]) {
    const g = a.group;
    let kills = (b.data.contactKills ?? CAVALRY.contactKills) * (g.cohesion >= CAVALRY.breakAt ? g.cohesion : g.cohesion * .5);
    kills = floor(kills) + (b.r() < kills % 1 ? 1 : 0);
    loseMen(b, c, kills, 'charge');
    c.morale -= CAVALRY.contactShock * 3;
    b.events.push({ type: 'contact', id: a.id, company: c.id, kills });
  }
  a.speed = 0;
}

function loseMen(b, c, n, cause) {
  n = min(n, c.men);
  if (n <= 0) return;
  c.men -= n;
  c.arrows = min(c.arrows, c.def.arrows ? c.men * quiverOf(c) : 0);
  c.morale -= MORALE.casualtyToMorale * n / c.start * SEASONS[c.season || 0].nerve * (c.nerve ?? 1);
  b.stats.englishLost += n;
  if (c.state === 'melee' && b.rush) b.rush.lost += n;
  b.events.push({ type: 'englishDown', company: c.id, n, cause });
  if (c.men <= 0) { b.events.push({ type: 'companyLost', id: c.id }); c.state = 'broken'; for (const o of b.companies) if (o !== c && hypot(o.x - c.x, o.z - c.z) < 25) o.morale -= .25; }
}

const sf = s => MELEE.staminaFloor + (1 - MELEE.staminaFloor) * s / 100;

// 0 for a man the mud has spent, up to 1 for a man in plate with breath to fight.
const wind = a => (a.def.armour === 'plate' && !a.mounted && a.type !== 'thrown' ? clamp((a.stamina - MELEE.breath.from) / MELEE.breath.over, 0, 1) : 0);

function strike(skill, att, guard, def) {
  return skill * att * (1 - guard * def);
}

function melee(b, dt) {
  // French blows. Only as many men as the front can hold get to strike; the press behind is pinned.
  for (const c of b.companies) c.room = ceil(c.front / c.def.spacing * (c.state === 'melee' ? 2 : 1.1));
  b.standard.room = 4;
  for (const a of b.agents) {
    if (a.state !== 'melee') continue;
    const c = a.foe;
    if (a.crowd > MELEE.crowdDensity) continue;
    const slot = c === 'standard' ? b.standard : c;
    if (!slot || slot.room-- <= 0) continue;
    if (c === 'standard') {
      a.swing -= dt;
      if (a.swing <= 0) {
        a.swing += MELEE.interval;
        if (b.r() < strike(a.def.skill, sf(a.stamina), ENGLISH.standard.guard, 1) && --b.standard.wounds <= 0) {
          b.standard.alive = false; b.events.push({ type: 'standardFell' });
        }
      }
      continue;
    }
    if (!c || c.men <= 0 || c.state === 'broken' || hypot(a.x - c.x, a.z - c.z) > c.front / 2 + 6) { a.state = 'advance'; a.foe = null; continue; }
    a.swing -= dt;
    if (a.swing > 0) continue;
    a.swing += MELEE.interval;
    const out = c.state === 'melee' && c.unit === 'archers' ? wind(a) : 0;
    const skill = (a.mounted ? a.def.skill * .6 : a.def.skill) * (1 + MELEE.breath.hits * out);  // a halted rider among men is at a loss
    if (b.r() < strike(skill, sf(a.stamina), c.def.guard, c.state === 'melee' ? 1 : .9)) loseMen(b, c, 1, 'melee');
    a.stamina = max(0, a.stamina - 1.5);
  }
  // English blows.
  for (const c of b.companies) {
    if (c.men <= 0 || c.state === 'broken') continue;
    const reach = c.state === 'melee' ? 4 : 2.5;
    const foes = b.hash.near(c.x, c.z, c.front / 2 + reach, b._near).filter(a => isActive(a) && a.state !== 'rout' &&
      (a.state === 'melee' || c.state === 'melee'));
    c.engaged = foes.length;
    if (!foes.length) continue;
    c.swing += dt;
    if (c.swing < MELEE.interval) continue;
    c.swing -= MELEE.interval;
    // Unhorsed men floundering at the stakes are set upon by both ranks, not just the front.
    const down = foes.filter(a => a.type === 'thrown').length;
    const strikers = c.state === 'melee' ? c.men : min(c.men, ceil(c.men / c.def.ranks) + (down ? ceil(c.men / c.def.ranks) : 0), foes.length * 2);
    b.by = c.id;
    const skill = c.unit === 'archers' && c.state === 'line' ? c.def.skill * .6 : c.def.skill;
    for (let i = 0; i < strikers; i++) {
      const a = foes[floor(b.r() * foes.length)];
      if (!isActive(a)) continue;
      if (a.mounted) {
        // A horse brought to a stand among the archers is dragged down.
        if (b.r() < (a.speed < 2 ? .3 : .12)) { woundHorse(b, a); if (a.horseWounds <= 0 && a.mounted) horseFalls(b, a, 'melee'); }
        continue;
      }
      // A man thrown from his horse into the mud is set upon by the whole rank with mallets and daggers.
      const k = a.type === 'thrown' ? c.def.skill : skill * (1 - MELEE.breath.saves * (c.state === 'melee' && c.unit === 'archers' ? wind(a) : 0));
      if (b.r() < strike(k, sf(c.unit === 'archers' ? c.stamina / ARCHERY.stamina.max * 100 : 100), a.def.guard, sf(a.stamina))) {
        // A beaten man in plate may yield for ransom instead of dying.
        if (a.def.ransom >= 30 && a.stamina < MORALE.surrender.staminaBelow && b.r() < MORALE.surrender.chance) capture(b, a, true);
        else woundMan(b, a, 'melee');
      }
    }
  }
}

// Each company is remembered for the men it brings down.
function credit(b) {
  const c = b.companies.find(c => c.id === b.by);
  if (c) c.kills++;
  if (c?.state === 'melee' && b.rush) b.rush.felled++;
}

function capture(b, a, own = false) {
  if (own) credit(b);
  a.state = 'captured'; a.group.alive--; b.captured++; b.frenchLost++;
  earn(b, a.def.ransom * ECONOMY.perCapture);
  b.events.push({ type: 'captured', id: a.id, x: a.x, z: a.z, ransom: a.def.ransom });
}

// Archers who charge move to the nearest flank of the French press.
function moveCompanies(b, dt) {
  for (const c of b.companies) {
    if (c.state === 'melee') {
      const g = c.meleeTarget;
      if (!g || g.alive <= 0) { c.state = 'line'; c.meleeTarget = null; continue; }
      let cx = 0, cz = 0, n = 0;
      for (const a of g.agents) if (isActive(a) && a.state !== 'rout') { cx += a.x; cz += a.z; n++; }
      if (!n) { c.state = 'line'; continue; }
      cx /= n; cz /= n;
      const side = c.homeX < cx ? -1 : 1, tx = cx + side * 6, tz = cz;
      const d = hypot(tx - c.x, tz - c.z);
      const step = min(d, 3 * dt * soilSpeedAt(b, c.x, c.z));
      if (d > .1) { c.x += (tx - c.x) / d * step; c.z += (tz - c.z) / d * step; }
      c.face = side * PI / 2 * .9;
    } else if (c.state === 'line' && (abs(c.x - c.homeX) > .2 || abs(c.z - c.homeZ) > .2)) {
      const d = hypot(c.homeX - c.x, c.homeZ - c.z), step = min(d, 2 * dt);
      c.x += (c.homeX - c.x) / d * step; c.z += (c.homeZ - c.z) / d * step;
      if (d < .3) c.face = c.homeFace ?? c.face;
    }
  }
}
const soilSpeedAt = (b, x, z) => SOIL.speed.light[b.field.soil(x, z)];

// ---------------------------------------------------------------- morale
function morale(b, dt) {
  const banners = b.agents.filter(a => a.def.rally && isActive(a) && a.state !== 'rout');
  for (const a of b.agents) {
    if (!isActive(a) || a.state === 'rout') continue;
    if (b.field.soil(a.x, a.z) === 3 && a.supp > .2) a.morale -= MORALE.boggedPerSec * dt;
    for (const ban of banners) if (ban !== a && abs(ban.x - a.x) < MORALE.bannerRadius && abs(ban.z - a.z) < MORALE.bannerRadius) { a.morale = min(1, a.morale + MORALE.bannerRally * dt); break; }
    a.morale -= (1 - b.frenchMorale) * .004 * dt;
    // A man in plate who is spent, stuck in the mud and out of the fight, gives himself up.
    if (!a.mounted && a.def.ransom >= 30 && a.state === 'advance' && a.stamina < MORALE.spent.stamina && b.r() < MORALE.spent.chance * dt) { capture(b, a); continue; }
    if (a.morale < MORALE.routAt) {
      // Exhausted men in plate near the English line yield rather than run.
      if (!a.mounted && a.def.ransom >= 30 && a.z > -MORALE.surrender.radius && a.stamina < MORALE.surrender.staminaBelow && b.r() < .5) capture(b, a);
      else { a.state = 'rout'; a.foe = null; shock(b, a.x, a.z, 4, .05); b.events.push({ type: 'rout', id: a.id }); }
    }
    a.supp = max(0, a.supp - ARCHERY.suppressDecay * dt);
  }
  for (const g of b.groups) {
    g.drift *= exp(-dt * .5);
    if (!g.broken && g.alive > 0) {
      let fighting = 0;
      for (const a of g.agents) if (isActive(a) && a.state !== 'rout') fighting++;
      if (fighting < g.agents.length * .25) { g.broken = true; b.frenchMorale -= MORALE.divisionBroken; b.events.push({ type: 'groupBroken', id: g.id, kind: g.type, rear: g.rear, x: g.x, left: fighting }); }
      // Light troops lose heart quickly once half of them are gone.
      if (g.def.weight === 'light' && !g.wavering && fighting < g.agents.length * .5) {
        g.wavering = true;
        for (const a of g.agents) if (isActive(a)) a.morale -= .35;
      }
    }
  }
  for (const c of b.companies) {
    if (c.men <= 0 || c.state === 'broken') continue;
    if (b.standard.alive && hypot(c.x - b.standard.x, c.z - b.standard.z) < MORALE.standardRadius + 40) c.morale += MORALE.standardRally * dt * .5;
    if (!c.engaged) c.morale += MORALE.restRally * dt;
    c.morale = min(1, c.morale);
    if (c.morale < MORALE.breakAt) { c.state = 'broken'; b.events.push({ type: 'companyBroken', id: c.id }); }
  }
}

// ---------------------------------------------------------------- supply
function supply(b, dt) {
  for (const c of b.companies) {
    if (c.unit !== 'archers' || c.paged || c.men <= 0 || c.state === 'broken') continue;
    if (c.arrows > c.maxArrows * ENGLISH.page.callBelow) continue;
    let cart = null;
    for (const k of b.carts) if (k.alive && k.arrows > 0 && (!cart || hypot(k.x - c.x, k.z - c.z) < hypot(cart.x - c.x, cart.z - c.z))) cart = k;
    if (!cart) continue;
    const n = min(ENGLISH.page.bundle, cart.arrows);
    cart.arrows -= n;
    c.paged = true;
    b.pages.push({ id: b.ids++, x: cart.x, z: cart.z, to: c, arrows: n, alive: true });
  }
  for (const p of b.pages) {
    if (!p.alive) continue;
    const c = p.to, d = hypot(c.x - p.x, c.z - p.z + 2);
    const step = ENGLISH.page.speed * dt;
    if (d <= step) {
      c.arrows = min(c.arrows + p.arrows, c.men * quiverOf(c)); c.paged = false; p.alive = false;
      b.events.push({ type: 'resupply', company: c.id, arrows: p.arrows });
      continue;
    }
    p.x += (c.x - p.x) / d * step; p.z += (c.z + 2 - p.z) / d * step;
    for (const o of b.hash.near(p.x, p.z, 2, b._near2)) if (isActive(o) && o.state !== 'rout') {
      p.alive = false; c.paged = false; b.events.push({ type: 'pageDown', x: p.x, z: p.z }); break;
    }
  }
  if (b.pages.length > 40) b.pages = b.pages.filter(p => p.alive);
}

// Raiders who reach the baggage burn the carts' stock.
function raid(b, dt) {
  for (const a of b.agents) {
    if (!a.group.rear || !isActive(a) || a.state === 'rout') continue;
    if (hypot(a.x - b.baggage.x, a.z - b.baggage.z) < 8) {
      b.baggage.raided += dt;
      for (const k of b.carts) k.arrows = max(0, k.arrows - 8 * dt);
      // Once his arms are full he makes off with the plunder.
      a.loot = (a.loot || 0) + dt;
      if (a.loot > MORALE.raidLoot) { a.state = 'rout'; a.foe = null; }
    }
  }
}

// French missile troops shoot at the nearest company in range.
function frenchShooting(b, dt) {
  for (const a of b.agents) {
    const s = a.def.shoot;
    if (!s || !isActive(a) || a.state === 'rout') continue;
    a.reload -= dt;
    if (a.reload > 0) continue;
    a.reload += s.reload * (.8 + .4 * b.r());
    let best = null, bd = s.range;
    for (const c of b.companies) if (c.men > 0 && c.state !== 'broken') { const d = hypot(c.x - a.x, c.z - a.z); if (d < bd) { bd = d; best = c; } }
    if (!best) continue;
    b.events.push({ type: 'bolt', from: a.id, x: best.x, z: best.z, t: .5 + bd / 60 });
    // Each man carries a few bolts; when they are gone he falls back.
    a.shots = (a.shots || 0) + 1;
    if (a.shots >= (s.shots || 99)) { a.state = 'rout'; }
    if (b.r() < s.killChance * (bd < 80 ? 1.5 : 1)) loseMen(b, best, 1, 'shot');
  }
}

// ---------------------------------------------------------------- the step
export function step(b, dt) {
  if (b.phase === 'over') return;
  b.t += dt;
  // Rain softens the whole field a little.
  const rain = SOIL.rainPerSec[b.weather] || 0;
  if (rain && b.r() < dt * 2) { const w = b.field.wet; for (let i = 0; i < w.length; i++) w[i] = min(1, w[i] + rain * .5); b.field.version++; }
  if (b.phase !== 'battle') {
    for (const c of b.companies) archery(b, c, dt);
    return;
  }
  for (let i = b.pending.length - 1; i >= 0; i--) {
    const p = b.pending[i];
    if (b.t < p.at) continue;
    b.pending.splice(i, 1);
    const attach = p.attach !== undefined ? b.groups.find(g => g.wave === b.wave && g.def.mounted === false && g.type !== 'banner' && !g.rear) : null;
    if (p.type === 'banner' && p.attach !== undefined && !attach) { b.pending.splice(i, 0, p); p.at = b.t + .5; continue; }
    if (attach && p.type === 'banner') {
      // Banner lords march inside the first foot division.
      const g = spawnGroup(b, { ...p, x: attach.x }, null);
      const lead = attach.agents.find(isActive) || attach.agents[0];
      for (const a of g.agents) { a.x = lead.x + a.sx * .3; a.z = lead.z - 3; a.rs = lead.rs - 3; a.sx *= .3; a.heading = lead.heading; a.group = attach; attach.agents.push(a); attach.alive++; }
      g.agents = []; g.alive = 0; g.broken = true;
    } else spawnGroup(b, p);
  }
  b.hash.clear();
  for (const a of b.agents) if (isActive(a)) b.hash.add(a);
  // Groups: advance the formation centre and its gait.
  for (const g of b.groups) {
    if (g.alive <= 0) continue;
    let lead = -Infinity, cx = 0, n = 0;
    for (const a of g.agents) if (isActive(a) && a.state !== 'rout') { lead = max(lead, g.rear ? -a.z : a.z); cx += a.x; n++; }
    g.fighting = n;
    if (!n) continue;
    if (g.mounted) {
      g.gaitT += dt;
      const step = CAVALRY.gaitTime * (b.field.soil(cx / n, g.rear ? -lead : lead) >= 2 ? 2 : 1);
      if (g.gaitT > step && g.gait < 3) { g.gait++; g.gaitT = 0; }
    }
    // On a track the column's centre is wherever the men are. Off it, ease toward the target.
    if (g.route && !g.routeDone) g.x = cx / n;
    else g.x += (g.targetX - g.x) * min(1, dt * (g.mounted ? .25 : .08)) + g.drift * dt;
  }
  for (const a of b.agents) if (isActive(a)) moveAgent(b, a, dt);
  for (const a of b.agents) contact(b, a);
  for (let i = b.flights.length - 1; i >= 0; i--) if (b.flights[i].land <= b.t) { land(b, b.flights[i]); b.flights.splice(i, 1); }
  for (const c of b.companies) if (c.unit === 'archers' && c.state === 'line') archery(b, c, dt);
  moveCompanies(b, dt);
  melee(b, dt);
  frenchShooting(b, dt);
  morale(b, dt);
  supply(b, dt);
  raid(b, dt);
  b.frenchMorale = clamp(b.frenchMorale, 0, 1);
  loseHeart(b, dt);
  checkEnd(b);
}

// When only a handful of a wave are left on the field, they see it and turn back.
function loseHeart(b, dt) {
  if (b.pending.length || b.more || b.f || b.data.toTheLast) { b.few = 0; return; }   // the player's own French fight on
  const left = [];
  let sent = 0;
  for (const g of b.groups) if (g.wave === b.wave && !g.rear) sent += g.agents.length;
  for (const a of b.agents) if (isActive(a) && a.state !== 'rout' && !a.group.rear) left.push(a);
  b.few = left.length && left.length <= max(MORALE.few.men, sent * MORALE.few.share) ? (b.few || 0) + dt : 0;
  if (b.few > MORALE.few.after) for (const a of left) if (a.state !== 'bolt' && a.state !== 'down' && b.r() < dt * MORALE.few.chance) { a.state = 'rout'; a.foe = null; }
}

// How close the battle is to being lost: each part of the line as a share of its full strength,
// and whether the French are at the standard. The page warns the player from this.
export function danger(b) {
  const line = [0, 1, 2].map(s => {
    let start = 0, men = 0;
    for (const c of b.companies) if (c.sector === s) { start += c.start; if (c.state !== 'broken') men += c.men; }
    return start ? men / start : null;
  });
  let foes = 0;
  if (b.standard.alive) for (const a of b.agents) if (isActive(a) && a.state !== 'rout' && !a.group.rear && hypot(a.x - b.standard.x, a.z - b.standard.z) < 13) foes++;
  return { line, broken: [0, 1, 2].filter(s => sectorBroken(b, s)), standard: foes };
}

function sectorBroken(b, s) {
  let start = 0, men = 0;
  for (const c of b.companies) if (c.sector === s) { start += c.start; if (c.state !== 'broken') men += c.men; }
  return start > 0 && men < start * .25;
}

function checkEnd(b) {
  let broken = 0;
  for (let s = 0; s < 3; s++) if (sectorBroken(b, s)) broken++;
  if (!b.standard.alive || broken >= 2 || !b.companies.some(c => !c.household && c.men > 0 && c.state !== 'broken')) return finish(b, false);
  const active = b.agents.some(a => isActive(a) && a.state !== 'rout');
  if (!active && !b.pending.length && !b.more && b.t - b.waveStart > 3) {
    for (const a of b.agents) if (a.state === 'rout') { a.state = 'gone'; a.group.alive--; b.stats.routed++; b.frenchLost++; }
    if (b.wave >= b.data.waves.length - 1) return finish(b, true);
    b.phase = 'between';
    earn(b, ECONOMY.waveBonus);
    recover(b);
    b.events.push({ type: 'waveOver', wave: b.wave });
    if (b.late) for (const unit in b.late) if (joining(b, unit)) {
      b.reserve[unit].push(...b.late[unit]); b.pool[unit] += b.late[unit].length;
      b.events.push({ type: 'arrive', unit, count: b.late[unit].length }); b.late[unit] = [];
    }
  }
}

// Between waves the men catch their breath and the carts top up the quivers.
function recover(b) {
  b.flights.length = 0;
  gather(b);
  for (const c of b.companies) {
    if (c.men <= 0) continue;
    if (c.state === 'melee') { c.state = 'line'; c.meleeTarget = null; }
    if (c.state === 'guard') c.state = 'line';
    if (c.state === 'broken' && c.men > 0) c.state = 'line';
    if (c.order === 'rapid') c.order = 'atWill';
    c.x = c.homeX; c.z = c.homeZ; c.face = c.homeFace ?? c.face;
    c.morale = max(c.morale, .8); c.stamina = ARCHERY.stamina.max * (c.wind ?? 1); c.volleyCooldown = 0;
    c.paged = false;
    fillQuivers(b, c);
  }
}
function fillQuivers(b, c) {
  if (c.unit === 'archers') for (const k of b.carts) { const n = min(c.men * quiverOf(c) - c.arrows, k.arrows); if (n > 0) { k.arrows -= n; c.arrows += n; } }
}
// Boys go out and pull spent shafts from the mud.
function gather(b) {
  const gathered = floor((b.spent || 0) * ENGLISH.page.gather);
  b.spent = 0;
  const cart = b.carts.find(k => k.alive);
  if (cart && gathered) { cart.arrows += gathered; b.events.push({ type: 'gathered', arrows: gathered }); }
}

function finish(b, won) {
  b.phase = 'over'; b.result = won ? 'victory' : 'defeat';
  b.events.push({ type: 'over', won });
}

// ---------------------------------------------------------------- crowns and the council
function earn(b, n) { b.gold += n; b.earned += n; }
export const crowns = b => floor(b.gold);
// Some fields are far from the ships and the baggage: `shop` in the battle's data lists what can be had there.
export const sells = (b, item) => !b.data.shop || b.data.shop.includes(item);

// Ranks this company can be raised to now, with their cost.
export function upgradesFor(b, c) {
  if (!c || c.unit !== 'archers' || c.men <= 0) return [];
  return Object.entries(RANKS).filter(([, r]) => r.from === c.rank).map(([id, r]) => ({ id, ...r, afford: b.gold >= r.cost }));
}
export function upgrade(b, c, id) {
  const r = RANKS[id];
  if (!r || !c || r.from !== c.rank || b.gold < r.cost || b.phase === 'battle') return false;
  b.gold -= r.cost; c.rank = id;
  c.def = { ...c.def, skill: r.skill };
  b.events.push({ type: 'upgrade', company: c.id, rank: id });
  return true;
}
export function reinforceCost(b, c) { return c && c.men > 0 && !c.household && sells(b, 'reinforce') ? (c.start - c.men) * ECONOMY.shop.reinforce.cost : 0; }
export function buy(b, item, c = null) {
  const shop = ECONOMY.shop, it = shop[item];
  if (!it || !sells(b, item) || b.phase === 'battle' || b.phase === 'over') return false;
  const cost = item === 'reinforce' ? reinforceCost(b, c) : it.cost;
  if (!cost || b.gold < cost) return false;
  if (item === 'arrows') {
    const cart = b.carts.find(k => k.alive);
    if (!cart) return false;
    cart.arrows += it.arrows;
  } else if (item === 'stakes') {
    b.stakeTotal += it.stakes;
  } else if (item === 'archers') {
    b.pool.archers++; b.stakeTotal += ENGLISH.archers.men * stakesPerMan(b);
  } else if (item === 'reinforce') {
    c.men = c.start; c.state = 'line'; fillQuivers(b, c);   // fresh men draw their arrows from the carts
  }
  b.gold -= cost;
  b.events.push({ type: 'bought', item });
  return true;
}

// A short summary for the HUD and the tests.
export function summary(b) {
  const arrows = b.companies.reduce((s, c) => s + c.arrows, 0) + b.carts.reduce((s, k) => s + k.arrows, 0);
  const men = b.companies.reduce((s, c) => s + c.men, 0), start = b.companies.reduce((s, c) => s + c.start, 0);
  return {
    wave: b.wave, phase: b.phase, result: b.result, t: b.t, arrowsLeft: floor(arrows), men, start, gold: floor(b.gold), earned: floor(b.earned),
    french: b.agents.filter(a => isActive(a) && a.state !== 'rout').length, frenchStart: b.frenchStart,
    frenchLost: b.frenchLost, captured: b.captured, frenchMorale: b.frenchMorale, ...b.stats, arrowsUsed: b.stats.arrows,
  };
}
