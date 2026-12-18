// Yew • Agincourt, the tower defence build. Wires the simulation, the 3D field and the HUD.
import { AGINCOURT, ARCHERY } from './data/agincourt.js';
import * as S from './sim/battle.js';
import { makeBattlefield } from './render/battle3d.js';

const $ = id => document.getElementById(id);
const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const params = new URLSearchParams(location.search);
const b = S.createBattle(AGINCOURT, { seed: +params.get('seed') || (Date.now() % 100000) });
let field, speed = 1, volleyMode = false, head = 'broadhead', toastT = 0, last = 0, acc = 0, clock = 0;
const said = new Set();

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
     <p>The pages bring sheaves from the carts. ${s.arrowsLeft.toLocaleString()} arrows remain for the rest of the day.</p>`,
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

function hud() {
  const s = S.summary(b);
  set('arrows', s.arrowsLeft.toLocaleString());
  set('men', `${s.men}/${s.start}`);
  set('french', b.phase === 'battle' ? String(s.french) : '–');
  $('charge').disabled = !S.meleeAvailable(b);
  if (!$('charge').disabled) toast('The French are spent in the mud. Order the archers to charge.', 4, 'charge');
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

// ---------------------------------------------------------------- input
function bindOrders() {
  for (const btn of document.querySelectorAll('[data-order]')) btn.onclick = () => {
    S.setOrder(b, 'all', btn.dataset.order);
    for (const o of document.querySelectorAll('[data-order]')) o.classList.toggle('on', o === btn);
    volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  };
  $('volley').onclick = () => {
    volleyMode = !volleyMode; $('volley').classList.toggle('on', volleyMode);
    if (volleyMode) { toast('Tap the ground where every company should loose.', 2.5, null); S.setOrder(b, 'all', 'hold'); for (const o of document.querySelectorAll('[data-order]')) o.classList.toggle('on', o.dataset.order === 'hold'); }
    else field.showZone(null);
  };
  $('charge').onclick = () => { if (S.meleeCharge(b)) toast('The archers drop their bows and go in with mallets and swords.', 3, null); };
  $('head').onclick = () => { head = head === 'broadhead' ? 'bodkin' : 'broadhead'; S.setArrowhead(b, 'all', head); set('head', head === 'broadhead' ? 'Broadhead' : 'Bodkin'); };
  for (const btn of document.querySelectorAll('[data-speed]')) btn.onclick = () => {
    speed = +btn.dataset.speed;
    for (const o of document.querySelectorAll('[data-speed]')) o.classList.toggle('on', o === btn);
  };
}

function zoneAt(p) {
  const range = Math.hypot(p.x, p.z);
  return { a: ARCHERY.zoneDepth(range) / 2, w: ARCHERY.zoneWidth(18, range) / 2, yaw: Math.atan2(p.x, p.z) };
}

function bindCamera(canvas) {
  const pts = new Map();
  let moved = 0, pinch = null;
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved = 0;
    if (pts.size === 2) {
      const [a, c] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - c.x, a.y - c.y), ang: Math.atan2(c.y - a.y, c.x - a.x), dist: field.view.dist, yaw: field.view.yaw };
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (volleyMode && e.pointerType === 'mouse') { const p = field.ground(e.clientX, e.clientY); if (p) { const z = zoneAt(p); field.showZone(p, z.a, z.w, z.yaw); } }
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const v = field.view;
    if (pts.size === 1) {
      const k = v.dist / (canvas.clientHeight || 600) * 1.6;
      const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
      v.x -= (dx * cy + dy * sy) * k; v.z -= (dy * cy - dx * sy) * k;
    } else if (pts.size === 2 && pinch) {
      const [a, c] = [...pts.values()];
      const d = Math.hypot(a.x - c.x, a.y - c.y), ang = Math.atan2(c.y - a.y, c.x - a.x);
      v.dist = pinch.dist * pinch.d / Math.max(20, d);
      v.yaw = pinch.yaw - (ang - pinch.ang);
    }
  });
  const up = e => {
    if (pts.has(e.pointerId) && pts.size === 1 && moved < 10 && volleyMode && b.phase === 'battle') {
      const p = field.ground(e.clientX, e.clientY);
      if (p) {
        const n = S.volleyAt(b, p.x, p.z);
        const z = zoneAt(p); field.showZone(p, z.a, z.w, z.yaw);
        toast(n ? `${n} arrows in the air.` : 'No company is ready, or the point is out of range (220 m).', 2, null);
        setTimeout(() => { if (!volleyMode || e.pointerType !== 'mouse') field.showZone(null); }, 900);
      }
    }
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); field.view.dist *= Math.exp(e.deltaY * .0012); }, { passive: false });
  const keys = new Set();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space') { e.preventDefault(); $(speed ? 'time' : 'time').querySelector(`[data-speed="${speed ? 0 : 1}"]`).click(); }
    if (e.code === 'KeyV') $('volley').click();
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
    if (keys.has('KeyQ')) v.yaw -= dt; if (keys.has('KeyE')) v.yaw += dt;
  };
}

// ---------------------------------------------------------------- loop
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
  last = now;
  keysTick(dt);
  if ($('card').hidden && speed > 0) {
    acc += dt * speed;
    const h = 1 / 20;
    let n = 0;
    while (acc >= h && n++ < 8) { S.step(b, h); acc -= h; }
    if (n >= 8) acc = 0;
    clock += dt * speed;
  }
  field.render(b, $('card').hidden ? dt * speed : 0, clock);
  events();
  hud();
  toastT -= dt; if (toastT <= 0) $('toast').hidden = true;
  requestAnimationFrame(frame);
}
let keysTick = () => {};

async function boot() {
  const canvas = $('view');
  field = await makeBattlefield(canvas, b);
  addEventListener('resize', field.size);
  bindOrders();
  keysTick = bindCamera(canvas);
  window.Yew = { b, S, field };
  $('load').hidden = true; $('td').hidden = false;
  card('Agincourt · 25 October 1415', 'The field between the woods',
    `<p>Nine companies stand across the ploughland: archers on the wings and in the centre, men-at-arms between them, stakes planted in front of every archer company.</p>
     <p>Drag to look around, pinch or scroll to zoom, twist with two fingers to turn. Orders at the bottom go to every archer company.</p>
     <p><i>Development build: the deployment, the council and the first-person bow come in later milestones.</i></p>`,
    'See the French', herald);
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); set('loading', 'Could not load the battlefield: ' + e.message); });
