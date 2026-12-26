// Yew • the player inside "watch me play". It places the army, spends the crowns and gives the orders, all through
// the same functions the buttons call, at their real prices. No page and no drawing here, so tests can play with it.
import * as S from '../sim/battle.js';
import * as H from '../sim/choices.js';
import * as F from '../sim/french.js';
import { gunsReady, fireGuns } from '../sim/guns.js';
import { tidy } from '../data/endless.js';
import { RULES } from '../data/french.js';

const { abs, min, max, hypot, ceil, sign } = Math;
const mirror = list => list.flatMap(p => (p.x ? [p, { ...p, x: -p.x, face: -p.face }] : [p]));

// How each style draws up its army. `line` is the one in the battle's own data.
export const LINES = {
  line: b => b.data.army,
  // Two wings of archers thrown forward, so that whoever comes for the middle is shot at from three sides.
  jaws: () => [...mirror([{ unit: 'archers', x: 56, z: -17, face: .5 }, { unit: 'archers', x: 43, z: -10, face: .4 }, { unit: 'archers', x: 30, z: -4, face: .24 }, { unit: 'menAtArms', x: 10, z: 0, face: 0 }]), { unit: 'archers', x: 0, z: 2, face: 0 }],
  // A short, close line about the banner, every company within a shout of the next.
  crown: () => [...mirror([{ unit: 'archers', x: 50, z: 1, face: .3 }, { unit: 'archers', x: 36, z: -3, face: .2 }, { unit: 'archers', x: 22, z: -5, face: .1 }, { unit: 'menAtArms', x: 9, z: 2, face: 0 }]), { unit: 'archers', x: 0, z: 6, face: 0 }],
};
const LATE = [[-15, 9], [15, 9], [0, 11], [-30, 9], [30, 9], [-45, 8], [45, 8]];

// The army goes down piece by piece: each step is one tap or one drag a player could make.
export function drawUp(b, plan = 'line') {
  const steps = [], army = LINES[plan](b);
  for (const p of army) steps.push({ unit: p.unit, x: p.x, z: p.z, go: () => S.place(b, p.unit, p.x, p.z, p.face || 0) });
  for (const k of b.data.carts) steps.push({ unit: 'cart', x: k.x, z: k.z, go: () => S.place(b, 'cart', k.x, k.z) });
  if (b.stakeTotal) for (const p of [...army].sort((a, c) => a.x - c.x)) if (p.unit === 'archers') {
    const go = part => { const c = b.companies.find(o => o.unit === 'archers' && abs(o.x - p.x) < 1); return c ? stakesFor(b, c, 0, part) : 0; };
    steps.push({ unit: 'stakes', x: p.x, z: p.z - b.data.stakeGap, go: () => go(0) }, { unit: 'stakes', x: p.x + 4, z: p.z - b.data.stakeGap, go: () => go(1) });
  }
  return steps;
}
// A company's own stakes across its front, half at a time.
function stakesFor(b, c, back = 0, part = -1) {
  const gap = b.data.stakeGap + back, w = c.front + 8, ca = Math.cos(c.face), sa = Math.sin(c.face), n = ceil(c.start * (b.stakesPerMan ?? 1) * (b.host?.stakes ?? 1) / 2);
  const at = u => [c.x + (u * w) * ca - gap * sa, max(b.data.deploy.stakeZone[0], c.z - (u * w) * sa - gap * ca)];
  const [x1, z1] = at(part === 1 ? 0 : -.5), [x2, z2] = at(part === 0 ? 0 : .5);
  return S.stakeLine(b, x1, z1, x2, z2, w / max(4, n)).length;
}

// The council. Returns what was done, one line each, so that the camera can go and look.
//   taste: 'horde' buys more archers, 'masters' trains the few it has, 'steady' does a little of each.
export function council(b, taste = 'steady', henry = true) {
  const did = [];
  const d = H.decisionFor(b);
  if (d) { H.decide(b, d, max(0, d.options.findIndex(o => !!o.henry === henry))); did.push({ what: 'decide', key: d.key }); }
  if (b.data.endless) tidy(b);
  const need = min(8, max(1, b.companies.filter(c => c.unit === 'archers' && c.men > 0).length)) * 620;
  let left = S.summary(b).arrowsLeft, n = 0;
  while (left < need && n < 8 && S.buy(b, 'arrows')) { left += 1000; n++; }
  if (n) did.push({ what: 'arrows' });
  let filled = false;
  for (const c of [...b.companies].sort((p, q) => q.men - p.men)) if (S.reinforceCost(b, c) && S.buy(b, 'reinforce', c)) filled = true;
  if (filled) did.push({ what: 'refill' });
  const lost = b.companies.filter(c => c.unit === 'archers' && c.men <= 0);
  const many = b.companies.filter(c => c.unit === 'archers' && c.men > 0).length;
  if (taste !== 'masters' || lost.length) for (let i = 0; i < 3 && (lost.length > i || (taste === 'horde' && many + i < 13)) && S.buy(b, 'archers'); i++);
  // Whoever is in hand goes where the line is thin, or in a second rank behind it.
  for (const unit of ['archers', 'menAtArms']) while (b.pool[unit] > 0) {
    const gaps = b.companies.filter(c => c.men <= 0 && !c.household && !b.companies.some(o => o.men > 0 && hypot(o.x - c.x, o.z - c.z) < 8)).map(c => [c.x, c.z]);
    const spot = [...gaps, ...(unit === 'menAtArms' ? [[-13, 7], [13, 7], [0, 9]] : []), ...LATE].find(([x, z]) => !S.canPlace(b, unit, x, z));
    const c = spot && S.place(b, unit, ...spot);
    if (!c) break;
    did.push({ what: unit, company: c });
  }
  const up = [];
  const ways = taste === 'horde' ? c => (abs(c.x) < 16 ? 'warbow' : 'quick') : c => (abs(c.x) < 30 ? 'warbow' : 'quick');
  for (const c of [...b.companies].sort((p, q) => (taste === 'masters' ? (q.rank !== 'archer') - (p.rank !== 'archer') : 0) || abs(p.x) - abs(q.x))) {
    if (taste === 'horde' && many < 11 && b.gold < 260) break;
    const ups = S.upgradesFor(b, c), pick = ups.length > 1 ? ups.find(u => u.id === ways(c)) : ups[0];
    if (pick && b.gold >= pick.cost && S.upgrade(b, c, pick.id)) up.push({ what: pick.id, company: c });
  }
  did.push(...up);
  if (b.stakeTotal && b.wave >= 0 && b.gold > 40 && S.buy(b, 'stakes')) did.push({ what: 'stakes' });
  if (b.stakeTotal) for (const back of [0, 4]) for (const c of [...b.companies].sort((p, q) => abs(q.x) - abs(p.x))) if (c.unit === 'archers' && c.men > 0 && S.stakesLeft(b) > 0 && c.z < 7) stakesFor(b, c, back);
  return did;
}

// Orders, once a second.
export function orders(b) {
  if (b.phase !== 'battle') return;
  const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout');
  if (!act.length) return;
  const plate = act.filter(a => !a.mounted && a.def.armour === 'plate').length, light = act.length - plate;
  const near = act.reduce((m, a) => (a.group.rear ? m : min(m, -a.z)), 999);
  S.setArrowhead(b, 'all', plate > light ? 'bodkin' : 'broadhead');
  S.setOrder(b, 'all', plate && !light && near > 95 ? 'hold' : near < 60 && near > 8 && S.summary(b).arrowsLeft > 3500 ? 'rapid' : 'atWill');
  const horse = act.some(a => a.mounted && a.z > -150 && a.z < -40);
  if (S.volleyReady(b) && (horse || (near < 78 && near > 22))) { const p = S.volleyTarget(b, horse ? a => a.mounted : undefined); if (p) S.volleyAt(b, p.x, p.z); }
  if (gunsReady(b) && near < b.data.guns.range * .6 && near > 25) fireGuns(b);
  if (S.meleeAvailable(b)) S.meleeCharge(b);
}

// The French side: light men and shields in front, then everyone after them.
export function marshal(b) {
  if (b.phase !== 'battle') return;
  const f = b.f, line = F.lineOf(b), open = F.LANES.map((l, i) => [l, line[i]]).filter(([, m]) => m > F.GIVES);
  // The vanguard goes down every track, as the lords wanted. After that the weight goes where the line is thinnest.
  f.goal = !b.wave ? F.LANES[f.sent % 3] : open.some(([l]) => l === f.goal) ? f.goal : open.sort((p, q) => p[1] - q[1])[0]?.[0];
  if (!f.goal) return;
  const first = ['shields', 'crossbows', 'knives', 'nobles', 'rallied', 'squires', 'riders', 'raiders'];
  if (f.hand.includes('raiders')) F.send(b, 'raiders', f.goal);
  const next = first.find(t => f.hand.includes(t));
  if (next && F.waitFor(b, f.goal) <= 0) F.send(b, next, f.goal);
  const close = b.agents.filter(a => S.isActive(a) && a.state === 'melee').length;
  if (f.rally && close > 10) F.rally(b);
  if (F.canCall(b)) F.callBack(b);
}

// Plays on without a picture: used to skip a dull stretch behind a dark screen, and by the tests.
//   done(b) says when to stop; sofar(events) sees every event that went by.
export function hurry(b, { bot = orders, plan = {}, done = () => false, sofar = null, most = 60000 } = {}) {
  let think = 0, n = 0;
  while (b.phase !== 'over' && n++ < most && !done(b)) {
    if (b.phase === 'between') {
      if (b.f) { if (!F.advance(b)) break; } else { council(b, plan.taste, plan.henry !== false); while (H.march(b, .05)); if (!S.startWave(b)) break; }
    }
    if ((think -= .05) <= 0) { think = 1; bot(b); }
    if (b.f) F.defend(b, .05);
    for (const a of b.agents) { a.px = a.x; a.pz = a.z; }
    S.step(b, .05); H.watchPrisoners(b);
    sofar?.(b.events); b.events.length = 0;
  }
  return n;
}
