// The battle without end, on both fields. Run: node tests/endless.test.mjs [battles per field] [agincourt|crecy]
import { AGINCOURT, FRENCH } from '../data/agincourt.js';
import { CRECY } from '../data/crecy.js';
import { makeEndless, tidy, LENGTH } from '../data/endless.js';
import * as S from '../sim/battle.js';
import { smart, shop } from './bots.mjs';

const runs = +process.argv[2] || 3;
let bad = 0;
const ok = (is, text) => { if (!is) bad++; console.log(is ? 'ok  ' : 'FAIL', text); };
const men = w => w.groups.reduce((n, g) => n + g.count, 0);
const only = process.argv[3];
for (const base of [AGINCOURT, CRECY]) {
  if (only && only !== base.id) continue;
  const d = makeEndless(base, 9), again = makeEndless(base, 9), other = makeEndless(base, 10);
  ok(d.waves.length === LENGTH && d.weather.length === LENGTH, `${base.name}: ${LENGTH} waves`);
  ok(JSON.stringify(d.waves) === JSON.stringify(again.waves) && JSON.stringify(d.waves) !== JSON.stringify(other.waves), `${base.name}: the same seed gives the same battle, another gives another`);
  ok(d.waves.every(w => w.groups.every(g => FRENCH[g.type] && (g.rear || base.routes[g.route] || g.attach !== undefined))), `${base.name}: every group has a kind and a track`);
  ok(d.waves.every(w => w.groups.filter(g => FRENCH[g.type].mounted).reduce((n, g) => n + g.count, 0) <= 80 && men(w) <= 260), `${base.name}: no wave is more than the field can draw (${Math.max(...d.waves.map(men))} at most)`);
  ok(d.waves.every(w => w.leaders.every(l => w.groups.some(g => g.type === l.type))), `${base.name}: every leader is a man in his wave`);
  ok(d.waves.every((w, i) => !i || w.name !== d.waves[i - 1].name), `${base.name}: no attack comes twice running`);
  let lived = [], naive = [];
  for (const [bot, list] of [[smart, lived], [() => {}, naive]]) for (let i = 0; i < runs; i++) {
    const b = S.createBattle(makeEndless(base, 40 + i), { seed: 40 + i });
    let think = 0, guard = 0;
    S.startWave(b);
    while (b.phase !== 'over' && guard++ < 20 * 60 * 90) {
      if (b.phase === 'between') { tidy(b); if (bot === smart) shop(b); S.startWave(b); continue; }
      if ((think -= .05) <= 0) { think = 1; bot(b); }
      S.step(b, .05); b.events.length = 0;
    }
    list.push(b.wave);
    console.log(base.name, bot === smart ? 'smart' : 'naive', `held ${b.wave} waves in ${(b.t / 60).toFixed(0)} min, felled ${b.frenchLost}, gold ${Math.floor(b.gold)}, arrows ${S.summary(b).arrowsLeft}`);
  }
  const mean = l => l.reduce((n, q) => n + q, 0) / l.length;
  ok(mean(lived) >= 8 && mean(lived) <= 24, `${base.name}: a thinking player holds ${mean(lived).toFixed(1)} waves`);
  ok(mean(naive) < mean(lived), `${base.name}: one who gives no orders holds fewer (${mean(naive).toFixed(1)})`);
}
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
