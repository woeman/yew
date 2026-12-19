// Headless Agincourt runs. `node tests/sim.test.mjs`
import { AGINCOURT, ECONOMY, RANKS } from '../data/agincourt.js';
import * as S from '../sim/battle.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };

// Bots play the whole battle. `brain` is called every simulated second.
// `shopper` is called in the council before each wave.
export function play({ seed = 7, brain = () => {}, shopper = () => {}, army, maxT = 3000, setup } = {}) {
  const b = S.createBattle(AGINCOURT, { seed, army, deploy: !!setup });
  if (setup) setup(b);
  const dt = 1 / 20;
  let next = 0;
  while (b.phase !== 'over' && b.t < maxT) {
    if (b.phase !== 'battle') { if (b.wave >= 0) shopper(b); S.startWave(b); }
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
// Between waves: keep 4,000 arrows in hand, refill losses, then train heavy bows in the centre and quick bows on the wings.
function shop(b) {
  let arrows = S.summary(b).arrowsLeft, guard = 0;
  while (arrows < 4000 && S.buy(b, 'arrows') && guard++ < 10) arrows += ECONOMY.shop.arrows.arrows;
  for (const c of b.companies) if (S.reinforceCost(b, c)) S.buy(b, 'reinforce', c);
  for (const c of [...b.companies].sort((p, q) => Math.abs(p.x) - Math.abs(q.x))) {
    const ups = S.upgradesFor(b, c);
    const pick = ups.length > 1 ? ups.find(u => u.id === (Math.abs(c.x) < 30 ? 'warbow' : 'quick')) : ups[0];
    if (pick && b.gold >= pick.cost) S.upgrade(b, c, pick.id);
  }
}
const wise = [1, 2, 3, 4, 5].map(seed => play({ seed, brain: smart, shopper: shop }).s);
const avg = (rows, k) => rows.reduce((s, r) => s + (typeof r[k] === 'number' ? r[k] : (r[k] === 'victory' ? 1 : 0)), 0) / rows.length;
for (const [name, rows] of [['naive', naive], ['smart', wise]]) {
  console.log(name.padEnd(6), 'wins', avg(rows, 'result').toFixed(2), 'eng lost', avg(rows, 'englishLost').toFixed(0),
    'fr lost', avg(rows, 'frenchLost').toFixed(0) + '/' + avg(rows, 'frenchStart').toFixed(0), 'killed', avg(rows, 'frenchKilled').toFixed(0),
    'captured', avg(rows, 'captured').toFixed(0), 'impaled', avg(rows, 'impaled').toFixed(0), 'arrows used', avg(rows, 'arrowsUsed').toFixed(0),
    'left', avg(rows, 'arrowsLeft').toFixed(0), 'time', avg(rows, 't').toFixed(0));
  console.log('       per-run:', rows.map(r => `${r.result}@w${r.wave + 1} eng-${r.englishLost} fr${r.frenchLost} t${r.t.toFixed(0)}`).join(' | '));
}
check(avg(wise, 'result') >= .8, 'a thinking player who spends the ransoms usually wins');
check(avg(naive, 'result') < avg(wise, 'result'), 'never shopping or giving orders loses more often');
check(avg(wise, 't') > 480 && avg(wise, 't') < 720, `a won battle runs ${(avg(wise, 't') / 60).toFixed(1)} minutes of fighting at normal speed (8 to 12 wanted)`);
check(wise.every(r => r.t < 720), 'no won battle runs past 12 minutes of fighting');

// 4. Stakes stop horses: without stakes the wing charge should hurt more.
{
  const s1 = play({ seed: 9, maxT: 700, brain: smart, shopper: shop }).b;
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
  const hist = [1, 2, 3].map(seed => play({ seed, brain: smart, shopper: shop, setup: S.historicalDeployment }).s);
  const bare = [1, 2, 3].map(seed => play({ seed, brain: smart, shopper: shop, setup: b => { S.historicalDeployment(b); S.removeStakes(b, [...b.stakes]); } }).s);
  console.log('       historical layout wins', avg(hist, 'result').toFixed(2), 'eng lost', avg(hist, 'englishLost').toFixed(0),
    '| no stakes wins', avg(bare, 'result').toFixed(2), 'eng lost', avg(bare, 'englishLost').toFixed(0));
  check(avg(hist, 'result') >= .66, 'the historical layout, placed by hand, usually wins');
  check(avg(bare, 'result') < avg(hist, 'result'), 'leaving out the stakes loses battles');
}
// 7. The council: ransoms pay for arrows and better bowmen, but never during a wave.
{
  const b = S.createBattle(AGINCOURT, { seed: 2 });
  const c = b.companies.find(c => c.unit === 'archers');
  const gold = b.gold, arrows = S.summary(b).arrowsLeft;
  check(S.buy(b, 'arrows') && S.summary(b).arrowsLeft === arrows + ECONOMY.shop.arrows.arrows && b.gold === gold - ECONOMY.shop.arrows.cost, 'crowns buy a sheaf of arrows');
  check(S.upgradesFor(b, c).map(u => u.id).join() === 'yeoman', 'archers train to yeomen first');
  b.gold = 1000;
  check(S.upgrade(b, c, 'yeoman') && S.upgrade(b, c, 'warbow') && c.rank === 'warbow', 'yeomen train on to heavy bows');
  const pool = b.pool.archers, stakes = b.stakeTotal;
  check(S.buy(b, 'archers') && b.pool.archers === pool + 1 && b.stakeTotal > stakes, 'a new company comes with its stakes');
  S.startWave(b);
  check(!S.buy(b, 'arrows') && !S.upgrade(b, b.companies.find(o => o.rank === 'archer'), 'yeoman'), 'nothing is bought while a wave is on the field');
  let earned = b.earned;
  for (let i = 0; i < 20 * 120 && b.phase === 'battle'; i++) { S.step(b, 1 / 20); b.events.length = 0; }
  check(b.earned > earned, `killing and capturing the French earns crowns (${Math.floor(b.earned - earned)})`);
}
// 8. Your own bow: one archer, but a well-drawn aimed arrow counts.
{
  const { BOW, launch, fly, predict, strike } = await import('../fps/ballistics.js');
  let best = 0;
  for (let p = .2; p < 1.1; p += .02) best = Math.max(best, predict(0, BOW.nock, 0, 0, p, 1).range);
  check(best > 200 && best < 260, `a full draw carries about 220 m at a high angle (${best.toFixed(0)} m)`);
  check(predict(0, BOW.nock, 0, 0, .5, .4).range < best * .65, 'a short draw falls well short of that');
  // A flat shot at a man 40 m away strikes him.
  const man = { x: 0, z: -40, mounted: false, state: 'advance' };
  const s = launch(0, BOW.nock, 0, 0, .03, 1);
  let hit = null;
  for (let i = 0; i < 600 && !hit && s.y > 0; i++) { const prev = { ...s }; fly(s, 1 / 120); hit = strike(prev, s, [man]); }
  check(!!hit && hit.height > 0 && hit.height < 1.8, 'a flat aimed shot strikes the man it was aimed at');
  // The thumb assist: with the landing ring a few metres off a walking man at 80-150 m, the shot is led onto him.
  {
    const { assist } = await import('../fps/ballistics.js');
    let hits = 0, tries = 0;
    for (const dist of [80, 110, 150]) for (const off of [-3, 0, 3]) {
      const m = { x: off * 2, z: -dist, vx: .4, vz: 2.2, mounted: false, state: 'advance' };
      // Aim roughly: the pitch whose ring lands near him, a few metres wide.
      let p0 = -.2; while (predict(0, BOW.nock, 0, 0, p0, 1).range < dist && p0 < .7) p0 += .005;
      const a = assist([m], 0, 0, Math.atan2(-off, dist), p0, 1);
      tries++;
      if (!a) continue;
      const s2 = launch(0, BOW.nock, 0, a.yaw, a.pitch, 1);
      let h = null;
      for (let i = 0; i < 2400 && !h && s2.y > 0; i++) { const prev = { ...s2 }; fly(s2, 1 / 120); m.x += m.vx / 120; m.z += m.vz / 120; h = strike(prev, s2, [m]); }
      if (h) hits++;
    }
    check(hits >= tries - 1, `with the ring near a walking man the assisted shot hits him (${hits}/${tries})`);
  }

  const b = S.createBattle(AGINCOURT, { seed: 5 });
  const c = b.companies.find(c => c.unit === 'archers');
  const arrows = c.arrows;
  check(S.playerLoose(b, c) && c.arrows === arrows - 1, 'your arrows come out of the company quiver');
  let shots = 0;
  for (let n = 0; n < 20; n++) {
    const b2 = S.createBattle(AGINCOURT, { seed: 100 + n }), c2 = b2.companies.find(c => c.unit === 'archers');
    c2.arrowhead = 'bodkin';
    S.startWave(b2);
    const knight = { id: 999, x: 0, z: -80, def: { name: 'Dismounted men-at-arms', armour: 'plate', wounds: 3, ransom: 30 }, type: 'footMaa', wounds: 3, mounted: false,
      state: 'advance', morale: 1, heading: 0, group: { alive: 1 } };
    let k = 0;
    while (knight.state !== 'dead' && k < 10) { S.playerHit(b2, c2, knight, { draw: 1, range: 80, height: 1.2 }); k++; }
    shots += k;
  }
  check(shots / 20 <= 2.2, `full-draw bodkins bring a knight in plate down in one or two hits (${(shots / 20).toFixed(1)} on average)`);
  const close = { id: 998, x: 0, z: -30, def: { armour: 'plate', wounds: 3, ransom: 30 }, wounds: 3, mounted: false, state: 'advance', morale: 1, heading: 0, group: { alive: 1 } };
  c.arrowhead = 'bodkin';
  check(S.playerHit(b, c, close, { draw: 1, range: 30, height: 1.2 }) === 'kill', 'at close range one full-draw bodkin kills him');
  const weak = { id: 997, x: 0, z: -30, def: { armour: 'jack', wounds: 2, ransom: 2 }, wounds: 2, mounted: false, state: 'advance', morale: 1, heading: 0, group: { alive: 1 } };
  check(S.playerHit(b, c, weak, { draw: .4, range: 30, height: 1.2 }) === 'wound', 'a short draw only wounds');
}
if (failed) { console.log(failed + ' failed'); process.exit(1); } else console.log('all passed');
