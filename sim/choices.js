// Yew • the decisions of the day. Puts each choice in data/choices.js into the battle:
// the line walking forward with its stakes, and what becomes of the prisoners.
// Reads and changes the state made by sim/battle.js; draws nothing.
import { CHOICES, BREATH } from '../data/choices.js';
import { stakesPlanted, spawnRising } from './battle.js';

const { min, max, round, floor, hypot } = Math;

// Newer battles carry their own decisions in their data (data/crecy.js).
const choicesOf = b => b.data.choices || CHOICES[b.data.id] || {};

// The decision that waits before the next wave, if there is one and it has not been made.
export function decisionFor(b) {
  const d = choicesOf(b)[b.wave + 1];
  if (!d || b.phase === 'over' || b.chosen?.[d.key] !== undefined) return null;
  return d.needs && !(b[d.needs] > 0) ? null : d;
}
export const wordsOf = (b, d) => (typeof d.text === 'function' ? d.text(b[d.needs]) : d.text);

export function decide(b, d, i) {
  const o = d.options[i];
  if (!o || decisionFor(b) !== d) return false;
  (b.chosen ??= {})[d.key] = i;
  const w = o.do;
  if (w.riders) b.riders = w.riders;
  if (w.forward) stepForward(b, w);
  if (w.kill) {
    const n = round(b.captured * w.kill);
    b.stats.prisonersKilled = n; b.captured -= n;
    b.gold = max(0, b.gold - n * w.crowns);
  }
  if (w.guard) setGuard(b, w.guard);
  for (const unit in w.pool || {}) b.pool[unit] += w.pool[unit];
  if (w.gain) b.gold += w.gain;
  if (w.arrows && b.carts[0]) b.carts[0].arrows += w.arrows;
  if (w.tire) for (const c of b.companies) if (c.unit === 'archers') c.stamina *= w.tire;
  if (w.heart) for (const c of b.companies) c.nerve = w.heart;
  if (w.household) for (const c of b.companies) if (c.household) { c.men = min(c.men, w.household); }
  b.events.push({ type: 'decided', key: d.key, option: i });
  return true;
}
// Everything decided so far, in the words of the roll, beside what Henry did.
export const decisions = b => Object.values(choicesOf(b)).filter(d => b.chosen?.[d.key] !== undefined)
  .map(d => ({ key: d.key, yours: d.options[b.chosen[d.key]].roll, same: !!d.options[b.chosen[d.key]].henry, henry: d.henry }));

// The whole line pulls up its stakes and walks forward, then plants them again where it stops.
function stepForward(b, w) {
  const far = min(...b.companies.map(c => c.homeZ)), by = max(0, min(w.forward, far - b.data.deploy.zone[0]));
  for (const c of b.companies) c.homeZ -= by;
  b.march = { by, stakes: b.stakes, keep: w.stakes, wind: w.wind, from: b.standard.z, t: 0 };
  b.stakes = []; stakesPlanted(b);
}
// Walks the line. Call each step until it returns false.
export function march(b, dt) {
  const m = b.march;
  if (!m) return false;
  m.t += dt;
  let walking = false;
  for (const c of b.companies) {
    const left = c.z - c.homeZ;
    if (left > .01) { c.z -= min(left, 2 * dt); walking = true; }
  }
  b.standard.z = max(m.from - m.by, m.from - m.t * 2);
  if (walking) return true;
  const edge = b.data.deploy.stakeZone[0];
  m.stakes.forEach((s, i) => { if ((i * 7) % 100 < m.keep * 100) b.stakes.push({ ...s, z: max(edge, s.z - m.by) }); });
  b.stakeTotal -= m.stakes.length - b.stakes.length;
  stakesPlanted(b);
  for (const c of b.companies) if (c.unit === 'archers') c.stamina *= m.wind;
  b.march = null;
  b.events.push({ type: 'planted', stakes: b.stakes.length });
  return false;
}

// The two weakest archer companies go back to the baggage and stand over the prisoners.
function setGuard(b, n) {
  const picked = b.companies.filter(c => c.unit === 'archers' && c.men > 0).sort((p, q) => p.men - q.men).slice(0, n);
  picked.forEach((c, i) => {
    c.state = 'guard'; c.homeX = b.baggage.x + (i ? 13 : -13); c.homeZ = b.baggage.z - 9;
    c.x = c.homeX; c.z = c.homeZ; c.face = c.homeFace = Math.PI;
  });
}
// While they are held, a line that gives way sets them loose behind it.
export function watchPrisoners(b) {
  if (b.risen || !b.companies.some(c => c.state === 'guard')) return;
  let men = 0, start = 0;
  for (const c of b.companies) if (c.state !== 'guard' && !c.household) { start += c.start; if (c.state !== 'broken') men += c.men; }
  if (men > start * .45) return;
  b.risen = min(24, floor(b.captured / 3));
  if (!b.risen) return;
  b.captured -= b.risen;
  spawnRising(b, b.risen);
  b.events.push({ type: 'rising', count: b.risen });
}

// The French men-at-arms nearest the line: how far off, and how much breath the mud has left them.
export function press(b) {
  let best = null;
  for (const g of b.groups) {
    if (g.mounted || g.rear || g.def.weight !== 'plate' || g.alive < 6) continue;
    let n = 0, breath = 0, dist = 999;
    for (const a of g.agents) if (a.state === 'advance' || a.state === 'melee') { n++; breath += a.stamina; dist = min(dist, front(b, a)); }
    if (n >= 6 && (!best || dist < best.dist)) best = { group: g, n, breath: breath / n, dist: max(0, dist) };
  }
  if (best) { best.word = BREATH.words.find(([at]) => best.breath >= at)[1]; best.near = best.dist < BREATH.near; }
  return best;
}
const front = (b, a) => { let d = 999; for (const c of b.companies) if (c.men > 0 && c.state === 'line') d = min(d, hypot(c.x - a.x, c.z - a.z)); return d - 4; };
