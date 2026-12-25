// Yew • the campaign: a plain record of the army, carried from battle to battle and kept in the browser.
// No drawing and no page here, so tests can march the whole way.
import { ROLL, FULL, START, CARRY, ROADS } from './data/campaign.js';
import { SEASONS } from './data/agincourt.js';
import { BATTLES } from './data/battles.js';

const KEY = 'yew-campaign-1';
const { max, min, round, floor } = Math;
const clone = o => JSON.parse(JSON.stringify(o));

export function newCampaign(seed = 1415) {
  return {
    v: 1, seed, chapter: 0, step: 0, stage: 'road', gold: START.gold, arrows: START.arrows,
    vigour: 1, stakes: 1, extraStakes: 0, chosen: {}, log: [],
    companies: ROLL.map(c => ({ ...c, men: FULL[c.unit], start: FULL[c.unit], rank: 'archer', kills: 0, battles: 0, season: 0, lost: 0 })),
  };
}
export const battleOf = c => BATTLES[ROADS[min(c.chapter, ROADS.length - 1)].battle];
export const roadOf = c => ROADS[c.chapter];
export const armySize = c => c.companies.reduce((n, k) => n + k.men, 0);

// What the simulation needs to bring this army to the field.
export const hostOf = c => ({
  companies: clone(c.companies), gold: floor(c.gold), arrows: floor(c.arrows), vigour: c.vigour, stakes: c.stakes, extraStakes: c.extraStakes,
});

export function seasonFor(k) {
  const worth = k.battles + k.kills / CARRY.killsPerSeason;
  let i = 0;
  while (i < SEASONS.length - 1 && worth >= SEASONS[i + 1].at) i++;
  return i;
}

// A step of the road that is reached for the first time. Returns lines for the page to show.
export function arrive(c, step) {
  const id = `${c.chapter}.${c.step}`;
  if (c.reached === id) return c.news || null;
  c.reached = id; c.news = null;
  if (step.sick) {
    let n = 0;
    const [lo, hi] = CARRY.sickness;
    c.companies.forEach((k, i) => {
      const gone = min(max(0, k.men - CARRY.fadeBelow), lo + ((c.seed * 7 + i * 13) % (hi - lo + 1)));
      k.men -= gone; n += gone;
    });
    c.arrows += CARRY.shipArrows;
    c.news = `${n} of your men are too sick to march. The ships land ${CARRY.shipArrows.toLocaleString('en-GB')} arrows. With those you saved you have ${floor(c.arrows).toLocaleString('en-GB')}, and no more will reach you on the march.`;
  }
  return c.news;
}

export function choose(c, choice, i) {
  if (c.chosen[choice.key] !== undefined) return false;
  const d = choice.options[i].do;
  c.chosen[choice.key] = i;
  if (d.arrows) c.arrows += d.arrows;
  if (d.vigour) c.vigour = d.vigour;
  if (d.stakes !== undefined) c.stakes = d.stakes;
  if (d.extraStakes) c.extraStakes += d.extraStakes;
  if (d.men) for (const k of c.companies) if (k.men > 0) k.men = min(k.start, k.men + d.men);
  return true;
}

// After a lost battle: a few stragglers come in before it is fought again. Returns how many.
export function regroup(c) {
  if ((c.tries || 0) >= CARRY.tries) return 0;
  c.tries = (c.tries || 0) + 1;
  let n = 0;
  for (const k of c.companies) if (k.men > 0) { const m = min(k.start, k.men + CARRY.stragglers); n += m - k.men; k.men = m; }
  return n;
}

// After a battle: count the fallen, bring back the lightly wounded, and let the company learn.
export function settle(c, b) {
  const D = b.data, report = [];
  for (const k of c.companies) {
    if (k.men <= 0) continue;
    const u = b.companies.find(o => o.from && o.from.key === k.key);
    const before = k.men, men = u ? u.men : k.men;    // a company left out of the line comes home whole
    const fell = max(0, before - men), back = u && u.men < u.start ? min(k.start - men, round(fell * CARRY.wounded)) : 0;
    k.men = men + back; k.lost += max(0, before - k.men);
    if (u) {
      k.rank = u.rank; k.kills += u.kills; k.battles++;
      const was = k.season; k.season = seasonFor(k);
      report.push({ key: k.key, before, men: k.men, back, kills: u.kills, rose: k.season > was });
    }
    if (k.men < CARRY.fadeBelow) { k.lost += k.men; k.men = 0; }
  }
  const left = b.companies.reduce((n, o) => n + (o.arrows || 0), 0) + b.carts.reduce((n, o) => n + o.arrows, 0)
    + (b.pool.cart || 0) * (b.cartLoad || 0);     // a cart left out of the battle keeps its load
  c.arrows = floor(left); c.gold = floor(b.gold) + CARRY.wages;
  c.tries = 0;
  c.log.push({ battle: D.id, own: { shots: b.stats.ownArrows || 0, kills: b.stats.ownKills || 0 }, lost: b.stats.englishLost, french: b.frenchLost, captured: b.captured, arrows: b.stats.arrows, report });
  c.chapter++; c.step = 0; c.reached = null; c.news = null;
  c.stage = c.chapter >= ROADS.length ? 'done' : 'road';
  return report;
}

// Kept in this browser. Where storage is closed to us, the tab's own name carries it across a reload.
export function save(c) {
  const s = JSON.stringify(c);
  try { localStorage.setItem(KEY, s); } catch { try { window.name = KEY + s; } catch { /* nowhere to keep it */ } }
}
export function load() {
  let s = null;
  try { s = localStorage.getItem(KEY); } catch { /* closed */ }
  if (!s) try { if (window.name.startsWith(KEY)) s = window.name.slice(KEY.length); } catch { /* closed */ }
  try { const c = s && JSON.parse(s); return c && c.v === 1 && c.companies ? c : null; } catch { return null; }
}
export function forget() {
  try { localStorage.removeItem(KEY); } catch { /* closed */ }
  try { if (window.name.startsWith(KEY)) window.name = ''; } catch { /* closed */ }
}
