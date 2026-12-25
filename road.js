// Yew • the road between battles: a drawn map of Normandy and Picardy, the army moving over it,
// what happened at each place, and the choices. Reads data/campaign.js; keeps nothing itself.
import { PLACES, HOME, ROADS } from './data/campaign.js';
import { SEASONS, RANKS } from './data/agincourt.js';
import * as C from './campaign.js';

const S = 230, K = .643;     // map units to a degree of latitude, and how much narrower a degree of longitude is up here
const at = ([lon, lat]) => [lon * K * S, (51.14 - lat) * S];
const line = pts => pts.map((p, i) => (i ? 'L' : 'M') + at(p).map(v => v.toFixed(1)).join(' ')).join('');
const curve = pts => {      // a smooth line through the points
  const p = pts.map(at), f = v => v.toFixed(1);
  let s = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
    s += `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`;
  }
  return s;
};
const COAST = [[-.3, 49.3], [.05, 49.33], [.23, 49.42], [.45, 49.46], [.3, 49.485], [.1, 49.485], [.07, 49.52], [.2, 49.71], [.37, 49.765], [.71, 49.872], [1.08, 49.932], [1.37, 50.065], [1.49, 50.18], [1.6, 50.2], [1.72, 50.185],
  [1.6, 50.225], [1.55, 50.28], [1.56, 50.4], [1.58, 50.52], [1.58, 50.73], [1.58, 50.87], [1.7, 50.93], [1.85, 50.97], [2.12, 51.01], [2.37, 51.055], [2.9, 51.24]];
const SOMME = [[1.66, 50.19], [1.83, 50.105], [2.05, 49.99], [2.3, 49.9], [2.51, 49.91], [2.72, 49.935], [2.86, 49.94], [2.935, 49.92], [2.93, 49.85], [2.97, 49.79], [3.07, 49.75], [3.29, 49.85]];
const SEINE = [[.3, 49.47], [.53, 49.475], [.73, 49.53], [.85, 49.44], [1.08, 49.44], [1.2, 49.31], [1.5, 49.1]];
const TERNOISE = [[1.6, 50.45], [1.85, 50.46], [2.04, 50.375], [2.17, 50.42], [2.33, 50.38]];
const ROUTE = [['harfleur'], [.38, 49.73], [.8, 49.83], ['arques'], ['eu'], ['blanchetaque'], [1.86, 50.05], [2.1, 49.93], ['boves'], ['corbie'], [2.68, 49.83], ['nesle'], ['bethencourt'], ['athies'], [2.87, 49.95], ['albert'], [2.38, 50.14], [2.28, 50.28], ['blangy'], ['agincourt'], [2.02, 50.68], ['calais']]
  .map(p => (p.length === 1 ? { key: p[0], at: PLACES[p[0]] } : { at: p }));
// Where the French army stood, as the English found it.
const FRENCH = { blanchetaque: [1.8, 50.24], corbie: [2.6, 50.0], nesle: [2.9, 50.0], bethencourt: [2.97, 49.96], athies: [2.88, 49.99], blangy: [2.17, 50.5], agincourt: [2.14, 50.51] };
const OTHER = [[1.1, 49.44, 'Rouen'], [2.3, 49.895, 'Amiens'], [1.83, 50.105, 'Abbeville'], [2.93, 49.93, 'Péronne'], [1.61, 50.72, 'Boulogne']];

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
  root.innerHTML = `<div id="map"><svg viewBox="0 0 440 440" aria-hidden="true"></svg><button id="road-out" aria-label="Title">‹ Title</button></div><article><div class="overline"></div><h2></h2><p class="tale"></p><p class="news"></p><div class="choice"></div><p class="after"></p><button class="primary"></button><details><summary></summary></details></article>`;
  const svg = root.querySelector('svg'), q = s => root.querySelector(s);
  const [xR, yR] = [560, 480];
  svg.innerHTML = `<defs><pattern id="sea" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 3.5q1.75-1.6 3.5 0t3.5 0" fill="none" stroke="#8aa0a8" stroke-width=".5" opacity=".34"/></pattern></defs>
    <rect x="-300" y="-300" width="1200" height="1200" fill="#263540"/><rect x="-300" y="-300" width="1200" height="1200" fill="url(#sea)"/>
    <path d="${curve(COAST)}L900 -40L900 900L-300 900L-300 420Z" fill="#c4a673" stroke="#4b3524" stroke-width="1.6"/>
    <path d="${curve(COAST)}" fill="none" stroke="#e9d3a1" stroke-width="5" opacity=".25"/>
    ${[SOMME, SEINE, TERNOISE].map((r, i) => `<path d="${curve(r)}" fill="none" stroke="#40606c" stroke-width="${[2.6, 4, 1.4][i]}" stroke-linecap="round"/>`).join('')}
    ${woods()}
    <path id="r-all" d="${line(ROUTE.map(p => p.at))}" fill="none" stroke="#6b4c30" stroke-width="1" stroke-dasharray="2 3" opacity=".55"/>
    <path id="r-done" d="${line(ROUTE.map(p => p.at))}" fill="none" stroke="#8c1f28" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
    ${[...OTHER.map(p => [...p, 1]), ...Object.values(PLACES)].map(([lon, lat, name, minor]) => { const [x, y] = at([lon, lat]); return `<g class="${minor ? 'minor' : 'place'}" data-p="${name}"><circle cx="${x}" cy="${y}" r="${minor ? 1.5 : 2.4}"/><text x="${x + 5}" y="${y + 3}">${name}</text></g>`; }).join('')}
    <text class="river" x="${at([2.05, 49.985])[0]}" y="${at([2.05, 49.985])[1] - 5}">Somme</text><text class="sea" x="${at([.55, 50.55])[0]}" y="${at([.55, 50.55])[1]}">The Narrow Sea</text>
    <g id="fr"><path d="M0 0V-15" stroke="#241a14" stroke-width="1.2"/><path d="M0-15h11l-3 3.5 3 3.5h-11z" fill="#2b4a94" stroke="#e2c06a" stroke-width=".7"/><circle r="2"/></g>
    <g id="en"><circle r="7" fill="none" stroke="#8c1f28" stroke-width="1"><animate attributeName="r" values="4;11" dur="1.8s" repeatCount="indefinite"/><animate attributeName="opacity" values=".9;0" dur="1.8s" repeatCount="indefinite"/></circle><path d="M0 0V-18" stroke="#241a14" stroke-width="1.4"/><path d="M0-18h13v9h-13z" fill="#f4ead2" stroke="#241a14" stroke-width=".6"/><path d="M6.5-18v9M0-13.5h13" stroke="#a51d28" stroke-width="2"/><circle r="2.4"/></g>`;
  function woods() {     // little trees, so the land is not bare
    let s = '', v = 7; const r = () => (v = (v * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 120; i++) { const lon = .4 + r() * 3.2, lat = 49.35 + r() * 1.45; if (lon < 1.75 + (lat - 50) * -.1 && lat > 49.62 + lon * .32) continue; const [x, y] = at([lon, lat]); s += `<path d="M${x.toFixed(1)} ${y.toFixed(1)}l2-5 2 5z" fill="#7d7a4b" opacity=".5"/>`; }
    return s;
  }
  // Distance along the route of each named place.
  const done = q('#r-done'), all = [0];
  for (let i = 1; i < ROUTE.length; i++) { const a = at(ROUTE[i - 1].at), b = at(ROUTE[i].at); all.push(all[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const total = all[all.length - 1], where = key => all[ROUTE.findIndex(p => p.key === key)];
  done.style.strokeDasharray = `${total} ${total}`;
  const point = s => { let i = 1; while (i < all.length - 1 && all[i] < s) i++; const a = at(ROUTE[i - 1].at), b = at(ROUTE[i].at), u = Math.min(1, (s - all[i - 1]) / (all[i] - all[i - 1])); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  let pos = 0, view = null, fr = null, run = 0;
  function draw() {
    const [x, y] = point(pos);
    done.style.strokeDashoffset = total - pos;
    q('#en').setAttribute('transform', `translate(${x} ${y}) scale(${view[2] / 260})`);
    q('#fr').style.display = fr ? '' : 'none';
    if (fr) q('#fr').setAttribute('transform', `translate(${fr[0]} ${fr[1]}) scale(${view[2] / 260})`);
    svg.style.setProperty('--u', view[2] / 260);
    svg.setAttribute('viewBox', `${view[0] - view[2] / 2} ${view[1] - view[3] / 2} ${view[2]} ${view[3]}`);
  }
  // Frame where the army was and where it has got to.
  function frameFor(a, b) {
    const p = point(a), r = point(b), box = q('#map').getBoundingClientRect(), asp = (box.height || 300) / (box.width || 390);
    const w = Math.max(270, Math.abs(p[0] - r[0]) * 1.7, Math.abs(p[1] - r[1]) * 1.7 / asp), h = w * asp;
    return [Math.min(xR - w / 2, (p[0] + r[0]) / 2 + w * .16), Math.min(yR - h / 2, (p[1] + r[1]) / 2), w, h];
  }
  function go(to, french, quick) {
    const from = pos, v0 = view || frameFor(from, to), v1 = frameFor(from, to), v2 = frameFor(to, to), f0 = fr, f1 = french ? at(french) : null, id = ++run;
    const T = quick || from === to ? 0 : Math.min(3.2, .9 + (to - from) / 60);
    let t0 = 0;
    const tick = now => {
      if (id !== run || !root.isConnected || root.hidden) return;
      t0 = t0 || now;
      const u = T ? Math.min(1, (now - t0) / 1000 / T) : 1, e = u * u * (3 - 2 * u);
      pos = from + (to - from) * e;
      const k = Math.min(1, u * 3), m = Math.max(0, (u - .6) / .4), a = v0.map((x, i) => x + (v1[i] - x) * k);
      view = a.map((x, i) => x + (v2[i] - x) * m * m * (3 - 2 * m));
      fr = f1 ? (f0 ? f0.map((x, i) => x + (f1[i] - x) * e) : u > .5 ? f1 : null) : null;
      draw();
      if (u < 1) requestAnimationFrame(tick);
    };
    if (!T) { pos = to; view = v2; fr = f1; draw(); } else requestAnimationFrame(tick);
  }

  let ready = false, fighting = false;
  const btn = q('article>.primary');
  function show(quick) {
    const road = C.roadOf(c), last = road ? c.step >= road.steps.length - 1 : true, step = road ? road.steps[Math.min(c.step, road.steps.length - 1)] : HOME;
    const news = road ? C.arrive(c, step) : null, B = road && C.battleOf(c);
    C.save(c);
    for (const k of step.via || []) root.querySelector(`[data-p="${PLACES[k][2]}"]`).classList.add('seen');
    root.querySelectorAll('.here').forEach(e => e.classList.replace('here', 'seen'));
    const here = root.querySelector(`[data-p="${PLACES[step.at][2]}"]`); here.classList.add('here');
    go(where(step.at), FRENCH[step.at], quick);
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
  pos = where(prev);
  root.hidden = false;
  for (let i = 0; i < ROUTE.length; i++) if (ROUTE[i].key && all[i] <= pos) root.querySelector(`[data-p="${PLACES[ROUTE[i].key][2]}"]`).classList.add('seen');
  show(false);
  return { ready() { ready = true; if (!fighting && !root.hidden) { const road = C.roadOf(c); if (road && c.step >= road.steps.length - 1) show(true); } } };
}
