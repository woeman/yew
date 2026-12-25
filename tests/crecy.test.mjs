// Fights Crécy headless. `node tests/crecy.test.mjs [runs]`
import { CRECY } from '../data/crecy.js';
import * as S from '../sim/battle.js';
import * as H from '../sim/choices.js';
import { fireGuns, gunsReady } from '../sim/guns.js';
import { smart, shop } from './bots.mjs';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

export function fight(seed, { brain = smart, shopper = shop, pick = 0, setup = S.historicalDeployment, guns = true } = {}) {
  const b = S.createBattle(CRECY, { seed, deploy: true });
  setup(b);
  let next = 0; const lost = [];
  while (b.phase !== 'over' && b.t < 2000) {
    if (b.phase !== 'battle') { lost.push(b.stats.englishLost); const d = H.decisionFor(b); if (d) H.decide(b, d, pick); shopper(b); S.startWave(b); }
    S.step(b, 1 / 20);
    if (b.t >= next) { brain(b); if (guns && brain === smart && gunsReady(b) && b.agents.some(a => S.isActive(a) && a.z > -90)) fireGuns(b); next = b.t + 1; }
    b.events.length = 0;
  }
  return { b, lost, ...S.summary(b) };
}
const n = +process.argv[2] || 6, seeds = Array.from({ length: n }, (_, i) => i + 1);
const show = r => `${r.result === 'victory' ? 'won ' : 'LOST'} w${r.wave + 1} ${(r.t / 60).toFixed(1)}m lost ${r.lost.join('/')}/${r.englishLost} pits ${r.impaled} ridden ${r.ridden || 0} arr ${r.arrowsLeft} gold ${r.gold} french ${r.frenchLost}/${r.frenchStart}`;
const rate = a => a.filter(r => r.result === 'victory').length / a.length, mean = (a, k) => a.reduce((s, r) => s + r[k], 0) / a.length;
const wise = seeds.map(s => fight(s, { pick: s % 2 })), naive = seeds.map(s => fight(s, { brain() {}, shopper() {} }));
const bare = seeds.map(s => fight(s, { setup: b => { S.historicalDeployment(b); S.removeStakes(b, [...b.stakes]); } }));
wise.forEach(r => console.log('smart  ', show(r))); naive.forEach(r => console.log('naive  ', show(r))); bare.forEach(r => console.log('no pits', show(r)));
check(rate(wise) >= .75, `a thinking player usually holds the ridge (${rate(wise).toFixed(2)})`);
check(rate(naive) < rate(wise) && rate(naive) <= .6, `a player who gives no orders wins less often (${rate(naive).toFixed(2)})`);
check(rate(bare) < rate(wise), `leaving out the pits loses battles (${rate(bare).toFixed(2)})`);
check(mean(wise, 't') > 420 && mean(wise, 't') < 720, `the battle runs ${(mean(wise, 't') / 60).toFixed(1)} minutes at normal speed`);
check(wise.some(r => r.ridden > 0), 'the French knights ride over their own crossbowmen');
{
  const b = S.createBattle(CRECY, { seed: 2, deploy: true }); S.historicalDeployment(b);
  check(!gunsReady(b), 'the guns wait for a wave'); S.startWave(b);
  for (let i = 0; i < 20 * 60 && !b.agents.some(a => a.z > -120); i++) S.step(b, 1 / 20);
  check(!!fireGuns(b) && !fireGuns(b), 'the guns fire once in a wave');
}
for (const w of CRECY.waves) for (const l of w.leaders) check(w.groups.some(g => g.type === l.type && (!l.route || g.route === l.route)), `the leader of "${w.name}" is a man in that wave`);
const text = JSON.stringify(CRECY);
check(!/stake/i.test(text.replace(/stakeGap|stakeZone|stakeSpacing|place of stakes/g, '')), 'no stakes in the words for Crécy');
console.log(failed ? `${failed} failed` : 'all passed'); process.exitCode = failed ? 1 : 0;
