// Yew • the other battles: Crécy, a battle without end on either field, and Agincourt from the French side.
// play.js asks here which battle a page was opened for; the menu's "More battles" screen is drawn here too.
import { AGINCOURT } from './data/agincourt.js';
import { CRECY } from './data/crecy.js';
import { makeEndless } from './data/endless.js';
import { FRENCH_DAY } from './data/french.js';
import { BATTLES as ROAD } from './data/battles.js';
import { dailyBattle, dayOf, LEVELS, FAIR } from './data/levels.js';
import { level } from './honours.js';
import { dailyCard, levelButton } from './halls.js';

// What a page's hash can ask for. The campaign ("road") is play.js's own.
const BATTLES = {
  crecy: () => CRECY,
  'endless-agincourt': seed => makeEndless(AGINCOURT, seed),
  'endless-crecy': seed => makeEndless(CRECY, seed),
  french: () => FRENCH_DAY,
  daily: () => dailyBattle(dayOf(), { ...ROAD, crecy: CRECY }),
};
export const isMode = mode => mode in BATTLES;
export const battleFor = (mode, seed) => (BATTLES[mode] || (() => AGINCOURT))(seed);

// Crécy chosen from the list opens with the march there; fighting it again does not.
const MARCH = 'yew-march';
export function marchesFirst(mode) {
  try { const m = sessionStorage.getItem(MARCH); sessionStorage.removeItem(MARCH); return mode === 'crecy' && m === mode; } catch { return false; }
}

// ---------------------------------------------------------------- the best score on this phone
// Each level has its own; Fair keeps the name it had before there were levels.
const KEY = (mode, at = FAIR) => 'yew-best-' + mode + (at === FAIR ? '' : '-' + LEVELS[at].id);
export function bestOf(mode, at) { try { return JSON.parse(localStorage.getItem(KEY(mode, at))) || null; } catch { return null; } }
// Keeps the score if it is the best so far. Returns the one it beat, or null if it did not.
export function keepBest(mode, score, at) {
  const old = bestOf(mode, at);
  if (old && (old.waves > score.waves || (old.waves === score.waves && old.felled >= score.felled))) return null;
  try { localStorage.setItem(KEY(mode, at), JSON.stringify(score)); } catch { /* private window */ }
  return old || { waves: 0, felled: 0 };
}
const endlessBest = mode => { const s = bestOf(mode, level()); return s ? `Your best on ${LEVELS[level()].name}: ${s.waves} ${s.waves === 1 ? 'wave' : 'waves'}` : `Not yet tried on ${LEVELS[level()].name}`; };

const CARDS = [
  { mode: 'crecy', when: '26 August 1346', title: 'Crécy', sub: 'Hold the Ridge', text: 'Edward III on a hilltop, horse pits instead of stakes, and charges that go on into the dark. It opens with the march across France.', note: () => 'Six waves · about ten minutes' },
  { mode: 'french', when: '25 October 1415', title: 'The French side', sub: 'Break the English line', text: 'Agincourt from the other end of the field. Three divisions, three muddy tracks, and Henry’s archers waiting.', note: () => 'Three divisions · about eight minutes' },
  { mode: 'endless-agincourt', when: 'A battle that never was', title: 'Endless: the mud', sub: 'The field at Agincourt', text: 'Waves that keep coming and keep growing. See how long your line can stand.', note: () => endlessBest('endless-agincourt') },
  { mode: 'endless-crecy', when: 'A battle that never was', title: 'Endless: the ridge', sub: 'The slope at Crécy', text: 'The same, uphill, through one night after another.', note: () => endlessBest('endless-crecy') },
  { mode: 'play', when: '25 October 1415', title: 'Agincourt alone', sub: 'Field of Stakes', text: 'The great battle by itself, with a full army.', note: () => 'Six waves · about ten minutes' },
];
export function showBattles(goTo, back) {
  const box = document.createElement('section');
  box.id = 'battles'; box.className = 'screen'; box.setAttribute('aria-label', 'Battles');
  const list = document.createElement('div'); list.className = 'battle-list';
  const h = document.createElement('h2'); h.textContent = 'Battles'; list.append(h, dailyCard(goTo));
  list.append(levelButton(undefined, () => { box.remove(); showBattles(goTo, back); }));
  for (const c of CARDS) {
    const btn = document.createElement('button'); btn.className = 'battle-card'; btn.dataset.mode = c.mode;
    for (const [tag, cls, text] of [['small', 'when', c.when], ['b', '', c.title], ['i', '', c.sub], ['span', '', c.text], ['small', 'note', c.note()]]) {
      const el = document.createElement(tag); el.className = cls; el.textContent = text; btn.append(el);
    }
    btn.onclick = () => { try { sessionStorage.setItem(MARCH, c.mode); } catch { /* closed */ } goTo(c.mode); };
    list.append(btn);
  }
  const out = document.createElement('button'); out.className = 'plain'; out.textContent = '‹ Back';
  out.onclick = () => { box.remove(); back(); };
  list.append(out); box.append(list);
  document.getElementById('game').append(box);
}
