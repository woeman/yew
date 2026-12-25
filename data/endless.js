// Yew • a battle that goes on until the line breaks, on the field of Agincourt or of Crécy.
// Nothing like it happened. The men, their arms and the ground are the real ones; the waves are made here.
import { rng } from '../sim/battle.js';
import { LOADING_FACTS } from './history.js';

const { min, max, round, floor } = Math;
export const LENGTH = 60;             // waves written out; no line has stood that long
// What one man of each kind is worth when a wave is filled, and the most the field can show at once.
const WORTH = { mountedMaa: 2.1, varlet: 1.1, footMaa: 1, crossbow: .55, genoese: .6, archer: .5, coutilier: .5, pavisier: .7, raider: .6 };
const CAP = { mountedMaa: 26, varlet: 26, footMaa: 80, crossbow: 44, genoese: 44, archer: 40, coutilier: 50, pavisier: 30, raider: 20 };

const horse = (route, share, delay = 0, type = 'mountedMaa') => ({ type, route, aim: route, share, delay });
const foot = (type, route, share, delay = 0, from = 30) => ({ type, route, share, delay, from });
const RIDER = { type: 'mountedMaa', name: 'Lead rider', why: 'Drop him and the charge falters.' };
const LORD = { type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' };
// Each kind of attack: when it may first come, who comes, and the words of the scout.
const ATTACKS = [
  { name: 'Crossbows', from: 0, herald: 'Crossbowmen in the middle, and light men running on both sides. Broadheads.', leaders: [{ type: 'crossbow', name: 'Captain of crossbows', why: 'Drop him and his men lose heart.' }],
    parts: [foot('crossbow', 'centre', .5, 0, 50), foot('coutilier', 'left', .25, 5), foot('coutilier', 'right', .25, 8)] },
  { name: 'Riders on the wings', from: 1, herald: 'Mounted men-at-arms on both wings, coming for the archers.', leaders: [RIDER, RIDER],
    parts: [horse('left', .5), horse('right', .5, 5)] },
  { name: 'Men-at-arms on foot', from: 2, herald: 'A column of men in plate comes down the middle. Bodkins, and wear them out.', leaders: [LORD], banners: 2,
    parts: [foot('footMaa', 'centre', .82, 0, 100), foot('coutilier', 'right', .18, 8)] },
  { name: 'Squires at the gallop', from: 3, herald: 'Squires and servants on light horses, fast and thinly armoured, from every side.', leaders: [{ ...RIDER, type: 'varlet' }],
    parts: [horse('left', .36, 0, 'varlet'), horse('right', .36, 3, 'varlet'), horse('centre', .28, 9, 'varlet')] },
  { name: 'Behind the great shields', from: 3, herald: 'Pavise-bearers in front, crossbowmen sheltering behind them. Shoot from the flanks or wait for them to come close.', leaders: [{ type: 'crossbow', name: 'Captain of crossbows', why: 'Drop him and his men lose heart.' }],
    parts: [foot('pavisier', 'centre', .34, 0, 82), foot('crossbow', 'centre', .36, 4, 76), foot('coutilier', 'left', .3, 6)] },
  { name: 'A charge up the middle', from: 4, herald: 'Riders straight for the centre, and foot on the left to hold your archers’ eyes.', leaders: [{ ...RIDER, route: 'centre' }],
    parts: [horse('centre', .62), foot('footMaa', 'left', .38, 2, 80)] },
  { name: 'Riders behind the line', from: 5, herald: 'Men-at-arms in front, and raiders reported near the baggage.', leaders: [LORD], banners: 2,
    parts: [foot('footMaa', 'centre', .6, 0, 110), horse('right', .28, 7), { type: 'raider', rear: true, share: .12, delay: 16 }] },
  { name: 'Three columns', from: 5, herald: 'Men in plate on every track at once.', leaders: [LORD], banners: 3,
    parts: [foot('footMaa', 'centre', .44, 0, 105), foot('footMaa', 'left', .28, 3, 90), foot('footMaa', 'right', .28, 3, 90)] },
];
const GREAT = { name: 'The great assault', herald: 'Every man they have left, horse and foot together. If the line holds this, it can hold anything.', leaders: [RIDER, LORD], banners: 3,
  parts: [horse('left', .2), horse('right', .2, 6), foot('footMaa', 'centre', .42, 0, 100), foot('crossbow', 'centre', .1, 9, 60), foot('coutilier', 'left', .08, 12)] };

// How hard wave i is, in men-at-arms on foot. The slope at Crécy does so much for the line that more must come.
export const strength = (i, ridge) => (40 + 9 * i + 1.1 * i * i) * (ridge ? 1.2 + .08 * i : 1);

function waveOf(i, attack, ridge) {
  const budget = strength(i, ridge) * (attack === GREAT ? 1.15 : 1), groups = [];
  for (const p of attack.parts) {
    const type = ridge && p.type === 'crossbow' ? 'genoese' : p.type, { share, ...spec } = p;
    const want = max(6, budget * share / WORTH[type]), count = round(min(CAP[type], want));
    // More than the field can show: the same number of better men.
    // What one man can be worth goes on rising, so no line can stand for ever.
    groups.push({ ...spec, type, count, grit: round(min(2.6 + max(0, i - 9) * (ridge ? .3 : .18), max(1, want / count) * (1 + max(0, i - 7) * .03)) * 100) / 100 });
  }
  const at = groups.findIndex(g => g.type === 'footMaa');
  if (attack.banners && at >= 0) groups.push({ type: 'banner', count: attack.banners, delay: groups[at].delay, attach: at });
  const leaders = attack.leaders.map(l => (ridge && l.type === 'crossbow' ? { ...l, type: 'genoese' } : l));
  const fact = LOADING_FACTS[(i * 5 + 3) % LOADING_FACTS.length];
  return { name: attack.name, herald: attack.herald, history: fact.text, leaders, groups };
}

export function makeEndless(base, seed = 1) {
  const r = rng(seed * 7 + 11), ridge = !!base.hill, waves = [];
  let last = null;
  for (let i = 0; i < LENGTH; i++) {
    let a = GREAT;
    if (i % 5 !== 4) {
      const open = ATTACKS.filter(k => k.from <= i && k !== last);
      a = i < 3 ? ATTACKS[i] : open[floor(r() * open.length)];
    }
    waves.push(waveOf(i, a, ridge)); last = a;
  }
  // The weather turns over a long day; on the ridge one night follows another.
  const sky = ['dry', 'drizzle', 'drizzle', 'heavy', 'dry', 'dry'], day = [1, .85, .6, .34, .18, .34, .6, .85];
  return {
    ...base, id: 'endless-' + base.id, base: base.id, endless: true, choices: {},
    title: 'Without end', date: 'A battle that never was', place: ridge ? 'the ridge at Crécy' : 'the field of Agincourt',
    hint: ridge ? 'The waves will not stop. Dig pits, and spend your crowns well.' : 'The waves will not stop. Plant your stakes, and spend your crowns well.',
    weather: waves.map((_, i) => (base.weather.every(w => w === 'dry') ? 'dry' : sky[i % sky.length])),
    light: ridge ? waves.map((_, i) => day[i % day.length]) : undefined,
    waves,
  };
}

// Between waves the field is cleared of what no longer matters, so a long battle runs as fast as a short one.
export function tidy(b) {
  b.agents = b.agents.filter(a => a.state !== 'dead' && a.state !== 'gone' && a.state !== 'captured');
  b.groups = b.groups.filter(g => g.alive > 0);
  if (b.corpses.length > 160) b.corpses.splice(0, b.corpses.length - 160);
}
