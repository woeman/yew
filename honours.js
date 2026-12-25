// Yew • what the player has earned: level, medals, challenges, pages of the chronicle and days fought.
// A plain record kept in the browser. No page here, so tests can play it through (tests/honours.test.mjs).
import { FAIR, LEVELS, dayOf } from './data/levels.js';
import { MEDALS, METALS, CHALLENGES, ENDLESS, endlessMetal } from './data/honours.js';
import { PAGES } from './data/chronicle.js';

const KEY = 'yew-honours-1';
const fresh = () => ({ v: 1, level: FAIR, battles: 0, wins: 0, medals: {}, challenges: {}, pages: {}, unread: {}, days: {} });

let state = null, stored = false;
export function honours() {
  if (state) return state;
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) { state = { ...fresh(), ...s }; stored = true; } } catch { /* closed, or spoilt */ }
  return (state ??= fresh());
}
export function keep() {
  try { localStorage.setItem(KEY, JSON.stringify(honours())); } catch { /* private window: kept until the page closes */ }
  if (!stored) { stored = true; try { navigator.storage?.persist?.().catch(() => {}); } catch { /* not offered */ } }
}
export const level = () => honours().level;
export function setLevel(i) { if (LEVELS[i]) { honours().level = i; keep(); } }

// ---------------------------------------------------------------- earning
function open(h, page, got) {
  if (h.pages[page.id]) return;
  h.pages[page.id] = 1; h.unread[page.id] = 1; got.pages.push(page);
}
// Pages that hang on a count or a medal, looked at again whenever anything changes.
function reckon(h, got) {
  const done = Object.keys(h.challenges).length;
  for (const p of PAGES) if ((p.battles && h.battles >= p.battles) || (p.wins && h.wins >= p.wins) || (p.challenges && done >= p.challenges) || (p.medal && h.medals[p.medal] !== undefined)) open(h, p, got);
}
// What a battle under way has shown so far: waves beaten and decisions made. Safe to call at any time.
export function note(b, got = { pages: [] }) {
  const h = honours(), beaten = b.wave + (b.phase === 'battle' ? 0 : 1), seen = new Set();
  if (b.stakes.some(s => s.alive)) b.staked = true;
  // A lost battle ends with its last wave unbeaten. From the French side a division that went in is a division seen.
  const upTo = b.phase === 'over' && b.result !== 'victory' && b.data.side !== 'french' ? b.wave : beaten;
  for (const w of b.data.waves.slice(0, Math.max(0, upTo))) seen.add(w.history);
  for (const p of PAGES) if ((p.wave && seen.has(p.wave)) || (p.choice && b.chosen?.[p.choice] !== undefined)) open(h, p, got);
  if (got.pages.length) keep();
  return got;
}
// The end of a battle. `mode` is what the page was opened for, `camp` the campaign after it was settled.
export function record(b, { s, own, mode = '', camp = null, today = dayOf() }) {
  const h = honours(), D = b.data, at = D.level ?? FAIR, got = { pages: [], challenges: [], medals: [], day: null };
  const victory = D.endless ? false : D.side === 'french' ? b.result === 'defeat' : b.result === 'victory';
  for (const k in camp?.chosen || {}) { const p = PAGES.find(q => q.choice === k); if (p) open(h, p, got); }
  if (camp && victory) {
    camp.level = Math.min(camp.level ?? (camp.log.length > 1 ? FAIR : 3), at);      // the whole march is worth its easiest battle
  }
  h.battles++; if (victory) h.wins++;
  const medal = (id, n) => { if (n >= 0 && n > (h.medals[id] ?? -1)) { got.medals.push({ id, metal: n, was: h.medals[id] ?? -1 }); h.medals[id] = n; } };
  if (D.endless) medal(mode, endlessMetal(b.wave, at));
  else if (victory && !D.daily) medal(D.side === 'french' ? 'french' : D.id, at);
  if (camp?.stage === 'done' && victory) medal('calais', camp.level);
  if (victory && D.daily && h.days[D.daily] === undefined) got.day = D.daily;
  if (victory && D.daily) h.days[D.daily] = Math.max(h.days[D.daily] ?? -1, at);
  note(b, got);
  const g = { b, s, own, victory, level: at, base: D.side === 'french' ? 'french' : D.base || D.id, daily: D.daily, days: Object.keys(h.days).length, mode, camp, state: h };
  for (const c of CHALLENGES) if (h.challenges[c.id] === undefined && (c.any || at >= FAIR) && c.won(g)) { h.challenges[c.id] = today; got.challenges.push(c); }
  reckon(h, got);
  keep();
  return got;
}
// What was won before there were medals: a campaign already on the road, and the best endless scores.
export function catchUp(camp, best) {
  const h = honours(), got = { pages: [] };
  if (h.caught) return;
  h.caught = 1;
  for (const l of camp?.log || []) { h.medals[l.battle] ??= FAIR; h.battles++; h.wins++; for (const p of PAGES) if (p.wave && p.id.startsWith(l.battle + '-')) open(h, p, got); }
  for (const k in camp?.chosen || {}) { const p = PAGES.find(q => q.choice === k); if (p) open(h, p, got); }
  if (camp?.stage === 'done') h.medals.calais ??= FAIR;
  for (const id of ['endless-agincourt', 'endless-crecy']) { const n = best(id) ? endlessMetal(best(id).waves, FAIR) : -1; if (n >= 0) h.medals[id] ??= n; }
  reckon(h, got); keep();
}
export function read(ids) { const h = honours(); for (const id of ids) delete h.unread[id]; keep(); }

// ---------------------------------------------------------------- what to try next
export function counts() {
  const h = honours();
  return { medals: Object.keys(h.medals).length, ofMedals: MEDALS.length, challenges: Object.keys(h.challenges).length, ofChallenges: CHALLENGES.length,
    pages: PAGES.filter(p => h.pages[p.id]).length, ofPages: PAGES.length, unread: Object.keys(h.unread).length, days: Object.keys(h.days).length };
}
// One thing within reach, in a line: the title and the end of a battle may show it.
export function nextUp(today = dayOf()) {
  const h = honours();
  if (!h.battles) return null;
  const empty = MEDALS.find(m => h.medals[m.id] === undefined);
  if (empty) return `${empty.name} · ${empty.endless ? `Hold ${ENDLESS[0]} waves` : empty.how}`;
  if (h.days[today] === undefined) return 'The battle of the day is waiting';
  const c = CHALLENGES.find(k => h.challenges[k.id] === undefined);
  if (c) return `${c.name} · ${c.text}`;
  const low = MEDALS.filter(m => h.medals[m.id] < 3).sort((p, q) => h.medals[p.id] - h.medals[q.id])[0];
  return low ? `${low.name} · ${METALS[h.medals[low.id] + 1]} is next` : null;
}
