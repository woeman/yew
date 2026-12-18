// Headless Agincourt runs. `node tests/sim.test.mjs`
import { AGINCOURT } from '../data/agincourt.js';
import * as S from '../sim/battle.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

// Bots play the whole battle. `brain` is called every simulated second.
export function play({ seed = 7, brain = () => {}, army, maxT = 1800, setup } = {}) {
  const b = S.createBattle(AGINCOURT, { seed, army, deploy: !!setup });
  if (setup) setup(b);
  const dt = 1 / 20;
  let next = 0;
  while (b.phase !== 'over' && b.t < maxT) {
    if (b.phase !== 'battle') S.startWave(b);
    S.step(b, dt);
    if (b.t >= next) { brain(b); next = b.t + 1; }
    b.events.length = 0;
  }
  return { b, s: S.summary(b) };
}

// 1. Determinism.
{
  const a = play({ seed: 3 }).s, c = play({ seed: 3 }).s;
  check(JSON.stringify(a) === JSON.stringify(c), 'same seed gives the same battle');
}

// 2. Holding the screen: loose at will at everything, never think.
const naive = [1, 2, 3, 4, 5].map(seed => play({ seed }).s);
// 3. A thinking player: hold on armour at range, volley horses, bodkins for foot, melee charge when they tire.
function smart(b) {
  const foot = b.agents.some(a => S.isActive(a) && !a.mounted && a.def.armour === 'plate' && a.state !== 'rout');
  const horse = b.agents.filter(a => S.isActive(a) && a.mounted && a.state !== 'rout');
  S.setArrowhead(b, 'all', foot ? 'bodkin' : 'broadhead');
  // Hold on plate until it is close, then loose at will.
  let nearest = Infinity;
  for (const a of b.agents) if (S.isActive(a) && a.state !== 'rout') nearest = Math.min(nearest, -a.z);
  S.setOrder(b, 'all', foot && nearest > 90 ? 'hold' : 'atWill');
  for (const h of horse) if (h.z > -130 && h.z < -40) { S.volleyAt(b, h.x + h.vx * 2.5, h.z + h.vz * 2.5); break; }
  if (S.meleeAvailable(b)) S.meleeCharge(b);
}
const wise = [1, 2, 3, 4, 5].map(seed => play({ seed, brain: smart }).s);
const avg = (rows, k) => rows.reduce((s, r) => s + (typeof r[k] === 'number' ? r[k] : (r[k] === 'victory' ? 1 : 0)), 0) / rows.length;
for (const [name, rows] of [['naive', naive], ['smart', wise]]) {
  console.log(name.padEnd(6), 'wins', avg(rows, 'result').toFixed(2), 'eng lost', avg(rows, 'englishLost').toFixed(0),
    'fr lost', avg(rows, 'frenchLost').toFixed(0) + '/' + avg(rows, 'frenchStart').toFixed(0), 'killed', avg(rows, 'frenchKilled').toFixed(0),
    'captured', avg(rows, 'captured').toFixed(0), 'impaled', avg(rows, 'impaled').toFixed(0), 'arrows used', avg(rows, 'arrowsUsed').toFixed(0),
    'left', avg(rows, 'arrowsLeft').toFixed(0), 'time', avg(rows, 't').toFixed(0));
  console.log('       per-run:', rows.map(r => `${r.result}@w${r.wave + 1} eng-${r.englishLost} fr${r.frenchLost} t${r.t.toFixed(0)}`).join(' | '));
}
check(avg(wise, 'result') >= avg(naive, 'result'), 'thinking beats holding the screen');
check(avg(wise, 'englishLost') < avg(naive, 'englishLost') || avg(wise, 'result') > avg(naive, 'result'), 'thinking costs fewer English lives');

// 4. Stakes stop horses: without stakes the wing charge should hurt more.
{
  const s1 = play({ seed: 9, maxT: 400 }).b;
  check(s1.stats.impaled > 0, 'horses are impaled on the stakes (' + s1.stats.impaled + ')');
}

// 5. Mud deepens through the battle.
{
  const { b } = play({ seed: 4 });
  const start = S.createBattle(AGINCOURT, { seed: 4 }).field.wet;
  let before = 0, after = 0;
  for (let i = 0; i < start.length; i++) { before += start[i]; after += b.field.wet[i]; }
  check(after > before * 1.05, `the field churns (${(before / start.length).toFixed(2)} -> ${(after / start.length).toFixed(2)})`);
}
// 6. Deployment: the player's own layout drives the battle.
{
  const b = S.createBattle(AGINCOURT, { seed: 1, deploy: true });
  check(S.place(b, 'archers', 0, -50) === null, 'cannot deploy in front of the stake zone');
  check(S.place(b, 'archers', 75, 0) === null, 'cannot deploy in the woods');
  const c = S.place(b, 'archers', 0, 0);
  check(!!c && S.place(b, 'archers', 3, 0) === null, 'companies cannot overlap');
  const planted = S.stakeLine(b, -10, -6, 10, -6).length;
  check(planted > 20 && S.stakesLeft(b) === b.stakeTotal - planted, `a drawn line plants stakes from the budget (${planted})`);
  S.removePiece(b, c);
  check(b.pool.archers === 7, 'removing a company returns it to the pool');
  const hist = [1, 2, 3].map(seed => play({ seed, brain: smart, setup: S.historicalDeployment }).s);
  const bare = [1, 2, 3].map(seed => play({ seed, brain: smart, setup: b => { S.historicalDeployment(b); S.removeStakes(b, [...b.stakes]); } }).s);
  console.log('       historical layout wins', avg(hist, 'result').toFixed(2), 'eng lost', avg(hist, 'englishLost').toFixed(0),
    '| no stakes wins', avg(bare, 'result').toFixed(2), 'eng lost', avg(bare, 'englishLost').toFixed(0));
  check(avg(hist, 'result') >= .66, 'the historical layout, placed by hand, usually wins');
  check(avg(bare, 'result') < avg(hist, 'result'), 'leaving out the stakes loses battles');
}
if (failed) { console.log(failed + ' failed'); process.exit(1); } else console.log('all passed');
