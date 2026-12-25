// Yew • the chronicle: every checked piece of history in the game, as pages to collect.
// Nothing is written here twice. The words come from the battles, the road and data/history.js, so a
// correction there is a correction here. What is on record is argued out in docs/history-fact-check.md.
import { AGINCOURT } from './agincourt.js';
import { BATTLES } from './battles.js';
import { CRECY } from './crecy.js';
import { FRENCH_DAY } from './french.js';
import { ROADS, HOME } from './campaign.js';
import { CHOICES } from './choices.js';
import { HISTORY_CARDS, LOADING_FACTS } from './history.js';

const plain = t => t.replace(/^(From the chronicles|What happened): /, '').replace(/^./, c => c.toUpperCase());
const wavesOf = (D, key) => D.waves.map((w, i) => ({ id: `${key}-${i}`, title: w.name, text: plain(w.history), how: `Beat wave ${i + 1}, ${w.name}, at ${D.name}`, wave: w.history }));
const wonAt = (D, key, title) => ({ id: `${key}-won`, title, text: plain(D.won), how: `Win at ${D.name}`, medal: key });
const card = (id, how, rule) => { const c = HISTORY_CARDS.find(k => k.id === id); return { id, title: c.title, text: c.body, source: c.source, how, ...rule }; };
const step = (r, s) => ROADS[r].steps[s];
const chose = (d, title, how) => ({ id: 'choice-' + d.key, title, text: plain(d.after), how, choice: d.key });

export const CHAPTERS = [
  { id: 'before', name: 'Before the war', art: 'the-longbow', pos: '70% 28%', pages: [
    card('henry-youth', 'Fight your first battle', { battles: 1 }),
    card('french-claim', 'Win any battle', { wins: 1 }),
    card('tennis-balls', 'Win three battles', { wins: 3 }),
    card('southampton-plot', 'Finish three challenges', { challenges: 3 }),
  ] },
  { id: 'harfleur', name: 'Harfleur', art: 'the-draw', pos: '42% 40%', pages: [
    ...wavesOf(BATTLES.harfleur, 'harfleur'), card('harfleur-siege', 'Win at Harfleur', { medal: 'harfleur' }),
  ] },
  { id: 'march', name: 'The march', art: 'the-longbow', pos: '30% 50%', pages: [
    chose(step(1, 1).choice, 'Bread for Eight Days', 'Load the pack-horses at Harfleur'), ...wavesOf(BATTLES.corbie, 'corbie'),
    chose(step(2, 0).choice, 'Six Feet of Wood', 'Hear the prisoners out at Corbie'), ...wavesOf(BATTLES.bethencourt, 'bethencourt'),
    card('march-calais', 'Win at Béthencourt', { medal: 'bethencourt' }), chose(step(3, 0).choice, 'Three Heralds', 'Answer the French heralds'),
  ] },
  { id: 'agincourt', name: 'Agincourt', art: 'at-the-stakes', pos: '50% 50%', pages: [
    chose(CHOICES.agincourt[0], 'Hours of Waiting', 'Decide whether to walk the line forward'), ...wavesOf(AGINCOURT, 'agincourt'),
    chose(CHOICES.agincourt[5], 'The Prisoners', 'Face the decision before the rearguard'), wonAt(AGINCOURT, 'agincourt', 'The Dead'),
    { id: 'calais', title: 'Calais', text: HOME.text, how: 'Reach Calais', medal: 'calais' },
  ] },
  { id: 'french', name: 'The French side', art: 'french-vanguard', pos: '45% 45%', pages: [
    chose(FRENCH_DAY.choices[0], 'Who Goes in Front?', 'Settle the French order of battle'),
    ...FRENCH_DAY.waves.map((w, i) => ({ id: `french-${i}`, title: w.name, text: plain(w.history), how: `Send in ${w.name.toLowerCase()} as the French`, wave: w.history })),
  ] },
  { id: 'crecy', name: 'Crécy, 1346', art: 'crecy-blind-king', pos: '50% 18%', pages: [
    ...wavesOf(CRECY, 'crecy'), chose(CRECY.choices[4], 'The Prince’s Spurs', 'Answer the Prince’s message at Crécy'),
    chose(CRECY.choices[5], 'The Morning After', 'Decide who leaves the ranks at Crécy'), wonAt(CRECY, 'crecy', 'The Count of the Dead'),
  ] },
  { id: 'arms', name: 'Bow, plate and mud', art: 'the-draw', pos: '60% 50%', note: 'Every battle you fight to the end, won or lost, opens one of these.', pages:
    LOADING_FACTS.map((f, i) => ({ id: 'fact-' + f.id, title: f.title, text: f.text, source: f.source, how: 'Fight another battle', battles: i + 1 })) },
];
export const PAGES = CHAPTERS.flatMap(c => c.pages.map(p => Object.assign(p, { chapter: c.id })));
