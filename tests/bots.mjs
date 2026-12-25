// The thinking player shared by the tests of the newer battles, and the council's shopping.
import * as S from '../sim/battle.js';

export function smart(b) {
  const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout');
  const plate = act.filter(a => !a.mounted && a.def.armour === 'plate'), light = act.length - plate.length;
  const near = act.reduce((m, a) => Math.min(m, -a.z), Infinity);
  S.setArrowhead(b, 'all', plate.length > light ? 'bodkin' : 'broadhead');
  S.setOrder(b, 'all', plate.length && !light && near > 90 ? 'hold' : 'atWill');
  if (act.some(a => a.mounted && a.z > -150 && a.z < -40)) { const p = S.volleyTarget(b, a => a.mounted); if (p) S.volleyAt(b, p.x, p.z); }
  if (S.meleeAvailable(b)) S.meleeCharge(b);
}
export function shop(b) {
  let arrows = S.summary(b).arrowsLeft, guard = 0;
  while (arrows < 4000 && S.buy(b, 'arrows') && guard++ < 10) arrows += 1000;
  for (const c of b.companies) if (S.reinforceCost(b, c)) S.buy(b, 'reinforce', c);
  for (const c of [...b.companies].sort((p, q) => Math.abs(p.x) - Math.abs(q.x))) {
    const ups = S.upgradesFor(b, c), pick = ups.length > 1 ? ups.find(u => u.id === (Math.abs(c.x) < 30 ? 'warbow' : 'quick')) : ups[0];
    if (pick && b.gold >= pick.cost) S.upgrade(b, c, pick.id);
  }
  if (b.stakeTotal && b.gold > 60 && S.buy(b, 'stakes')) for (const c of b.companies) if (c.unit === 'archers' && S.stakesLeft(b) > 0) S.stakeLine(b, c.x - 6, c.z - b.data.stakeGap - 5, c.x + 6, c.z - b.data.stakeGap - 5);
  for (const [x, z] of [[-13, 7], [13, 7], [0, 9]]) if (b.pool.menAtArms > 0) S.place(b, 'menAtArms', x, z);
}
