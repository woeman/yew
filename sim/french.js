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
  b.f = { hands: DIVISIONS.map(d => [...d.hand]), hand: [], ready: { left: 0, centre: 0, right: 0 }, rally: 0, think: 0, sent: 0, last: 0, used: new Set(), broke: new Set() };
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
  const foot = b.stats.routed - (b.f.counted || 0), left = b.f.hand, pressing = b.phase === 'battle', before = S.summary(b).men;
  if (pressing && !canPress(b)) return false;
  // Sent in on the heels of the last division, the next gives Henry no time to fill his ranks.
  if (b.wave >= 0 && !pressing) refresh(b);
  b.f.mended = S.summary(b).men - before;
  if (!S.startWave(b)) return false;
  b.f.counted = b.stats.routed;
  b.f.until = b.t + RULES.spell;
  b.f.hand = [...b.f.hands[b.wave], ...left].sort((p, q) => ORDER.indexOf(p) - ORDER.indexOf(q));
  if (b.wave && floor(foot * RULES.back) >= 8) { b.f.hand.push('rallied'); b.f.back = min(40, floor(foot * RULES.back)); }
  b.f.ready = { left: 0, centre: 0, right: 0 }; b.more = true;
  // A division sent in on the last one's heels has no fresh trumpets.
  if (!pressing) b.f.rally = 1;
  b.f.pressed = pressing;
  return true;
}
// The next division can go in once all of this one has been on the field for a while.
// A troop left in hand when time runs out does not hold it back.
export const canPress = b => b.phase === 'battle' && (!b.f.hand.length || timeLeft(b) <= 0) && !b.pending.length && b.wave < DIVISIONS.length - 1 && b.t - b.f.last > RULES.press;
// Between divisions Henry closes up his ranks and gives the best places to his best bowmen.
function refresh(b) {
  const E = english(b);
  for (const c of b.companies) if (c.men > 0) c.men = min(c.start, c.men + round((c.start - c.men) * E.fill));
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
    ...(T.round ? {} : { route: lane, aim: lane }), ...(b.f.pressed ? { tired: RULES.crush } : {}),
  });
  // The track fills behind them, and it takes the marshals a while to get the next troop formed up for another.
  if (!T.round) for (const l of LANES) b.f.ready[l] = max(b.f.ready[l], b.t + (l === lane ? b.data.wait || RULES.lane : RULES.form));
  b.more = b.f.hand.length > 0;
  b.events.push({ type: 'sent', troop: type, lane });
  return true;
}
// The trumpets: men on the field catch their breath and their courage, and some of those running turn round.
export function rally(b) {
  if (b.phase !== 'battle' || !b.f.rally) return 0;
  let n = 0;
  for (const a of b.agents) {
    if (!S.isActive(a) || a.group.rear) continue;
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
export const GIVES = .25;

// ---------------------------------------------------------------- the English line, run by the game
export function defend(b, dt) {
  hurry(b);
  if (b.phase !== 'battle' || (b.f.think -= dt) > 0) return;
  b.f.think = 1;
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
