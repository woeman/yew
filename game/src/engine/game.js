// Yew game engine. No DOM here: the same code runs in the browser and in Node tests.
// The game is a plain object `g`. The UI reads it and calls the action functions at the bottom.
import { makeRng, clamp, dist2, deepClone, applyEffects } from './util.js';
import { loadMap, tileDef, idx, tileAt, getField, invalidateFields, setTile, N8 } from './map.js';
import * as S from './systems.js';
import { advisorTick } from './advisor.js';

let NEXT_ID = 1;

// ---------------------------------------------------------------- setup
export function createGame(D, modeId, opts = {}) {
  const mode = D.MODES[modeId];
  if (!mode) throw new Error('Unknown mode ' + modeId);
  const g = {
    D, mode, modeId, rng: makeRng(opts.seed ?? (Date.now() & 0xffffff)),
    t: 0, waveT: 0, speed: 1, paused: false,
    silver: 0, arrows: 0, lives: 0, morale: 3, rations: mode.rations ?? null,
    waveIndex: -1, stageIndex: 0, phase: 'build', result: null,
    doctrine: new Set(), flags: new Set(mode.flags || []),
    structs: [], enemies: [], shots: [], pending: [], effects: [], decals: [],
    hero: null, spawnQueue: [], timedEvents: [], reserve: [], muster: {},
    holdFire: false, through: 0, volley: { cd: 0 },
    weather: 'clear', wind: { x: 0, y: 0 },
    stats: { arrows: 0, hits: 0, kills: 0, leaks: 0, volleys: 0, missesThisWave: 0 },
    listeners: {},
    runners: [], prisoners: [], ransomPaid: 0, decisions: [], pendingDecision: null, light: 1, frenchPlan: null,
    campChoice: null, freeWorks: 0,
  };
  g.side = mode.side || 'english';
  g.infiniteArrows = !!mode.infiniteArrows;
  const st = mode.start || {};
  g.silver = st.silver ?? 200; g.arrows = st.arrows ?? 500; g.lives = st.lives ?? 20;
  for (const d of mode.startDoctrine || []) grantDoctrine(g, d);
  startStage(g, 0);
  return g;
}

export function on(g, type, fn) { (g.listeners[type] ||= []).push(fn); }
export function emit(g, type, data) {
  (g.recent ||= {})[type] = { t: g.t, data };
  for (const fn of g.listeners[type] || []) fn(data, g);
  for (const fn of g.listeners['*'] || []) fn({ type, data }, g);
  g.mode.on?.[type]?.(g, data);
}

const stages = (g) => g.mode.stages || [{ map: g.mode.map, waves: g.mode.waves }];
export const currentStage = (g) => stages(g)[g.stageIndex];
export const waveList = (g) => currentStage(g).waves || [];
export function totalWaves(g) { return g.mode.endless ? Infinity : waveList(g).length; }

export function getWave(g, n) {
  if (g.mode.endless) return g.mode.generateWave(n, g);
  return waveList(g)[n];
}

function startStage(g, si) {
  g.stageIndex = si;
  const stage = currentStage(g);
  // keep packed units, drop the rest
  g.structs = []; g.enemies = []; g.shots = []; g.pending = []; g.effects = []; g.decals = [];
  loadMap(g, stage.map);
  g.fallen = new Float32Array(g.W * g.H); g.fallenSince = 0; g.runners = [];
  g.light = stage.light ?? g.mode.light ?? 1;
  for (let i = 0; i < g.tiles.length; i++) {
    const t = tileDef(g, i);
    if (t.wall || t.gate) placeStruct(g, t.wall ? 'wall' : 'gate', i % g.W, (i / g.W) | 0, { free: true, side: 'player', force: true });
  }
  if (g.mode.hero) {
    const hd = g.D.HEROES[g.mode.hero];
    const gi = g.goals[(g.goals.length / 2) | 0];
    const x = (gi % g.W) + 0.5, y = ((gi / g.W) | 0) - 0.5;
    g.hero = { def: hd, x, y, tx: x, ty: y, hp: hd.hp, maxHp: hd.hp, cd: 0, down: 0, home: { x, y } };
  }
  g.waveIndex = -1;
  if (stage.silver) g.silver += stage.silver;
  if (stage.arrows) g.arrows += stage.arrows;
  if (stage.weather) setWeather(g, stage.weather);
  else if (g.mode.weather) setWeather(g, g.mode.weather);
  g.phase = 'build';
  prepareNextWave(g);
  emit(g, 'stage', { index: si, stage });
}

function prepareNextWave(g) {
  const n = g.waveIndex + 1;
  const w = getWave(g, n);
  g.nextWave = w;
  if (w?.defences) { // reverse mode: the English (AI) set up for this wave
    g.structs = g.structs.filter((s) => !s.ai);
    for (let i = 0; i < g.sAt.length; i++) if (g.sAt[i]?.ai) g.sAt[i] = null;
    for (const [u, x, y, ups] of w.defences) {
      const s = placeStruct(g, u, x, y, { free: true, side: 'player', force: true });
      if (s) s.ai = true;
      if (s && ups) for (const [k, lv] of Object.entries(ups)) { s.upgrades[k] = lv; }
      if (s) refreshStats(g, s);
    }
    invalidateFields(g);
  }
  if (w?.funds != null) { g.silver = w.funds; g.muster = {}; }
  if (w?.card) emit(g, 'card', { id: w.card, wave: n });
}

// ---------------------------------------------------------------- weather & doctrine
export function setWeather(g, id) {
  if (!g.D.WEATHER[id]) return;
  g.weather = id;
  const wind = g.mode.wind ?? 0.4;
  g.wind = { x: g.rng.range(-wind, wind), y: g.rng.range(-wind * 0.4, wind * 0.4) };
  emit(g, 'weather', id);
}
export const weatherDef = (g) => g.D.WEATHER[g.weather];

function grantDoctrine(g, id) {
  const d = g.D.DOCTRINE[id];
  if (!d) return;
  g.doctrine.add(id);
  for (const f of d.flags || []) g.flags.add(f);
  for (const s of g.structs) refreshStats(g, s);
}

export function buyDoctrine(g, id) {
  const d = g.D.DOCTRINE[id];
  if (!d || g.doctrine.has(id)) return false;
  if (g.silver < d.cost) return false;
  g.silver -= d.cost;
  grantDoctrine(g, id);
  emit(g, 'doctrine', id);
  return true;
}

// ---------------------------------------------------------------- structures
export function unitDef(g, id) { return g.D.UNITS[id]; }

export function unitCost(g, id) {
  const d = unitDef(g, id);
  return g.mode.costs?.[id] ?? d.cost ?? 0;
}
export function placeCost(g, id) {
  if (g.freeWorks > 0 && (id === 'stakes' || id === 'ditch') && !g.reserve.some((r) => r.unit === id)) return 0;
  return unitCost(g, id);
}

export function canPlace(g, unitId, tx, ty, opts = {}) {
  const d = unitDef(g, unitId);
  const i = idx(g, tx, ty);
  if (!d || i < 0) return { ok: false, why: 'Off the field' };
  const t = tileDef(g, i);
  if (g.sAt[i]) return { ok: false, why: 'Occupied' };
  if (opts.force) return { ok: true };
  if (t.spawn || t.goal) return { ok: false, why: 'Keep the line clear' };
  const place = d.place || 'build';
  if (place === 'build' && !t.build) return { ok: false, why: `Cannot build on ${t.name.toLowerCase()}` };
  if (place === 'walk' && !t.walk) return { ok: false, why: `Must go on open ground` };
  for (const e of g.enemies) if (tileAt(g, e.x, e.y) === i) return { ok: false, why: 'Enemy there' };
  if (!opts.free && !reserveFor(g, unitId) && g.silver < placeCost(g, unitId)) return { ok: false, why: 'Not enough silver' };
  return { ok: true };
}

function reserveFor(g, unitId) { return g.reserve.find((r) => r.unit === unitId); }

export function placeStruct(g, unitId, tx, ty, opts = {}) {
  const chk = canPlace(g, unitId, tx, ty, opts);
  if (!chk.ok) return null;
  const d = unitDef(g, unitId);
  let from = null;
  const paid = opts.free ? 0 : placeCost(g, unitId);
  if (!opts.free) {
    from = reserveFor(g, unitId);
    if (from) g.reserve.splice(g.reserve.indexOf(from), 1);
    else g.silver -= paid;
  }
  const i = idx(g, tx, ty);
  const s = {
    id: NEXT_ID++, unit: unitId, def: d, i, x: tx + 0.5, y: ty + 0.5,
    side: opts.side || 'player', upgrades: { ...(from?.upgrades || {}) }, arrow: from?.arrow || d.attack?.arrow,
    cd: g.rng() * 1.5, spent: from ? 0 : paid, dead: false, hitFlash: 0, target: null,
    morale: d.men ? 1 : null, name: from?.name, xp: from?.xp || 0, rank: from?.rank || 0,
    drill: from?.drill || 0, form: from?.form || null, record: from?.record ? [...from.record] : null,
    campaign: !!from?.campaign,
  };
  refreshStats(g, s);
  s.hp = s.s.hp * (from?.hpRatio ?? 1);
  S.initQuiver(g, s);
  S.nameCompany(g, s);
  claimCompany(g, s, opts);
  g.structs.push(s); g.sAt[i] = s;
  if (!opts.free && g.phase === 'build') g.lastPlace = { s, fromReserve: !!from, silver: from ? 0 : paid };
  if (!opts.free && !from && paid === 0 && (unitId === 'stakes' || unitId === 'ditch')) g.freeWorks--;
  invalidateFields(g);
  emit(g, 'placed', s);
  return s;
}

// Full-value undo of the last placement, only while the player is still preparing.
export function undoPlace(g) {
  const last = g.lastPlace;
  if (!last || g.phase !== 'build' || last.s.dead) return false;
  const s = last.s;
  if (last.fromReserve) g.reserve.push({ unit: s.unit, upgrades: { ...s.upgrades }, arrow: s.arrow, name: s.name, xp: s.xp, rank: s.rank, drill: s.drill, form: s.form, record: s.record, campaign: s.campaign, hpRatio: s.s.hp ? s.hp / s.s.hp : 1 });
  else {
    g.silver += last.silver;
    if (last.silver === 0 && (s.unit === 'stakes' || s.unit === 'ditch') && g.campTaken === 'ground') g.freeWorks++;
  }
  if (s.campaign && g.companyCarry) g.companyCarry.used = false;
  removeStruct(g, s);
  g.lastPlace = null;
  emit(g, 'undone', s);
  return true;
}

function claimCompany(g, s, opts) {
  if (opts.free || s.ai || s.side !== 'player' || !g.D.DRILL?.[s.unit]) return;
  const carry = g.companyCarry;
  if (carry && !carry.used && s.unit === carry.unit) {
    s.name = carry.name;
    s.drill = carry.drill || 0;
    s.form = carry.form || null;
    s.record = [...(carry.record || [])];
    s.xp = carry.xp || 0;
    s.rank = carry.rank || 0;
    s.campaign = true;
    carry.used = true;
    refreshStats(g, s);
    s.hp = s.s.hp;
    S.initQuiver(g, s);
    return;
  }
  if (!carry && !g.structs.some((o) => o.campaign)) {
    s.campaign = true;
    s.record = s.record || [];
  }
}

export function previewDrill(g, s, formId = null) {
  const next = nextDrill(g, s);
  if (!next) return null;
  const drill = formId ? s.drill : (next.kind === 'rank' ? (s.drill || 0) + 1 : s.drill);
  const form = formId || s.form;
  const base = deepClone(s.def);
  for (const [up, lv] of Object.entries(s.upgrades)) {
    const u = g.D.UPGRADES[up];
    if (u && lv > 0) applyEffects(base, u.effects, lv);
  }
  const spec = g.D.DRILL[s.unit];
  for (let i = 0; i < (drill || 0); i++) if (spec.ranks[i]) applyEffects(base, spec.ranks[i].effects);
  if (form && spec.forms[form]) applyEffects(base, spec.forms[form].effects);
  return base;
}

export function refreshStats(g, s) {
  const base = deepClone(s.def);
  for (const [up, lv] of Object.entries(s.upgrades)) {
    const u = g.D.UPGRADES[up];
    if (u && lv > 0) applyEffects(base, u.effects, lv);
  }
  const drill = g.D.DRILL?.[s.unit];
  if (drill) {
    for (let i = 0; i < (s.drill || 0); i++) if (drill.ranks[i]) applyEffects(base, drill.ranks[i].effects);
    if (s.form && drill.forms[s.form]) applyEffects(base, drill.forms[s.form].effects);
  }
  for (const did of g.doctrine) {
    const eff = g.D.DOCTRINE[did]?.unitEffects?.[s.unit];
    if (eff) applyEffects(base, eff);
  }
  const old = s.s; s.s = base;
  if (old && old.hp && s.hp != null) s.hp = Math.min(base.hp, s.hp * (base.hp / old.hp));
}

export function nextDrill(g, s) {
  const drill = g.D.DRILL?.[s.unit];
  if (!drill || s.form) return null;
  const rank = s.drill || 0;
  if (rank < drill.ranks.length) return { kind: 'rank', ...drill.ranks[rank] };
  return { kind: 'form', forms: drill.forms };
}

export function buyDrill(g, s, formId = null) {
  const drill = g.D.DRILL?.[s.unit];
  if (!drill || s.dead || s.ai) return false;
  if (!s.form && (s.drill || 0) < drill.ranks.length) {
    if (formId) return false;
    const rank = drill.ranks[s.drill || 0];
    if (g.silver < rank.cost) return false;
    g.silver -= rank.cost; s.spent += rank.cost;
    s.drill = (s.drill || 0) + 1;
    const ratio = s.hp / s.s.hp;
    refreshStats(g, s);
    s.hp = s.s.hp * ratio;
    if (s.s.attack?.kind === 'bow') s.quiver = Math.min(S.quiverCap(g, s), (s.quiver || 0) + g.D.RULES.quiver.perMan);
    emit(g, 'drilled', { s, rank: s.drill });
    return true;
  }
  const form = drill.forms[formId];
  if (!form || s.form || (s.drill || 0) < drill.ranks.length) return false;
  if (g.silver < form.cost) return false;
  g.silver -= form.cost; s.spent += form.cost;
  s.form = formId;
  const ratio = s.hp / s.s.hp;
  refreshStats(g, s);
  s.hp = s.s.hp * ratio;
  emit(g, 'formed', { s, form: formId });
  return true;
}

export function upgradeStruct(g, s, upId) {
  const u = g.D.UPGRADES[upId];
  const lv = s.upgrades[upId] || 0;
  if (!u || lv >= u.max) return false;
  const c = u.cost[lv];
  if (g.silver < c) return false;
  g.silver -= c; s.spent += c;
  s.upgrades[upId] = lv + 1;
  const ratio = s.hp / s.s.hp;
  refreshStats(g, s);
  s.hp = s.s.hp * ratio;
  emit(g, 'upgraded', { s, upId });
  return true;
}

export function arrowAvailable(g, arrowId) {
  const a = g.D.ARROWS[arrowId];
  return !!a && (!a.unlock || g.flags.has(a.unlock));
}
export function setArrow(g, s, arrowId) {
  if (!s.def.arrowTypes?.includes(arrowId) || !arrowAvailable(g, arrowId)) return false;
  s.arrow = arrowId; return true;
}

export function sellStruct(g, s) {
  if (s.def.hidden || s.ai) return 0;
  const refund = Math.floor(s.spent * (g.phase === 'build' ? 0.8 : 0.5));
  g.silver += refund;
  removeStruct(g, s);
  return refund;
}

function removeStruct(g, s) {
  s.dead = true;
  if (g.sAt[s.i] === s) g.sAt[s.i] = null;
  g.structs.splice(g.structs.indexOf(s), 1);
  invalidateFields(g);
}

function structDestroyed(g, s) {
  removeStruct(g, s);
  S.friendLost(g, s);
  if (s.def.tags?.includes('wall')) setTile(g, s.i, 'R');
  g.effects.push({ kind: 'dust', x: s.x, y: s.y, t: 0.8, max: 0.8 });
  emit(g, 'destroyed', s);
}

export function damageStruct(g, s, amount, pierce = 0) {
  if (s.dead || !s.s.hp) return;
  const arm = clamp((s.s.armour || 0) - pierce, 0, 0.9);
  s.hp -= amount * (1 - arm);
  S.structShaken(g, s, (amount * (1 - arm)) / s.s.hp);
  s.hitFlash = 0.15;
  if (s.hp <= 0) structDestroyed(g, s);
}

const unitHeight = (g, s) => (tileDef(g, s.i).height || 0) + (s.s.height || 0);
export function structRange(g, s) {
  const a = s.s.attack; if (!a) return 0;
  return (a.range + 0.6 * unitHeight(g, s)) * (weatherDef(g).rangeMul || 1) * S.lightRangeMul(g);
}

// ---------------------------------------------------------------- enemies
export function spawnEnemy(g, id, kind = 'main', at = null) {
  const d = g.D.ENEMIES[id];
  if (!d) return null;
  let tiles = g.spawns[kind] || g.spawns.main;
  if (!tiles?.length) tiles = g.spawns.main || [0];
  const ti = at ?? S.pickSpawnTile(g, tiles, kind, d);
  const hpMul = (g.mode.hpMul?.(g) ?? 1) * (g.nextWaveHpMul || 1);
  const e = {
    id: NEXT_ID++, type: id, def: d, x: (ti % g.W) + g.rng.range(0.2, 0.8), y: ((ti / g.W) | 0) + g.rng.range(0.2, 0.8),
    hp: d.hp * hpMul, maxHp: d.hp * hpMul, move: d.move || 'foot', behaviour: d.behaviour || 'advance',
    lane: g.rng.range(-0.3, 0.3), cd: 0, shootCd: g.rng.range(0.5, 2), burn: null, charged: false,
    dead: false, bogged: false, standing: 0, hitFlash: 0, vx: 0, vy: 0, face: 1, step: g.rng() * 10,
    morale: S.enemyMoraleStart(g, d), routing: false, spawnTile: ti,
    raid: kind === 'rear',
  };
  e.moraleMax = e.morale;
  g.enemies.push(e);
  emit(g, 'spawned', e);
  return e;
}

function enemyArmour(g, e) {
  let a = e.def.armour || 0;
  if (e.bogged) a *= 0.5;
  if (e.standing > 0 && e.def.pavise) a += e.def.pavise;
  return a;
}

export function damageEnemy(g, e, amount, arrow = null, fromPlayer = true, src = null) {
  if (e.dead) return;
  if (arrow?.speed) e.morale -= g.D.RULES.morale.hitShock;
  let mul = 1;
  if (arrow?.vs) for (const tag of e.def.tags || []) if (arrow.vs[tag]) mul *= arrow.vs[tag];
  if (e.move === 'horse' && src?.s?.attack?.vsHorse) mul *= src.s.attack.vsHorse;
  const form = src && src.form && g.D.DRILL?.[src.unit]?.forms?.[src.form];
  if (form) {
    if (e.def.tags?.includes('armoured') && form.vsArmour) mul *= form.vsArmour;
    if (e.move === 'horse' && form.vsHorse) mul *= form.vsHorse;
    if (e.move !== 'horse' && form.vsFoot) mul *= form.vsFoot;
    if (e.move === 'horse' && form.horseShock) e.morale -= form.horseShock;
    if (e.move !== 'horse' && form.footShock) e.morale -= form.footShock;
  }
  const arm = clamp(enemyArmour(g, e) - (arrow?.pierce || 0) - (form?.pierce || 0), 0, 0.92);
  e.hp -= amount * mul * (1 - arm);
  e.hitFlash = 0.12;
  if (e.hp <= 0) { if (fromPlayer && S.tryCapture(g, e)) return; killEnemy(g, e, fromPlayer, src); }
}

function killEnemy(g, e, byPlayer = true, src = null) {
  e.dead = true;
  S.addFallen(g, e);
  S.shock(g, e.x, e.y, g.D.RULES.morale.deathShock);
  S.creditKill(g, src);
  if (byPlayer) {
    g.stats.kills++;
    if (g.side !== 'french-attack') g.silver += e.def.bounty || 0;
  }
  g.decals.push({ kind: 'body', x: e.x, y: e.y, type: e.type, rot: g.rng.range(-1, 1) });
  emit(g, 'killed', e);
}

function raidBaggage(g, e) {
  e.dead = true;
  const cart = g.structs.find((s) => s.unit === 'cart' && !s.dead);
  if (cart) damageStruct(g, cart, 28);
  const stolen = Math.min(g.arrows, 35);
  g.arrows -= stolen;
  emit(g, 'toast', stolen ? `Raiders reach the baggage and take ${stolen} arrows` : 'Raiders reach the baggage');
  emit(g, 'raid', e);
}

function leak(g, e) {
  e.dead = true; e.leaked = true;
  g.stats.leaks++;
  if (g.side === 'french-attack') g.through++;
  else g.lives -= e.def.leak || 1;
  emit(g, 'leaked', e);
}

// ---------------------------------------------------------------- shots
function fireShot(g, sx, sy, tx, ty, arrowId, o = {}) {
  const a = g.D.ARROWS[arrowId];
  const dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy);
  const T = Math.max(0.25, d / a.speed);
  // wind drift
  tx += g.wind.x * T * 0.5; ty += g.wind.y * T * 0.5;
  g.shots.push({ x0: sx, y0: sy, tx, ty, t: -(o.delay || 0), T, a, arrowId, peak: 0.35 + d * 0.16, x: sx, y: sy, h: 0, ...o });
}

function landShot(g, sh) {
  const a = sh.a;
  if (sh.side === 'enemy') {
    // bolts and arrows at the player's units or hero
    if (a.splash) {
      for (const s of [...g.structs]) {
        if (s.side !== 'player' || !s.s.hp) continue;
        const d2 = dist2(s.x, s.y, sh.tx, sh.ty);
        if (d2 < a.splash * a.splash) damageStruct(g, s, a.damage * (s.def.tags?.includes('wall') ? a.vs.wall || 1 : 1) * (d2 < 0.3 ? 1 : 0.5), a.pierce);
      }
      g.effects.push({ kind: 'dust', x: sh.tx, y: sh.ty, t: 0.9, max: 0.9 });
      return;
    }
    if (sh.target && !sh.target.dead && dist2(sh.target.x, sh.target.y, sh.tx, sh.ty) < 0.6) {
      if (sh.target === g.hero) damageHero(g, a.damage * (sh.dmgMul || 1), a.pierce);
      else damageStruct(g, sh.target, a.damage * (sh.dmgMul || 1), a.pierce);
    }
    return;
  }
  // player arrows: hit the nearest enemy near the landing point
  let best = null, bd = Infinity;
  for (const e of g.enemies) {
    if (e.dead) continue;
    const r = (e.def.size || 0.25) + 0.16;
    const d2v = dist2(e.x, e.y, sh.tx, sh.ty);
    if (d2v < r * r && d2v < bd) { bd = d2v; best = e; }
  }
  const fizzled = a.rainFizzle && g.rng() < (weatherDef(g).fireFizzle || 0);
  if (best) {
    g.stats.hits++;
    damageEnemy(g, best, a.damage * (sh.dmgMul || 1), a, true, sh.src);
    if (a.burn && !fizzled && !best.dead) best.burn = { dps: a.burn.dps, t: a.burn.time };
  } else {
    g.stats.missesThisWave++;
    if (g.decals.length < 6000) g.decals.push({ kind: 'arrow', x: sh.tx, y: sh.ty, rot: Math.atan2(sh.ty - sh.y0, sh.tx - sh.x0), fire: !!a.burn });
  }
  if (a.burn && !fizzled) {
    if (a.embers) g.effects.push({ kind: 'embers', x: sh.tx, y: sh.ty, r: 0.4, dps: 3, t: a.embers, max: a.embers });
    const ti = tileAt(g, sh.tx, sh.ty);
    const s = ti >= 0 ? g.sAt[ti] : null;
    if (s && s.unit === 'ditch' && g.flags.has('pitch') && !s.burning) {
      s.burning = 7;
      g.effects.push({ kind: 'fire', x: s.x, y: s.y, r: 0.75, dps: 16, t: 7, max: 7, struct: s });
    }
  }
}

// ---------------------------------------------------------------- volley
export function volleyReady(g) { return g.volley.cd <= 0; }
export function volleyCooldown(g) { return g.flags.has('bigVolley') ? 11 : 16; }

export function volleyPlan(g, x, y) {
  const per = g.flags.has('bigVolley') ? 3 : 2;
  const bursts = g.flags.has('rolling') ? 3 : 1;
  const sp = (g.spawns.main || [0])[0];
  let dx = (sp % g.W) + 0.5 - x, dy = ((sp / g.W) | 0) + 0.5 - y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
  const companies = [];
  let n = 0, dry = 0, far = 0, held = 0;
  for (const s of g.structs) {
    if (s.ai || s.dead || s.s.attack?.kind !== 'bow') continue;
    const r = structRange(g, s) * 1.2;
    let reach = false;
    for (let b = 0; b < bursts; b++) {
      const px = x + dx * b * 1.3, py = y + dy * b * 1.3;
      if (dist2(s.x, s.y, px, py) <= r * r) reach = true;
    }
    if (!reach) { far++; continue; }
    if (s.broken || s.moving) { held++; continue; }
    const quiver = s.quiver ?? 0;
    if (!g.infiniteArrows && quiver < 1) { dry++; companies.push({ s, n: 0, dry: true }); continue; }
    const men = liveMen(s);
    let shots = 0;
    for (let b = 0; b < bursts; b++) {
      const px = x + dx * b * 1.3, py = y + dy * b * 1.3;
      if (dist2(s.x, s.y, px, py) > r * r) continue;
      shots += Math.floor(men * per / bursts + (bursts > 1 ? 1 : 0));
    }
    const can = g.infiniteArrows ? shots : Math.min(shots, Math.floor(quiver));
    n += can;
    companies.push({ s, n: can, dry: false });
  }
  let why = '';
  if (!n) {
    if (dry && !companies.some((c) => c.n)) why = dry === 1 ? 'That company has no arrows left' : 'The companies in reach have empty quivers';
    else if (held) why = 'Those companies are moving or broken';
    else why = 'No archers in range of that spot';
  }
  return { n, companies, why, dry, far, held, reachMul: 1.2 };
}

export function callVolley(g, x, y) {
  if (!volleyReady(g) || g.phase !== 'wave') return 0;
  const plan = volleyPlan(g, x, y);
  if (!plan.n) { g.volleyWhy = plan.why; return 0; }
  const per = g.flags.has('bigVolley') ? 3 : 2;
  const bursts = g.flags.has('rolling') ? 3 : 1;
  const sp = (g.spawns.main || [0])[0];
  let dx = (sp % g.W) + 0.5 - x, dy = ((sp / g.W) | 0) + 0.5 - y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
  let n = 0;
  for (const c of plan.companies) {
    const s = c.s;
    if (!c.n) continue;
    const r = structRange(g, s) * 1.2;
    S.loosed(g, s);
    for (let b = 0; b < bursts; b++) {
      const px = x + dx * b * 1.3, py = y + dy * b * 1.3;
      if (dist2(s.x, s.y, px, py) > r * r) continue;
      const men = liveMen(s);
      for (let k = 0; k < men * per / bursts + (bursts > 1 ? 1 : 0); k++) {
        if (!S.takeFromQuiver(g, s, s.arrow)) break;
        const [ox, oy] = g.rng.disc(1.1);
        g.pending.push({ at: g.t + b * 0.7 + g.rng.range(0, 0.45), s, tx: px + ox, ty: py + oy, arrowId: s.arrow });
        n++;
      }
    }
  }
  if (n) { g.volley.cd = volleyCooldown(g); g.stats.volleys++; g.volleyWhy = ''; emit(g, 'volley', { x, y, n }); }
  return n;
}

function takeArrows(g, arrowId) {
  const c = g.D.ARROWS[arrowId]?.cost || 1;
  if (g.infiniteArrows) return true;
  if (g.arrows < c) return false;
  g.arrows -= c; g.stats.arrows += 1;
  return true;
}

const liveMen = (s) => Math.max(1, Math.ceil((s.s.men || 1) * clamp(s.hp / s.s.hp, 0, 1)));

// ---------------------------------------------------------------- hero
export function moveHero(g, x, y) {
  const h = g.hero;
  if (!h || h.down > 0) return;
  h.tx = clamp(x, 0.3, g.W - 0.3); h.ty = clamp(y, 0.3, g.H - 0.3);
  orderRetinue(g);
}

// ---------------------------------------------------------------- companies that march
// A mobile company leaves its tile, walks in a straight line, and takes up a new tile on arrival.
// While marching it cannot shoot or block, and it leaves anything it was standing behind.
export function isMobile(s) { return !!s.def.mobile && !s.ai && !s.dead; }

export function orderMove(g, s, x, y) {
  if (!isMobile(s)) return false;
  const dest = nearestFreeTile(g, s, Math.floor(x), Math.floor(y));
  if (dest < 0) return false;
  if (g.sAt[s.i] === s) { g.sAt[s.i] = null; invalidateFields(g); }
  s.moving = { i: dest, x: (dest % g.W) + 0.5, y: ((dest / g.W) | 0) + 0.5 };
  s.target = null;
  emit(g, 'ordered', s);
  return true;
}

function claimed(g, i, except) { return g.structs.some((o) => o !== except && o.moving && o.moving.i === i); }

function nearestFreeTile(g, s, tx, ty) {
  const place = s.def.place || 'build';
  let best = -1, bd = Infinity;
  for (let r = 0; r <= 4 && best < 0; r++) {
    for (let y = ty - r; y <= ty + r; y++) for (let x = tx - r; x <= tx + r; x++) {
      const i = idx(g, x, y); if (i < 0) continue;
      const t = tileDef(g, i);
      if (t.spawn || t.goal || (place === 'build' ? !t.build : !t.walk)) continue;
      if ((g.sAt[i] && g.sAt[i] !== s) || claimed(g, i, s)) continue;
      const d = (x - tx) ** 2 + (y - ty) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
  }
  return best;
}

function marchStep(g, s, dt) {
  const m = s.moving;
  const ti = tileAt(g, s.x, s.y);
  const mud = ti >= 0 ? g.mud[ti] : 0;
  const sp = (s.s.march || 1.2) * (1 - Math.min(0.5, mud * 0.5)) * dt;
  const dx = m.x - s.x, dy = m.y - s.y, d = Math.hypot(dx, dy);
  if (d > sp) { s.x += (dx / d) * sp; s.y += (dy / d) * sp; return; }
  let dest = m.i;
  if (g.sAt[dest] && g.sAt[dest] !== s) dest = nearestFreeTile(g, s, dest % g.W, (dest / g.W) | 0);
  s.moving = null;
  if (dest < 0) { dest = s.i; }
  s.i = dest; s.x = (dest % g.W) + 0.5; s.y = ((dest / g.W) | 0) + 0.5;
  g.sAt[dest] = s;
  s.cd = Math.max(s.cd, 0.8); // unslinging, nocking
  invalidateFields(g);
  emit(g, 'arrived', s);
}

// ---------------------------------------------------------------- the hero's retinue
// Companies attached to the hero march with him and keep a formation around him:
// melee companies screen in front (toward the enemy), shooters stand on the flanks and behind.
const SLOTS = {
  front: [[0, -1.2], [-1.1, -1.1], [1.1, -1.1], [-2.2, -0.9], [2.2, -0.9]],
  flank: [[-1.3, 0.2], [1.3, 0.2], [-2.4, 0.4], [2.4, 0.4], [0, 1.3], [-1.2, 1.4], [1.2, 1.4]],
};

export function toggleRetinue(g, s) {
  const h = g.hero; if (!h || !isMobile(s)) return false;
  h.retinue ||= [];
  const k = h.retinue.indexOf(s.id);
  if (k >= 0) h.retinue.splice(k, 1); else h.retinue.push(s.id);
  emit(g, 'retinue', { s, joined: k < 0 });
  return k < 0;
}
export function retinueOf(g) {
  const h = g.hero; if (!h?.retinue) return [];
  h.retinue = h.retinue.filter((id) => g.structs.some((s) => s.id === id && !s.dead));
  return h.retinue.map((id) => g.structs.find((s) => s.id === id));
}
export function facing(g, x, y) {
  // the enemy comes from the main spawn: "forward" points at it
  const sp = (g.spawns.main || [0]);
  let fx = 0, fy = 0;
  for (const i of sp) { fx += (i % g.W) + 0.5; fy += ((i / g.W) | 0) + 0.5; }
  fx = fx / sp.length - x; fy = fy / sp.length - y;
  const l = Math.hypot(fx, fy) || 1;
  return [fx / l, fy / l];
}
function orderRetinue(g) {
  const h = g.hero; const list = retinueOf(g);
  if (!list.length) return;
  const [fx, fy] = facing(g, h.tx, h.ty);
  const rx = -fy, ry = fx; // right-hand vector
  let nf = 0, nl = 0;
  for (const s of list) {
    const melee = s.s.attack?.kind === 'melee';
    const slot = melee ? SLOTS.front[nf++ % SLOTS.front.length] : SLOTS.flank[nl++ % SLOTS.flank.length];
    const [sx, sy] = slot; // sx: right, sy: back (negative = forward)
    orderMove(g, s, h.tx + rx * sx - fx * sy, h.ty + ry * sx - fy * sy);
  }
}
function damageHero(g, amount, pierce = 0) {
  const h = g.hero; if (!h || h.down > 0) return;
  h.hp -= amount * (1 - clamp(h.def.armour - pierce, 0, 0.9));
  h.hitFlash = 0.15;
  if (h.hp <= 0) { h.down = h.def.respawn; h.hp = 0; S.heroFell(g); emit(g, 'toast', `${h.def.name} is carried back to the line`); }
}

// ---------------------------------------------------------------- waves
function offerCampChoice(g) {
  if (g.mode.sandbox || g.side === 'french-attack' || g.mode.french) return;
  const n = g.waveIndex + 1;
  const silver = 24 + n * 3;
  const arrows = 90 + n * 12;
  g.campChoice = {
    title: 'Between the attacks',
    body: 'The next companies are already forming. Take one thing. The other two stay as they are.',
    options: [
      { id: 'silver', label: 'Silver', note: `${silver} silver. No extra arrows, and no free ground.` },
      { id: 'arrows', label: 'Arrows', note: `${arrows} arrows. No silver, and no free ground.` },
      { id: 'ground', label: 'Ground', note: 'Two stakes or ditches may be placed without silver. No extra silver and no extra arrows.' },
    ],
    silver, arrows,
  };
  emit(g, 'camp', g.campChoice);
}

export function takeCampChoice(g, id) {
  const c = g.campChoice;
  if (!c || g.phase !== 'build') return false;
  if (id === 'silver') g.silver += c.silver;
  else if (id === 'arrows') g.arrows += c.arrows;
  else if (id === 'ground') { g.freeWorks = (g.freeWorks || 0) + 2; g.campTaken = 'ground'; }
  else return false;
  g.campChoice = null;
  emit(g, 'camp-taken', { id });
  return true;
}

export function startWave(g) {
  if (g.phase !== 'build') return false;
  if (g.campChoice) return false;
  const n = g.waveIndex + 1;
  let w = getWave(g, n);
  if (!w) return false;
  if (g.side === 'french-attack') {
    const groups = Object.entries(g.muster).filter(([, c]) => c > 0)
      .map(([enemy, count]) => ({ enemy, count, every: 0.35, spawn: g.D.ENEMIES[enemy].behaviour === 'hunt' && g.spawns.rear ? 'rear' : 'main' }));
    if (!groups.length) return false;
    w = { ...w, groups };
    g.through = 0;
  }
  w = S.frenchCouncil(g, w);
  g.waveIndex = n; g.waveT = 0; g.phase = 'wave'; g.stats.missesThisWave = 0; g.crisisRaised = false; g.raidHorn = false; g.routT = 0; g.lastPlace = null;
  g.currentWave = w;
  if (w.weather) setWeather(g, w.weather);
  g.nextWaveHpMul = w.hpMul || 1;
  g.spawnQueue = [];
  for (const gr of w.groups) {
    const o = Array.isArray(gr) ? { enemy: gr[0], count: gr[1], every: gr[2], at: gr[3], spawn: gr[4] } : gr;
    const pace = g.mode.pace || 1;
    for (let i = 0; i < o.count; i++) g.spawnQueue.push({ at: ((o.at || 0) + i * (o.every ?? 0.8)) * pace, enemy: o.enemy, spawn: o.spawn || 'main' });
  }
  if (g.mode.echo) {
    const later = g.spawnQueue.filter((_, i) => i % 2 === 0).map((s) => ({ ...s, at: s.at + g.mode.echo }));
    g.spawnQueue.push(...later);
  }
  g.spawnQueue.sort((a, b) => a.at - b.at);
  g.timedEvents = [...(w.events || []), ...(g.mode.waveEvents || [])].map((e) => ({ ...e, next: e.at ?? e.every ?? 0 }));
  emit(g, 'wave-start', { n, wave: w });
  if (w.herald) emit(g, 'toast', w.herald);
  return true;
}

function waveCleared(g) {
  const w = g.currentWave;
  if (g.side === 'french-attack') {
    const need = w.need || 1;
    if (g.through < need) {
      g.morale--;
      emit(g, 'toast', `Only ${g.through} of ${need} broke through. The advance falls back.`);
      if (g.morale <= 0) return endGame(g, 'defeat');
      g.waveIndex--; g.phase = 'build'; prepareNextWave(g); emit(g, 'phase', g.phase);
      return;
    }
  }
  g.silver += w.bonus ?? 25 + 5 * g.waveIndex;
  if (!g.infiniteArrows) {
    const recovered = Math.floor(g.stats.missesThisWave * 0.15);
    const resup = (g.mode.arrowsPerWave ?? 150) + (g.flags.has('baggage') ? 120 : 0);
    g.arrows += resup + recovered;
    emit(g, 'toast', `Pages bring up ${resup} arrows, and gather ${recovered} more from the field`);
  }
  for (const s of g.structs) if (s.side === 'player' && s.s.hp && !s.def.tags?.includes('wall')) s.hp = Math.min(s.s.hp, s.hp + s.s.hp * 0.25);
  for (const s of g.structs) if (s.morale != null) s.morale = Math.max(s.morale, 0.8);
  S.refillQuivers(g);
  S.payRansoms(g);
  if (g.hero) { g.hero.hp = g.hero.maxHp; g.hero.down = 0; }
  emit(g, 'wave-cleared', { n: g.waveIndex });
  if (!g.mode.endless && g.waveIndex >= waveList(g).length - 1) {
    if (g.mode.stages && g.stageIndex < g.mode.stages.length - 1) { g.phase = 'pack'; emit(g, 'phase', g.phase); return; }
    return endGame(g, 'victory');
  }
  g.phase = 'build';
  prepareNextWave(g);
  offerCampChoice(g);
  emit(g, 'phase', g.phase);
}

function endGame(g, result) {
  g.phase = 'over'; g.result = result;
  const named = g.structs.find((s) => s.campaign && s.name);
  if (named) {
    named.record = [...(named.record || []), { battle: g.mode.name, result, kills: named.xp || 0, wave: g.waveIndex + 1, form: named.form, drill: named.drill || 0 }];
    g.companyCarry = { unit: named.unit, name: named.name, drill: named.drill, form: named.form, record: named.record, xp: named.xp, rank: named.rank };
  }
  const card = result === 'victory' ? g.mode.outro : null;
  emit(g, 'over', { result, card });
}

// ---------------------------------------------------------------- campaign packing (March to Calais)
// Men march on their own feet. Stakes ride with the archers (each company carries 5);
// carts need wagon space. Everything else is left behind.
export function packPlan(g) {
  const items = g.structs.filter((s) => s.side === 'player' && !s.def.hidden);
  const companies = items.filter((s) => s.unit === 'archers').length;
  const capacity = { stakes: companies * 5, wagons: g.mode.wagons ?? 2 };
  return { items, capacity };
}
export function packAndMarch(g, choice = null) {
  const { items, capacity } = packPlan(g);
  let stakes = 0, wagons = 0;
  const carry = [];
  for (const s of items) {
    if (choice && !choice.has(s.id)) continue;
    if (s.unit === 'stakes') { if (stakes++ >= capacity.stakes) continue; }
    else if (s.unit === 'cart') { if (wagons++ >= capacity.wagons) continue; }
    else if (s.unit === 'ditch') continue;
    carry.push({ unit: s.unit, upgrades: { ...s.upgrades }, arrow: s.arrow, name: s.name, xp: s.xp, rank: s.rank, drill: s.drill, form: s.form, record: s.record, campaign: s.campaign, hpRatio: s.s.hp ? Math.min(1, s.hp / s.s.hp + 0.3) : 1 });
  }
  g.reserve = carry;
  if (g.rations != null) { g.rations = Math.max(0, g.rations - (currentStage(g).days || 3)); }
  startStage(g, g.stageIndex + 1);
  if (g.rations === 0) emit(g, 'toast', 'The food has run out. Hungry men draw slower.');
  return carry;
}

// ---------------------------------------------------------------- muster (playing the French)
export function musterCost(g, id) { return g.mode.sendCosts?.[id] ?? 10; }
export function addToMuster(g, id, n = 1) {
  const c = musterCost(g, id) * n;
  if (n > 0 && g.silver < c) return false;
  if (n < 0 && !(g.muster[id] > 0)) return false;
  g.silver -= c; g.muster[id] = (g.muster[id] || 0) + n;
  return true;
}

// ---------------------------------------------------------------- the tick
export function update(g, dtReal) {
  if (g.paused || g.phase === 'over') return;
  const speed = Math.max(1, Math.round(g.speed));
  // Catch up a late frame in short steps so a slow picture does not stretch the battle.
  let left = Math.min(Math.max(0, dtReal), 1) * speed;
  while (left > 1e-4) {
    const dt = Math.min(0.05, left);
    tick(g, dt);
    left -= dt;
  }
}

function tick(g, dt) {
  g.t += dt;
  const W = weatherDef(g);
  // mud: rain soaks every ploughed tile, and feet churn it faster
  const wet = W.wet || 0;
  for (let i = 0; i < g.mud.length; i++) {
    if (!tileDef(g, i).mud) continue;
    if (wet) g.mud[i] = Math.min(1, g.mud[i] + wet * dt * 0.0035);
    else g.mud[i] = Math.max(0, g.mud[i] - dt * 0.004);
  }
  for (const e of g.effects) e.t -= dt;
  g.effects = g.effects.filter((e) => e.t > 0);
  for (const s of g.structs) if (s.burning) { s.burning -= dt; if (s.burning <= 0) s.burning = 0; }
  if (g.volley.cd > 0) g.volley.cd -= dt * (g.holdFire ? 1.6 : 1);

  if (g.phase === 'wave') {
    g.waveT += dt;
    while (g.spawnQueue.length && g.spawnQueue[0].at <= g.waveT) {
      const q = g.spawnQueue.shift();
      spawnEnemy(g, q.enemy, q.spawn);
      if (q.spawn === 'rear') {
        if (!g.raidHorn) { g.raidHorn = true; emit(g, 'toast', 'A horn behind the line. Raiders are on the baggage road.'); }
        if (!g.crisisRaised && g.prisoners.length) { g.crisisRaised = true; S.prisonerCrisis(g); }
      }
    }
    for (const ev of g.timedEvents) {
      if (ev.next != null && g.waveT >= ev.next) {
        runEvent(g, ev);
        ev.next = ev.every ? ev.next + ev.every : null;
      }
    }
  }

  // pending volley arrows
  if (g.pending.length) {
    const keep = [];
    for (const p of g.pending) {
      if (p.at <= g.t) { if (!p.s.dead) fireShot(g, p.s.x + g.rng.range(-0.3, 0.3), p.s.y - 0.2, p.tx, p.ty, p.arrowId, { side: 'player', dmgMul: p.s.s.attack.damageMul || 1, src: p.s }); }
      else keep.push(p);
    }
    g.pending = keep;
  }

  // spatial buckets
  const buckets = new Map();
  for (const e of g.enemies) {
    if (e.dead) continue;
    const i = tileAt(g, e.x, e.y);
    let b = buckets.get(i); if (!b) buckets.set(i, (b = [])); b.push(e);
  }
  g.buckets = buckets;

  S.lightTick(g, dt);
  S.runnersTick(g, dt);
  advisorTick(g, dt);
  if (g.guardCrisis > 0) g.guardCrisis -= dt;
  updateStructs(g, dt, W);
  updateHero(g, dt);
  updateEnemies(g, dt, W, buckets);

  // shots
  for (const sh of g.shots) {
    sh.t += dt;
    const p = Math.max(0, Math.min(1, sh.t / sh.T));
    sh.x = sh.x0 + (sh.tx - sh.x0) * p; sh.y = sh.y0 + (sh.ty - sh.y0) * p;
    sh.h = 4 * sh.peak * p * (1 - p);
    sh.p = p;
    if (p >= 1) { sh.done = true; landShot(g, sh); }
  }
  g.shots = g.shots.filter((s) => !s.done);

  // ground effects
  for (const ef of g.effects) {
    if (!ef.dps) continue;
    if (ef.kind === 'embers' && W.rain) { ef.t -= dt * 2; }
    for (const e of g.enemies) if (!e.dead && dist2(e.x, e.y, ef.x, ef.y) < ef.r * ef.r) damageEnemy(g, e, ef.dps * dt, null);
  }

  g.enemies = g.enemies.filter((e) => !e.dead);

  if (g.phase === 'wave') {
    if (g.side !== 'french-attack' && g.lives <= 0) return endGame(g, 'defeat');
    if (!g.spawnQueue.length && !g.enemies.length) waveCleared(g);
    else if (!g.spawnQueue.length && g.enemies.length && g.enemies.every((e) => e.routing) && !g.shots.length && !g.pending.length) {
      g.routT = (g.routT || 0) + dt;
      if (g.routT >= 2) {
        for (const e of g.enemies) if (!e.dead && e.routing) { e.dead = true; e.fled = true; g.silver += Math.round((e.def.bounty || 0) * 0.5); emit(g, 'fled', e); }
        g.enemies = [];
        waveCleared(g);
      }
    } else g.routT = 0;
  }
}

function runEvent(g, ev) {
  const fn = g.D.EVENTS[ev.type];
  if (fn) fn(g, ev, { fireShot, damageStruct, spawnEnemy, setWeather, emit });
}

function updateStructs(g, dt, W) {
  const hero = g.hero && g.hero.down <= 0 ? g.hero : null;
  const hungry = g.rations === 0;
  for (const s of g.structs) {
    s.hitFlash = Math.max(0, s.hitFlash - dt);
    if (s.draw) s.draw = Math.max(0, s.draw - dt);
    if (s.swing) s.swing = Math.max(0, s.swing - dt);
    if (s.def.produce?.arrows && g.phase === 'wave') { s.acc = (s.acc || 0) + s.def.produce.arrows * dt; if (s.acc >= 1) { g.arrows += Math.floor(s.acc); s.acc %= 1; } }
    if (s.s.repair && g.phase === 'wave') {
      for (const o of g.structs) if (o !== s && o.def.tags?.includes('wall') && o.hp < o.s.hp && dist2(o.x, o.y, s.x, s.y) < s.s.repair.range ** 2) { o.hp = Math.min(o.s.hp, o.hp + s.s.repair.rate * dt); }
    }
    if (s.moving) { marchStep(g, s, dt); continue; }
    if (g.phase === 'wave') { S.structMoraleTick(g, s, dt); S.fatigueTick(g, s, dt); }
    const a = s.s.attack;
    if (!a || g.phase !== 'wave') continue;
    if (s.broken) { s.cd = Math.max(s.cd, 0.3); continue; }
    let rate = 1 / S.reloadFactor(g, s);
    if (hero && s.side === 'player' && dist2(hero.x, hero.y, s.x, s.y) < hero.def.aura.radius ** 2) rate /= hero.def.aura.reloadMul;
    if (hungry && !s.ai) rate *= 0.85;
    s.cd -= dt * rate;
    if (s.cd > 0) continue;
    const range = a.kind === 'bow' ? structRange(g, s) : a.range;
    // target: the enemy furthest along (closest to the line)
    const field = getField(g, 'foot', 'goal');
    let best = null, bv = Infinity;
    const r2 = range * range;
    for (const e of g.enemies) {
      if (e.dead) continue;
      if (dist2(e.x, e.y, s.x, s.y) > r2) continue;
      const v = field[tileAt(g, e.x, e.y)] ?? 99;
      if (v < bv) { bv = v; best = e; }
    }
    if (!best) { s.cd = 0.15; s.target = null; continue; }
    s.target = best;
    if (a.kind === 'melee') {
      const burden = 1 - S.guardBurden(g) * (g.guardCrisis > 0 ? 3 : 1);
      damageEnemy(g, best, a.damage * (s.state === 'wavering' ? g.D.RULES.morale.waverMelee : 1) * Math.max(0.1, burden), { pierce: a.pierce || 0, vs: {} }, true, s);
      s.cd = a.reload; s.swing = 0.25;
      continue;
    }
    if (g.holdFire && !s.ai) { s.cd = 0.2; continue; }
    // bow: every man looses an arrow
    const men = liveMen(s);
    const arrow = g.D.ARROWS[s.arrow] || g.D.ARROWS[a.arrow];
    let fired = 0;
    for (let k = 0; k < men; k++) {
      if (!S.takeFromQuiver(g, s, s.arrow)) break;
      const d = Math.hypot(best.x - s.x, best.y - s.y);
      const T = d / arrow.speed;
      const lead = T * 0.9;
      const [ox, oy] = g.rng.disc(a.spread ?? 0.5);
      fireShot(g, s.x + g.rng.range(-0.35, 0.35), s.y + g.rng.range(-0.2, 0.2), best.x + best.vx * lead + ox, best.y + best.vy * lead + oy, s.arrow || a.arrow,
        { side: 'player', dmgMul: a.damageMul || 1, delay: k * 0.05, src: s });
      fired++;
    }
    if (!fired) {
      // out of arrows: fight with mallets if anyone is close
      const md = 4 + (s.s.meleeDamage || 0);
      if (dist2(best.x, best.y, s.x, s.y) < 1.6) damageEnemy(g, best, md, { pierce: 0.1, vs: {} });
      s.cd = 1; s.dry = true;
      continue;
    }
    s.dry = false;
    S.loosed(g, s);
    s.cd = a.reload * (arrow.reloadMul || 1) * g.rng.range(0.9, 1.1);
    s.draw = 0.35;
  }
}

function updateHero(g, dt) {
  const h = g.hero; if (!h) return;
  h.hitFlash = Math.max(0, (h.hitFlash || 0) - dt);
  if (h.down > 0) {
    h.down -= dt;
    if (h.down <= 0) { h.down = 0; h.hp = h.maxHp; h.x = h.tx = h.home.x; h.y = h.ty = h.home.y; }
    return;
  }
  const dx = h.tx - h.x, dy = h.ty - h.y, d = Math.hypot(dx, dy);
  if (d > 0.05) {
    const sp = h.def.speed * dt;
    const nx = h.x + (dx / d) * Math.min(sp, d), ny = h.y + (dy / d) * Math.min(sp, d);
    const ti = tileAt(g, nx, ny);
    const t = ti >= 0 ? tileDef(g, ti) : null;
    if (t && (t.walk || t.build) && !t.water) { h.x = nx; h.y = ny; h.face = dx >= 0 ? 1 : -1; h.moving = true; }
    else { h.tx = h.x; h.ty = h.y; }
  } else h.moving = false;
  h.cd -= dt;
  const rg = h.def.ranged;
  if (rg && h.cd <= 0 && g.phase === 'wave' && !h.moving) {
    let best = null, bd = rg.range ** 2;
    for (const e of g.enemies) { const d2v = dist2(e.x, e.y, h.x, h.y); if (!e.dead && d2v < bd && d2v > 0.8) { bd = d2v; best = e; } }
    if (best && takeArrows(g, rg.arrow)) {
      const T = Math.sqrt(bd) / g.D.ARROWS[rg.arrow].speed;
      for (let k = 0; k < (rg.shots || 1); k++) fireShot(g, h.x, h.y - 0.2, best.x + best.vx * T, best.y + best.vy * T, rg.arrow, { side: 'player', dmgMul: rg.damageMul || 1, delay: k * 0.1 });
      h.cd = rg.reload; h.draw = 0.35; return;
    }
  }
  if (h.cd <= 0 && g.phase === 'wave') {
    let best = null, bd = h.def.melee.range ** 2;
    for (const e of g.enemies) { const d2v = dist2(e.x, e.y, h.x, h.y); if (!e.dead && d2v < bd) { bd = d2v; best = e; } }
    if (best) { damageEnemy(g, best, h.def.melee.damage, { pierce: 0.3, vs: {} }); h.cd = h.def.melee.reload; h.swing = 0.25; }
  }
  if (h.swing) h.swing = Math.max(0, h.swing - dt);
}

function updateEnemies(g, dt, W, buckets) {
  const hero = g.hero && g.hero.down <= 0 ? g.hero : null;
  const banners = g.enemies.filter((e) => e.def.aura && !e.dead);
  for (const e of g.enemies) {
    if (e.dead) continue;
    const d = e.def;
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    if (e.burn) { damageEnemy(g, e, e.burn.dps * dt, null); e.burn.t -= dt; if (e.burn.t <= 0 || W.rain) e.burn = null; if (e.dead) continue; }
    const ti = tileAt(g, e.x, e.y);
    if (ti < 0) { e.dead = true; continue; }
    const tdef = tileDef(g, ti);
    // mud
    if (tdef.mud && (W.wet || 0) > 0) g.mud[ti] = Math.min(1, g.mud[ti] + (d.weight || 1) * dt * 0.006 * W.wet);
    const mud = g.mud[ti];
    e.bogged = !!d.heavy && mud > 0.45;
    e.vx = 0; e.vy = 0;
    if (e.standing > 0) e.standing -= dt;
    e.cd -= dt;

    // ranged: stop and shoot at the nearest unit in range
    if (d.ranged && !e.routing && (e.shotsLeft ??= d.ranged.shots ?? 8) > 0) {
      e.shootCd -= dt;
      const rr = d.ranged.range * (W.rangeMul || 1) * S.lightRangeMul(g);
      let tgt = null, bd = rr * rr;
      for (const s of g.structs) {
        if (s.side !== 'player' || !s.s.hp || s.def.ground || !(s.s.attack || s.s.tags?.includes('wall'))) continue;
        // crossbowmen pick out the bowmen first
        const d2v = dist2(s.x, s.y, e.x, e.y);
        if (d2v > rr * rr) continue;
        // Prefer bow companies only among targets already inside true range.
        const score = d2v * (d.ranged.arrow === 'bolt' && s.s.attack?.kind === 'bow' ? 0.6 : 1);
        if (score < bd) { bd = score; tgt = s; }
      }
      if (hero) {
        const hd = dist2(hero.x, hero.y, e.x, e.y);
        if (hd <= rr * rr && (!tgt || hd < dist2(tgt.x, tgt.y, e.x, e.y))) tgt = hero;
      }
      if (tgt) {
        e.standing = 0.6;
        if (e.shootCd <= 0) {
          const arrow = d.ranged.arrow;
          const wetMul = arrow === 'bolt' ? (W.crossbowReload || 1) : 1;
          const [ox, oy] = g.rng.disc(0.35);
          fireShot(g, e.x, e.y, tgt.x + ox, tgt.y + oy, arrow, { side: 'enemy', target: tgt, dmgMul: d.ranged.damageMul || 1 });
          e.shootCd = d.ranged.reload * wetMul * g.rng.range(0.9, 1.15);
          e.shotsLeft--;
        }
        continue;
      }
    }

    // fight the hero if he is in the way
    if (hero && !e.routing && dist2(hero.x, hero.y, e.x, e.y) < (0.45 + (d.size || 0.25)) ** 2) {
      if (e.cd <= 0) { damageHero(g, d.melee?.damage || 5); e.cd = d.melee?.reload || 1; e.swing = 0.25; }
      continue;
    }

    S.enemyMoraleTick(g, e, dt);
    // pathing
    const target = e.routing ? 'spawn' : e.raid ? 'baggage' : e.behaviour === 'hunt' ? 'units' : e.behaviour === 'sap' ? 'walls' : 'goal';
    const field = getField(g, e.move, target);
    if (e.routing && (tdef.spawn || field[ti] < 0.6)) { e.dead = true; e.fled = true; g.silver += Math.round((d.bounty || 0) * 0.5); emit(g, 'fled', e); continue; }
    if (!e.routing && e.raid && tdef.goal) { raidBaggage(g, e); continue; }
    if (!e.routing && tdef.goal) { leak(g, e); continue; }
    const W_ = g.W, x = ti % W_, y = (ti / W_) | 0;
    let next = -1, nv = field[ti];
    for (const [dx, dy] of N8) {
      const j = idx(g, x + dx, y + dy);
      if (j < 0 || field[j] >= nv) continue;
      if (dx && dy && (!tileDef(g, y * W_ + x + dx).walk || !tileDef(g, (y + dy) * W_ + x).walk)) continue;
      nv = field[j]; next = j;
    }
    // something solid on the next tile (or our own)? fight it.
    const blocker = (j) => { const s = j >= 0 ? g.sAt[j] : null; return s && s.side === 'player' && s.s.hp && isSolidFor(s, e.move) ? s : null; };
    const here = blocker(ti);
    const ahead = next >= 0 ? blocker(next) : null;
    const foe = e.routing ? null : here || ahead;
    if (foe) {
      if (!e.charged && d.charge) {
        const braced = foe.form && g.D.DRILL?.[foe.unit]?.forms?.[foe.form]?.chargeMul;
        damageStruct(g, foe, d.charge.damage * (braced || 1));
        e.charged = true;
      }
      if (foe.s.impale && e.move === 'horse') { if (e.cd <= 0) { damageEnemy(g, e, foe.s.impale.damage, null, true, foe); S.shock(g, e.x, e.y, g.D.RULES.morale.impaleShock); damageStruct(g, foe, foe.s.impale.self); e.cd = d.melee?.reload || 1; } }
      else if (e.cd <= 0) {
        const mul = foe.def.tags?.includes('wall') ? (d.melee?.vs?.wall || 1) : 1;
        damageStruct(g, foe, (d.melee?.damage || 5) * mul);
        e.cd = d.melee?.reload || 1; e.swing = 0.25;
      }
      // lean toward the blocker
      e.x += (foe.x - e.x) * dt * 0.3 * (here ? -1 : 0.2);
      continue;
    }
    if (next < 0) {
      if (target !== 'goal') { e.behaviour = 'advance'; }
      continue;
    }
    // speed
    let sp = d.speed * (tdef.speed || 1);
    sp *= 1 - Math.min(0.7, mud * 0.6 * (d.mudSens ?? 1));
    const sHere = g.sAt[ti];
    if (sHere?.s.slow?.[e.move]) sp *= sHere.s.slow[e.move];
    const crowd = (buckets.get(ti)?.length || 1);
    if (e.move === 'foot' && crowd > 2) sp *= Math.max(0.45, 1 - 0.06 * (crowd - 2));
    for (const b of banners) if (b !== e && dist2(b.x, b.y, e.x, e.y) < b.def.aura.radius ** 2) { sp *= b.def.aura.speed; break; }
    if (e.standing > 0) sp *= 0.2;
    if (g.fallen) sp *= S.fallenSpeed(g, ti, e.move);
    if (e.routing) sp *= 1.15;
    const nx = (next % W_) + 0.5, ny = ((next / W_) | 0) + 0.5;
    let dx = nx - e.x, dy = ny - e.y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    // lateral spread so a column doesn't walk single file
    const px = -dy * e.lane, py = dx * e.lane;
    let tx = nx + px - e.x, ty = ny + py - e.y; const tl = Math.hypot(tx, ty) || 1;
    e.vx = (tx / tl) * sp; e.vy = (ty / tl) * sp;
    const mx = e.x + e.vx * dt, my = e.y + e.vy * dt;
    const mi = tileAt(g, mx, my);
    if (mi >= 0 && tileDef(g, mi).walk) { e.x = mx; e.y = my; }
    else { e.x += dx * sp * dt; e.y += dy * sp * dt; }
    if (Math.abs(e.vx) > 0.05) e.face = e.vx > 0 ? 1 : -1;
    e.step += sp * dt * 6;
  }
}

function isSolidFor(s, move) {
  const sd = s.s.solid;
  return sd === true || (sd && sd[move]);
}

// Handy for the sandbox and for ChatGPT: everything in one place.
export const API = {
  createGame, update, startWave, placeStruct, orderMove, toggleRetinue, retinueOf, isMobile, canPlace, sellStruct, upgradeStruct, setArrow, arrowAvailable,
  buyDoctrine, callVolley, volleyPlan, volleyReady, moveHero, spawnEnemy, setWeather, packPlan, packAndMarch,
  addToMuster, musterCost, structRange, unitCost, placeCost, getWave, totalWaves, on, emit, undoPlace, buyDrill, nextDrill, previewDrill, takeCampChoice,
};
