// The deeper layers: morale, fatigue, quivers and arrow runners, the fallen, the French commander,
// veterans, light, prisoners and ransom. Each is a small function the tick calls; numbers live in
// data/rules.js so they can be tuned without touching code.
import { clamp, dist2 } from './util.js';
import { tileAt, tileDef, invalidateFields } from './map.js';
import { emit, facing } from './game.js';

const R = (g) => g.D.RULES;

// ================================================================ morale
export function enemyMoraleStart(g, d) { return d.morale ?? R(g).morale.enemyDefault; }

// someone near e died or broke: shake everyone close
export function shock(g, x, y, amount, radius = 2) {
  for (const o of g.enemies) {
    if (o.dead || o.routing) continue;
    if (dist2(o.x, o.y, x, y) < radius * radius) o.morale -= amount * (o.def.steady ? 0.5 : 1);
  }
}

export function enemyMoraleTick(g, e, dt) {
  const M = R(g).morale;
  if (e.routing) return;
  if (e.bogged) e.morale -= M.boggedPerSec * dt;
  // banners rally
  for (const b of g.enemies) if (b !== e && b.def.aura && !b.dead && !b.routing && dist2(b.x, b.y, e.x, e.y) < b.def.aura.radius ** 2) { e.morale = Math.min(e.moraleMax, e.morale + M.bannerRallyPerSec * dt); break; }
  // panic from routing comrades running back through the ranks
  for (const r of g.enemies) if (r.routing && !r.dead && dist2(r.x, r.y, e.x, e.y) < 1) { e.morale -= M.panicPerSec * dt; break; }
  if (e.morale < M.routAt && !e.def.fearless) {
    e.routing = true;
    shock(g, e.x, e.y, M.routShock, 1.6);
    emit(g, 'rout', e);
  }
}

export function structMoraleTick(g, s, dt) {
  if (!s.s.hp || s.def.hidden || s.ai || s.def.men === 0) return;
  const M = R(g).morale;
  const h = g.hero && g.hero.down <= 0 ? g.hero : null;
  const inCommand = h && dist2(h.x, h.y, s.x, s.y) < commandRadius(g) ** 2;
  // flanked: an enemy close by, beside or behind the company
  const [fx, fy] = facing(g, s.x, s.y);
  let flanked = false, near = false;
  for (const e of g.enemies) {
    if (e.dead || e.routing) continue;
    const dx = e.x - s.x, dy = e.y - s.y, d2 = dx * dx + dy * dy;
    if (d2 < 9) near = true;
    if (d2 < 2.6 && (dx * fx + dy * fy) / Math.sqrt(d2 || 1) < 0.2) flanked = true;
  }
  s.flanked = flanked;
  if (flanked) s.morale -= M.flankedPerSec * dt;
  if (inCommand) s.morale += M.heroRallyPerSec * dt;
  else if (!near) s.morale += M.restRallyPerSec * dt;
  s.morale = clamp(s.morale, 0, 1 + 0.1 * (s.rank || 0));
  const was = s.state;
  s.state = s.morale < M.breakAt ? 'broken' : s.morale < M.waverAt ? 'wavering' : s.broken && s.morale < M.recoverAt ? 'broken' : 'steady';
  s.broken = s.state === 'broken';
  if (was && was !== s.state) emit(g, 'company-state', { s, from: was, to: s.state });
}

export function structShaken(g, s, frac) {
  if (s.morale == null) return;
  s.morale -= frac * R(g).morale.damageToMorale;
}
export function friendLost(g, s) {
  for (const o of g.structs) if (o !== s && o.morale != null && dist2(o.x, o.y, s.x, s.y) < 2.5 ** 2) o.morale -= R(g).morale.friendLost;
}
export function heroFell(g) { for (const o of g.structs) if (o.morale != null) o.morale -= R(g).morale.heroFell; }

export function commandRadius(g) { return g.hero?.def.command ?? g.hero?.def.aura?.radius ?? 3; }

// Multiplier on a company's reload time from fatigue, morale and rank.
export function reloadFactor(g, s) {
  const F = R(g).fatigue, M = R(g).morale;
  let f = 1 + (s.fatigue || 0) * F.reloadPenalty;
  if (s.state === 'wavering') f *= M.waverReload;
  f *= 1 - 0.06 * (s.rank || 0);
  return f;
}

// ================================================================ fatigue
export function fatigueTick(g, s, dt) {
  if (s.fatigue == null) return;
  const F = R(g).fatigue;
  s.restT = (s.restT || 0) + dt;
  if (s.restT > F.restAfter) s.fatigue = Math.max(0, s.fatigue - dt * (g.holdFire ? F.recoverHold : F.recover));
}
export function loosed(g, s) {
  if (s.fatigue == null) return;
  s.fatigue = Math.min(1, s.fatigue + R(g).fatigue.perLoose * (s.s.fatigueMul ?? 1));
  s.restT = 0;
}

// ================================================================ quivers and arrow runners
// Each company carries its own arrows (a sheaf of 24 a man). The baggage holds the reserve (g.arrows).
// When a quiver runs low, a page runs a bundle up from the baggage or the nearest cart.
export function quiverCap(g, s) { return Math.round((s.s.men || 1) * R(g).quiver.perMan * (s.s.quiverMul || 1)); }
export function initQuiver(g, s) { if (s.s.attack?.kind === 'bow') { s.quiver = quiverCap(g, s); s.fatigue = 0; } }

export function takeFromQuiver(g, s, arrowId) {
  const c = g.D.ARROWS[arrowId]?.cost || 1;
  if (g.infiniteArrows || s.ai) return true;
  if (s.quiver == null) initQuiver(g, s);
  if (s.quiver < c) return false;
  s.quiver -= c; g.stats.arrows++;
  return true;
}

export function runnersTick(g, dt) {
  const Q = R(g).quiver;
  if (g.phase === 'wave' && !g.infiniteArrows) {
    for (const s of g.structs) {
      if (s.quiver == null || s.ai || s.moving) continue;
      const cap = quiverCap(g, s);
      if (s.quiver > cap * Q.callAt || s.runner || g.arrows <= 0) continue;
      const src = nearestDepot(g, s);
      if (g.runners.some((r) => !r.done && !r.back && dist2(r.x, r.y, src.x, src.y) < 0.8)) continue;
      const carry = Math.min(g.arrows, Math.max(Q.bundle, Math.round(cap * 0.6)));
      g.arrows -= carry;
      const r = { id: s.id + ':' + g.t.toFixed(2), x: src.x, y: src.y, to: s, carry, speed: Q.runnerSpeed, hp: Q.runnerHp, back: false };
      s.runner = r; g.runners.push(r);
    }
  }
  for (const r of g.runners) {
    const tx = r.back ? r.home?.x ?? r.x : r.to.x, ty = r.back ? r.home?.y ?? r.y : r.to.y;
    r.home ||= { x: r.x, y: r.y };
    const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy);
    const sp = r.speed * dt * (1 - Math.min(0.5, (g.mud[tileAt(g, r.x, r.y)] || 0) * 0.5));
    if (d > sp) { r.x += (dx / d) * sp; r.y += (dy / d) * sp; continue; }
    if (!r.back) {
      if (!r.to.dead) { r.to.quiver = Math.min(quiverCap(g, r.to) * 1.2, (r.to.quiver || 0) + r.carry); r.to.runner = null; emit(g, 'resupplied', r.to); }
      else g.arrows += r.carry;
      r.back = true;
    } else r.done = true;
  }
  // raiders and horsemen cut down pages they reach
  for (const r of g.runners) {
    if (r.done) continue;
    for (const e of g.enemies) if (!e.dead && !e.routing && dist2(e.x, e.y, r.x, r.y) < 0.36) { r.done = true; if (!r.back && r.to) r.to.runner = null; emit(g, 'runner-lost', r); break; }
  }
  g.runners = g.runners.filter((r) => !r.done);
}

function nearestDepot(g, s) {
  let best = null, bd = Infinity;
  for (const c of g.structs) if (c.def.produce?.arrows && !c.dead) { const d = dist2(c.x, c.y, s.x, s.y); if (d < bd) { bd = d; best = { x: c.x, y: c.y }; } }
  for (const i of g.goals) { const x = (i % g.W) + 0.5, y = ((i / g.W) | 0) + 0.5, d = dist2(x, y, s.x, s.y); if (d < bd) { bd = d; best = { x, y }; } }
  return best || { x: s.x, y: g.H - 0.5 };
}

// Between waves, pages refill every quiver from the baggage.
export function refillQuivers(g) {
  for (const s of g.structs) {
    if (s.quiver == null || s.ai) continue;
    const need = Math.max(0, quiverCap(g, s) - s.quiver);
    const give = g.infiniteArrows ? need : Math.min(need, g.arrows);
    s.quiver += give; if (!g.infiniteArrows) g.arrows -= give;
    s.fatigue = 0; s.runner = null;
  }
  g.runners = [];
}

// ================================================================ the fallen
export function addFallen(g, e) {
  const i = tileAt(g, e.x, e.y); if (i < 0) return;
  const F = R(g).fallen;
  g.fallen[i] = Math.min(F.max, g.fallen[i] + (e.move === 'horse' ? F.horse : e.def.heavy ? F.heavy : F.light));
  if (++g.fallenSince >= F.repathEvery) { g.fallenSince = 0; invalidateFields(g); }
}
export function fallenSpeed(g, i, move) {
  const F = R(g).fallen, c = g.fallen[i] || 0;
  return 1 - Math.min(move === 'horse' ? F.maxSlowHorse : F.maxSlowFoot, c * (move === 'horse' ? F.slowHorse : F.slowFoot));
}
export function fallenCost(g, i, move) { return (g.fallen[i] || 0) * (move === 'horse' ? R(g).fallen.pathHorse : R(g).fallen.pathFoot); }

// ================================================================ the French commander (adaptive enemy)
// Before each wave the enemy reads your defences: it routes foot around your killing grounds,
// dismounts if it sees stakes, adds crossbowmen against massed archers, and sends flankers at
// your weaker wing. Turn off per mode with `adaptive: false`.
export function threatMap(g) {
  if (g.threat && g.threatVersion === g.fieldsVersion) return g.threat;
  const t = new Float32Array(g.W * g.H);
  for (const s of g.structs) {
    if (s.ai || s.s.attack?.kind !== 'bow') continue;
    const r = (s.s.attack.range + 0.6 * ((tileDef(g, s.i).height || 0) + (s.s.height || 0)));
    const men = s.s.men || 1;
    const x0 = Math.max(0, Math.floor(s.x - r)), x1 = Math.min(g.W - 1, Math.floor(s.x + r));
    const y0 = Math.max(0, Math.floor(s.y - r)), y1 = Math.min(g.H - 1, Math.floor(s.y + r));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (dist2(x + 0.5, y + 0.5, s.x, s.y) < r * r) t[y * g.W + x] += men;
  }
  g.threat = t; g.threatVersion = g.fieldsVersion;
  return t;
}

export function frenchCouncil(g, wave) {
  const A = R(g).adaptive;
  if (g.mode.adaptive === false || g.side === 'french-attack' || !wave?.groups) return wave;
  const mine = g.structs.filter((s) => !s.ai && !s.def.hidden);
  const stakes = mine.filter((s) => s.unit === 'stakes').length;
  const archers = mine.filter((s) => s.s.attack?.kind === 'bow').length;
  const notes = [];
  let groups = wave.groups.map((gr) => (Array.isArray(gr) ? { enemy: gr[0], count: gr[1], every: gr[2], at: gr[3], spawn: gr[4] } : { ...gr }));
  const enemySide = (id) => g.D.ENEMIES[id]?.side;
  if (stakes >= A.dismountAtStakes && groups.some((x) => x.enemy === 'knight')) {
    for (const x of groups) if (x.enemy === 'knight') { const n = Math.round(x.count * A.dismountShare); x.count -= n; groups.push({ ...x, enemy: 'manAtArms', count: n, every: x.every || 0.8 }); }
    notes.push('dismount');
  }
  if (archers >= A.crossbowsAtArchers && enemySide(groups[0].enemy) === 'french') {
    groups.push({ enemy: 'crossbowman', count: Math.min(8, Math.round(archers * A.crossbowsPerArcher)), every: 1, at: 2 });
    notes.push('crossbows');
  }
  // which wing is weaker?
  const t = threatMap(g);
  let left = 0, right = 0;
  for (let i = 0; i < t.length; i++) { if (i % g.W < g.W / 2) left += t[i]; else right += t[i]; }
  const weak = left < right ? 'left' : 'right';
  if (Math.abs(left - right) > A.wingGap * Math.max(1, left + right) && groups.some((x) => g.D.ENEMIES[x.enemy]?.move === 'horse')) {
    notes.push('flank-' + weak);
  }
  g.frenchPlan = { weak, notes, left, right };
  if (notes.length) emit(g, 'french-plan', g.frenchPlan);
  return { ...wave, groups };
}

// Spawn tile choice: lean toward the weaker wing.
export function pickSpawnTile(g, tiles, kind, enemyDef) {
  const plan = g.frenchPlan;
  if (!plan || kind !== 'main' || tiles.length < 2 || g.rng() > R(g).adaptive.wingBias) return g.rng.pick(tiles);
  const half = tiles.filter((i) => (plan.weak === 'left' ? i % g.W < g.W / 2 : i % g.W >= g.W / 2));
  return g.rng.pick(half.length ? half : tiles);
}

// ================================================================ veterans
const RANKS = [0, 8, 25, 60];
export function creditKill(g, src) {
  if (!src || src.ai || src.dead || src === g.hero) return;
  src.xp = (src.xp || 0) + 1;
  const rank = RANKS.filter((n) => src.xp >= n).length - 1;
  if (rank > (src.rank || 0)) { src.rank = rank; emit(g, 'promoted', src); }
}
export const RANK_NAMES = ['Green', 'Blooded', 'Seasoned', 'Veteran'];

const COMPANIES = {
  english: ['Cheshire', 'Lancashire', 'Kent', 'Derbyshire', 'Gwent', 'Shropshire', 'Norfolk', 'Suffolk', 'Yorkshire', 'Hereford', 'Gloucester', 'Cornwall', 'Devon', 'Essex', 'Wiltshire', 'Warwick'],
  french: ['Harfleur', 'Montivilliers', 'Rouen', 'Caux', 'Fécamp', 'Lillebonne', 'Dieppe', 'Honfleur'],
};
export function nameCompany(g, s) {
  if (!s.def.men || s.def.hidden || s.ai || s.name) return;
  const pool = COMPANIES[s.def.side] || COMPANIES.english;
  const used = new Set(g.structs.map((o) => o.name));
  const free = pool.filter((n) => !used.has(`${n} ${s.def.short || s.def.name}`));
  const n = free.length ? free[(g.rng() * free.length) | 0] : pool[(g.rng() * pool.length) | 0];
  s.name = `${n} ${s.def.short || s.def.name}`;
}

// ================================================================ light
export function lightTick(g, dt) {
  const w = g.phase === 'wave' ? g.currentWave : g.nextWave;
  const target = w?.light ?? currentStageLight(g);
  g.light += (target - g.light) * Math.min(1, dt / 12);
}
function currentStageLight(g) { return (g.mode.stages?.[g.stageIndex]?.light) ?? g.mode.light ?? 1; }
export function lightRangeMul(g) { const L = R(g).light; return L.minRange + (1 - L.minRange) * clamp(g.light, 0, 1); }

// ================================================================ prisoners and ransom
// A noble who breaks or is beaten down close to your men may yield rather than die.
export function tryCapture(g, e) {
  const P = R(g).prisoners;
  if (g.side === 'french-attack' || !e.def.ransom) return false;
  const nearMen = g.structs.some((s) => !s.ai && s.s.attack?.kind === 'melee' && dist2(s.x, s.y, e.x, e.y) < P.captureRange ** 2)
    || (g.hero && g.hero.down <= 0 && dist2(g.hero.x, g.hero.y, e.x, e.y) < P.captureRange ** 2);
  const chance = (nearMen ? P.chanceNearMen : 0) + (e.bogged ? P.chanceBogged : 0) + (e.routing ? P.chanceRouting : 0);
  if (g.rng() >= chance) return false;
  e.dead = true; e.captured = true;
  g.prisoners.push({ type: e.type, name: e.def.name, ransom: e.def.ransom });
  emit(g, 'captured', e);
  return true;
}
export function ransomValue(g) { return g.prisoners.reduce((a, p) => a + p.ransom, 0); }
export function payRansoms(g) {
  const v = Math.round(ransomValue(g) * R(g).prisoners.paidPerWave);
  if (v > 0) { g.silver += v; g.ransomPaid += v; emit(g, 'ransom', { amount: v, held: g.prisoners.length }); }
  return v;
}
// Guarding prisoners ties men down: every few prisoners slows your melee companies a little.
export function guardBurden(g) { return Math.min(R(g).prisoners.maxBurden, g.prisoners.length * R(g).prisoners.burdenEach); }
// The raid on the baggage forces a choice, as it did on 25 October 1415.
export function prisonerCrisis(g) {
  if (!g.prisoners.length || g.pendingDecision) return;
  g.pendingDecision = {
    id: 'prisoners', title: 'The baggage is attacked',
    body: `Raiders are in the rear and you hold ${g.prisoners.length} prisoners. If they rise up, the line could break. At Agincourt, Henry ordered many prisoners killed. Chroniclers say many of his men balked at first, because a prisoner meant a ransom.`,
    options: [
      { id: 'keep', label: 'Keep them under guard', note: 'Keep the ransoms. Your melee companies are tied down while the raid lasts.' },
      { id: 'kill', label: 'Order them killed', note: 'Frees every man for the fight. The ransoms are lost and your men are shaken.' },
    ],
  };
  g.paused = true;
  emit(g, 'decision', g.pendingDecision);
}
export function resolveDecision(g, optionId) {
  const d = g.pendingDecision; if (!d) return;
  if (d.id === 'prisoners') {
    if (optionId === 'kill') {
      g.prisoners = [];
      for (const s of g.structs) if (s.morale != null) s.morale -= 0.25;
      g.guardCrisis = 0;
    } else g.guardCrisis = 30; // seconds of heavy guard duty
  }
  g.decisions.push({ id: d.id, choice: optionId, wave: g.waveIndex });
  g.pendingDecision = null; g.paused = false;
  emit(g, 'decided', { id: d.id, choice: optionId });
}
