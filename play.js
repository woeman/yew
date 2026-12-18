// Yew • Agincourt, the tower defence build. Wires the simulation, the 3D field and the HUD.
import { AGINCOURT, ARCHERY, ENGLISH } from './data/agincourt.js';
import * as S from './sim/battle.js';
import { makeBattlefield } from './render/battle3d.js';

const $ = id => document.getElementById(id);
const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const all = sel => [...document.querySelectorAll(sel)];
const params = new URLSearchParams(location.search);
const b = S.createBattle(AGINCOURT, { seed: +params.get('seed') || (Date.now() % 100000), deploy: true });
let field, speed = 1, volleyMode = false, toastT = 0, last = 0, acc = 0, clock = 0;
let tool = null, selected = null;
const undo = [];
const said = new Set();
const NAMES = { archers: 'Archer company', menAtArms: 'Men-at-arms', cart: 'Arrow cart' };

function toast(text, t = 3, key = text) {
  if (key && said.has(key)) return;
  if (key) said.add(key);
  set('toast', text); $('toast').hidden = false; toastT = t;
}

function card(over, title, html, action, go) {
  set('card-over', over); set('card-title', title);
  $('card-text').innerHTML = html;
  set('card-go', action);
  $('card-go').onclick = () => { $('card').hidden = true; go(); };
  $('card').hidden = false;
}

// ---------------------------------------------------------------- deployment
const HINTS = {
  null: 'Choose what to place, or tap a company to move it. Drag with two fingers to look around.',
  archers: 'Tap the ground to place an archer company. Twenty men, two ranks.',
  menAtArms: 'Tap the ground to place men-at-arms. They hold the centre against the press.',
  cart: 'Tap behind the line to place an arrow cart. Its pages carry sheaves to the companies.',
  stakes: 'Drag a line where the stakes should stand. One stake per archer; horses at speed will not pass them.',
};
function startDeploy() {
  b.phase = 'deploy';
  $('deploy').hidden = false; $('cmd').hidden = true; $('time').hidden = true;
  field.overlay.zones = true;
  field.view.z = -8; field.view.dist = 95; field.view.pitch = .95;
  set('wave-name', 'Deploy the army'); set('wave-count', ' · before the battle');
  refreshDeploy();
}
function refreshDeploy() {
  const left = { archers: b.pool.archers, menAtArms: b.pool.menAtArms, cart: b.pool.cart, stakes: S.stakesLeft(b) };
  for (const btn of all('[data-tool]')) {
    btn.querySelector('span').textContent = left[btn.dataset.tool];
    btn.classList.toggle('on', tool === btn.dataset.tool);
  }
  $('undo').disabled = !undo.length;
  $('remove').disabled = !selected || !!selected.household;
  set('deploy-hint', selected && !tool ? `${describe(selected)} selected. Drag it to move, or remove it.` : HINTS[tool]);
  $('ready').disabled = !!S.deployReady(b);
}
function describe(p) {
  if (!p) return '';
  if (p.piece === 'cart') return 'Arrow cart';
  if (p.household) return 'The royal standard and the king\'s household';
  const n = b.companies.filter(c => c.unit === p.unit && !c.household).indexOf(p) + 1;
  return `${NAMES[p.unit]} ${n}`;
}
function clearAll() {
  for (const c of [...b.companies]) S.removePiece(b, c);
  for (const k of [...b.carts]) S.removePiece(b, k);
  S.removeStakes(b, [...b.stakes]);
}
function bindDeploy() {
  for (const btn of all('[data-tool]')) btn.onclick = () => {
    tool = tool === btn.dataset.tool ? null : btn.dataset.tool;
    selected = null; field.overlay.selected = null; field.overlay.ghost = null; refreshDeploy();
  };
  $('undo').onclick = () => {
    const u = undo.pop();
    if (!u) return;
    if (u.type === 'place') S.removePiece(b, u.piece);
    if (u.type === 'stakes') S.removeStakes(b, u.list);
    if (u.type === 'move') S.movePiece(b, u.piece, u.x, u.z, u.face);
    if (u.type === 'remove') S.place(b, u.unit, u.x, u.z, u.face);
    if (u.type === 'layout') clearAll();
    selected = null; field.overlay.selected = null; refreshDeploy();
  };
  $('remove').onclick = () => {
    if (!selected) return;
    const u = { type: 'remove', unit: selected.piece === 'cart' ? 'cart' : selected.unit, x: selected.x, z: selected.z, face: selected.face };
    if (S.removePiece(b, selected)) undo.push(u);
    selected = null; field.overlay.selected = null; refreshDeploy();
  };
  $('historical').onclick = () => {
    S.historicalDeployment(b); undo.length = 0; undo.push({ type: 'layout' });
    tool = null; selected = null; field.overlay.selected = null; field.overlay.ghost = null; refreshDeploy();
    toast('Archers on the wings and between the divisions, stakes in front of every archer company.', 3.5, null);
  };
  $('ready').onclick = () => {
    const why = S.deployReady(b);
    if (why) return toast(why, 2.5, null);
    if (S.stakesLeft(b) > 20 && !said.has('stakes-left')) {
      said.add('stakes-left');
      return toast(`${S.stakesLeft(b)} stakes are still in the carts. Tap Ready again to fight without them.`, 3.5, null);
    }
    tool = null; selected = null;
    $('deploy').hidden = true; $('cmd').hidden = false; $('time').hidden = false;
    field.overlay.zones = false; field.overlay.ghost = field.overlay.line = field.overlay.selected = null;
    b.phase = 'between';
    field.view.z = -22; field.view.dist = 70; field.view.pitch = .78;
    herald();
  };
}
function ghostFor(p) {
  if (!tool || tool === 'stakes' || !p) return null;
  const def = ENGLISH[tool];
  const w = def.men ? Math.ceil(def.men / def.ranks) * def.spacing + 1 : 3, d = def.men ? 3.2 : 4;
  return { x: p.x, z: p.z, w, d, face: Math.max(-.35, Math.min(.35, p.x / 190)), ok: !S.canPlace(b, tool, p.x, p.z) };
}

// ---------------------------------------------------------------- waves
function herald() {
  const w = AGINCOURT.waves[b.wave + 1];
  if (!w) return;
  card(`Agincourt · wave ${b.wave + 2} of ${AGINCOURT.waves.length}`, w.name, `<p>${w.herald}</p>`, 'Sound the horn', () => {
    S.startWave(b);
    set('wave-name', w.name); set('wave-count', ` · wave ${b.wave + 1} of ${AGINCOURT.waves.length}`);
  });
}
function afterWave() {
  const s = S.summary(b);
  card('The wave is spent', AGINCOURT.waves[b.wave].name,
    `<p>${s.men} of ${s.start} Englishmen still stand. ${s.frenchLost} French are down, routed or taken.</p>
     <p>The pages bring sheaves from the carts and pull spent shafts from the mud. ${s.arrowsLeft.toLocaleString()} arrows remain for the rest of the day.</p>`,
    'Next', herald);
}
function finish() {
  const s = S.summary(b), won = b.result === 'victory';
  card(won ? 'Victory' : 'Defeat', won ? 'The French army is broken' : 'The line is broken',
    `<p>${s.frenchLost} of ${s.frenchStart} French killed, routed or captured (${s.captured} held for ransom).
     The English lost ${s.englishLost} of ${s.start}.</p>
     <p>${s.arrowsUsed.toLocaleString()} arrows loosed. ${s.impaled} horses impaled on the stakes.</p>
     <p><i>Historical figures for comparison will appear here once the lore bible confirms them.</i></p>`,
    'Fight again', () => location.reload());
}

// ---------------------------------------------------------------- battle HUD
function target() { return selected && selected.unit === 'archers' && selected.men > 0 ? selected.id : 'all'; }
function refreshOrders() {
  const t = target(), pick = t === 'all' ? b.companies.find(c => c.unit === 'archers' && c.men > 0) : selected;
  for (const o of all('[data-order]')) o.classList.toggle('on', !!pick && pick.order === o.dataset.order && !volleyMode);
  set('head', pick && pick.arrowhead === 'bodkin' ? 'Bodkin' : 'Broadhead');
  const who = $('who');
  if (b.phase === 'deploy' || !selected) { who.hidden = true; return; }
  who.hidden = false;
  const c = selected;
  let text;
  if (c.piece === 'cart') text = `Arrow cart · ${Math.floor(c.arrows)} arrows`;
  else if (c.unit === 'archers') text = `${describe(c)} · ${c.men} men · ${c.arrows} arrows · ${c.state === 'melee' ? 'fighting hand to hand' : c.state === 'broken' ? 'broken' : c.morale < .4 ? 'wavering' : 'steady'}`;
  else text = `${describe(c)} · ${c.men} men${c.engaged ? ' · fighting' : ''}`;
  if (who.textContent !== text) who.textContent = text;
}
function hud() {
  const s = S.summary(b);
  set('arrows', s.arrowsLeft.toLocaleString());
  set('men', `${s.men}/${s.start}`);
  set('french', b.phase === 'battle' ? String(s.french) : '–');
  if (b.phase !== 'deploy') {
    $('charge').disabled = !S.meleeAvailable(b);
    if (!$('charge').disabled) toast('The French are spent in the mud. Order the archers to charge.', 4, 'charge');
    refreshOrders();
  }
}
function events() {
  for (const e of b.events) {
    if (e.type === 'impale') toast('Horses impaled on the stakes.', 2.5, 'impale');
    else if (e.type === 'bolt' && e.id) toast('A wounded horse bolts back through its own ranks.', 3, 'bolt');
    else if (e.type === 'captured') toast('A French lord yields and is taken for ransom.', 3, 'captured');
    else if (e.type === 'companyBroken') toast('A company has broken.', 3, 'broken' + e.id);
    else if (e.type === 'standardFell') toast('The royal standard has fallen.', 4, 'standard');
    else if (e.type === 'pageDown') toast('A page carrying arrows has been cut down.', 3, 'page');
    else if (e.type === 'waveOver') setTimeout(afterWave, 1200);
    else if (e.type === 'over') setTimeout(finish, 1500);
  }
  b.events.length = 0;
}
function bindOrders() {
  for (const btn of all('[data-order]')) btn.onclick = () => {
    S.setOrder(b, target(), btn.dataset.order);
    volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  };
  $('volley').onclick = () => {
    volleyMode = !volleyMode; $('volley').classList.toggle('on', volleyMode);
    if (volleyMode) toast('Tap the ground where every ready company should loose.', 2.5, null);
    else field.showZone(null);
  };
  $('charge').onclick = () => { if (S.meleeCharge(b, target())) toast('The archers drop their bows and go in with mallets and swords.', 3, null); };
  $('head').onclick = () => {
    const t = target(), pick = t === 'all' ? b.companies.find(c => c.unit === 'archers') : selected;
    S.setArrowhead(b, t, pick && pick.arrowhead === 'bodkin' ? 'broadhead' : 'bodkin');
  };
  for (const btn of all('[data-speed]')) btn.onclick = () => {
    speed = +btn.dataset.speed;
    for (const o of all('[data-speed]')) o.classList.toggle('on', o === btn);
  };
}
function zoneAt(p) {
  const range = Math.hypot(p.x, p.z);
  return { a: ARCHERY.zoneDepth(range) / 2, w: ARCHERY.zoneWidth(18, range) / 2, yaw: Math.atan2(p.x, p.z) };
}

// ---------------------------------------------------------------- pointer
// One finger: place, draw stakes, drag a piece, select, or pan when nothing else applies.
// Two fingers: pan, pinch to zoom, twist to turn.
function bindPointer(canvas) {
  const pts = new Map();
  let moved = 0, pinch = null, gesture = null;
  const mid = () => { const v = [...pts.values()]; return { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2 }; };
  function pan(dx, dy) {
    const v = field.view, k = v.dist / (canvas.clientHeight || 600) * 1.6;
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    v.x -= (dx * cy + dy * sy) * k; v.z -= (dy * cy - dx * sy) * k;
  }
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    if (pts.size === 2) {
      gesture = null; field.overlay.line = null;
      const [a, c] = [...pts.values()], m = mid();
      pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), ang: Math.atan2(c.y - a.y, c.x - a.x), dist: field.view.dist, yaw: field.view.yaw, mx: m.x, my: m.y };
      return;
    }
    const p = field.ground(e.clientX, e.clientY);
    gesture = { kind: 'pan', start: p };
    if (b.phase === 'deploy' && p) {
      if (tool === 'stakes') gesture = { kind: 'stakes', start: p };
      else if (tool) { gesture = { kind: 'place', start: p }; field.overlay.ghost = ghostFor(p); }
      else {
        const hit = S.pieceAt(b, p.x, p.z);
        if (hit && !hit.household) {
          gesture = { kind: 'drag', piece: hit, from: { x: hit.x, z: hit.z, face: hit.face } };
          selected = hit; field.overlay.selected = hit; refreshDeploy();
        }
      }
    }
  });
  canvas.addEventListener('pointermove', e => {
    const hover = field.ground(e.clientX, e.clientY);
    if (volleyMode && e.pointerType === 'mouse' && hover) { const z = zoneAt(hover); field.showZone(hover, z.a, z.w, z.yaw); }
    if (b.phase === 'deploy' && tool && tool !== 'stakes' && e.pointerType === 'mouse' && !pts.size) field.overlay.ghost = ghostFor(hover);
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const v = field.view;
    if (pts.size === 2 && pinch) {
      const [a, c] = [...pts.values()], m = mid();
      const d = Math.hypot(a.x - c.x, a.y - c.y), ang = Math.atan2(c.y - a.y, c.x - a.x);
      v.dist = pinch.dist * pinch.d / Math.max(20, d);
      v.yaw = pinch.yaw - (ang - pinch.ang);
      pan(m.x - pinch.mx, m.y - pinch.my); pinch.mx = m.x; pinch.my = m.y;
      return;
    }
    if (!gesture) return;
    if (gesture.kind === 'pan') pan(dx, dy);
    else if (gesture.kind === 'place') field.overlay.ghost = ghostFor(hover);
    else if (gesture.kind === 'stakes' && hover) {
      const s = gesture.start, len = Math.hypot(hover.x - s.x, hover.z - s.z);
      const ok = !S.canPlace(b, 'stakes', s.x, s.z) && !S.canPlace(b, 'stakes', hover.x, hover.z) && S.stakesLeft(b) > 0;
      field.overlay.line = { x1: s.x, z1: s.z, x2: hover.x, z2: hover.z, ok };
      set('deploy-hint', `About ${Math.min(S.stakesLeft(b), Math.round(len / AGINCOURT.deploy.stakeSpacing) * 2 + 2)} stakes along ${Math.round(len)} m. ${S.stakesLeft(b)} left.`);
    } else if (gesture.kind === 'drag' && hover && moved > 8) {
      S.movePiece(b, gesture.piece, hover.x, hover.z);
    }
  });
  const up = e => {
    if (!pts.has(e.pointerId)) return;
    const single = pts.size === 1, p = field.ground(e.clientX, e.clientY), tap = moved < 10;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!single || !gesture) { gesture = null; return; }
    const g = gesture; gesture = null;
    if (b.phase === 'deploy') {
      if (g.kind === 'place' && p) {
        const why = S.canPlace(b, tool, p.x, p.z);
        if (why) toast(why, 2, null);
        else {
          const piece = S.place(b, tool, p.x, p.z);
          if (piece) undo.push({ type: 'place', piece });
          if (!b.pool[tool]) tool = null;
        }
        field.overlay.ghost = e.pointerType === 'mouse' ? ghostFor(p) : null;
      } else if (g.kind === 'stakes' && p) {
        const list = tap ? S.stakeLine(b, p.x - 3, p.z, p.x + 3, p.z) : S.stakeLine(b, g.start.x, g.start.z, p.x, p.z);
        if (list.length) undo.push({ type: 'stakes', list });
        else toast(S.stakesLeft(b) ? S.canPlace(b, 'stakes', p.x, p.z) || 'No room for stakes there.' : 'Every stake is planted. Undo a line to plant elsewhere.', 2.5, null);
        field.overlay.line = null;
      } else if (g.kind === 'drag') {
        if (moved > 8) undo.push({ type: 'move', piece: g.piece, ...g.from });
      } else if (g.kind === 'pan' && tap) {
        selected = null; field.overlay.selected = null;
      }
      refreshDeploy();
      return;
    }
    if (!tap || !p) return;
    if (volleyMode && b.phase === 'battle') {
      const n = S.volleyAt(b, p.x, p.z);
      const z = zoneAt(p); field.showZone(p, z.a, z.w, z.yaw);
      toast(n ? `${n} arrows in the air.` : 'No company is ready, or the point is out of range (220 m).', 2, null);
      setTimeout(() => { if (!volleyMode || e.pointerType !== 'mouse') field.showZone(null); }, 900);
      return;
    }
    // Select a company, or tap empty ground to command them all again.
    const hit = S.pieceAt(b, p.x, p.z);
    selected = hit && !hit.household ? hit : null;
    field.overlay.selected = selected; field.overlay.arcs = !!selected;
    refreshOrders();
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); field.view.dist *= Math.exp(e.deltaY * .0012); }, { passive: false });
  const keys = new Set();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space' && b.phase !== 'deploy') { e.preventDefault(); $('time').querySelector(`[data-speed="${speed ? 0 : 1}"]`).click(); }
    if (e.code === 'KeyV' && b.phase === 'battle') $('volley').click();
    if (e.code === 'Escape') {
      tool = null; selected = null; field.overlay.selected = null; field.overlay.ghost = null;
      if (b.phase === 'deploy') refreshDeploy();
    }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  return dt => {
    const v = field.view, k = v.dist * dt;
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    let fx = 0, fz = 0;
    if (keys.has('KeyW') || keys.has('ArrowUp')) fz -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) fz += 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) fx -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) fx += 1;
    v.x += (fx * cy + fz * sy) * k; v.z += (fz * cy - fx * sy) * k;
    if (keys.has('KeyQ')) v.yaw -= dt;
    if (keys.has('KeyE')) v.yaw += dt;
  };
}

// ---------------------------------------------------------------- loop
let keysTick = () => {};
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
  last = now;
  keysTick(dt);
  const live = $('card').hidden;
  if (live && b.phase === 'battle' && speed > 0) {
    acc += dt * speed;
    const h = 1 / 20;
    let n = 0;
    while (acc >= h && n++ < 8) { S.step(b, h); acc -= h; }
    if (n >= 8) acc = 0;
  }
  const rate = live ? (b.phase === 'battle' ? speed : 1) : 0;
  clock += dt * rate;
  field.render(b, dt * rate, clock);
  events();
  hud();
  toastT -= dt; if (toastT <= 0) $('toast').hidden = true;
  requestAnimationFrame(frame);
}

async function boot() {
  const canvas = $('view');
  field = await makeBattlefield(canvas, b);
  addEventListener('resize', field.size);
  bindOrders();
  bindDeploy();
  keysTick = bindPointer(canvas);
  window.Yew = { b, S, field };
  $('load').hidden = true; $('td').hidden = false;
  card('Agincourt · 25 October 1415', 'The field between the woods',
    `<p>The French hold the far end of the ploughland. Before they come, place your army: seven archer companies, two of men-at-arms, two arrow carts, and one stake for every archer.</p>
     <p>Drag a line to plant stakes. Tap a company to move or remove it, or start from the historical layout.</p>
     <p>Drag with two fingers to look around, pinch to zoom, twist to turn. On a computer, use the mouse wheel and WASD.</p>`,
    'Deploy', startDeploy);
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); set('loading', 'Could not load the battlefield: ' + e.message); });
