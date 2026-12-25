// Marches the whole campaign headless. `node tests/campaign.test.mjs [runs]`
import { ROADS } from '../data/campaign.js';
import { BATTLES } from '../data/battles.js';
import * as C from '../campaign.js';
import * as S from '../sim/battle.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

// A thinking player, as in sim.test.mjs.
function smart(b) {
  const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout');
  const plate = act.filter(a => !a.mounted && a.def.armour === 'plate'), light = act.length - plate.length;
  const near = act.reduce((m, a) => Math.min(m, -a.z), Infinity);
  S.setArrowhead(b, 'all', plate.length > light ? 'bodkin' : 'broadhead');
  S.setOrder(b, 'all', plate.length && !light && near > 90 ? 'hold' : 'atWill');
  if (act.some(a => a.mounted && a.z > -150 && a.z < -40)) { const p = S.volleyTarget(b, a => a.mounted); if (p) S.volleyAt(b, p.x, p.z); }
  if (S.meleeAvailable(b)) S.meleeCharge(b);
}
function shop(b) {
  let arrows = S.summary(b).arrowsLeft, guard = 0;
  while (arrows < 4000 && S.buy(b, 'arrows') && guard++ < 10) arrows += 1000;
  for (const c of b.companies) if (S.reinforceCost(b, c)) S.buy(b, 'reinforce', c);
  for (const c of [...b.companies].sort((p, q) => Math.abs(p.x) - Math.abs(q.x))) {
    const ups = S.upgradesFor(b, c), pick = ups.length > 1 ? ups.find(u => u.id === (Math.abs(c.x) < 30 ? 'warbow' : 'quick')) : ups[0];
    if (pick && b.gold >= pick.cost) S.upgrade(b, c, pick.id);
  }
  // Men who have just come up take the free places in the line.
  for (const spec of b.data.army) if (b.pool[spec.unit] > 0) S.place(b, spec.unit, spec.x, spec.z, spec.face || 0);
}
export function fight(data, host, seed, { brain = smart, shopper = shop, maxT = 2000 } = {}) {
  const b = S.createBattle(data, { seed, deploy: true, host });
  S.historicalDeployment(b);
  let next = 0;
  while (b.phase !== 'over' && b.t < maxT) {
    if (b.phase !== 'battle') { shopper(b); S.startWave(b); }
    S.step(b, 1 / 20);
    if (b.t >= next) { brain(b); next = b.t + 1; }
    b.events.length = 0;
  }
  return b;
}
export function march(seed, bot = {}, pick = 0) {
  const c = C.newCampaign(seed), rows = [];
  while (c.stage !== 'done') {
    for (const step of C.roadOf(c).steps) { C.arrive(c, step); if (step.choice) C.choose(c, step.choice, pick); c.step++; }
    const men = C.armySize(c), arrows = c.arrows, b = fight(C.battleOf(c), C.hostOf(c), seed + c.chapter, bot);
    rows.push({ id: b.data.id, won: b.result === 'victory', t: b.t, men, arrows, lost: b.stats.englishLost, wave: b.wave + 1, impaled: b.stats.impaled, gold: Math.floor(b.gold),
      why: b.result === 'victory' ? '' : b.standard.alive ? 'the line broke' : 'the standard fell' });
    if (b.result !== 'victory') return { c, rows, won: false };
    C.settle(c, b);
  }
  return { c, rows, won: true };
}
const show = r => r.rows.map(x => `${x.id.slice(0, 4)} ${x.won ? 'won ' : 'LOST'} w${x.wave} ${(x.t / 60).toFixed(1)}m men ${x.men}-${x.lost} arr ${x.arrows} imp ${x.impaled} gold ${x.gold} ${x.why}`).join(' | ');

const runs = +process.argv[2] || 3, good = [], poor = [];
for (let i = 1; i <= runs; i++) { const r = march(i * 11, {}, i % 2); good.push(r); console.log('smart', show(r)); }
for (let i = 1; i <= runs; i++) { const r = march(i * 11, { brain() {}, shopper: b => { for (const s of b.data.army) if (b.pool[s.unit] > 0) S.place(b, s.unit, s.x, s.z, s.face || 0); } }); poor.push(r); console.log('naive', show(r)); }
const rate = a => a.filter(r => r.won).length / a.length;
check(rate(good) >= .6, `a thinking player usually reaches Calais (${rate(good).toFixed(2)})`);
check(rate(poor) < rate(good), `giving no orders and spending nothing usually ends the march (${rate(poor).toFixed(2)})`);
check(good.every(r => r.rows[0].won), 'the first battle is winnable for a thinking player');
{
  const r = good.find(r => r.won) || good[0], c = r.c;
  check(c.companies.some(k => k.season >= 2), 'companies grow seasoned on the way: ' + c.companies.map(k => `${k.name} ${k.men}/${k.start} s${k.season} k${k.kills}`).join(', '));
  check(r.rows.length < 2 || r.rows[1].men < r.rows[0].men, 'losses and sickness are carried on the road');
}
{
  const c = C.newCampaign(2), b = S.createBattle(BATTLES.harfleur, { seed: 1, deploy: true, host: C.hostOf(c) });
  S.historicalDeployment(b); S.removePiece(b, b.carts[0]); const had = c.arrows; b.phase = 'over'; C.settle(c, b);
  check(had - c.arrows < 5, `a cart left out of the battle keeps its arrows (${had} -> ${c.arrows})`);
}
// Rules of the road.
{
  const c = C.newCampaign(3), st = ROADS[1].steps[0];
  c.chapter = 1; C.arrive(c, st); const men = C.armySize(c); C.arrive(c, st);
  check(C.armySize(c) === men, 'sickness strikes once, however often the page is opened');
  const ch = ROADS[1].steps[1].choice;
  check(C.choose(c, ch, 1) && !C.choose(c, ch, 0) && c.vigour === .8, 'a choice is made once');
  const h = S.createBattle(BATTLES.corbie, { seed: 1, deploy: true, host: C.hostOf(c) });
  check(h.stakeTotal === 0 && !S.buy(h, 'arrows') && !S.sells(h, 'reinforce'), 'no stakes, arrows or fresh men at Corbie');
  const p = S.place(h, 'archers', 0, 0);
  check(p.name === 'Hugh Ashton' && p.men < 20 && p.start === 20, 'the first company placed is the first on the roll, with the men it has left');
  S.removePiece(h, p);
  check(S.place(h, 'archers', 0, 0).name === 'Hugh Ashton', 'a company taken back is first in line again');
  c.chapter = 2;
  const w = S.createBattle(BATTLES.bethencourt, { seed: 1, deploy: true, host: C.hostOf(c) });
  check(w.stakeTotal > 100 && w.pool.menAtArms === 0 && w.late.menAtArms.length === 2, 'on the far bank there are stakes, but the men-at-arms are still across the river');
}
// What the playtests asked for: thrift that counts, help after a defeat, and an early call that is not a trap.
{
  const land = arrows => { const c = C.newCampaign(3); c.chapter = 1; c.arrows = arrows; C.arrive(c, ROADS[1].steps[0]); return c.arrows; };
  check(land(6000) - land(3000) === 3000, 'arrows saved at Harfleur are still there on the march');
  const c = C.newCampaign(3); for (const k of c.companies) k.men -= 5;
  const back = [C.regroup(c), C.regroup(c), C.regroup(c), C.regroup(c)];
  check(back[0] === 18 && back[3] === 0 && c.companies.every(k => k.men <= k.start), `stragglers join after a defeat, but not for ever (${back})`);
}
{
  const upTo = (data, host, n, seed = 2) => {
    const b = S.createBattle(data, { seed, deploy: true, host }); S.historicalDeployment(b); S.startWave(b);
    while (b.phase === 'battle' && b.agents.filter(a => S.isActive(a) && a.state !== 'rout').length + b.pending.length * 99 > n) S.step(b, .05);
    return b;
  };
  const b = upTo(BATTLES.harfleur, C.hostOf(C.newCampaign(1)), 12), gold = b.gold, arrows = S.summary(b).arrowsLeft;
  check(S.canCallEarly(b) && S.startWave(b) && b.gold - gold === 60 && S.summary(b).arrowsLeft > arrows, 'calling a wave early still pays for the wave held and brings the spent arrows in');
  const w = upTo(BATTLES.bethencourt, C.hostOf(C.newCampaign(1)), 6);
  check(w.phase === 'battle' && !S.canCallEarly(w), 'no early call while the men-at-arms are about to join');
}
{
  const b = S.createBattle(BATTLES.corbie, { seed: 1, deploy: true, host: C.hostOf(C.newCampaign(1)) }); S.historicalDeployment(b); S.startWave(b);
  while (b.pending.length) S.step(b, .05);
  b.agents.slice(2).forEach(a => { a.state = 'gone'; a.group.alive--; });
  const t = b.t; while (b.phase === 'battle' && b.t < t + 60) S.step(b, .05);
  check(b.phase !== 'battle' && b.t - t < 20, `the last two of a wave turn back instead of dragging it out (${(b.t - t).toFixed(0)} s)`);
  check(S.danger(b).line.length === 3 && S.danger(b).standard === 0, 'the page can ask how near the battle is to being lost');
}
for (const d of Object.values(BATTLES)) for (const w of d.waves) {
  if (!(w.leaders || []).every(l => w.groups.some(g => g.type === l.type && (!l.route || g.route === l.route)))) check(false, `leader missing in ${d.id}: ${w.name}`);
}
// The words on the page keep the project's history rules.
{
  const text = JSON.stringify([ROADS, Object.values(BATTLES).map(b => [b.blurb, b.won, b.hint, b.waves.map(w => [w.name, w.herald, w.history])])]);
  check(!/\b(Black Prince|Falstaff|Fluellen|Pistol|Bardolph|Nym|Hook|eclipse)\b/i.test(text), 'no fictional or invented figures in the campaign text');
  check(ROADS.every(r => r.steps.every(s => s.text.split(/\s+/).length <= 50)), 'every page of the road is short');
  check(Object.values(BATTLES).every(b => b.waves.every(w => w.history && w.herald)), 'every wave teaches something');
}
if (failed) { console.log(failed + ' failed'); process.exit(1); } else console.log('all passed');
