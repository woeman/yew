// Guards the checked history text. `node tests/history.test.mjs`
import { LOADING_FACTS, HISTORY_CARDS, LOADING_ART } from '../data/history.js';
import { CRECY_FACTS, CRECY_ART } from '../data/loading.js';
import { BATTLES } from '../data/battles.js';
import { ROADS } from '../data/campaign.js';
import { existsSync } from 'node:fs';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const all = [...[...LOADING_FACTS, ...CRECY_FACTS].map(f => f.text), ...HISTORY_CARDS.map(c => c.body)].join('\n');

check([...LOADING_FACTS, ...CRECY_FACTS].every(f => f.text && f.source), 'every loading fact names a source');
check([...LOADING_FACTS, ...CRECY_FACTS].every(f => f.text.split(/\s+/).length <= 36), 'loading facts fit a phone screen (36 words or fewer)');
check(HISTORY_CARDS.every(c => c.id && c.title && c.body && c.source), 'every history card is complete');
// Known myths and project rules (see docs/history-fact-check.md).
check(!/under a minute/i.test(all), 'no "24 arrows in under a minute"');
check(!/right cheek/i.test(all) && /on the left/i.test(all), "Henry's wound is on the left");
check(!/leaving a scar/i.test(all), 'no claim that a scar is on record');
check(!/shocked chroniclers/i.test(all), 'no claim that writers of the time blamed Henry for the prisoners');
check(!/executed at fourteen|captives executed/i.test(all), 'no unsourced claim that Henry executed captives at fourteen');
check(!/\b(Black Prince|Falstaff|Fluellen|Pistol|Bardolph|Nym|Nick Hook|Sharpe)\b/.test(all), 'no Shakespeare or Cornwell characters, no "Black Prince"');
check(!/greater power than the crossbow/i.test(all), 'no claim that the longbow out-powered the crossbow');
const field = JSON.stringify([BATTLES, ROADS]);
check(!/drove them in again|waist deep|days of rain|Twelve great guns/i.test(field), 'no unsourced stakes, wading, rain or gun count in the battles and roads');
check(ROADS[0].steps[0].date === '14 August 1415', 'Henry lands on 14 August');
check([...LOADING_ART, ...CRECY_ART].every(a => existsSync(new URL('../' + a.src, import.meta.url))), 'every loading painting exists');

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all history checks passed');
