// The sounds made in code, and the captains' words. `node tests/sound.test.mjs`
import { existsSync } from 'node:fs';
import { MAKES, RATE } from '../sound/makes.js';
import { LINES, RECORDED, MUSIC, MANNER } from '../data/voices.js';
import { ROLL } from '../data/campaign.js';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const t0 = performance.now(), made = Object.entries(MAKES).map(([k, f]) => [k, f()]);
check(performance.now() - t0 < 4000, `every sound is made in ${Math.round(performance.now() - t0)} ms`);
check(made.every(([, x]) => x.every(v => Number.isFinite(v) && Math.abs(v) <= 1)), 'no sound is broken or clipped');
for (const [k, x] of made.filter(([k]) => ['march', 'melee', 'fire', 'river'].includes(k))) {
  let step = 0;
  for (let i = 1; i < x.length; i++) step = Math.max(step, Math.abs(x[i] - x[i - 1]));
  check(Math.abs(x[0] - x[x.length - 1]) <= step, `${k} goes round without a click`);
}
check(made.filter(([k]) => !['march', 'melee', 'fire', 'river'].includes(k)).every(([, x]) => Math.abs(x[x.length - 1]) < .02), 'single sounds end in silence');
check(ROLL.every(c => LINES[c.key] && MANNER[c.key]), 'every captain on the roll has his own words');
check(Object.keys(LINES).every(k => ROLL.some(c => c.key === k)), 'nobody speaks who is not on the roll');
check(ROLL.every(c => ['come', 'horse', 'plate', 'close', 'broken', 'won', ...(c.unit === 'archers' ? ['short', 'charge'] : [])].every(k => LINES[c.key][k])), 'no captain is lost for words');
const words = Object.values(LINES).flatMap(l => Object.values(l));
check(words.every(w => w.split(/\s+/).length <= 14), 'every line is short enough to shout');
check(new Set(words).size === words.length, 'no two captains say the same thing');
check(!/\b(fire|stakes?|mud|rain|okay|Agincourt|Harfleur|Crispin|King|Henry)\b/i.test(words.join(' ')), 'lines fit all four battles, and archers loose, never fire');
for (const [k, r] of Object.entries(RECORDED)) {
  check(existsSync(new URL('../assets/voice/' + r.file, import.meta.url)), `${k}'s recording exists`);
  check(Object.keys(LINES[k]).every(l => r.cuts[l]?.[1] > r.cuts[l]?.[0]), `${k}'s lines are all marked`);
}
check(Object.values(MUSIC).every(f => existsSync(new URL('../assets/music/' + f, import.meta.url))), 'every piece of music exists');
if (failed) { console.log(failed + ' failed'); process.exit(1); }
