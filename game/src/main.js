// Yew: boot, screens and input. The engine (src/engine) and content (data/) know nothing about this file.
import DATA from '../data/index.js';
import * as Y from './engine/game.js';
import { tileDef, idx } from './engine/map.js';
import { Renderer, loadAssets, loadArt } from './render/canvas.js';
import { cameraViews, cameraTarget } from './engine/camera.js';
import { resolveDecision, RANK_NAMES, quiverCap } from './engine/systems.js';
import { painting, frame as gilt, fillet, arrow, shower, seal } from './ui/paint.js';
import { icon } from './ui/icons.js';
import { stepWatch } from './watch.js';

const $ui = document.getElementById('ui');
const canvas = document.getElementById('view');
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('yew:' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('yew:' + k, JSON.stringify(v)); } catch {} } };

let A = null, R = null, G = null, last = 0, toastTimer = 0;
const view = { screen: 'title', layer: null, sheet: null, cam: 'field', pan: { x: 0, y: 0 }, watch: false, caption: '', watchMem: {} };

// Expose everything for tinkering from the browser console (and for ChatGPT to poke at).
window.Yew = { DATA, ...Y.API, get game() { return G; }, start: (m) => startMode(m) };

boot();
async function boot() {
  $ui.innerHTML = '<div class="loading">Yew</div>';
  A = await loadAssets();
  R = new Renderer(canvas, A);
  await R.initRelief(save.get('relief', true));
  R.onFallback = () => {
    view.cam = 'field'; view.pan = { x: 0, y: 0 };
    if (G && view.screen === 'battle') { buildBattleUI(); toast('3D unavailable. Continuing in the painted view.'); }
  };
  addEventListener('resize', () => { R.resize(G); render(); });
  R.resize(null);
  bindInput();
  const q = new URLSearchParams(location.search);
  if (q.get('mode') && DATA.MODES[q.get('mode')]) startMode(q.get('mode'), { watch: q.get('watch') === '1' });
  else if (q.get('watch') === '1') startMode('agincourt', { watch: true });
  else showTitle();
  requestAnimationFrame(frame);
}

function frame(t) {
  const dt = Math.min(1, (t - last) / 1000 || 0.016); last = t;
  if (G && view.screen === 'battle') {
    if (!view.layer) Y.update(G, dt);
    if (view.watch && !view.layer && (!G.paused || G.pendingDecision)) {
      const line = stepWatch(G, Y, DATA, dt, view.watchMem);
      if (line) showCaption(line);
    }
    R.setCamera(G, view.cam === 'pursuit' ? R.chase(G, view.pan) : cameraTarget(G, view.cam, R.ui.select, view.pan), dt);
    R.draw(G, dt);
    hudTick();
  }
  requestAnimationFrame(frame);
}

function clearUI() { $ui.innerHTML = ''; view.layer = null; view.sheet = null; }

// ================================================================ title
function showTitle() {
  G = null; view.screen = 'title'; view.watch = false; clearUI();
  const el = h(`<div class="screen" id="title" style="background-image:url(assets/art/title.jpg)">
    <canvas class="rain" aria-hidden="true"></canvas>
    <div class="shade"></div>${gilt}
    <div class="top"><div class="era">1346 &nbsp;·&nbsp; 1415</div><h1>Yew</h1>${arrow}<div class="sub">The Longbow</div></div>
    <div class="actions">
      <button class="btn red" data-go="map">Choose battle</button>
      <button class="btn blue" data-go="march">March to Calais</button>
      <button class="btn blue" data-go="watch">Watch a battle</button>
      <button class="link" data-go="more">More ways to play</button>
    </div></div>`);
  el.querySelector('[data-go=map]').onclick = showMap;
  el.querySelector('[data-go=march]').onclick = () => startMode('march');
  el.querySelector('[data-go=watch]').onclick = () => startMode(save.get('lastMode', 'agincourt'), { watch: true });
  el.querySelector('[data-go=more]').onclick = showMore;
  $ui.append(el);
  shower(el.querySelector('.rain'));
  const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// ================================================================ campaign map (battle select)
function showMap(selected) {
  G = null; view.screen = 'map'; clearUI();
  const done = save.get('won', {});
  const main = Object.entries(DATA.MODES).filter(([, m]) => m.main && m.pin);
  let sel = typeof selected === 'string' ? selected : save.get('lastMode', 'agincourt');
  if (!DATA.MODES[sel]?.main) sel = 'agincourt';
  const el = h(`<div class="screen" id="map">
    <div class="header"><button class="back" aria-label="Back">${icon('back')}</button><h2>Campaign</h2><div class="sub">Northern France &nbsp; · &nbsp; 1346–1415</div></div>
    <div class="mapwrap"><img src="assets/art/campaign-vellum.webp" alt="">
      <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M18 81Q29 77 43 80T75 71Q82 61 74 44.5T58 13"/></svg>
      <span class="calais">Calais</span><div class="pins"></div>${gilt}</div>
    <div class="mapfoot"><div class="date"></div><h3></h3><div class="blurb"></div><button class="btn red begin">Begin battle</button></div>
  </div>`);
  el.querySelector('.back').onclick = showTitle;
  const pins = el.querySelector('.pins');
  for (const [id, m] of main) {
    const p = h(`<button class="pin ${done[id] ? 'done' : ''}" data-id="${id}" aria-label="${esc(m.name)}${done[id] ? ', won' : ''}"><span class="seal">${seal(id)}</span><span class="label">${esc(m.name.replace('The March to Calais', 'The March'))}</span></button>`);
    p.style.left = m.pin.x * 100 + '%'; p.style.top = m.pin.y * 100 + '%';
    p.onclick = () => { sel = id; paint(); };
    pins.append(p);
  }
  const paint = () => {
    const m = DATA.MODES[sel];
    for (const p of pins.children) p.setAttribute('aria-pressed', String(p.dataset.id === sel));
    el.querySelector('.route').classList.toggle('active', !!m.campaign);
    el.querySelector('h3').innerHTML = `${esc(m.name)}<small>${esc(m.subtitle)}</small>`;
    el.querySelector('.blurb').textContent = m.blurb;
    el.querySelector('.date').textContent = m.year;
    el.querySelector('.begin').textContent = m.campaign ? 'Begin the march' : 'Begin battle';
  };
  el.querySelector('.begin').onclick = () => startMode(sel);
  $ui.append(el);
  paint();
}

function showMore() {
  const list = Object.entries(DATA.MODES).filter(([, m]) => !m.main);
  const art = { poitiers: 'chronicle-poitiers.webp', endless: 'card-archer.jpg', french: 'card-charge.jpg', sandbox: 'card-stakes.jpg' };
  sheet(`<h3>More ways to play</h3>
    ${list.map(([id, m]) => `<button class="row choice story" data-id="${id}"><img src="assets/art/${art[id] || 'card-field.jpg'}" alt=""><div class="grow"><b>${esc(m.name)}</b><span>${esc(m.subtitle)} · ${esc(m.blurb)}</span></div></button>`).join('')}`,
  (el) => el.querySelectorAll('[data-id]').forEach((r) => (r.onclick = () => startMode(r.dataset.id))));
}

// ================================================================ battle
async function startMode(id, opts = {}) {
  save.set('lastMode', id);
  clearUI();
  view.watch = !!opts.watch; view.caption = ''; view.watchMem = {};
  $ui.append(h('<div class="loading">Marching…</div>'));
  const m = DATA.MODES[id];
  const maps = new Set([m.map, ...(m.stages || []).map((s) => s.map)].filter(Boolean));
  await Promise.all([...maps].map((mp) => DATA.MAPS[mp].art && loadArt(A, DATA.MAPS[mp].art)));
  G = Y.createGame(DATA, id);
  G.tutor = save.get('tutor', true);
  G.companyCarry = save.get('company', null);
  view.screen = 'battle'; view.cam = 'field'; view.pan = { x: 0, y: 0 };
  R.ui = { select: null, placing: null, aim: false, ghost: null, ping: null, heroSel: false, moving: null, focus: null };
  R.cam = null;
  R.resize(G);
  hookEvents(G);
  buildBattleUI();
  const firstCard = G.nextWave?.card;
  if (view.watch) { G.tutor = false; showCaption('The battle plays itself. Watch the roads.'); }
  else if (firstCard) showCard(firstCard);
}

function hookEvents(g) {
  Y.on(g, 'toast', (t) => toast(t));
  Y.on(g, 'card', ({ id }) => { if (!view.watch && g.waveIndex >= 0 && save.get('cards', true)) setTimeout(() => G === g && g.phase === 'build' && !g.campChoice && showCard(id), 600); });
  Y.on(g, 'phase', () => { R.ui.aim = false; buildBattleUI(); });
  Y.on(g, 'wave-start', () => { R.ui.placing = null; R.ui.ghost = null; buildBattleUI(); });
  Y.on(g, 'stage', ({ stage }) => { R.resize(g); toast(stage.name || ''); });
  Y.on(g, 'over', (o) => setTimeout(() => G === g && view.screen === 'battle' && showOver(o), 700));
  Y.on(g, 'destroyed', (s) => { if (R.ui.select === s) closeSheet(); });
  Y.on(g, 'advice', (a) => showAdvice(a));
  Y.on(g, 'decision', (d) => showDecision(d));
  Y.on(g, 'decided', () => { if (view.watch) closeSheet(); });
  Y.on(g, 'camp', (c) => showCamp(c));
  Y.on(g, 'camp-taken', () => { closeSheet(); buildBattleUI(); const card = g.nextWave?.card; if (!view.watch && card && save.get('cards', true)) showCard(card); });
  Y.on(g, 'promoted', (s) => toast(`The ${s.name} are now ${RANK_NAMES[s.rank]}`));
  Y.on(g, 'captured', (e) => toast(`A ${e.def.name.toLowerCase()} yields! Prisoner taken for ransom.`));
  Y.on(g, 'ransom', ({ amount }) => toast(`Ransom paid: ${amount} silver`));
}

// ================================================================ the tutor
function showAdvice(a) {
  if (!G || view.screen !== 'battle') return;
  $ui.querySelector('.advice')?.remove();
  const el = h(`<button class="advice">${painting(a.who.id)}<span><span class="who"><b>${esc(a.who.name)}</b><em>${esc(a.who.role)}</em></span><span class="words">${esc(a.text)}</span></span></button>`);
  el.style.top = ((hudEls?.hud.offsetHeight || 50) + 6) + 'px';
  el.onclick = () => { if (a.focus) { R.ui.focus = { ...a.focus, t: 3 }; if (view.cam !== 'field') view.pan = { x: 0, y: 0 }; } el.remove(); };
  $ui.append(el);
  if (a.focus) R.ui.focus = { ...a.focus, t: 4 };
  clearTimeout(showAdvice.timer); showAdvice.timer = setTimeout(() => el.remove(), 9000);
}

// ================================================================ decisions (the prisoners)
function showCamp(c) {
  const g = G;
  if (!c || view.sheet?.querySelector('[data-camp]')) return;
  const el = sheet(`<h3>${esc(c.title)}</h3><p>${esc(c.body)}</p>
    ${c.options.map((o) => `<div class="row choice" data-camp="${o.id}"><div class="grow"><b>${esc(o.label)}</b><span>${esc(o.note)}</span></div></div>`).join('')}`, (root) => {
    root.querySelectorAll('[data-camp]').forEach((b) => (b.onclick = () => { Y.takeCampChoice(g, b.dataset.camp); }));
  });
  el.onclick = null;
}

function showDecision(d) {
  const g = G;
  const el = sheet(`<h3>${esc(d.title)}</h3><p>${esc(d.body)}</p>
    ${d.options.map((o) => `<div class="row choice" data-o="${o.id}"><div class="grow"><b>${esc(o.label)}</b><span>${esc(o.note)}</span></div></div>`).join('')}`, (root) => {
    root.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => { resolveDecision(g, b.dataset.o); closeSheet(); }));
  });
  el.onclick = null; // must choose
}

let hudEls = null;
function buildBattleUI() {
  if (!G) return;
  const g = G, m = g.mode;
  const keep = [...$ui.children].filter((c) => c.classList.contains('card-back') || c.classList.contains('sheet-back') || c.classList.contains('over'));
  $ui.innerHTML = '';
  const reverse = g.side === 'french-attack';
  const hud = h(`<div class="hud">
    <button class="ico" data-a="menu" aria-label="Menu">${icon('pause')}</button>
    <div class="wave"></div>
    <div class="res" title="Reserve ${esc(m.resource || 'arrows')}"><small class="reslab">Reserve</small>${icon('arrows')}<div class="arrowbar"><i></i></div><span class="arrows"></span></div>
    <div class="grow"></div>
    <div class="res">${icon('silver')}<span class="silver"></span></div>
    <div class="res">${icon('lives')}<span class="lives"></span></div>
    <div class="weather"><span class="wi"></span><div class="mud"><i></i></div></div>
  </div>`);
  hud.querySelector('[data-a=menu]').onclick = showMenu;
  $ui.append(hud);
  if (reverse) hud.querySelectorAll('.res')[0].classList.add('hidden');

  // build bar
  const orders = h('<div class="orders"></div>');
  const bar = h('<div class="bar"></div>');
  if (m.sandbox) bar.classList.add('sandbox');
  if (reverse) {
    const b = h(`<button class="tool">${painting('muster')}<span>Muster</span></button>`); b.onclick = showMuster; bar.append(b);
  } else {
    for (const uid of m.units) {
      const u = DATA.UNITS[uid];
      const name = m.unitNames?.[uid] || u.short || u.name;
      const b = h(`<button class="tool" data-u="${uid}">${painting(uid, icon(u.icon))}<span>${esc(name)}</span><span class="price">${Y.placeCost(g, uid)}</span><span class="badge hidden"></span></button>`);
      b.onclick = () => { R.ui.moving = null; R.ui.placing = R.ui.placing === uid ? null : uid; R.ui.aim = false; R.ui.select = null; R.ui.heroSel = false; R.ui.ghost = null; refreshTools(); };
      bar.append(b);
    }
  }
  if (m.doctrine?.length) { const c = h(`<button class="tool">${painting('council')}<span>Council</span><span class="price">Orders</span></button>`); c.onclick = showCouncil; bar.append(c); }
  if (m.sandbox) { const c = h(`<button class="tool">${painting('spawn')}<span>Spawn</span><span class="price">Test</span></button>`); c.onclick = showSandbox; bar.append(c); }
  const row = h('<div class="command"></div>');
  const scout = g.phase === 'build' ? scoutLine(g) : '';
  if (scout) orders.append(h(`<div class="scout">${esc(scout)}</div>`));
  orders.append(row, bar);
  $ui.append(orders);

  // Give every command its own space below the terrain, including on short screens.
  const right = h('<div class="float right"></div>');
  if (!reverse && (m.units.includes('archers') || m.units.includes('crossbows'))) {
    const hold = h(`<button class="pill" aria-label="Hold fire">${icon('hold')}<span>Hold fire</span></button>`);
    hold.querySelector('svg').style.width = '18px';
    hold.onclick = () => { g.holdFire = !g.holdFire; hold.setAttribute('aria-pressed', String(g.holdFire)); toast(g.holdFire ? 'Hold! Save your arrows. The volley readies faster.' : 'Loose at will!'); };
    const loose = h(`<button class="loose" aria-label="Loose volley"><svg class="cd" viewBox="0 0 86 86"><circle cx="43" cy="43" r="40" stroke="#c9a24a" stroke-width="4" fill="none" stroke-dasharray="251" stroke-dashoffset="0"/></svg><span>Loose!</span></button>`);
    loose.onclick = () => { if (!Y.volleyReady(g)) return toast('The volley is not ready'); if (g.phase !== 'wave') return toast('Wait for the enemy'); R.ui.aim = !R.ui.aim; R.ui.placing = null; R.ui.heroSel = false; R.ui.moving = null; refreshTools(); toast(R.ui.aim ? 'Tap the field to loose a volley there' : ''); };
    hold.setAttribute('aria-pressed', String(g.holdFire));
    right.append(hold);
    if (g.phase === 'wave') right.append(loose);
  }
  row.append(right);
  const left = h('<div class="float left"></div>');
  if (g.hero) {
    const hb = h(`<button class="pill hero">${painting('crown')}<span>${esc(g.hero.def.name.split(',')[0].split(' ').slice(-1)[0])}</span></button>`);
    hb.onclick = () => { R.ui.heroSel = !R.ui.heroSel; R.ui.moving = null; R.ui.placing = null; R.ui.aim = false; refreshTools(); if (R.ui.heroSel) toast(`Tap the field to send ${g.hero.def.name.split(',')[0]} there`); };
    left.append(hb);
  }
  const views = cameraViews(g);
  if (R.use3D) views.splice(2, 0, { id: 'pursuit', name: 'Pursuit', blurb: 'Follow the advance. Drag to look around.' });
  const camName = () => views.find((v) => v.id === view.cam)?.name || 'Field';
  const cam = h(`<button class="pill cam">${icon('eye')}<span>${esc(camName())}</span></button>`); cam.querySelector('svg').style.width = '18px';
  cam.onclick = () => {
    const i = views.findIndex((v) => v.id === view.cam);
    view.cam = views[(i + 1) % views.length].id; view.pan = { x: 0, y: 0 };
    cam.querySelector('span').textContent = camName();
    toast(views.find((v) => v.id === view.cam)?.blurb || '');
  };
  left.append(cam);
  const sp = h(`<button class="pill speed" title="Game speed">${icon('fast')}<span>${g.speed}×</span></button>`); sp.querySelector('svg').style.width = '18px';
  sp.onclick = () => { g.speed = g.speed >= 3 ? 1 : g.speed + 1; sp.querySelector('span').textContent = g.speed + '×'; };
  left.append(sp);
  row.prepend(left);
  if (g.phase === 'build') {
    const c = h('<div class="float center"></div>');
    const n = g.waveIndex + 2;
    const label = reverse ? 'Sound the advance' : `Begin wave ${n}`;
    const go = h(`<button class="btn red small go">${label}</button>`);
    go.onclick = () => { if (g.campChoice) return showCamp(g.campChoice); if (!Y.startWave(g)) toast(reverse ? 'Muster some men first' : 'No more waves'); };
    const undo = h('<button class="pill undo" aria-label="Undo last placement"><span>Undo</span></button>');
    undo.onclick = () => { if (Y.undoPlace(g)) { R.ui.ghost = null; refreshTools(); toast('Placement undone'); } else toast('Nothing to undo'); };
    c.append(undo, go);
    row.append(c);
  } else if (g.phase === 'pack') { showPack(); }
  for (const k of keep) $ui.append(k);
  hudEls = { hud, bar, wave: hud.querySelector('.wave'), arrows: hud.querySelector('.arrows'), arrowbar: hud.querySelector('.arrowbar i'),
    silver: hud.querySelector('.silver'), lives: hud.querySelector('.lives'), wi: hud.querySelector('.wi'), mud: hud.querySelector('.mud i'),
    loose: right.querySelector('.loose'), cd: right.querySelector('.loose circle') };
  // the canvas leaves room for the bars
  R.pad.top = hud.offsetHeight; R.pad.bottom = orders.offsetHeight; R.fit(g);
  lastHud = '';
  hudTick();
  refreshTools();
  if (view.watch && view.caption) showCaption(view.caption);
}

function refreshTools() {
  if (!hudEls || !G) return;
  for (const b of hudEls.bar.querySelectorAll('[data-u]')) {
    const uid = b.dataset.u;
    b.classList.toggle('on', R.ui.placing === uid);
    b.setAttribute('aria-pressed', String(R.ui.placing === uid));
    const res = G.reserve.filter((r) => r.unit === uid).length;
    const badge = b.querySelector('.badge'); badge.classList.toggle('hidden', !res); badge.textContent = res + ' free';
    b.classList.toggle('poor', !res && G.silver < Y.placeCost(G, uid));
    const price = b.querySelector('.price'); if (price) price.textContent = Y.placeCost(G, uid);
  }
  hudEls.loose?.classList.toggle('aim', !!R.ui.aim);
  hudEls.loose?.setAttribute('aria-pressed', String(!!R.ui.aim));
  $ui.querySelector('.hero')?.setAttribute('aria-pressed', String(!!R.ui.heroSel));
}

let lastHud = '';
function hudTick() {
  const g = G; if (!hudEls) return;
  const total = Y.totalWaves(g);
  const w = Math.max(1, g.waveIndex + 1 + (g.phase === 'build' ? 1 : 0));
  const stage = g.mode.stages ? `${g.stageIndex + 1}/${g.mode.stages.length} · ` : '';
  const key = [w, Math.floor(g.arrows), Math.floor(g.silver), g.lives, g.weather, g.through, g.morale, g.prisoners?.length].join();
  if (key !== lastHud) {
    lastHud = key;
    hudEls.wave.innerHTML = `<small>${stage}Wave</small>${Math.min(w, total)}${Number.isFinite(total) ? '/' + total : ''}`;
    hudEls.arrows.textContent = g.infiniteArrows ? '∞' : Math.floor(g.arrows);
    hudEls.arrowbar.style.width = Math.min(100, (g.arrows / 1500) * 100) + '%';
    hudEls.silver.textContent = Math.floor(g.silver);
    hudEls.lives.textContent = g.side === 'french-attack' ? `${g.through}/${(g.currentWave || g.nextWave)?.need ?? '?'}` : g.lives;
    const W = DATA.WEATHER[g.weather];
    hudEls.wi.innerHTML = `${icon(W.icon)}`; hudEls.wi.querySelector('svg').style.cssText = 'width:20px;height:20px';
    hudEls.wi.title = W.name;
    refreshTools();
  }
  let mud = 0, n = 0; for (let i = 0; i < g.mud.length; i += 3) { mud += g.mud[i]; n++; }
  hudEls.mud.style.width = Math.min(100, (mud / n) * 160) + '%';
  if (hudEls.cd) {
    const f = Math.max(0, g.volley.cd) / Y.volleyCooldown(g);
    hudEls.cd.setAttribute('stroke-dashoffset', String(251 * f));
    hudEls.loose.classList.toggle('wait', f > 0 || g.phase !== 'wave');
  }
}

function toast(text) {
  if (!text) return;
  let t = $ui.querySelector('.toast');
  if (!t) { t = h('<div class="toast"></div>'); $ui.append(t); }
  t.textContent = text; t.style.opacity = 1;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => (t.style.opacity = 0), 2800);
}

// ================================================================ input
function showCaption(text) {
  view.caption = text;
  let el = $ui.querySelector('.watchcap');
  if (!el) { el = h('<div class="watchcap"></div>'); $ui.append(el); }
  el.textContent = text;
}

function bindInput() {
  addEventListener('keydown', (e) => {
    if (!G || view.screen !== 'battle' || view.layer) return;
    const key = e.key.toLowerCase();
    const step = view.cam === 'field' ? 0.7 : 0.45;
    if (key === 'i') view.pan.y -= step;
    else if (key === 'k') view.pan.y += step;
    else if (key === 'j') view.pan.x -= step;
    else if (key === 'l') view.pan.x += step;
    else return;
    e.preventDefault();
  });
  let down = null;
  canvas.addEventListener('pointerdown', (e) => {
    down = { x: e.clientX, y: e.clientY, t: performance.now(), px: view.pan.x, py: view.pan.y };
    if (!G || view.screen !== 'battle') return;
    const r = canvas.getBoundingClientRect();
    const p = R.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (R.ui.placing) R.ui.ghost = { x: Math.floor(p.x), y: Math.floor(p.y) };
    if (R.ui.aim) {
      const plan = Y.volleyPlan(G, p.x, p.y);
      R.ui.volley = plan;
      toast(plan.n ? `${plan.n} arrows from ${plan.companies.filter((c) => c.n).length} companies` : plan.why);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || !G) return;
    const r = canvas.getBoundingClientRect();
    const p = R.toWorld(e.clientX - r.left, e.clientY - r.top);
    if (R.ui.placing) R.ui.ghost = { x: Math.floor(p.x), y: Math.floor(p.y) };
    view.pan = { x: down.px - (e.clientX - down.x) / R.s, y: down.py - (e.clientY - down.y) / (R.sy || R.s) };
  });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || !G || view.screen !== 'battle') return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 14; down = null;
    if (moved) return;
    const r = canvas.getBoundingClientRect();
    const p = R.toWorld(e.clientX - r.left, e.clientY - r.top);
    tapField(p.x, p.y);
  });
}

function scoutLine(g) {
  const w = g.nextWave; if (!w) return '';
  const groups = (w.groups || []).map((gr) => Array.isArray(gr) ? { enemy: gr[0], count: gr[1], spawn: gr[4] || 'main' } : gr);
  if (!groups.length) return '';
  const bits = groups.map((gr) => {
    const name = DATA.ENEMIES[gr.enemy]?.name || gr.enemy;
    const road = gr.spawn === 'rear' ? 'baggage road' : gr.spawn === 'flank' ? 'flank' : 'main road';
    return `${gr.count} ${name} by the ${road}`;
  });
  return bits.join(' · ');
}

function tapField(x, y) {
  const g = G;
  if (x < 0 || y < 0 || x >= g.W || y >= g.H) return;
  if (g.pendingDecision) return showDecision(g.pendingDecision);
  const tx = Math.floor(x), ty = Math.floor(y);
  if (R.ui.aim) {
    const n = Y.callVolley(g, x, y);
    R.ui.aim = false; refreshTools();
    if (n) { R.ui.ping = { x, y, t: 0.6 }; toast(`Loose! ${n} arrows in the air`); }
    else toast(g.volleyWhy || 'No archers in range of that spot');
    return;
  }
  if (R.ui.moving) {
    const s = R.ui.moving; R.ui.moving = null;
    if (Y.orderMove(g, s, x, y)) { R.ui.ping = { x, y, t: 0.5, color: '240,230,200' }; toast(`${s.name ? 'The ' + s.name : s.def.name} marching`); }
    else toast('They cannot stand there');
    return;
  }
  if (R.ui.heroSel && g.hero) { Y.moveHero(g, x, y); R.ui.ping = { x, y, t: 0.5, color: '230,190,90' }; R.ui.heroSel = false; refreshTools(); return; }
  if (g.hero && g.hero.down <= 0 && Math.hypot(g.hero.x - x, g.hero.y + 0.3 - y) < 0.6) { R.ui.heroSel = true; R.ui.placing = null; refreshTools(); toast(`Tap the field to send ${g.hero.def.name.split(',')[0]} there`); return; }
  const s = g.sAt[idx(g, tx, ty)];
  if (R.ui.placing) {
    if (s && s.unit === R.ui.placing) { R.ui.placing = null; refreshTools(); return openUnit(s); }
    R.ui.ghost = { x: tx, y: ty };
    const chk = Y.canPlace(g, R.ui.placing, tx, ty);
    if (!chk.ok) return toast(chk.why);
    Y.placeStruct(g, R.ui.placing, tx, ty);
    refreshTools();
    return;
  }
  if (s && !s.def.hidden && !s.ai) return openUnit(s);
  if (s && (s.def.hidden || s.ai)) return toast(`${s.def.name}: ${Math.ceil(s.hp)} / ${Math.round(s.s.hp)}`);
  R.ui.select = null; closeSheet();
  const t = tileDef(g, idx(g, tx, ty));
  const mud = g.mud[idx(g, tx, ty)];
  toast(`${t.name}${t.height ? ` (high ground +${t.height})` : ''}${mud > 0.1 ? `, ${mud > 0.6 ? 'deep' : 'soft'} mud` : ''}`);
}

// ================================================================ sheets
function sheet(html, wire) {
  closeSheet();
  const back = h(`<div class="sheet-back"><div class="sheet">${html}</div></div>`);
  back.onclick = (e) => { if (e.target === back) closeSheet(); };
  $ui.append(back); view.sheet = back;
  wire?.(back);
  return back;
}
function closeSheet() { view.sheet?.remove(); view.sheet = null; if (R) R.ui.select = null; }

function statLine(st) {
  const a = st.attack;
  if (!a) return `${Math.round(st.hp)} hp`;
  if (a.kind === 'bow') return `${st.men} shafts, reload ${a.reload.toFixed(2)} s, range ${a.range.toFixed(2)}, group ${a.spread.toFixed(2)}`;
  return `${st.men} men, ${Math.round(st.hp)} hp, armour ${st.armour.toFixed(2)}, blow ${a.damage.toFixed(1)}, reload ${a.reload.toFixed(2)} s`;
}

function drillBlock(g, s, next) {
  if (!next) return s.form ? `<p class="status">${esc(DATA.DRILL[s.unit].forms[s.form].look)} ${esc(DATA.DRILL[s.unit].forms[s.form].field)}</p>` : '';
  if (next.kind === 'rank') {
    const after = Y.previewDrill(g, s);
    return `<div class="row"><div class="grow"><b>${esc(next.name)}</b><span>${esc(next.look)} ${esc(next.field)} Now ${esc(statLine(s.s))}. After ${esc(statLine(after))}. Cost ${next.cost} silver.</span></div>
      <button class="cost" data-drill ${g.silver < next.cost ? 'disabled' : ''}>${next.cost}</button></div>`;
  }
  return Object.entries(next.forms).map(([id, f]) => {
    const after = Y.previewDrill(g, s, id);
    return `<div class="row"><div class="grow"><b>${esc(f.name)}</b><span>${esc(f.look)} ${esc(f.field)} Now ${esc(statLine(s.s))}. After ${esc(statLine(after))}. Cost ${f.cost} silver.</span></div>
    <button class="cost" data-form="${id}" ${g.silver < f.cost ? 'disabled' : ''}>${f.cost}</button></div>`;
  }).join('');
}

function openUnit(s) {
  const g = G;
  const draw = () => {
    if (s.dead) return closeSheet();
    const u = s.def, st = s.s, a = st.attack;
    const name = g.mode.unitNames?.[s.unit] || u.name;
    const drill = DATA.DRILL[s.unit];
    const next = drill ? Y.nextDrill(g, s) : null;
    const ups = drill ? drillBlock(g, s, next) : (u.upgrades || []).map((id) => {
      const up = DATA.UPGRADES[id], lv = s.upgrades[id] || 0, maxed = lv >= up.max, c = up.cost[lv];
      return `<div class="row"><div class="grow"><b>${esc(up.name)} ${up.max > 1 ? `<small>${lv}/${up.max}</small>` : ''}</b><span>${esc(up.blurb)}</span></div>
        <button class="cost ${maxed ? 'owned' : ''}" data-up="${id}" ${!maxed && g.silver < c ? 'disabled' : ''}>${maxed ? 'Done' : c}</button></div>`;
    }).join('');
    const arrows = (u.arrowTypes || []).map((id) => {
      const ar = DATA.ARROWS[id], ok = Y.arrowAvailable(g, id);
      return `<button class="chip ${s.arrow === id ? 'on' : ''}" data-arrow="${id}" ${ok ? '' : 'disabled'} title="${esc(ar.blurb)}">${esc(ar.name)}${ok ? '' : ' · locked'}</button>`;
    }).join('');
    const range = a ? (a.kind === 'bow' ? Y.structRange(g, s) : a.range).toFixed(1) : '–';
    const status = [];
    if (s.name) status.push(`<b>${esc(s.name)}</b> · ${RANK_NAMES[s.rank || 0]}${s.xp ? ` (${s.xp} kills)` : ''}${s.form ? ` · ${esc(DATA.DRILL[s.unit].forms[s.form].name)}` : s.drill ? ` · drill ${s.drill}` : ''}`);
    if (s.campaign) status.push('This company follows the campaign.');
    if (s.record?.length) status.push(s.record.slice(-4).map((r) => `${esc(r.battle)}: ${r.result}, ${r.kills} kills`).join('<br>'));
    if (s.morale != null) status.push(`Nerve ${Math.round(s.morale * 100)}%${s.state && s.state !== 'steady' ? ` · <b>${s.state}</b>` : ''}`);
    if (s.quiver != null) status.push(`Quivers ${Math.floor(s.quiver)}/${quiverCap(g, s)}${s.runner ? ' · page on the way' : ''}`);
    if (s.fatigue) status.push(`Tired ${Math.round(s.fatigue * 100)}%`);
    const mobile = Y.isMobile(s);
    const inRet = g.hero?.retinue?.includes(s.id);
    const orders = mobile ? `<div class="chips"><button class="chip" data-move>Move</button>${g.hero ? `<button class="chip ${inRet ? 'on' : ''}" data-ret>${inRet ? 'In retinue' : `Follow ${esc(g.hero.def.name.split(',')[0])}`}</button>` : ''}</div>` : '';
    return `<h3>${painting(s.unit)}${esc(name)} <small>${Math.ceil(s.hp || 0)}/${Math.round(st.hp || 0)} hp</small></h3>
      ${status.length ? `<p class="status">${status.join('<br>')}</p>` : ''}
      ${orders}
      <p>${esc(u.blurb)}</p>
      ${a ? `<div class="stats"><div><b>${st.men || 1}</b>${a.kind === 'bow' ? 'arrows a loose' : 'men'}</div><div><b>${(a.reload).toFixed(1)}s</b>reload</div><div><b>${range}</b>range</div></div>` : ''}
      ${arrows ? `<div class="chips">${arrows}</div>` : ''}
      ${ups}
      <div class="foot">${u.card ? `<button class="btn blue small" data-card="${u.card}">History</button>` : ''}<button class="btn red small" data-sell>Sell ${Math.floor(s.spent * (g.phase === 'build' ? 0.8 : 0.5))}</button></div>`;
  };
  const el = sheet(draw(), wire);
  R.ui.select = s;
  function wire(root) {
    root.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (Y.upgradeStruct(g, s, b.dataset.up)) rerender(); }));
    root.querySelector('[data-drill]')?.addEventListener('click', () => { if (Y.buyDrill(g, s)) rerender(); });
    root.querySelectorAll('[data-form]').forEach((b) => (b.onclick = () => { if (Y.buyDrill(g, s, b.dataset.form)) rerender(); }));
    root.querySelectorAll('[data-arrow]').forEach((b) => (b.onclick = () => { if (Y.setArrow(g, s, b.dataset.arrow)) rerender(); else toast('Unlock it at the Council of War'); }));
    root.querySelector('[data-sell]')?.addEventListener('click', () => { const r2 = Y.sellStruct(g, s); toast(`Sold for ${r2}`); closeSheet(); });
    root.querySelector('[data-card]')?.addEventListener('click', (e) => showCard(e.target.dataset.card));
    root.querySelector('[data-move]')?.addEventListener('click', () => { closeSheet(); R.ui.moving = s; R.ui.select = s; toast('Tap where they should stand'); });
    root.querySelector('[data-ret]')?.addEventListener('click', () => { Y.toggleRetinue(g, s); rerender(); });
  }
  function rerender() { const sh = el.querySelector('.sheet'); sh.innerHTML = draw(); wire(el); R.ui.select = s; }
}

function showCouncil() {
  const g = G;
  const draw = () => `<h3>${painting('council')}Council of War <small>${Math.floor(g.silver)} silver</small></h3><p>Orders for the whole army. They last the battle.</p>` +
    (g.prisoners?.length ? `<p class="status"><b>${g.prisoners.length} prisoners held</b>, worth ${g.prisoners.reduce((a, p) => a + p.ransom, 0)} silver in ransom. Their families pay a quarter after each attack${g.ransomPaid ? `; ${g.ransomPaid} paid so far` : ''}.</p>` : '') +
    g.mode.doctrine.map((id) => {
      const d = DATA.DOCTRINE[id], has = g.doctrine.has(id);
      return `<div class="row"><div class="grow"><b>${esc(d.name)}</b><span>${esc(d.blurb)}</span></div>
        <button class="cost ${has ? 'owned' : ''}" data-d="${id}" ${!has && g.silver < d.cost ? 'disabled' : ''}>${has ? 'Ordered' : d.cost}</button></div>`;
    }).join('');
  const el = sheet(draw(), wire);
  function wire(root) { root.querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { if (Y.buyDoctrine(g, b.dataset.d)) { el.querySelector('.sheet').innerHTML = draw(); wire(el); } })); }
}

function showMuster() {
  const g = G, m = g.mode, w = g.nextWave;
  const draw = () => `<h3>${painting('muster')}Muster <small>${Math.floor(g.silver)} livres left</small></h3>
    <p>Get <b>${w?.need ?? '?'}</b> men through the English line. Raiders go round the woods to the baggage. You have ${g.morale} attempt${g.morale === 1 ? '' : 's'} left.</p>` +
    m.sendable.map((id) => {
      const e = DATA.ENEMIES[id], n = g.muster[id] || 0;
      return `<div class="row"><div class="grow"><b>${esc(e.name)} × ${n}</b><span>${Y.musterCost(g, id)} each · ${e.hp} hp · speed ${e.speed}${e.move === 'horse' ? ' · horse' : ''}</span></div>
        <button class="cost" data-sub="${id}" ${n ? '' : 'disabled'}>−</button><button class="cost" data-add="${id}" ${g.silver < Y.musterCost(g, id) ? 'disabled' : ''}>+</button></div>`;
    }).join('') + `<div class="foot"><button class="btn red small" data-go>Sound the advance</button></div>`;
  const el = sheet(draw(), wire);
  function wire(root) {
    root.querySelectorAll('[data-add]').forEach((b) => (b.onclick = () => { Y.addToMuster(g, b.dataset.add, 1); re(); }));
    root.querySelectorAll('[data-sub]').forEach((b) => (b.onclick = () => { Y.addToMuster(g, b.dataset.sub, -1); re(); }));
    root.querySelector('[data-go]').onclick = () => { if (Y.startWave(g)) closeSheet(); else toast('Muster some men first'); };
  }
  function re() { el.querySelector('.sheet').innerHTML = draw(); wire(el); }
}

function showSandbox() {
  const g = G;
  const html = `<h3>Sandbox</h3><p>Spawn at the far end. Everything here is free.</p>
    <div class="chips">${Object.entries(DATA.ENEMIES).map(([id, e]) => `<button class="chip" data-spawn="${id}">${esc(e.name)}</button>`).join('')}</div>
    <h3>Weather</h3><div class="chips">${Object.entries(DATA.WEATHER).map(([id, w]) => `<button class="chip ${g.weather === id ? 'on' : ''}" data-w="${id}">${esc(w.name)}</button>`).join('')}</div>
    <h3>Field</h3><div class="chips">${Object.entries(DATA.MAPS).map(([id, mp]) => `<button class="chip ${g.mapId === id ? 'on' : ''}" data-map="${id}">${esc(mp.name)}</button>`).join('')}</div>`;
  sheet(html, (root) => {
    root.querySelectorAll('[data-spawn]').forEach((b) => (b.onclick = () => {
      if (g.phase === 'build') { g.phase = 'wave'; g.currentWave = { groups: [], bonus: 0 }; g.spawnQueue = []; g.timedEvents = []; buildBattleUI(); }
      for (let i = 0; i < 5; i++) Y.spawnEnemy(g, b.dataset.spawn, DATA.ENEMIES[b.dataset.spawn].behaviour === 'hunt' && g.spawns.rear ? 'rear' : 'main');
    }));
    root.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => { Y.setWeather(g, b.dataset.w); showSandbox(); }));
    root.querySelectorAll('[data-map]').forEach(async (b) => (b.onclick = async () => {
      const mp = b.dataset.map; if (DATA.MAPS[mp].art) await loadArt(A, DATA.MAPS[mp].art);
      DATA.MODES.sandbox.map = mp; closeSheet(); startMode('sandbox');
    }));
  });
}

function showPack() {
  const g = G; const plan = Y.packPlan(g);
  const chosen = new Set(plan.items.map((s) => s.id));
  const next = g.mode.stages[g.stageIndex + 1];
  const draw = () => {
    let stakes = 0, carts = 0;
    for (const s of plan.items) if (chosen.has(s.id)) { if (s.unit === 'stakes') stakes++; if (s.unit === 'cart') carts++; }
    const groups = {};
    for (const s of plan.items) (groups[s.unit] ||= []).push(s);
    const row = (uid, list) => {
      const u = DATA.UNITS[uid], n = list.filter((s) => chosen.has(s.id)).length;
      const note = uid === 'stakes' ? `Archers carry them: room for ${plan.capacity.stakes}` : uid === 'cart' ? `Wagons: room for ${plan.capacity.wagons}` : uid === 'ditch' ? 'Ditches stay behind' : 'They march with you';
      const canToggle = uid === 'stakes' || uid === 'cart';
      return `<div class="row"><div class="grow"><b>${esc(u.name)} × ${uid === 'ditch' ? list.length : n}</b><span>${note}</span></div>
        ${canToggle ? `<button class="cost" data-less="${uid}" ${n ? '' : 'disabled'}>−</button><button class="cost" data-more="${uid}" ${n < list.length ? '' : 'disabled'}>+</button>` : ''}</div>`;
    };
    const warn = stakes > plan.capacity.stakes || carts > plan.capacity.wagons ? '<p>Too much to carry: the extra is left behind.</p>' : '';
    return `<h3>Strike camp <small>${g.rations} days' food</small></h3>
      <p>Pack up for the march to <b>${esc(next.name)}</b>. Whatever you pack can be placed again for free. The march takes ${g.mode.stages[g.stageIndex].days || 3} days of food.</p>
      ${Object.entries(groups).map(([u, l]) => row(u, l)).join('')}${warn}
      <div class="foot"><button class="btn red small" data-march>March on</button></div>`;
  };
  const el = sheet(draw(), wire);
  el.onclick = null; // must choose
  function wire(root) {
    root.querySelectorAll('[data-less]').forEach((b) => (b.onclick = () => { const s = plan.items.find((x) => x.unit === b.dataset.less && chosen.has(x.id)); if (s) chosen.delete(s.id); re(); }));
    root.querySelectorAll('[data-more]').forEach((b) => (b.onclick = () => { const s = plan.items.find((x) => x.unit === b.dataset.more && !chosen.has(x.id)); if (s) chosen.add(s.id); re(); }));
    root.querySelector('[data-march]').onclick = () => { closeSheet(); Y.packAndMarch(g, chosen); buildBattleUI(); const c = g.nextWave?.card; if (c) showCard(c); };
  }
  function re() { el.querySelector('.sheet').innerHTML = draw(); wire(el); }
}

function showMenu() {
  const g = G; g.paused = true;
  const showCards = save.get('cards', true);
  const el = sheet(`<h3>Paused <small>${esc(g.mode.name)}</small></h3>
    <div class="row choice" data-a="resume"><div class="grow"><b>Resume</b></div></div>
    <div class="row choice" data-a="relief" ${R.relief ? '' : 'disabled'}><div class="grow"><b>Battlefield · ${R.use3D ? '3D' : R.relief ? 'Painted' : 'Painted (3D unavailable)'}</b><span>Switch between the 3D field and the painted fallback</span></div></div>
    <div class="row choice" data-a="cards"><div class="grow"><b>History cards: ${showCards ? 'on' : 'off'}</b><span>Show a card before each wave</span></div></div>
    <div class="row choice" data-a="tutor"><div class="grow"><b>Tutor: ${g.tutor !== false ? 'on' : 'off'}</b><span>Your second-in-command tells you what to decide</span></div></div>
    <div class="row choice" data-a="restart"><div class="grow"><b>Restart</b></div></div>
    <div class="row choice" data-a="map"><div class="grow"><b>Leave the field</b></div></div>`, (root) => {
    root.querySelector('[data-a=resume]').onclick = () => { g.paused = false; closeSheet(); };
    root.querySelector('[data-a=relief]').onclick = () => {
      if (!R.relief) return;
      R.use3D = !R.use3D; save.set('relief', R.use3D);
      R.cam = null; view.pan = { x: 0, y: 0 }; view.cam = 'field';
      g.paused = false; closeSheet(); buildBattleUI();
    };
    root.querySelector('[data-a=cards]').onclick = () => { save.set('cards', !showCards); g.paused = false; closeSheet(); showMenu(); };
    root.querySelector('[data-a=tutor]').onclick = () => { g.tutor = g.tutor === false; save.set('tutor', g.tutor); g.paused = false; closeSheet(); showMenu(); };
    root.querySelector('[data-a=restart]').onclick = () => startMode(g.modeId);
    root.querySelector('[data-a=map]').onclick = () => (g.mode.main ? showMap(g.modeId) : showTitle());
  });
  el.onclick = (e) => { if (e.target === el) { g.paused = false; closeSheet(); } };
}

// ================================================================ history card
function showCard(id, after) {
  const c = DATA.HISTORY[id]; if (!c) return after?.();
  $ui.querySelector('.card-back')?.remove();
  view.layer = 'card';
  const first = c.title.charAt(0), rest = c.title.slice(1);
  const el = h(`<div class="card-back"><div class="card">
    <div class="date">${esc(c.date)}</div>
    <h2><span class="cap">${esc(first)}</span><span>${esc(rest)}</span></h2>
    ${c.image ? `<img src="assets/art/${esc(c.image)}" alt="">` : ''}
    <p>${esc(c.body)}</p>
    <div class="src">${esc(c.source)}</div>${fillet}
    <button class="btn red">Continue</button>
  </div></div>`);
  el.querySelector('.btn').onclick = () => { el.remove(); view.layer = null; after?.(); };
  $ui.append(el);
}

// ================================================================ end
function showOver({ result, card }) {
  const g = G;
  const won = result === 'victory';
  if (won) { const d = save.get('won', {}); d[g.modeId] = true; save.set('won', d); }
  if (g.companyCarry) save.set('company', { unit: g.companyCarry.unit, name: g.companyCarry.name, drill: g.companyCarry.drill, form: g.companyCarry.form, record: g.companyCarry.record, xp: g.companyCarry.xp, rank: g.companyCarry.rank });
  if (g.mode.endless) { const best = save.get('bestEndless', 0); if (g.waveIndex + 1 > best) save.set('bestEndless', g.waveIndex + 1); }
  closeSheet();
  const el = h(`<div class="over">${gilt}${painting(won ? 'crown' : 'spawn')}${fillet}
    <h2>${won ? 'Victory' : g.mode.endless ? 'The line breaks' : 'Defeat'}</h2>
    <p>${won ? esc(g.mode.name) + ' is won.' : g.mode.endless ? `You held for ${g.waveIndex} waves. Best: ${save.get('bestEndless', 0)}.` : 'The line could not hold.'}</p>
    ${g.companyCarry?.name ? `<p class="status"><b>${esc(g.companyCarry.name)}</b> marches on. ${esc((g.companyCarry.record || []).slice(-1).map((r) => `${r.battle}: ${r.result}, ${r.kills} kills`).join(''))}</p>` : ''}
    <div class="stats"><div><b>${g.stats.arrows.toLocaleString()}</b>arrows loosed</div><div><b>${g.stats.kills}</b>enemies felled</div><div><b>${g.stats.volleys}</b>volleys</div></div>
    ${card ? '<button class="btn blue small" data-card>What really happened</button>' : ''}
    <button class="btn red small" data-again>${won ? 'Play again' : 'Try again'}</button>
    <button class="link" data-map>Back to the map</button>
  </div>`);
  el.querySelector('[data-card]')?.addEventListener('click', () => showCard(card));
  el.querySelector('[data-again]').onclick = () => startMode(g.modeId);
  el.querySelector('[data-map]').onclick = () => (g.mode.main ? showMap(g.modeId) : showTitle());
  $ui.append(el);
}

function render() { if (G && view.screen === 'battle') buildBattleUI(); }
