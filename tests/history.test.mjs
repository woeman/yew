// Guards the checked history text. `node tests/history.test.mjs`
import { LOADING_FACTS, HISTORY_CARDS, LOADING_ART } from '../data/history.js';
import { CRECY_FACTS, CRECY_ART } from '../data/loading.js';
import { BATTLES } from '../data/battles.js';
import { ROADS, HOME } from '../data/campaign.js';
import { MARCH_1346, PLACES_1346, ROUTE_1346 } from '../data/march1346.js';
import { TOWN_NOTES, TOWN_NOTES_1346 } from '../data/places.js';
import { LANDS } from '../render/map.js';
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

// The painted map: a painting for every stop, a story for every town.
const file = p => existsSync(new URL('../assets/road/' + p, import.meta.url)), stops = [...ROADS.flatMap(r => r.steps), HOME, ...MARCH_1346];
check(stops.every(s => s.art && file(`scenes/${s.art}.webp`)), 'every stop on both roads has its painting');
check(stops.every(s => file(`scenes/moving/${s.art}.webp`)), 'every painting on the road knows what moves in it');
check(new Set(stops.map(s => s.art)).size === stops.length, 'no painting is used twice');
check(MARCH_1346.every(s => s.text.split(/\s+/).length <= 50), 'every page of the march to Crécy is short');
check(MARCH_1346.every(s => [s.at, ...(s.via || [])].every(k => PLACES_1346[k] && ROUTE_1346.some(p => p[0] === k))), 'the march to Crécy stays on its road');
for (const [year, notes] of [[1415, TOWN_NOTES], [1346, TOWN_NOTES_1346]]) {
  const land = LANDS[year], towns = [...Object.values(land.places).map(p => p[2]), ...land.other.map(p => p[2])].sort();
  check(land.pieces.every(file), `every piece on the map of ${year} exists`);
  check(JSON.stringify(towns) === JSON.stringify(Object.keys(notes).sort()), `every town on the map of ${year} has a story, and no story lacks a town`);
  check(Object.values(notes).every(n => n.source && n.text.split(/\s+/).length <= 45), `the town stories of ${year} are short and name a source`);
}
check(!/Black Prince|Falstaff|Fluellen|Pistol|Bardolph|Nym/.test(JSON.stringify([TOWN_NOTES, TOWN_NOTES_1346, MARCH_1346])), 'no Shakespeare characters and no "Black Prince" in the town stories');

if (failed) { console.log(`${failed} failed`); process.exit(1); }
console.log('all history checks passed');
