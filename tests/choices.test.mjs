// The decisions at Agincourt. `node tests/choices.test.mjs`
import { AGINCOURT } from '../data/agincourt.js';
import { CHOICES } from '../data/choices.js';
import * as S from '../sim/battle.js';
import * as H from '../sim/choices.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const fresh = seed => { const b = S.createBattle(AGINCOURT, { seed, deploy: true }); S.historicalDeployment(b); return b; };
const [advance, prisoners] = [CHOICES.agincourt[0], CHOICES.agincourt[5]];

// Plays with sense, answering each decision with `pick` and charging when the French are `rush` metres off, if given.
function play(seed, pick, rush = 0) {
  const b = fresh(seed), after = [];
  for (let n = 0; b.phase !== 'over' && n < 40000; n++) {
    if (b.phase !== 'battle') {
      const d = H.decisionFor(b);
      if (d) { H.decide(b, d, pick[d.key]); while (H.march(b, .05)); }
      if (b.wave >= 0) {
        for (let k = 0; S.summary(b).arrowsLeft < 4000 && k < 10 && S.buy(b, 'arrows'); k++);
        for (const c of b.companies) if (S.reinforceCost(b, c)) S.buy(b, 'reinforce', c);
        for (const c of b.companies) for (const u of S.upgradesFor(b, c)) if (u.afford) S.upgrade(b, c, u.id);
      }
      after.push(b.rush); S.startWave(b);
    }
    S.step(b, .05); H.watchPrisoners(b); b.events.length = 0;
    if (n % 20) continue;
    const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout'), foot = act.some(a => !a.mounted && a.def.armour === 'plate');
    S.setArrowhead(b, 'all', foot ? 'bodkin' : 'broadhead');
    S.setOrder(b, 'all', foot && Math.min(...act.map(a => -a.z)) > 90 ? 'hold' : 'atWill');
    const v = S.volleyTarget(b, a => a.mounted); if (v && v.z > -150) S.volleyAt(b, v.x, v.z);
    const p = H.press(b);
    if (rush && p && p.dist < rush) S.meleeCharge(b, 'all', p.group); else if (S.meleeAvailable(b)) S.meleeCharge(b);
  }
  return { b, vanguard: after[3] };
}

{
  const b = fresh(4), z = b.companies[0].z, stakes = b.stakes.length, front = Math.min(...b.stakes.map(s => s.z));
  check(H.decisionFor(b) === advance, 'the first council asks whether to walk forward');
  check(H.decide(b, advance, 0) && !H.decide(b, advance, 1), 'a decision is made once');
  check(b.stakes.length === 0, 'the stakes are out of the ground while the line walks');
  let n = 0; while (H.march(b, .05) && n < 1000) n++;
  check(n > 60 && b.companies[0].z < z - 7 && Math.min(...b.stakes.map(s => s.z)) < front - 7, `the line stops nearer the French and plants them again (${(n / 20).toFixed(1)} s)`);
  check(b.stakes.length > stakes * .8 && b.stakes.length < stakes, 'some stakes are lost');
  S.startWave(b); b.phase = 'between'; b.pending = []; S.startWave(b);
  const riders = b.pending.reduce((s, g) => s + g.count, 0), all = AGINCOURT.waves[1].groups.reduce((s, g) => s + g.count, 0);
  check(riders < all * .7 && AGINCOURT.waves[1].groups[0].count === 22, `fewer French riders are ready (${riders} of ${all})`);
}
{
  const b = fresh(4); b.wave = 4; b.phase = 'between'; b.chosen = { advance: 1 };
  check(H.decisionFor(b) === null, 'with no prisoners there is nothing to decide');
  b.captured = 100; b.gold = 150;
  check(H.decisionFor(b) === prisoners && H.wordsOf(b, prisoners).startsWith('100 '), 'before the rearguard the prisoners must be decided');
  H.decide(b, prisoners, 0);
  check(b.captured === 10 && b.gold === 0, 'the order costs the ransoms and never leaves a debt');
}
{
  const b = fresh(4); b.wave = 4; b.phase = 'between'; b.captured = 90;
  H.decide(b, prisoners, 1);
  check(b.companies.filter(c => c.state === 'guard').length === 2 && b.captured === 90, 'refusing takes two companies out of the line and keeps the prisoners');
  S.startWave(b); H.watchPrisoners(b);
  check(!b.risen, 'they stay quiet while the line holds');
  for (const c of b.companies) if (c.state !== 'guard' && !c.household) c.men = Math.floor(c.men * .3);
  H.watchPrisoners(b); H.watchPrisoners(b);
  check(b.risen === 24 && b.agents.filter(a => a.type === 'risen').length === 24, 'and rise once if it gives way');
}
{
  const seeds = [1, 2, 3], wins = pick => seeds.map(s => play(s, pick)).filter(r => r.b.result === 'victory').length;
  for (const pick of [{ advance: 0, prisoners: 0 }, { advance: 0, prisoners: 1 }, { advance: 1, prisoners: 0 }, { advance: 1, prisoners: 1 }])
    { const n = wins(pick); check(n >= 2, `the day can be won by every road: ${JSON.stringify(pick)} ${n}/3`); }
  const pick = { advance: 1, prisoners: 1 }, lost = r => (r.vanguard ? r.vanguard.lost : 999);
  const wait = seeds.map(s => lost(play(s, pick))), rush = seeds.map(s => lost(play(s, pick, 75)));
  const sum = a => a.reduce((p, q) => p + q, 0);
  check(sum(rush) > sum(wait) * 1.8, `charging the vanguard before the mud has spent it costs far more archers (${rush} against ${wait})`);
}
{
  const text = JSON.stringify(CHOICES);
  check(!/Fluellen|Pistol|Hook|Shakespeare/i.test(text), 'no fictional figures');
  for (const d of Object.values(CHOICES.agincourt)) check(d.options.filter(o => o.henry).length === 1 && d.after && d.henry, `"${d.title}" says what Henry did`);
}
if (failed) { console.log(failed + ' failed'); process.exit(1); } else console.log('all passed');
