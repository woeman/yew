// Yew: boot, screens and input. The engine (src/engine) and content (data/) know nothing about this file.
import DATA from '../data/index.js';
import * as Y from './engine/game.js';
import { tileDef, idx } from './engine/map.js';
import { Renderer, loadAssets, loadArt } from './render/canvas.js';
import { cameraViews, cameraTarget } from './engine/camera.js';
import { resolveDecision, RANK_NAMES, quiverCap } from './engine/systems.js';
import { icon } from './ui/icons.js';

const $ui = document.getElementById('ui');
const canvas = document.getElementById('view');
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('yew:' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('yew:' + k, JSON.stringify(v)); } catch {} } };

let A = null, R = null, G = null, last = 0, toastTimer = 0;
const view = { screen: 'title', layer: null, sheet: null, cam: 'field', pan: { x: 0, y: 0 } };

// Expose everything for tinkering from the browser console (and for ChatGPT to poke at).
window.Yew = { DATA, ...Y.API, get game() { return G; }, start: (m) => startMode(m) };

boot();
async function boot() {
  $ui.innerHTML = '<div class="loading">Yew</div>';
  A = await loadAssets();
  R = new Renderer(canvas, A);
  addEventListener('resize', () => { R.resize(G); render(); });
  R.resize(null);
  bindInput();
  const q = new URLSearchParams(location.search);
  if (q.get('mode') && DATA.MODES[q.get('mode')]) startMode(q.get('mode'));
  else showTitle();
  requestAnimationFrame(frame);
}

function frame(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
  if (G && view.screen === 'battle') {
    if (!view.layer) Y.update(G, dt);
    R.setCamera(G, cameraTarget(G, view.cam, R.ui.select, view.pan), dt);
    R.draw(G, dt);
    hudTick();
  }
  requestAnimationFrame(frame);
}

function clearUI() { $ui.innerHTML = ''; view.layer = null; view.sheet = null; }

// ================================================================ title
function showTitle() {
  G = null; view.screen = 'title'; clearUI();
  const el = h(`<div class="screen" id="title" style="background-image:url(assets/art/title.jpg)">
    <div class="shade"></div>
    <div class="top"><h1>YEW</h1><div class="rule">❧</div><div class="sub">The longbow · 1346–1415</div></div>
    <div class="actions">
      <button class="btn red" data-go="map">Play</button>
      <button class="btn blue" data-go="march">Campaign</button>
      <button class="link" data-go="more">More ways to play</button>
    </div></div>`);
  el.querySelector('[data-go=map]').onclick = showMap;
  el.querySelector('[data-go=march]').onclick = () => startMode('march');
  el.querySelector('[data-go=more]').onclick = showMore;
  $ui.append(el);
  const ctx = canvas.getContext('2d'); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
}

// ================================================================ campaign map (battle select)
function showMap(selected) {
  view.screen = 'map'; clearUI();
  const done = save.get('won', {});
  const main = Object.entries(DATA.MODES).filter(([, m]) => m.main && m.pin);
  let sel = typeof selected === 'string' ? selected : save.get('lastMode', 'agincourt');
  if (!DATA.MODES[sel]?.main) sel = 'agincourt';
  const el = h(`<div class="screen" id="map">
    <div class="header"><button class="back" aria-label="Back">${icon('back')}</button><h2>Campaign</h2><div class="sub">Northern France · 1346–1415</div></div>
    <div class="mapwrap"><img src="assets/art/campaign-map.jpg" alt=""><div class="pins"></div></div>
    <div class="mapfoot"><h3></h3><div class="blurb"></div><div class="date"></div><button class="btn red begin">Begin battle</button></div>
  </div>`);
  el.querySelector('.back').onclick = showTitle;
  const pins = el.querySelector('.pins'), img = el.querySelector('img');
  const emblem = { agincourt: '✕', crecy: '⛰', harfleur: '♜', march: '➶' };
  for (const [id, m] of main) {
    const p = h(`<button class="pin ${done[id] ? 'done' : ''}" data-id="${id}"><span class="seal">${emblem[id] || '✦'}</span><span class="label ${m.pin.baked ? 'hidden' : ''}">${esc(m.name.replace('The March to Calais', 'The March'))}</span></button>`);
    p.onclick = () => { sel = id; paint(); };
    pins.append(p);
  }
  const layout = () => { // pins sit over the image, which is cropped to cover
    const r = el.querySelector('.mapwrap').getBoundingClientRect();
    const ar = 864 / 1290; let w = r.height * ar, hh = r.height; if (w < r.width) { w = r.width; hh = w / ar; }
    pins.style.width = w + 'px'; pins.style.height = hh + 'px';
    for (const p of pins.children) { const m = DATA.MODES[p.dataset.id]; p.style.left = m.pin.x * 100 + '%'; p.style.top = m.pin.y * 100 + '%'; }
  };
  const paint = () => {
    const m = DATA.MODES[sel];
    for (const p of pins.children) p.classList.toggle('sel', p.dataset.id === sel);
    el.querySelector('h3').innerHTML = `${esc(m.name)}<small>${esc(m.subtitle)}</small>`;
    el.querySelector('.blurb').textContent = m.blurb;
    el.querySelector('.date').textContent = m.year;
    el.querySelector('.begin').textContent = m.campaign ? 'Begin the march' : 'Begin battle';
  };
  el.querySelector('.begin').onclick = () => startMode(sel);
  img.onload = layout;
  $ui.append(el);
  requestAnimationFrame(layout); addEventListener('resize', layout);
  paint();
}

function showMore() {
  const list = Object.entries(DATA.MODES).filter(([, m]) => !m.main);
  sheet(`<h3>More ways to play</h3>
    ${list.map(([id, m]) => `<div class="row choice" data-id="${id}"><div class="grow"><b>${esc(m.name)}</b><span>${esc(m.subtitle)} · ${esc(m.blurb)}</span></div></div>`).join('')}`,
  (el) => el.querySelectorAll('[data-id]').forEach((r) => (r.onclick = () => startMode(r.dataset.id))));
}

// ================================================================ battle
async function startMode(id) {
  save.set('lastMode', id);
  clearUI();
  $ui.append(h('<div class="loading">Marching…</div>'));
  const m = DATA.MODES[id];
  const maps = new Set([m.map, ...(m.stages || []).map((s) => s.map)].filter(Boolean));
  await Promise.all([...maps].map((mp) => DATA.MAPS[mp].art && loadArt(A, DATA.MAPS[mp].art)));
  G = Y.createGame(DATA, id);
  G.tutor = save.get('tutor', true);
  view.screen = 'battle'; view.cam = 'field'; view.pan = { x: 0, y: 0 };
  R.ui = { select: null, placing: null, aim: false, ghost: null, ping: null, heroSel: false, moving: null, focus: null };
  R.resize(G);
  hookEvents(G);
  buildBattleUI();
  const firstCard = G.nextWave?.card;
  if (firstCard) showCard(firstCard);
}

function hookEvents(g) {
  Y.on(g, 'toast', (t) => toast(t));
  Y.on(g, 'card', ({ id }) => { if (g.waveIndex >= 0 && save.get('cards', true)) setTimeout(() => G === g && g.phase === 'build' && showCard(id), 600); });
  Y.on(g, 'phase', () => buildBattleUI());
  Y.on(g, 'wave-start', () => buildBattleUI());
  Y.on(g, 'stage', ({ stage }) => { R.resize(g); toast(stage.name || ''); });
  Y.on(g, 'over', (o) => setTimeout(() => showOver(o), 700));
  Y.on(g, 'destroyed', (s) => { if (R.ui.select === s) closeSheet(); });
  Y.on(g, 'advice', (a) => showAdvice(a));
  Y.on(g, 'decision', (d) => showDecision(d));
  Y.on(g, 'promoted', (s) => toast(`The ${s.name} are now ${RANK_NAMES[s.rank]}`));
  Y.on(g, 'captured', (e) => toast(`A ${e.def.name.toLowerCase()} yields! Prisoner taken for ransom.`));
  Y.on(g, 'ransom', ({ amount }) => toast(`Ransom paid: ${amount} silver`));
}

// ================================================================ the tutor
function showAdvice(a) {
  if (!G || view.screen !== 'battle') return;
  $ui.querySelector('.advice')?.remove();
  const el = h(`<div class="advice"><div class="who"><b>${esc(a.who.name)}</b><span>${esc(a.who.role)}</span></div><p>${esc(a.text)}</p></div>`);
  el.style.top = ((hudEls?.hud.offsetHeight || 50) + 6) + 'px';
  el.onclick = () => { if (a.focus) { R.ui.focus = { ...a.focus, t: 3 }; if (view.cam !== 'field') view.pan = { x: 0, y: 0 }; } el.remove(); };
  $ui.append(el);
  if (a.focus) R.ui.focus = { ...a.focus, t: 4 };
  clearTimeout(showAdvice.timer); showAdvice.timer = setTimeout(() => el.remove(), 9000);
}

// ================================================================ decisions (the prisoners)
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
  const total = Y.totalWaves(g);
  const reverse = g.side === 'french-attack';
  const hud = h(`<div class="hud">
    <button class="ico" data-a="menu" aria-label="Menu">${icon('pause')}</button>
    <div class="wave"></div>
    <div class="res" title="${esc(m.resource || 'Arrows')}">${icon('arrows')}<div class="arrowbar"><i></i></div><span class="arrows"></span></div>
    <div class="grow"></div>
    <div class="res">${icon('silver')}<span class="silver"></span></div>
    <div class="res">${icon('lives')}<span class="lives"></span></div>
    <div class="weather"><span class="wi"></span><div class="mud"><i></i></div></div>
  </div>`);
  hud.querySelector('[data-a=menu]').onclick = showMenu;
  $ui.append(hud);
  if (reverse) hud.querySelectorAll('.res')[0].classList.add('hidden');

  // build bar
  const bar = h('<div class="bar"></div>');
  if (reverse) {
    const b = h(`<button class="tool"><span>${icon('flag')}</span>Muster</button>`); b.onclick = showMuster; bar.append(b);
  } else {
    for (const uid of m.units) {
      const u = DATA.UNITS[uid];
      const name = m.unitNames?.[uid] || u.short || u.name;
      const b = h(`<button class="tool" data-u="${uid}">${icon(u.icon)}<span>${esc(name)}</span><span class="price">${Y.unitCost(g, uid)}</span><span class="badge hidden"></span></button>`);
      b.onclick = () => { R.ui.placing = R.ui.placing === uid ? null : uid; R.ui.aim = false; R.ui.select = null; R.ui.heroSel = false; R.ui.ghost = null; refreshTools(); };
      bar.append(b);
    }
  }
  if (m.doctrine?.length) { const c = h(`<button class="tool">${icon('council')}<span>Council</span><span class="price">orders</span></button>`); c.onclick = showCouncil; bar.append(c); }
  if (m.sandbox) { const c = h(`<button class="tool">${icon('sword')}<span>Spawn</span><span class="price">sandbox</span></button>`); c.onclick = showSandbox; bar.append(c); }
  $ui.append(bar);

  // right: volley + hold fire; left: hero + speed; centre: begin wave
  const right = h('<div class="float right"></div>');
  if (!reverse && m.units.includes('archers') || m.units.includes('crossbows')) {
    const hold = h(`<button class="pill ${g.holdFire ? 'on' : ''}">${icon('hold')}Hold fire</button>`);
    hold.querySelector('svg').style.width = '18px';
    hold.onclick = () => { g.holdFire = !g.holdFire; hold.classList.toggle('on', g.holdFire); toast(g.holdFire ? 'Hold! Save your arrows. The volley readies faster.' : 'Loose at will!'); };
    const loose = h(`<button class="loose" aria-label="Loose volley"><svg class="cd" viewBox="0 0 86 86"><circle cx="43" cy="43" r="40" stroke="#c9a24a" stroke-width="4" fill="none" stroke-dasharray="251" stroke-dashoffset="0"/></svg><span>Loose!</span></button>`);
    loose.onclick = () => { if (!Y.volleyReady(g)) return toast('The volley is not ready'); if (g.phase !== 'wave') return toast('Wait for the enemy'); R.ui.aim = !R.ui.aim; R.ui.placing = null; refreshTools(); toast(R.ui.aim ? 'Tap the field to loose a volley there' : ''); };
    right.append(hold, loose);
  }
  $ui.append(right);
  const left = h('<div class="float left"></div>');
  if (g.hero) {
    const hb = h(`<button class="pill">${icon('crown')}${esc(g.hero.def.name.split(',')[0])}</button>`); hb.querySelector('svg').style.width = '18px';
    hb.onclick = () => { R.ui.heroSel = !R.ui.heroSel; R.ui.placing = null; R.ui.aim = false; refreshTools(); if (R.ui.heroSel) toast(`Tap the field to send ${g.hero.def.name.split(',')[0]} there`); };
    left.append(hb);
  }
  const views = cameraViews(g);
  const camName = () => views.find((v) => v.id === view.cam)?.name || 'Field';
  const cam = h(`<button class="pill cam">${icon('eye')}<span>${esc(camName())}</span></button>`); cam.querySelector('svg').style.width = '18px';
  cam.onclick = () => {
    const i = views.findIndex((v) => v.id === view.cam);
    view.cam = views[(i + 1) % views.length].id; view.pan = { x: 0, y: 0 };
    cam.querySelector('span').textContent = camName();
    toast(views.find((v) => v.id === view.cam)?.blurb || '');
  };
  left.append(cam);
  const sp = h(`<button class="pill">${icon('fast')}<span>${g.speed}×</span></button>`); sp.querySelector('svg').style.width = '18px';
  sp.onclick = () => { g.speed = g.speed >= 3 ? 1 : g.speed + 1; sp.querySelector('span').textContent = g.speed + '×'; };
  left.append(sp);
  $ui.append(left);
  if (g.phase === 'build') {
    const c = h('<div class="float center"></div>');
    const n = g.waveIndex + 2;
    const label = reverse ? 'Sound the advance' : `Begin wave ${n}${Number.isFinite(total) ? ' of ' + total : ''}`;
    const go = h(`<button class="btn red small go">${label}</button>`);
    go.onclick = () => { if (!Y.startWave(g)) toast(reverse ? 'Muster some men first' : 'No more waves'); else { R.ui.placing = null; } };
    c.append(go);
    $ui.append(c);
  } else if (g.phase === 'pack') { showPack(); }
  for (const k of keep) $ui.append(k);
  hudEls = { hud, bar, wave: hud.querySelector('.wave'), arrows: hud.querySelector('.arrows'), arrowbar: hud.querySelector('.arrowbar i'),
    silver: hud.querySelector('.silver'), lives: hud.querySelector('.lives'), wi: hud.querySelector('.wi'), mud: hud.querySelector('.mud i'),
    loose: right.querySelector('.loose'), cd: right.querySelector('.loose circle') };
  // the canvas leaves room for the bars
  R.pad.top = hud.offsetHeight + 4; R.pad.bottom = bar.offsetHeight + 4; R.fit(g);
  refreshTools();
}

function refreshTools() {
  if (!hudEls || !G) return;
  for (const b of hudEls.bar.querySelectorAll('[data-u]')) {
    const uid = b.dataset.u;
    b.classList.toggle('on', R.ui.placing === uid);
    const res = G.reserve.filter((r) => r.unit === uid).length;
    const badge = b.querySelector('.badge'); badge.classList.toggle('hidden', !res); badge.textContent = res + ' free';
    b.classList.toggle('poor', !res && G.silver < Y.unitCost(G, uid));
  }
  hudEls.loose?.classList.toggle('aim', !!R.ui.aim);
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
    hudEls.wave.textContent = `${stage}Wave ${Math.min(w, total)}${Number.isFinite(total) ? '/' + total : ''}`;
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
function bindInput() {
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), px: view.pan.x, py: view.pan.y }; });
  canvas.addEventListener('pointermove', (e) => {
    if (!down || !G || view.cam === 'field') return;
    view.pan = { x: down.px - (e.clientX - down.x) / R.s, y: down.py - (e.clientY - down.y) / R.s };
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

function tapField(x, y) {
  const g = G;
  if (x < 0 || y < 0 || x >= g.W || y >= g.H) return;
  if (g.pendingDecision) return showDecision(g.pendingDecision);
  const tx = Math.floor(x), ty = Math.floor(y);
  if (R.ui.aim) {
    const n = Y.callVolley(g, x, y);
    R.ui.aim = false; refreshTools();
    if (n) { R.ui.ping = { x, y, t: 0.6 }; toast(`Loose! ${n} arrows in the air`); }
    else toast('No archers in range of that spot');
    return;
  }
  if (R.ui.moving) {
    const s = R.ui.moving; R.ui.moving = null;
    if (Y.orderMove(g, s, x, y)) { R.ui.ping = { x, y, t: 0.5, color: '240,230,200' }; toast(`${s.name ? 'The ' + s.name : s.def.name} marching`); }
    else toast('They cannot stand there');
    return;
  }
  if (R.ui.heroSel && g.hero) { Y.moveHero(g, x, y); R.ui.ping = { x, y, t: 0.5, color: '230,190,90' }; R.ui.heroSel = false; return; }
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

function openUnit(s) {
  const g = G; R.ui.select = s;
  const draw = () => {
    if (s.dead) return closeSheet();
    const u = s.def, st = s.s, a = st.attack;
    const name = g.mode.unitNames?.[s.unit] || u.name;
    const ups = (u.upgrades || []).map((id) => {
      const up = DATA.UPGRADES[id], lv = s.upgrades[id] || 0, maxed = lv >= up.max, c = up.cost[lv];
      return `<div class="row"><div class="grow"><b>${esc(up.name)} ${up.max > 1 ? `<small>${lv}/${up.max}</small>` : ''}</b><span>${esc(up.blurb)}</span></div>
        <button class="cost ${maxed ? 'owned' : ''}" data-up="${id}" ${!maxed && g.silver < c ? 'disabled' : ''}>${maxed ? 'Done' : c}</button></div>`;
    }).join('');
    const arrows = (u.arrowTypes || []).map((id) => {
      const ar = DATA.ARROWS[id], ok = Y.arrowAvailable(g, id);
      return `<button class="chip ${s.arrow === id ? 'on' : ''}" data-arrow="${id}" ${ok ? '' : 'disabled'} title="${esc(ar.blurb)}">${esc(ar.name)}${ok ? '' : ' 🔒'}</button>`;
    }).join('');
    const range = a ? (a.kind === 'bow' ? Y.structRange(g, s) : a.range).toFixed(1) : '–';
    const status = [];
    if (s.name) status.push(`<b>${esc(s.name)}</b> · ${RANK_NAMES[s.rank || 0]}${s.xp ? ` (${s.xp} kills)` : ''}`);
    if (s.morale != null) status.push(`Nerve ${Math.round(s.morale * 100)}%${s.state && s.state !== 'steady' ? ` · <b>${s.state}</b>` : ''}`);
    if (s.quiver != null) status.push(`Quivers ${Math.floor(s.quiver)}/${quiverCap(g, s)}${s.runner ? ' · page on the way' : ''}`);
    if (s.fatigue) status.push(`Tired ${Math.round(s.fatigue * 100)}%`);
    const mobile = Y.isMobile(s);
    const inRet = g.hero?.retinue?.includes(s.id);
    const orders = mobile ? `<div class="chips"><button class="chip" data-move>Move</button>${g.hero ? `<button class="chip ${inRet ? 'on' : ''}" data-ret>${inRet ? 'In retinue' : `Follow ${esc(g.hero.def.name.split(',')[0])}`}</button>` : ''}</div>` : '';
    return `<h3>${esc(name)} <small>${Math.ceil(s.hp || 0)}/${Math.round(st.hp || 0)} hp</small></h3>
      ${status.length ? `<p class="status">${status.join('<br>')}</p>` : ''}
      ${orders}
      <p>${esc(u.blurb)}</p>
      ${a ? `<div class="stats"><div><b>${st.men || 1}</b>${a.kind === 'bow' ? 'arrows a loose' : 'men'}</div><div><b>${(a.reload).toFixed(1)}s</b>reload</div><div><b>${range}</b>range</div></div>` : ''}
      ${arrows ? `<div class="chips">${arrows}</div>` : ''}
      ${ups}
      <div class="foot">${u.card ? `<button class="btn blue small" data-card="${u.card}">History</button>` : ''}<button class="btn red small" data-sell>Sell ${Math.floor(s.spent * (g.phase === 'build' ? 0.8 : 0.5))}</button></div>`;
  };
  const el = sheet(draw(), wire);
  function wire(root) {
    root.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => { if (Y.upgradeStruct(g, s, b.dataset.up)) rerender(); }));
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
  const draw = () => `<h3>Council of War <small>${Math.floor(g.silver)} silver</small></h3><p>Orders for the whole army. They last the battle.</p>` +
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
  const draw = () => `<h3>Muster <small>${Math.floor(g.silver)} livres left</small></h3>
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
    <div class="row choice" data-a="cards"><div class="grow"><b>History cards: ${showCards ? 'on' : 'off'}</b><span>Show a card before each wave</span></div></div>
    <div class="row choice" data-a="tutor"><div class="grow"><b>Tutor: ${g.tutor !== false ? 'on' : 'off'}</b><span>Your second-in-command tells you what to decide</span></div></div>
    <div class="row choice" data-a="restart"><div class="grow"><b>Restart</b></div></div>
    <div class="row choice" data-a="map"><div class="grow"><b>Leave the field</b></div></div>`, (root) => {
    root.querySelector('[data-a=resume]').onclick = () => { g.paused = false; closeSheet(); };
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
    <h2><span class="cap">${esc(first)}</span>${esc(rest)}</h2>
    ${c.image ? `<img src="assets/art/${esc(c.image)}" alt="">` : ''}
    <p>${esc(c.body)}</p>
    <div class="src">${esc(c.source)}</div>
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
  if (g.mode.endless) { const best = save.get('bestEndless', 0); if (g.waveIndex + 1 > best) save.set('bestEndless', g.waveIndex + 1); }
  const el = h(`<div class="over">
    <h2>${won ? 'Victory' : g.mode.endless ? 'The line breaks' : 'Defeat'}</h2>
    <p>${won ? esc(g.mode.name) + ' is won.' : g.mode.endless ? `You held for ${g.waveIndex} waves. Best: ${save.get('bestEndless', 0)}.` : 'The line could not hold.'}</p>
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
