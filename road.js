// Yew • the road between battles: the painted map (render/map.js), the army moving over it,
// what happened at each place, and the choices. Reads data/campaign.js; keeps nothing itself.
import { PLACES, HOME, ROADS, CROSSING } from './data/campaign.js';
import { SEASONS, RANKS } from './data/agincourt.js';
import * as C from './campaign.js';
import { makeMap, smooth } from './render/map.js';

const ROUTE = [['harfleur'], [.38, 49.73], [.8, 49.83], ['arques'], ['eu'], ['blanchetaque'], [1.86, 50.05], [2.1, 49.93], ['boves'], ['corbie'], [2.68, 49.83], ['nesle'], ['bethencourt'], ['athies'], [2.87, 49.95], ['albert'], [2.38, 50.14], [2.28, 50.28], ['blangy'], ['agincourt'], [2.02, 50.68], ['calais']]
  .map(p => (p.length === 1 ? { key: p[0], at: PLACES[p[0]] } : { at: p }));
// Where the French army stood, as the English found it.
const FRENCH = { blanchetaque: [1.8, 50.24], corbie: [2.6, 50.0], nesle: [2.9, 50.0], bethencourt: [2.97, 49.96], athies: [2.88, 49.99], blangy: [2.17, 50.5], agincourt: [2.14, 50.51] };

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

export function makeRoad(root, c, { onFight, onStep, onQuit }) {
  root.innerHTML = `<div id="map"><button id="road-out" aria-label="Title">‹ Title</button><button id="road-skip" hidden>Skip ›</button></div><article><div class="overline"></div><h2></h2><p class="tale"></p><p class="news"></p><div class="choice"></div><p class="after"></p><button class="primary"></button><details><summary></summary></details></article>`;
  const q = s => root.querySelector(s);
  root.hidden = false;     // the map measures itself
  const way = smooth(ROUTE.map(p => p.at)), where = key => way.stops[ROUTE.findIndex(p => p.key === key)], map = makeMap(q('#map'), way);

  let ready = false, fighting = false;
  const btn = q('article>.primary');
  function show(quick) {
    const road = C.roadOf(c), last = road ? c.step >= road.steps.length - 1 : true, step = road ? road.steps[Math.min(c.step, road.steps.length - 1)] : HOME;
    const news = road ? C.arrive(c, step) : null, B = road && C.battleOf(c);
    C.save(c);
    for (const k of [...(step.via || []), step.at]) map.state.seen.add(PLACES[k][2]);
    map.state.chapter = road ? c.chapter : ROADS.length;
    if (!quick) map.go(where(step.at), { french: FRENCH[step.at], here: PLACES[step.at][2], mood: step.mood });
    q('.overline').textContent = step.date; q('h2').textContent = step.title; q('.tale').textContent = step.text;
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
  }
  q('#road-out').onclick = onQuit;
  // Pick the story up where the last road ended.
  const prev = c.step > 0 ? C.roadOf(c)?.steps[c.step - 1].at : c.chapter > 0 ? ROADS[Math.min(c.chapter, ROADS.length) - 1].steps.at(-1).at : 'harfleur';
  map.state.pos = where(prev);
  ROUTE.forEach((p, i) => { if (p.key && way.stops[i] <= map.state.pos) map.state.seen.add(PLACES[p.key][2]); });
  // A new campaign opens on the whole Channel, with the fleet coming over.
  if (c.chapter === 0 && c.step === 0 && !c.chosen.load) {
    root.classList.add('crossing'); q('#road-skip').hidden = false; q('#road-skip').onclick = map.skip;
    map.crossing(CROSSING.date.toUpperCase(), CROSSING.title, () => { root.classList.remove('crossing'); q('#road-skip').hidden = true; show(false); });
  } else show(false);
  return { ready() { ready = true; if (!fighting && !root.hidden) { const road = C.roadOf(c); if (road && c.step >= road.steps.length - 1) show(true); } } };
}
