// Yew • commanding the French. The player holds a hand of troops for each division and sends them down the
// three tracks; the English line is run by `defend`. Changes the state made by sim/battle.js; draws nothing.
import { TROOPS, RULES, DIVISIONS } from '../data/french.js';
import * as S from './battle.js';
import { decide } from './choices.js';

const { min, max, floor, round } = Math;
export const LANES = ['right', 'centre', 'left'];      // as the French see them, left to right

// How steady the English are and how well they mend; a level may change it (data/levels.js).
const english = b => ({ ...RULES.english, ...b.data.english });
export function command(b) {
  b.f = { hands: DIVISIONS.map(d => [...d.hand]), hand: [], ready: { left: 0, centre: 0, right: 0 }, rally: 0, think: 0, sent: 0, last: 0, quiet: [0, 0, 0], moved: [0, 0, 0], used: new Set(), broke: new Set() };
  for (const k of b.carts) k.arrows = RULES.arrows * (b.data.english?.arrows || 1);
  for (const c of b.companies) c.nerve = english(b).nerve;
  b.more = true;
}
// The one decision before the battle changes what is in each division's hand.
export function choose(b, d, i) {
  if (!decide(b, d, i)) return false;
  const h = d.options[i].hand || {};
  for (const k in h.drop || {}) { const at = b.f.hands[k].indexOf(h.drop[k]); if (at >= 0) b.f.hands[k].splice(at, 1); }
  for (const k in h.add || {}) b.f.hands[k].push(...h.add[k]);
  return true;
}
const ORDER = Object.keys(TROOPS);
export function advance(b) {
  // Men who were driven off come on again with the next division.
  const foot = b.stats.routed - (b.f.counted || 0), left = b.f.hand, before = S.summary(b).men;
  if (b.phase === 'battle') return false;
  if (b.wave >= 0) refresh(b);
  b.f.torn = b.wave >= 0 ? lineOf(b).flatMap((m, i) => (m < TORN ? [i] : [])) : [];
  b.f.mended = S.summary(b).men - before;
  if (!S.startWave(b)) return false;
  b.f.counted = b.stats.routed;
  b.f.until = b.t + RULES.spell;
  b.f.hand = [...b.f.hands[b.wave], ...left].sort((p, q) => ORDER.indexOf(p) - ORDER.indexOf(q));
  if (b.wave && floor(foot * RULES.back) >= 8) { b.f.hand.push('rallied'); b.f.back = min(40, floor(foot * RULES.back)); }
  b.f.ready = { left: 0, centre: 0, right: 0 }; b.more = true;
  b.f.rally = 1;
  return true;
}
export const standing = b => b.agents.reduce((n, a) => n + (S.isActive(a) && a.state !== 'rout' && !a.group.rear ? 1 : 0), 0);
// Once all of a division has gone in and only a few are still fighting, it can be called back. Men who get away can come on again
// with the next one, and the English close up their ranks, just as when an attack burns out by itself.
export const canCall = b => b.phase === 'battle' && (!b.f.hand.length || timeLeft(b) <= 0) && !b.pending.length && b.wave < DIVISIONS.length - 1 && b.t - b.f.last > RULES.call.after && standing(b) <= RULES.call.men;
export function callBack(b) {
  if (!canCall(b)) return false;
  for (const a of b.agents) if (S.isActive(a) && a.state !== 'rout') { a.state = 'rout'; a.foe = null; }
  b.more = false; b.events.push({ type: 'calledBack' });
  return true;
}
// Between divisions Henry closes up his ranks and gives the best places to his best bowmen.
function refresh(b) {
  const E = english(b);
  // Scattered losses are easily made good. A part of the line that has been torn open is not.
  const held = lineOf(b), G = RULES.gap;
  for (const c of b.companies) {
    const torn = held[2 - (c.sector ?? 1)] < G.under, fill = torn ? E.fill * G.fill : min(1, E.fill * G.light);
    if (c.men <= 0 && (torn || c.household)) continue;
    // Where the line still holds, even a company cut down to the last man is made up again from its neighbours.
    if (c.men <= 0) { c.men = round(c.start * fill * G.anew); c.state = 'line'; c.morale = .8; c.x = c.homeX; c.z = c.homeZ; c.arrows = c.men * (c.def.arrows || 0); } else c.men = min(c.start, c.men + round((c.start - c.men) * fill));
  }
  b.gold = 1e4;
  b.companies.filter(c => c.unit === 'archers' && c.men > 0 && c.rank === 'archer').sort((p, q) => q.kills - p.kills).slice(0, E.train).forEach(c => S.upgrade(b, c, 'yeoman'));
}
// A division cannot stand under the arrows for ever. When its time is up the next one pushes forward with
// whatever it left behind; when the last one's is up, the men still waiting ride away.
export const timeLeft = b => max(0, b.f.until - b.t);
export function hurry(b) {
  if (b.phase !== 'battle' || !b.f.hand.length || timeLeft(b) > 0) return false;
  if (b.wave < DIVISIONS.length - 1) { b.more = false; return 'push'; }
  b.f.fled = b.f.hand.length; b.f.hand = []; b.more = false;
  b.events.push({ type: 'rodeAway', count: b.f.fled });
  return 'away';
}
// Seconds until a track will take another troop, 0 when it is clear.
export const lastOn = b => b.f.lane;
export const waitFor = (b, lane) => max(0, b.f.ready[lane] - b.t);
// Men in a troop: as in data/french.js, or more or fewer at another level.
export const menIn = (b, g) => round(g.count * (b.data.troop || 1));
export function send(b, type, lane) {
  const at = b.f.hand.indexOf(type), T = TROOPS[type];
  if (b.phase !== 'battle' || at < 0 || (!T.round && waitFor(b, lane) > 0)) return false;
  b.f.hand.splice(at, 1); b.f.sent++; b.f.last = b.t; if (!T.round) { b.f.used.add(lane); b.f.lane = lane; }
  for (const g of T.groups) b.pending.push({
    ...g, count: type === 'rallied' ? b.f.back : menIn(b, g), at: b.t + (T.round ? 8 : .1),
    ...(T.round ? {} : { route: lane, aim: lane }),
  });
  // The track fills behind them, and it takes the marshals a while to get the next troop formed up for another.
  if (!T.round) for (const l of LANES) b.f.ready[l] = max(b.f.ready[l], b.t + (b.data.wait || RULES.lane) + (l === lane ? 0 : RULES.form));
  b.more = b.f.hand.length > 0;
  b.events.push({ type: 'sent', troop: type, lane });
  return true;
}
// The track a man is on, or came down.
export const laneOf = (b, a) => LANES.reduce((m, l) => (Math.abs(b.routes[l].end.x - a.x) < Math.abs(b.routes[m].end.x - a.x) ? l : m), 'centre');
// The trumpets carry to one track: the one with the most men on it.
export function heard(b) {
  const n = { left: 0, centre: 0, right: 0 };
  for (const a of b.agents) if (S.isActive(a) && !a.group.rear) n[laneOf(b, a)]++;
  return LANES.reduce((m, l) => (n[l] > n[m] ? l : m), 'centre');
}
// The trumpets: men on the field catch their breath and their courage, and some of those running turn round.
export function rally(b) {
  if (b.phase !== 'battle' || !b.f.rally) return 0;
  let n = 0;
  const lane = heard(b);
  for (const a of b.agents) {
    if (!S.isActive(a) || a.group.rear || laneOf(b, a) !== lane) continue;
    if (a.state === 'rout') { if (a.z < -100 || a.shots) continue; a.state = 'advance'; a.morale = .3; }
    a.morale = min(1, a.morale + RULES.rally.heart); a.stamina = min(100, a.stamina + RULES.rally.breath); a.supp *= .4; n++;
  }
  if (!n) return 0;
  b.f.rally = 0; b.events.push({ type: 'rally', count: n });
  return n;
}
// How the going is on a track, 0 firm to 1 deep mud, by the ground from the French side to the stakes.
export function mudOn(b, lane) {
  const pts = b.routes[lane].pts; let sum = 0, n = 0;
  for (const p of pts) { sum += b.field.wetness(p.x, p.z); n++; }
  return n ? sum / n : 0;
}
export const goingOf = m => (m < .3 ? 'Firm' : m < .45 ? 'Soft' : m < .62 ? 'Muddy' : 'Deep mud');
// How the English are holding: share of men left in each part of the line, as the French see it.
export function lineOf(b) {
  const men = [0, 0, 0], start = [0, 0, 0];
  for (const c of b.companies) { start[c.sector ?? 1] += c.start; if (c.state !== 'broken') men[c.sector ?? 1] += c.men; }
  return [2, 1, 0].map(s => (start[s] ? men[s] / start[s] : 0));
}
// What the French win by: what is left of a part of the line when it gives way (sim/battle.js, checkEnd).
export const GIVES = .25, TORN = RULES.gap.under;

// ---------------------------------------------------------------- the English line, run by the game
// A part of the line that is left in peace for a moment is closed up with men from the strongest part.
// One that is attacked without a pause, or is already broken, gets no help.
function closeUp(b) {
  const C = RULES.close, held = lineOf(b), at = i => b.companies.filter(c => (c.sector ?? 1) === 2 - i && !c.household && c.men > 0 && c.state === 'line');
  for (let i = 0; i < 3; i++) b.f.quiet[i] = at(i).some(c => c.engaged) ? 0 : b.f.quiet[i] + 1;
  const calm = [0, 1, 2].filter(i => b.f.quiet[i] > C.after && held[i] > GIVES).sort((p, q) => held[p] - held[q]);
  const to = calm[0], from = calm.at(-1);
  if (calm.length < 2 || held[from] - held[to] < C.over) return;
  for (let n = 0; n < C.men; n++) {
    const need = at(to).filter(c => c.men < c.start).sort((p, q) => p.men / p.start - q.men / q.start)[0];
    const give = at(from).filter(c => c.men > 2).sort((p, q) => (q.unit === need?.unit) - (p.unit === need?.unit) || q.men / q.start - p.men / p.start)[0];
    if (!need || !give) return;
    give.men--; need.men++; b.f.moved[to]++;
  }
}
export function defend(b, dt) {
  hurry(b);
  if (b.phase !== 'battle' || (b.f.think -= dt) > 0) return;
  b.f.think = 1;
  closeUp(b);
  lineOf(b).forEach((m, i) => { if (m <= GIVES) b.f.broke.add(i); });
  const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout' && !a.group.rear);
  if (!act.length) return;
  // Each company answers the men coming at it.
  for (const c of b.companies) {
    if (c.unit !== 'archers' || c.men <= 0 || c.state !== 'line') continue;
    let plate = 0, light = 0, near = 999;
    for (const a of act) { const d = Math.hypot(a.x - c.x, a.z - c.z); if (d > 170) continue; if (!a.mounted && a.def.armour === 'plate') { plate++; near = min(near, d); } else light++; }
    S.setArrowhead(b, c.id, plate > light ? 'bodkin' : 'broadhead');
    S.setOrder(b, c.id, plate && !light && near > 90 ? 'hold' : 'atWill');
  }
  if (act.some(a => a.mounted && a.z > -140 && a.z < -40)) { const p = S.volleyTarget(b, a => a.mounted); if (p) S.volleyAt(b, p.x, p.z); }
  if (S.meleeAvailable(b)) S.meleeCharge(b);
}
export const score = b => ({ lost: b.frenchLost, sent: b.frenchStart, english: b.stats.englishLost, share: round(b.stats.englishLost / max(1, S.summary(b).start) * 100) });
