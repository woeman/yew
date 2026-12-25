// The battle sounds made in code. `node tests/sound.test.mjs`
import { MAKES, LOOPS, needed } from '../sound/makes.js';
import { AGINCOURT } from '../data/agincourt.js';
import { BATTLES } from '../data/battles.js';
import { CRECY } from '../data/crecy.js';
import { FRENCH_DAY } from '../data/french.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const made = Object.entries(MAKES).map(([k, f]) => [k, f()]);
check(made.every(([, x]) => x.length && x.every(v => Number.isFinite(v) && Math.abs(v) <= 1)), 'no sound is broken or clipped');
for (const [k, x] of made) {
  if (!LOOPS.includes(k)) { check(Math.abs(x[x.length - 1]) < .02, `${k} ends in silence`); continue; }
  let step = 0;
  for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]));
  check(Math.abs(x[0] - x[x.length - 1]) <= step, `${k} goes round without a click`);
}
const has = (d, ...names) => names.every(n => needed(d.look).some(k => k.startsWith(n)));
check(has(CRECY, 'smallgun', 'hornbow', 'thunder', 'pit', 'spade', 'crickets'), 'Crécy has its own guns, crossbows, storm and pits');
check(!has(AGINCOURT, 'smallgun') && !has(AGINCOURT, 'thunder'), 'other fields do not make Crécy’s sounds');
check(has(BATTLES.harfleur, 'fire') && has(BATTLES.bethencourt, 'river'), 'fire at Harfleur, water at Béthencourt');
check([AGINCOURT, CRECY, FRENCH_DAY, ...Object.values(BATTLES)].every(d => has(d, 'clash', 'fall', 'roar', 'march', 'melee')), 'every battle has the sounds of fighting');
if (failed) { console.log(failed + ' failed'); process.exit(1); }
