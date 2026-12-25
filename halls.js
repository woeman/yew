// Yew • the screens for what the player has earned: medals, challenges, the chronicle, the level and the battle of the day.
// The record is in honours.js. Each screen adds its own section to the page and takes it away again.
import { LEVELS, FAIR, dayOf, drawOf } from './data/levels.js';
import { MEDALS, METALS, CHALLENGES, ENDLESS } from './data/honours.js';
import { CHAPTERS, PAGES } from './data/chronicle.js';
import { BATTLES } from './data/battles.js';
import { CRECY } from './data/crecy.js';
import * as H from './honours.js';

const game = () => document.getElementById('game');
const el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;

// ---------------------------------------------------------------- medals, drawn
// A struck disc with a sign for each battle. The metal is the level it was won at.
const SIGNS = {
  harfleur: 'M13 37h22M15 33l19-9 3 6-19 7zM18 37a4.5 4.5 0 1 0 .1 0M33 21l4-4',
  corbie: 'M17 39V11M17 12h17l-5 6 5 6H17',
  bethencourt: 'M10 25h28M14 25v7M24 25v7M34 25v7M10 36c4-3 7 3 11 0s7 3 11 0 4 0 6 0',
  agincourt: 'M15 39l6-27M24 39V10M33 39l-6-27M12 31h24',
  calais: 'M14 38V19h20v19M14 19v-5h4v3h4v-3h4v3h4v-3h4v5M21 38v-8a3 3 0 0 1 6 0v8',
  crecy: 'M20 39l2-17h4l2 17zM24 20L13 11M24 20l11-9M24 20l-9 11M24 20l9 11',
  french: 'M24 10c-6 7-5 12 0 17 5-5 6-10 0-17M23 27c-5-9-13-6-10 1 2 3 5 2 6 0M25 27c5-9 13-6 10 1-2 3-5 2-6 0M17 30h14M24 30v9',
  'endless-agincourt': 'M24 25c-4-6-12-6-12 0s8 6 12 0 12-6 12 0-8 6-12 0M14 38h20',
  'endless-crecy': 'M24 21c-4-6-12-6-12 0s8 6 12 0 12-6 12 0-8 6-12 0M11 39l13-9 13 9',
};
function medal(id, metal, size = '') {
  const m = el('i', `medal m${metal ?? -1} ${size}`);
  m.innerHTML = `<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="rim" cx="24" cy="24" r="22"/><circle class="beads" cx="24" cy="24" r="19.4"/><path d="${SIGNS[id]}"/></svg>`;
  return m;
}
const nameOf = id => MEDALS.find(m => m.id === id).name;

// ---------------------------------------------------------------- the level
let buttons = [];
export function setLevel(i) { H.setLevel(i); buttons = buttons.filter(b => b.isConnected); for (const b of buttons) label(b); }
function label(btn) { btn.textContent = ''; btn.append(el('span', '', 'Level'), document.createTextNode(' ' + LEVELS[H.level()].name)); }
// Turns a button into the one that shows the level and opens the choice of it.
export function levelButton(btn = el('button', 'plain'), after = () => {}) {
  btn.classList.add('level-btn'); label(btn); buttons.push(btn);
  btn.onclick = () => chooseLevel(after);
  return btn;
}
export function chooseLevel(after = () => {}) {
  const box = el('section', 'screen over'), panel = el('article', 'panel levels');
  box.id = 'levels'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'How hard should it be?');
  panel.append(el('div', 'overline', 'The odds'), el('h2', '', 'How hard should it be?'));
  LEVELS.forEach((l, i) => {
    const b = el('button', i === H.level() ? 'on' : ''), words = el('span');
    b.setAttribute('aria-pressed', i === H.level());
    words.append(el('b', '', l.name), el('small', '', l.note)); b.append(medal('agincourt', i), words);
    b.onclick = () => { setLevel(i); box.remove(); after(i); };
    panel.append(b);
  });
  panel.append(el('p', 'hint', 'You can change this before any battle. Harder battles win better medals, and challenges count from Fair up.'));
  box.onclick = e => { if (e.target === box) box.remove(); };
  box.append(panel); game().append(box);
}

// ---------------------------------------------------------------- the battle of the day
const FIELDS = { ...BATTLES, crecy: CRECY };
export function dailyCard(goTo) {
  const today = dayOf(), { id, twist } = drawOf(today, FIELDS), days = H.honours().days, won = days[today] !== undefined;
  const btn = el('button', 'battle-card daily'); btn.dataset.mode = 'daily';
  const week = el('div', 'week');
  for (let d = today - 6; d <= today; d++) {
    const dot = el('i', (days[d] !== undefined ? 'won' : '') + (d === today ? ' today' : ''));
    dot.textContent = 'SMTWTFS'[new Date(d * 864e5).getUTCDay()]; week.append(dot);
  }
  week.setAttribute('aria-label', `Won on ${many(Object.keys(days).length, 'day')} so far`);
  btn.append(el('small', 'when', 'The battle of the day'), el('small', 'note', won ? 'Won today' : `${FIELDS[id].waves.length} waves`),
    el('b', '', twist.name), el('i', '', FIELDS[id].name), el('span', '', twist.text), week);
  btn.onclick = () => goTo('daily');
  return btn;
}

// ---------------------------------------------------------------- the hall
const TABS = { medals: 'Medals', challenges: 'Challenges', chronicle: 'Chronicle' };
export function openHall(tab = 'medals', back = () => {}) {
  const root = el('section', 'screen over'), top = el('header'), tabs = el('nav'), body = el('div', 'hall-body');
  root.id = 'hall'; root.setAttribute('aria-label', 'Honours');
  const out = el('button', 'out', '‹ Back');
  out.onclick = () => { root.remove(); back(); };
  top.append(out, el('h2', '', 'Honours'), tabs);
  for (const k in TABS) {
    const b = el('button', '', TABS[k]); b.dataset.tab = k; b.onclick = () => show(k); tabs.append(b);
  }
  root.append(top, body); game().append(root);
  const h = H.honours();
  function show(k) {
    const c = H.counts(), count = { medals: [c.medals, c.ofMedals], challenges: [c.challenges, c.ofChallenges], chronicle: [c.pages, c.ofPages] };
    for (const b of tabs.children) {
      b.setAttribute('aria-current', b.dataset.tab === k); b.replaceChildren(TABS[b.dataset.tab], el('small', '', count[b.dataset.tab].join(' of ')));
      b.classList.toggle('new', b.dataset.tab === 'chronicle' && c.unread > 0);
    }
    body.textContent = ''; body.scrollTop = 0;
    ({ medals, challenges, chronicle })[k]();
  }
  function medals() {
    const next = H.nextUp();
    if (next) { const p = el('p', 'next'); p.append(el('small', '', 'Within reach'), next); body.append(p); }
    const grid = el('div', 'medals');
    for (const m of MEDALS) {
      const have = h.medals[m.id], cell = el('div', have === undefined ? 'unwon' : '');
      const best = have === undefined ? m.how : METALS[have];
      cell.append(medal(m.id, have, 'big'), el('b', '', m.name), el('small', '', best));
      grid.append(cell);
    }
    const key = el('div', 'key');
    LEVELS.forEach((l, i) => { const s = el('span'); s.append(medal('agincourt', i, 'tiny'), `${METALS[i]}: ${l.name}`); key.append(s); });
    body.append(grid, key, el('p', 'hint', `A medal’s metal is the level the battle was won at. Calais takes the easiest battle of its march. The endless fields ask for ${ENDLESS.join(', ')} waves, at Fair or harder.`), levelButton());
  }
  function challenges() {
    for (const group of new Set(CHALLENGES.map(c => c.group))) {
      body.append(el('h3', '', group));
      for (const c of CHALLENGES.filter(k => k.group === group)) {
        const done = h.challenges[c.id] !== undefined, row = el('div', 'challenge' + (done ? ' done' : ''));
        const mark = el('i', 'tick'); mark.innerHTML = done ? '<svg viewBox="0 0 24 24"><path d="M5 13l5 5L20 6"/></svg>' : '';
        const words = el('div'); words.append(el('b', '', c.name), el('p', '', c.text));
        row.append(mark, words); row.setAttribute('aria-label', `${c.name}, ${done ? 'done' : 'not done yet'}`);
        body.append(row);
      }
    }
    body.append(el('p', 'hint', 'Challenges count at Fair or harder. The perfect moment, Six in a row and Three days’ fighting count at any level.'));
  }
  function chronicle() {
    body.append(el('p', 'hint', 'What really happened, a page at a time. Beat waves, make decisions and finish battles to find them.'));
    for (const ch of CHAPTERS) {
      const have = ch.pages.filter(p => h.pages[p.id]), sec = el('section', 'chapter'), head = el('div', 'chapter-head');
      const img = el('img'); img.src = `assets/loading/${ch.art}.jpg`; img.alt = ''; img.loading = 'lazy'; img.style.objectPosition = ch.pos;
      head.append(img, el('h3', '', ch.name), el('small', '', `${have.length} of ${ch.pages.length}`)); sec.append(head);
      if (ch.note) sec.append(el('p', 'hint', ch.note));
      // Of the pages that all open the same way, only the next one is worth showing shut.
      let shut = 0;
      for (const p of ch.pages) {
        const open = !!h.pages[p.id];
        if (!open && p.battles && shut++) continue;
        const row = el('button', 'page' + (open ? '' : ' shut') + (h.unread[p.id] ? ' new' : '')); row.disabled = !open;
        row.append(el('b', '', open ? p.title : p.battles && p.chapter === 'arms' ? 'Not found yet' : p.title), el('small', '', open ? '' : p.how));
        row.onclick = () => leaf(p, () => { const at = body.scrollTop; show('chronicle'); body.scrollTop = at; });
        sec.append(row);
      }
      body.append(sec);
    }
  }
  show(TABS[tab] ? tab : 'medals');
  return root;
}
// One page of the chronicle, held up to read, with the pages found on either side of it.
export function leaf(page, back = () => {}, list = PAGES.filter(p => H.honours().pages[p.id])) {
  const box = el('section', 'screen over'), sheet = el('article', 'leaf');
  box.id = 'leaf'; box.setAttribute('role', 'dialog');
  const close = () => { box.remove(); back(); };
  function turn(p) {
    const i = list.indexOf(p), ch = CHAPTERS.find(c => c.id === p.chapter), foot = el('footer');
    H.read([p.id]); box.setAttribute('aria-label', p.title); sheet.textContent = ''; sheet.scrollTop = 0;
    const text = el('p', 'words', p.text), go = (label, to, name) => { const b = el('button', '', label); b.setAttribute('aria-label', name); b.disabled = !to; b.onclick = () => turn(to); return b; };
    sheet.append(el('div', 'over-name', ch.name), el('h2', '', p.title), text);
    if (p.source) sheet.append(el('cite', '', p.source));
    const shut = el('button', '', 'Close'); shut.onclick = close;
    foot.append(go('‹', list[i - 1], 'The page before'), shut, go('›', list[i + 1], 'The next page')); sheet.append(foot);
  }
  turn(page);
  box.onclick = e => { if (e.target === box) close(); };
  box.append(sheet); game().append(box);
}

// ---------------------------------------------------------------- after a battle
// What it earned, for the end card. `lost` adds the choice of level, so a hard battle can be tried again on another.
export function spoils(got, lost) {
  const box = el('div', 'spoils' + (lost ? ' lost' : ''));
  for (const m of got.medals) { const r = el('div', 'won-medal'); r.append(medal(m.id, m.metal, 'big'), el('span', '', `${METALS[m.metal]} medal: ${nameOf(m.id)}`)); box.append(r); }
  if (got.day) box.append(el('p', '', 'The battle of the day is won.'));
  for (const c of got.challenges) { const r = el('p', 'won-challenge'); r.append(el('b', '', c.name), ' challenge done'); box.append(r); }
  if (got.pages.length) {
    const b = el('button', 'won-pages', got.pages.length === 1 ? `New page: ${got.pages[0].title}` : `Read ${got.pages.length} new pages of the chronicle`);
    b.onclick = () => leaf(got.pages[0], () => {}, got.pages);
    box.append(b);
  }
  if (lost) box.append(levelButton());
  else { const next = H.nextUp(); if (next) { const p = el('p', 'next'); p.append(el('small', '', 'Within reach'), next); box.append(p); } }
  return box;
}
// The button on the title: how much is waiting to be read.
export function hallButton(btn, open) {
  const c = H.counts(); btn.textContent = 'Honours'; btn.classList.toggle('new', c.unread > 0);
  btn.onclick = open;
  return btn;
}
