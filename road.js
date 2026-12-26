// Yew • the road between battles: the painted map (render/map.js), the army moving over it,
// what happened at each place, and the choices. Reads data/campaign.js; keeps nothing itself.
// makeMarch tells the march to Crécy on the same page.
import { HOME, ROADS, CROSSING } from './data/campaign.js';
import { SEASONS, RANKS } from './data/agincourt.js';
import * as C from './campaign.js';
import { makeMap, smooth, LANDS } from './render/map.js';
import { livingPicture } from './render/living.js';
import { ROUTE_1346, FRENCH_1346, MARCH_1346 } from './data/march1346.js';
import { TOWN_NOTES, TOWN_NOTES_1346 } from './data/places.js';

export const ROUTE = [['harfleur'], [.38, 49.73], [.8, 49.83], ['arques'], ['eu'], ['blanchetaque'], [1.86, 50.05], [2.1, 49.93], ['boves'], ['corbie'], [2.68, 49.83], ['nesle'], ['bethencourt'], ['athies'], [2.87, 49.95], ['albert'], [2.38, 50.14], [2.28, 50.28], ['blangy'], ['agincourt'], [2.02, 50.68], ['calais']];
// Where the French army stood, as the English found it.
export const FRENCH = { blanchetaque: [1.8, 50.24], corbie: [2.6, 50.0], nesle: [2.9, 50.0], bethencourt: [2.97, 49.96], athies: [2.88, 49.99], blangy: [2.17, 50.5], agincourt: [2.14, 50.51] };

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

// The companies, by name: how many stand, what they have become. `report` adds what the last battle did to them.
export function roll(c, report) {
  const box = el('div', 'roll');
  for (const k of c.companies) {
    const row = el('div', 'co' + (k.men ? '' : ' gone')), rep = report?.find(r => r.key === k.key);
    const name = el('b', '', k.name), kind = k.unit === 'archers' ? (k.rank === 'archer' ? 'archers' : RANKS[k.rank].name.toLowerCase()) : 'men-at-arms';
    const what = el('small', rep?.rose ? 'rose' : '', !k.men ? 'broken up' : `${SEASONS[k.season].name} ${kind}`);
    const men = el('i'); men.style.setProperty('--n', k.men / k.start); if (rep) men.style.setProperty('--was', rep.before / k.start);
    const num = el('em', '', k.men ? `${k.men}` : '✕');
    row.append(name, el('span', '', k.shire), what, men, num); box.append(row);
  }
  return box;
}

// The page both roads share: the map with its town stories, the painting, the words and the button under them.
function makePage(root, { year, route, notes, french, onQuit }) {
  root.innerHTML = `<div id="map"><button id="road-out" aria-label="Title">‹ Title</button><button id="road-towns">Town stories</button><button id="road-skip" hidden>Skip ›</button>
    <aside id="town" hidden aria-live="polite"><h3></h3><p></p><nav><button data-by="-1" aria-label="The town before">‹</button><button data-by="0">Close</button><button data-by="1" aria-label="The next town">›</button></nav></aside></div>
    <article><button id="scene" aria-label="See the whole painting"><img alt=""></button><div class="overline"></div><h2></h2><p class="tale"></p><p class="news"></p><div class="choice"></div><p class="after"></p><button class="primary"></button><details hidden><summary></summary></details></article>`;
  const q = s => root.querySelector(s), land = LANDS[year], places = land.places;
  root.hidden = false;     // the map measures itself
  const way = smooth(route.map(p => (p.length === 1 ? places[p[0]] : p))), where = key => way.stops[route.findIndex(p => p[0] === key)], map = makeMap(q('#map'), way, land);
  q('#road-out').onclick = onQuit;

  const town = q('#town');
  function tell(name) {     // the story of a town, or nothing
    const n = notes[name]; map.state.picked = n ? name : ''; town.hidden = !n; q('#road-towns').hidden = !!n;
    if (!n) return;
    town.querySelector('h3').textContent = name; town.querySelector('p').textContent = n.text;
    town.classList.toggle('high', !!map.look(name, town.offsetHeight / town.parentNode.offsetHeight));
  }
  const told = () => map.known().filter(n => notes[n]);
  map.onPick = tell;
  q('#road-towns').onclick = () => { map.skip(); tell(map.state.here); };
  for (const b of town.querySelectorAll('button')) b.onclick = () => {
    const by = +b.dataset.by, all = told(); tell(by ? all[(all.indexOf(map.state.picked) + by + all.length) % all.length] : null);
  };

  const scene = q('#scene'), img = scene.firstChild, file = art => `./assets/road/scenes/${art}.webp`, moving = livingPicture(scene, img);
  scene.onclick = () => scene.classList.toggle('whole');
  // `quick`: the same stop again, after a choice or once the field is ready.
  function show(step, next, quick) {
    if (!quick) {
      tell(null); scene.classList.remove('whole', 'in'); moving.hide(); img.onload = () => { scene.classList.add('in'); moving.show(step.art, file('moving/' + step.art)); if (next?.art) new Image().src = file(next.art); }; img.src = file(step.art);
    }
    for (const k of [...(step.via || []), step.at]) map.state.seen.add(places[k][2]);
    q('.overline').textContent = step.date; q('h2').textContent = step.title; q('.tale').textContent = step.text;
  }
  // Asked for last, when the words below have taken their room and the map knows its size.
  const march = step => map.go(where(step.at), { french: french[step.at], here: places[step.at][2], mood: step.mood });
  function from(key) {     // where the army stands when the page opens, and every town behind it
    map.state.pos = where(key);
    route.forEach((p, i) => { if (p.length === 1 && way.stops[i] <= map.state.pos) map.state.seen.add(places[p[0]][2]); });
  }
  return { q, map, show, march, from };
}

export function makeRoad(root, c, { onFight, onStep, onQuit }) {
  const page = makePage(root, { year: 1415, route: ROUTE, notes: TOWN_NOTES, french: FRENCH, onQuit }), { q, map } = page;
  q('details').hidden = false;

  let ready = false, fighting = false;
  const btn = q('article>.primary');
  function show(quick) {
    const road = C.roadOf(c), last = road ? c.step >= road.steps.length - 1 : true, step = road ? road.steps[Math.min(c.step, road.steps.length - 1)] : HOME;
    const news = road ? C.arrive(c, step) : null, B = road && C.battleOf(c);
    C.save(c);
    map.state.chapter = road ? c.chapter : ROADS.length;
    page.show(step, road?.steps[c.step + 1], quick);
    q('.news').textContent = news || ''; q('.after').textContent = '';
    const box = q('.choice'); box.textContent = '';
    const ch = step.choice, open = ch && c.chosen[ch.key] === undefined;
    if (ch) ch.options.forEach((o, i) => {
      const b = el('button', c.chosen[ch.key] === i ? 'on' : ''); b.append(el('b', '', o.label), el('small', '', o.effect));
      b.disabled = !open;
      b.onclick = () => { if (C.choose(c, ch, i)) { C.save(c); onStep?.('choice'); show(true); } };
      box.append(b);
    });
    if (ch && !open) q('.after').textContent = 'What happened: ' + ch.after;
    btn.hidden = !!open;
    btn.disabled = last && road && !ready;
    btn.textContent = !road ? 'The roll of the companies' : !last ? (road.steps[c.step + 1].at === step.at ? 'Go on' : 'March on') : ready ? `To the field: ${B.name}` : 'The army is forming up…';
    btn.onclick = () => {
      if (!road) return onFight(null);
      if (last) { fighting = true; return onFight(); }
      c.step++; onStep?.('march'); show(false); root.scrollTop = 0;
    };
    const d = q('details'); d.querySelector('summary').textContent = `Your companies · ${C.armySize(c)} men · ${Math.floor(c.arrows).toLocaleString('en-GB')} arrows`;
    d.querySelector('.roll')?.remove(); d.append(roll(c));
    if (!quick) page.march(step);
  }
  // Pick the story up where the last road ended.
  const prev = c.step > 0 ? C.roadOf(c)?.steps[c.step - 1].at : c.chapter > 0 ? ROADS[Math.min(c.chapter, ROADS.length) - 1].steps.at(-1).at : 'harfleur';
  page.from(prev);
  // A new campaign opens on the whole Channel, with the fleet coming over.
  if (c.chapter === 0 && c.step === 0 && !c.chosen.load) {
    root.classList.add('crossing'); q('#road-skip').hidden = false; q('#road-skip').onclick = map.skip;
    map.crossing(CROSSING.date.toUpperCase(), CROSSING.title, () => { root.classList.remove('crossing'); q('#road-skip').hidden = true; show(false); });
  } else show(false);
  return { ready() { ready = true; if (!fighting && !root.hidden) { const road = C.roadOf(c); if (road && c.step >= road.steps.length - 1) show(true); } } };
}

// The march to Crécy, read while the ridge is built. No choices: it only tells how the army came there.
export function makeMarch(root, { onFight, onStep, onQuit }) {
  const page = makePage(root, { year: 1346, route: ROUTE_1346, notes: TOWN_NOTES_1346, french: FRENCH_1346, onQuit }), { q, map } = page;
  const btn = q('article>.primary'), skip = q('#road-skip'), end = MARCH_1346.length - 1;
  let at = 0, ready = false;
  function show(quick) {
    const last = at === end;
    page.show(MARCH_1346[at], MARCH_1346[at + 1], quick);
    skip.hidden = last; btn.disabled = last && !ready;
    btn.textContent = !last ? 'March on' : ready ? 'To the field: Crécy' : 'The army is forming up…';
    if (!quick) page.march(MARCH_1346[at]);
  }
  btn.onclick = () => { if (at === end) return onFight(); at++; onStep?.(); show(false); root.scrollTop = 0; };
  skip.onclick = () => { at = end; show(false); map.skip(); };
  page.from('caen'); show(false);
  return { ready() { ready = true; if (at === end) show(true); } };
}
