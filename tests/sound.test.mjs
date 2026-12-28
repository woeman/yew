// The battle sounds made in code. `node tests/sound.test.mjs`
import { MAKES, LOOPS, needed } from '../sound/makes.js';
import { MUSIC, pieceFor } from '../sound/music.js';
import { LINES, RECORDED, MANNER } from '../data/voices.js';
import { ROLL } from '../data/campaign.js';
import { existsSync } from 'fs';
import { AGINCOURT } from '../data/agincourt.js';
import { BATTLES } from '../data/battles.js';
import { CRECY } from '../data/crecy.js';
import { FRENCH_DAY } from '../data/french.js';
import { makeEndless } from '../data/endless.js';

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
check([AGINCOURT, CRECY, FRENCH_DAY, ...Object.values(BATTLES)].every(d => has(d, 'hooves', 'rumble', 'press', 'host', 'drums', 'flight', 'hail', 'crash', 'tumble', 'yell', 'hurt')), 'every battle has hooves, arrow storms, shouting and the crash of a charge');
check(has(BATTLES.harfleur, 'fire') && has(BATTLES.bethencourt, 'river'), 'fire at Harfleur, water at Béthencourt');
check([AGINCOURT, CRECY, FRENCH_DAY, ...Object.values(BATTLES)].every(d => has(d, 'clash', 'fall', 'roar', 'march', 'melee')), 'every battle has the sounds of fighting');
const pieces = ['title', 'harfleur', 'corbie', 'bethencourt', 'agincourt', 'crecy'];
check(pieceFor('menu', CRECY) === 'title' && pieceFor('road', BATTLES.corbie) === 'title', 'the title and the road share a piece');
check(pieceFor('battle', FRENCH_DAY) === 'agincourt' && pieceFor('battle', makeEndless(CRECY, 1)) === 'crecy', 'the French side and endless battles borrow their field’s piece');
check([AGINCOURT, CRECY, ...Object.values(BATTLES)].every(d => pieces.includes(pieceFor('battle', d))), 'every battle asks for a piece by a known name');
check(Object.entries(MUSIC).every(([k, f]) => pieces.includes(k) && existsSync(new URL('../assets/music/' + f, import.meta.url))), 'every piece named has its file');
check(ROLL.every(c => MANNER[c.key] && ['come', 'horse', 'plate', 'close', 'broken', 'won', ...(c.unit === 'archers' ? ['short', 'charge'] : [])].every(k => LINES[c.key]?.[k])), 'no captain is lost for words');
check(Object.keys(LINES).every(k => ROLL.some(c => c.key === k)), 'nobody speaks who is not on the roll');
const words = Object.values(LINES).flatMap(l => Object.values(l));
check(words.every(w => w.split(/\s+/).length <= 14) && new Set(words).size === words.length, 'every line is short enough to shout, and no two are the same');
check(!/\b(fire|stakes?|mud|rain|okay|Agincourt|Harfleur|Crispin|King|Henry)\b/i.test(words.join(' ')), 'lines fit all four battles, and archers loose, never fire');
for (const [k, r] of Object.entries(RECORDED)) {
  const cuts = Object.keys(LINES[k]).map(l => r.cuts[l]);
  check(existsSync(new URL('../assets/voice/' + r.file, import.meta.url)) && cuts.every(c => c?.[1] > c?.[0]), `${k} is recorded, every line marked`);
}
if (failed) { console.log(failed + ' failed'); process.exit(1); }
