// Guards the checked history text. `node tests/history.test.mjs`
import { LOADING_FACTS, HISTORY_CARDS, LOADING_ART } from '../data/history.js';
import { existsSync } from 'node:fs';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const all = [...LOADING_FACTS.map(f => f.text), ...HISTORY_CARDS.map(c => c.body)].join('\n');

check(LOADING_FACTS.every(f => f.text && f.source), 'every loading fact names a source');
check(LOADING_FACTS.every(f => f.text.split(/\s+/).length <= 36), 'loading facts fit a phone screen (36 words or fewer)');
check(HISTORY_CARDS.every(c => c.id && c.title && c.body && c.source), 'every history card is complete');
// Known myths and project rules (see docs/history-fact-check.md).
check(!/under a minute/i.test(all), 'no "24 arrows in under a minute"');
check(!/right cheek/i.test(all) && /left cheek/i.test(all), "Henry's scar is on the left cheek");
check(!/executed at fourteen|captives executed/i.test(all), 'no unsourced claim that Henry executed captives at fourteen');
check(!/\b(Black Prince|Falstaff|Fluellen|Pistol|Bardolph|Nym|Nick Hook|Sharpe)\b/.test(all), 'no Shakespeare or Cornwell characters, no "Black Prince"');
check(!/greater power than the crossbow/i.test(all), 'no claim that the longbow out-powered the crossbow');
check(LOADING_ART.every(a => existsSync(new URL('../' + a.src, import.meta.url))), 'every loading painting exists');

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all history checks passed');
