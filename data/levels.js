// Yew • how hard a battle is, and the battle of the day. Both work by handing the simulation a changed
// copy of a battle's data, so its rules stay as they are and "Fair" is the battle exactly as it was tuned.
import { FRENCH } from './agincourt.js';

const { min, max, round } = Math;
// men: how many French come. grit: how good each one is. purse: crowns more or fewer to begin with.
// ridge: more and better men again at Crécy, where the slope does so much for the line.
// On the French side the player is the one attacking, so `english` changes the men in
// the line instead, and `line` how steady they are, how well they mend and how many arrows they have.
// troop: the size of each French troop the player sends. wait: seconds before a track can take another.
export const LEVELS = [
  { id: 'gentle', name: 'Gentle', note: 'Fewer French and a fuller purse. For learning, or for the story.', men: .78, grit: 1, purse: 60, english: .86, troop: 1.1, wait: 11, line: { nerve: .9, fill: .6, train: 1 } },
  { id: 'fair', name: 'Fair', note: 'The battles as they were made to be fought.', men: 1, grit: 1, purse: 0, english: 1 },
  { id: 'hard', name: 'Hard', note: 'More French, and better men among them.', men: 1.14, ridge: 1.3, grit: 1.12, purse: 0, english: 1.12, troop: .85, wait: 19, line: { nerve: .6, fill: .9, train: 5, arrows: 1.25 } },
  { id: 'grim', name: 'Grim', note: 'The odds as the English feared them.', men: 1.25, ridge: 1.65, grit: 1.3, purse: -30, english: 1.25, troop: .75, wait: 26, line: { nerve: .45, fill: 1, train: 7, arrows: 1.5 } },
];
export const FAIR = 1;
export const levelAt = i => LEVELS[i] || LEVELS[FAIR];

const HORSES = 80;      // the most horses the field can draw at once (render/battle3d.js)
const FOOT = 96;        // the most men in one group before the rest become better men instead

function scaleWave(w, k) {
  const groups = w.groups.map(g => ({ ...g }));
  for (const g of groups) {
    if (g.type === 'banner') continue;
    const want = g.count * k.men, count = max(4, round(min(want, max(g.count, FRENCH[g.type].mounted ? HORSES : FOOT))));
    g.count = count;
    const grit = (g.grit || 1) * k.grit * max(1, want / count);
    if (grit > 1.001) g.grit = round(grit * 100) / 100;
  }
  const riders = groups.filter(g => FRENCH[g.type].mounted), n = riders.reduce((s, g) => s + g.count, 0);
  if (n > HORSES) for (const g of riders) { g.grit = round((g.grit || 1) * n / HORSES * 100) / 100; g.count = Math.floor(g.count * HORSES / n); }
  return { ...w, groups };
}
// The same battle at another level. `level` is a place in LEVELS.
export function atLevel(D, level = FAIR) {
  const k = levelAt(level);
  if (k === LEVELS[FAIR]) return D;
  if (D.side === 'french') return { ...D, level, english: k.line, troop: k.troop, wait: k.wait, army: D.army.map(c => ({ ...c, men: round(c.men * k.english) })) };
  const by = { ...k, ...(D.hill && !D.endless && k.ridge ? { men: k.men * k.ridge, grit: k.grit * k.ridge } : {}) };
  return { ...D, level, start: max(0, (D.start ?? 120) + k.purse), waves: D.waves.map(w => scaleWave(w, by)) };
}

// ---------------------------------------------------------------- the battle of the day
// One battle for each date, the same on every phone, with one thing changed. Nothing is lost by missing a day.
const pool = (D, p) => ({ ...D.deploy, pool: { ...D.deploy.pool, ...p } });
const noFoot = army => army.map(c => (c.unit === 'menAtArms' ? { ...c, unit: 'archers' } : c));
export const TWISTS = [
  { id: 'rain', name: 'Rain all night', text: 'The ground is soaked before the first man steps on it. Horses and men in plate will founder, but so will anyone you send out to meet them.',
    on: ['corbie', 'agincourt'],
    do: D => ({ ...D, weather: D.weather.map(() => 'heavy'), field: { ...D.field, wetBase: D.field.wetBase + .16 } }) },
  { id: 'standard', name: 'A thin guard', text: 'Only a few men stand round the standard. Nothing must reach it.',
    on: ['harfleur', 'corbie', 'agincourt', 'crecy'],
    do: D => ({ ...D, standard: { ...D.standard, household: 4, wounds: 5 } }) },
  { id: 'archers', name: 'Archers alone', text: 'No men-at-arms have come up. Archers must fill the centre as well as the wings.',
    on: ['corbie', 'agincourt', 'crecy'],
    do: D => ({ ...D, army: noFoot(D.army), deploy: pool(D, { archers: D.deploy.pool.archers + D.deploy.pool.menAtArms, menAtArms: 0 }) }) },
  { id: 'cart', name: 'One arrow cart', text: 'The second cart never arrived. Hold your fire on far targets, and make the arrows last.',
    on: ['harfleur', 'corbie', 'agincourt', 'crecy'],
    do: D => ({ ...D, carts: [{ ...D.carts[0], x: 0 }], deploy: pool(D, { cart: 1 }) }) },
  { id: 'purse', name: 'A small company, a full purse', text: 'You begin with one company of archers fewer, and 170 crowns more to spend as you see fit.',
    on: ['agincourt', 'crecy'],
    do: D => ({ ...D, start: (D.start ?? 120) + 170, deploy: pool(D, { archers: D.deploy.pool.archers - 1 }) }) },
  { id: 'squires', name: 'Every squire has a horse', text: 'The light men who usually run on foot come mounted today.',
    on: ['harfleur', 'corbie', 'agincourt'],
    do: D => ({ ...D, waves: D.waves.map(w => ({ ...w, groups: w.groups.map(g => (g.type === 'coutilier' ? { ...g, type: 'varlet', count: round(g.count * .7), from: 0 } : g)) })) }) },
];
export const DAILY = ['agincourt', 'harfleur', 'crecy', 'corbie'];
// Days are counted by the calendar on the player's own phone.
export const dayOf = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
// Which battle and which change a day has. The battles take turns, so neighbouring days never share one.
export function drawOf(day, battles) {
  const ids = DAILY.filter(id => battles[id]), id = ids[day % ids.length], open = TWISTS.filter(t => t.on.includes(id));
  return { day, id, twist: open[Math.floor(day / ids.length) % open.length] };
}
export function dailyBattle(day, battles) {
  const { id, twist } = drawOf(day, battles), base = battles[id], D = twist.do(base);
  return { ...D, daily: day, base: id, twist: twist.id, title: twist.name, date: 'The battle of the day', goal: '',
    how: `<p><b>${base.name}</b>, ${base.date}, with one thing changed.</p><p>${twist.text}</p>`, hint: base.hint,
    won: `The real battle was fought on ${base.date}. ${base.won}` };
}
