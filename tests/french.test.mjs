// Agincourt from the French side. Run: node tests/french.test.mjs [battles per player]
import { FRENCH_DAY, DIVISIONS, TROOPS } from '../data/french.js';
import * as S from '../sim/battle.js';
import * as H from '../sim/choices.js';
import * as F from '../sim/french.js';

const runs = +process.argv[2] || 5, verbose = !process.argv.includes('-q');
let bad = 0;
const ok = (is, text) => { if (!is) bad++; console.log(is ? 'ok  ' : 'FAIL', text); };
const LANE = ['left', 'centre', 'right'];
const alive = b => b.agents.filter(a => S.isActive(a) && a.state !== 'rout').length;

// Shields and shot first, then everyone after them down the one track where the English are weakest.
function thinker(b) {
  const f = b.f, h = f.hand;
  const line = F.lineOf(b), lanes = ['right', 'centre', 'left'];
  const open = [0, 1, 2].filter(i => line[i] > F.GIVES);
  const weak = open.sort((p, q) => line[p] - line[q])[0] ?? 1, lane = lanes[weak];
  if (h.includes('raiders')) F.send(b, 'raiders');
  const order = ['shields', 'crossbows', 'nobles', 'knives', 'rallied', 'riders', 'squires'];
  const next = order.find(t => h.includes(t));
  if (next && F.waitFor(b, lane) <= 0) F.send(b, next, lane);
  const a = b.agents.filter(q => S.isActive(q) && q.state !== 'rout' && q.z > -45);
  if (f.rally && a.length > 25) F.rally(b);
}
// Sends whatever comes first down each track in turn, as fast as it can.
function careless(b) { const h = b.f.hand; if (h.length) { const l = LANE[b.f.sent % 3]; F.send(b, h[0], l); } }
// The same, but with the trumpets blown at the best moment and each division called back once it is spent.
function noisy(b) { careless(b); if (b.f.rally && b.agents.filter(q => S.isActive(q) && q.state !== 'rout' && q.z > -45).length > 25) F.rally(b); F.callBack(b); }
// The great lords first, all three tracks at once, with trumpets. This used to win about as often as a plan.
function mob(b) { const h = b.f.hand, t = ['nobles', 'riders', 'squires', 'rallied', 'knives', 'shields', 'crossbows', 'raiders'].find(k => h.includes(k)); if (t) F.send(b, t, LANE[b.f.sent % 3]); if (b.f.rally && b.agents.filter(q => S.isActive(q) && q.state !== 'rout' && q.z > -45).length > 25) F.rally(b); }
// One troop at a time, waiting for each to be beaten.
function timid(b) { if (b.f.hand.length && alive(b) < 4 && !b.pending.length) F.send(b, b.f.hand[0], LANE[b.f.sent % 3]); }

function play(bot, seed, option) {
  const b = S.createBattle(FRENCH_DAY, { seed }); F.command(b);
  F.choose(b, H.decisionFor(b), option);
  F.advance(b);
  let think = 0, guard = 0;
  while (b.phase !== 'over' && guard++ < 20 * 60 * 40) {
    if (b.phase === 'between') { F.advance(b); continue; }
    if ((think -= .05) <= 0) { think = 1; bot(b); }
    F.defend(b, .05); S.step(b, .05); b.events.length = 0;
  }
  return b;
}
const tally = (name, bot, option) => {
  let won = 0, t = 0;
  for (let i = 0; i < runs; i++) {
    const b = play(bot, 300 + i * 17, option), s = S.summary(b), w = b.result === 'defeat';
    won += w; t += b.t;
    if (verbose) console.log(name.padEnd(9), option, w ? 'BROKE THE LINE' : 'beaten        ', `div ${b.wave + 1} ${(b.t / 60).toFixed(1)}m english ${s.men}/${s.start} ${F.lineOf(b).map(q => q.toFixed(2)).join(' ')} french lost ${s.frenchLost}/${s.frenchStart} arrows ${s.arrowsLeft} mud ${LANE.map(l => F.mudOn(b, l).toFixed(2)).join(' ')}`);
  }
  return { rate: won / runs, min: t / runs / 60 };
};
const smart0 = tally('thinker', thinker, 0), smart1 = tally('thinker', thinker, 1);
const rush = tally('careless', careless, 1), slow = tally('timid', timid, 1);
const smart = (smart0.rate + smart1.rate) / 2, loud = tally('noisy', noisy, 1), lords = tally('mob', mob, 1);
ok(smart >= .6, `a planned attack usually breaks the line (${smart.toFixed(2)})`);
ok(rush.rate <= smart - .2, `sending men anywhere does much worse (${rush.rate.toFixed(2)})`);
ok(loud.rate <= smart - .2, `trumpets and haste do not make up for having no plan (${loud.rate.toFixed(2)})`);
ok(lords.rate <= smart - .4, `rushing all three tracks at once nearly always fails (${lords.rate.toFixed(2)})`);
ok(slow.rate <= .25, `sending them in one at a time fails, as it did (${slow.rate.toFixed(2)})`);
ok(smart0.min > 4 && smart0.min < 14, `it runs ${smart0.min.toFixed(1)} minutes`);

const b = S.createBattle(FRENCH_DAY, { seed: 5 }); F.command(b);
ok(!!H.decisionFor(b), 'the order of battle must be settled first');
F.choose(b, H.decisionFor(b), 0); F.advance(b);
ok(b.f.hand.includes('crossbows') && b.f.hand.filter(t => t === 'nobles').length === 2, 'keeping to the plan puts crossbowmen in the vanguard');
ok(F.send(b, 'riders', 'left') && F.waitFor(b, 'left') < F.waitFor(b, 'right') && !F.send(b, 'riders', 'left') && !F.send(b, 'riders', 'right'), 'a track takes one troop at a time, and the marshals form up one troop at a time');
for (let i = 0; i < 380; i++) S.step(b, .05);
ok(F.waitFor(b, 'left') === 0 && F.send(b, 'riders', 'right'), 'both are free again after a while');
ok(!F.send(b, 'raiders', 'left'), 'only troops in hand can be sent');
for (let i = 0; i < 200; i++) S.step(b, .05);
ok(b.phase === 'battle', 'the division waits while there are men in hand');
ok(!F.canCall(b) && !F.callBack(b) && !F.advance(b), 'a division cannot be called back, or the next sent, while there are men in hand');
ok(F.rally(b) > 0 && F.rally(b) === 0, 'the trumpets sound once in each division');
{
  // Between divisions: the same losses, scattered or all in one place.
  const line = (share) => { const b = S.createBattle(FRENCH_DAY, { seed: 5 }); F.command(b); F.choose(b, H.decisionFor(b), 0); F.advance(b);
    for (const c of b.companies) c.men = Math.round(c.start * share[c.sector ?? 1]); b.phase = 'between'; F.advance(b); return F.lineOf(b); };
  ok(line([.3, 1, 1])[2] < .45, 'Henry can hardly mend a part that is torn open'); ok(line([.7, .7, .7]).every(m => m > .95), 'but scattered losses are made good');
}
{
  // During an attack Henry moves men to a thin part that is left in peace, but not to one that is broken.
  const thin = share => { const b = S.createBattle(FRENCH_DAY, { seed: 5 }); F.command(b); F.choose(b, H.decisionFor(b), 0); F.advance(b);
    for (const c of b.companies) if (c.sector === 0) c.men = Math.round(c.start * share);
    const men = S.summary(b).men, was = F.lineOf(b)[2]; F.send(b, 'nobles', 'right'); for (let i = 0; i < 240; i++) { F.defend(b, .05); S.step(b, .05); }
    return [F.lineOf(b)[2] - was, S.summary(b).men - men]; };
  const [up, more] = thin(.5), [same] = thin(.2);
  ok(up > .2 && more <= 0, 'a thin part left in peace is closed up, with men from elsewhere'); ok(same === 0, 'a broken part is not');
}
ok(DIVISIONS.every(d => d.hand.every(t => TROOPS[t])), 'every troop in a hand exists');
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
