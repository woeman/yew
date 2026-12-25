// Levels, medals, challenges, the chronicle and the battle of the day. `node tests/honours.test.mjs`
import { FRENCH } from '../data/agincourt.js';
import { AGINCOURT } from '../data/agincourt.js';
import { BATTLES } from '../data/battles.js';
import { CRECY } from '../data/crecy.js';
import { FRENCH_DAY } from '../data/french.js';
import { makeEndless } from '../data/endless.js';
import { LEVELS, FAIR, atLevel, TWISTS, DAILY, drawOf, dailyBattle, dayOf } from '../data/levels.js';
import { MEDALS, METALS, CHALLENGES, endlessMetal } from '../data/honours.js';
import { PAGES, CHAPTERS } from '../data/chronicle.js';
import * as S from '../sim/battle.js';
import * as C from '../campaign.js';
import { smart, shop } from './bots.mjs';

let failed = 0;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed++; };
const box = {}; globalThis.localStorage = { getItem: k => box[k] ?? null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; } };
const H = await import('../honours.js');
const FIELDS = { ...BATTLES, crecy: CRECY }, men = D => D.waves.flatMap(w => w.groups).reduce((n, g) => n + g.count, 0);

// Levels
const every = [...Object.values(FIELDS), makeEndless(AGINCOURT, 3), makeEndless(CRECY, 3)];
check(every.every(D => atLevel(D, FAIR) === D) && atLevel(FRENCH_DAY, FAIR) === FRENCH_DAY, 'Fair is the battle exactly as it was');
check(every.every(D => men(atLevel(D, 0)) < men(D) && men(D) < men(atLevel(D, 3))), 'Gentle has fewer French and Grim has more');
check(every.every(D => LEVELS.every((_, i) => atLevel(D, i).waves.every(w => w.groups.filter(g => FRENCH[g.type].mounted).reduce((n, g) => n + g.count, 0) <= 80 && w.groups.reduce((n, g) => n + g.count, 0) <= 330))), 'no level asks the field to draw more than it can');
{ const before = JSON.stringify(AGINCOURT); atLevel(AGINCOURT, 3); for (const t of TWISTS) t.do(AGINCOURT); check(JSON.stringify(AGINCOURT) === before, 'changing the level leaves the battle itself alone'); }
check(atLevel(FRENCH_DAY, 3).army[0].men > FRENCH_DAY.army[0].men && atLevel(FRENCH_DAY, 0).army[0].men < FRENCH_DAY.army[0].men, 'from the French side the English line is what grows');

// The battle of the day
{
  const days = Array.from({ length: 200 }, (_, i) => drawOf(20000 + i, FIELDS));
  check(days.every((d, i) => !i || d.id !== days[i - 1].id), 'neighbouring days are fought on different fields');
  check(new Set(days.map(d => d.id + d.twist.id)).size === DAILY.reduce((n, id) => n + TWISTS.filter(t => t.on.includes(id)).length, 0), 'every field and change comes round');
  check(days.every(d => { const D = dailyBattle(d.day, FIELDS); const b = S.createBattle(D, { seed: 1, deploy: true }); S.historicalDeployment(b); return !S.deployReady(b) && S.startWave(b); }), 'every one of them can be begun');
  check(dayOf(new Date(2026, 11, 25, 0, 5)) === dayOf(new Date(2026, 11, 25, 23, 55)) && dayOf(new Date(2026, 11, 26, 0, 5)) === dayOf(new Date(2026, 11, 25, 12)) + 1, 'the day turns at the player’s own midnight');
}

// The chronicle
check(new Set(PAGES.map(p => p.id)).size === PAGES.length && PAGES.every(p => p.title && p.text && p.how), `${PAGES.length} pages, each with a title, words and a way to find it`);
check(PAGES.every(p => p.wave || p.choice || p.medal || p.battles || p.wins || p.challenges), 'every page can be opened');
check(PAGES.filter(p => p.medal).every(p => MEDALS.some(m => m.id === p.medal)), 'pages that hang on a medal name a real one');
check(CHAPTERS.every(c => c.pages.length), 'no chapter is empty');

// A battle played through and recorded
const own = { shots: 0, hits: 0, kills: 0, perfects: 0, best: 0 };
function fight(D, seed = 2) {
  const b = S.createBattle(D, { seed, deploy: true }); S.historicalDeployment(b); let next = 0;
  while (b.phase !== 'over' && b.t < 2400) {
    if (b.phase !== 'battle') { shop(b); S.startWave(b); H.note(b); }
    S.step(b, .05); if (b.t >= next) { smart(b); next = b.t + 1; } b.events.length = 0;
  }
  return b;
}
{
  const b = fight(atLevel(BATTLES.corbie, 2)), won = b.result === 'victory', got = H.record(b, { s: S.summary(b), own, mode: 'x' }), h = H.honours();
  check(won && h.medals.corbie === 2 && got.medals[0].metal === 2, 'winning on Hard strikes a silver medal');
  check(got.pages.length > 0 && ['corbie-0', 'corbie-1', 'henry-youth', 'french-claim', 'fact-stake'].every(id => h.pages[id]), 'and opens the pages of its waves');
  const again = H.record(b, { s: S.summary(b), own, mode: 'x' });
  check(!again.medals.length && !again.pages.some(p => p.id.startsWith('corbie')), 'the same medal and pages are not won twice');
  check(JSON.parse(box['yew-honours-1']).medals.corbie === 2, 'all of it is written down');
}
// The rest with battles set by hand, so each rule is tried on its own.
const over = (D, o = {}) => ({ data: D, phase: 'over', result: 'victory', wave: D.waves.length - 1, stakes: [], companies: [], captured: 0, chosen: {}, stats: {}, ...o });
const rec = (b, more = {}) => H.record(b, { s: { englishLost: 99, impaled: 0, arrowsUsed: 99999, ...b.stats }, own: { ...own, ...more.own }, ...more });
{
  const lost = rec(over(BATTLES.harfleur, { result: 'defeat', wave: 2 })), h = H.honours();
  check(h.medals.harfleur === undefined && h.pages['harfleur-1'] && !h.pages['harfleur-2'], 'a lost battle still opens the waves that were beaten, and no more');
  check(!lost.challenges.length, 'and wins no challenge');
  check(rec(over(FRENCH_DAY, { result: 'defeat', wave: 1 })).challenges.some(c => c.id === 'two') && h.medals.french === 1 && !h.pages['french-2'], 'the French win when the English line breaks');
  rec(over({ ...CRECY, endless: true, id: 'endless-crecy' }, { result: 'defeat', wave: 10 }), { mode: 'endless-crecy' });
  check(h.medals['endless-crecy'] === 1 && endlessMetal(30, 0) === 0 && endlessMetal(4, 3) === -1, 'an endless medal goes by waves held');
  const gentle = rec(over(atLevel(CRECY, 0), { chosen: { spurs: 0 } }));
  check(!gentle.challenges.length && h.medals.crecy === 0, 'on Gentle the medal is pewter and battle challenges wait');
  const kill = over(AGINCOURT, { chosen: { prisoners: 0 }, captured: 5, stats: { prisonersKilled: 80 }, staked: true });
  check(!rec(kill).challenges.some(c => c.id === 'ransom' || c.id === 'guard'), 'nothing is won by killing the prisoners');
  check(rec(over(AGINCOURT, { chosen: { prisoners: 1 }, staked: true })).challenges.some(c => c.id === 'guard'), 'refusing to is a challenge of its own');
  const days = [1, 2, 2, 3].map(d => rec(over(dailyBattle(d, FIELDS))));
  check(days[2].day === null && days[3].challenges.some(c => c.id === 'days'), 'three different days, not three tries on one');
  const camp = { ...C.newCampaign(1), log: [{ battle: 'harfleur' }], chosen: { load: 0 } };
  rec(over(atLevel(BATTLES.harfleur, 3)), { camp }); camp.log.push({}); rec(over(BATTLES.corbie), { camp });
  camp.stage = 'done'; rec(over(atLevel(AGINCOURT, 3), { staked: true }), { camp });
  check(camp.level === 1 && h.medals.calais === 1 && h.medals.agincourt === 3 && h.pages['choice-load'], 'the march is worth its easiest battle');
}
check(METALS.length === LEVELS.length && new Set(CHALLENGES.map(c => c.id)).size === CHALLENGES.length, 'a metal for each level, and every challenge its own name');
check(!/prisoners? (killed|dead)|kill the prisoners(?!, set a guard)/i.test(CHALLENGES.map(c => c.text).join(' ')), 'no challenge asks for the killing');
check(typeof H.nextUp() === 'string', 'there is always something within reach: ' + H.nextUp());
if (failed) { console.log(failed + ' failed'); process.exit(1); } else console.log('all passed');
