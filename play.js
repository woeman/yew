// Yew • Agincourt, the tower defence build. Wires the simulation, the 3D field and the HUD.
// Screens: title menu → place the army → council before each wave → battle → victory or defeat.
import { AGINCOURT, ARCHERY, ENGLISH, ECONOMY, RANKS } from './data/agincourt.js';
import * as S from './sim/battle.js';
import { makeBattlefield } from './render/battle3d.js';
import { makeStand } from './fps/stand.js';
import { LOADING_FACTS, pick } from './data/history.js';

const $ = id => document.getElementById(id);
const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const all = sel => [...document.querySelectorAll(sel)];
const params = new URLSearchParams(location.search);
const b = S.createBattle(AGINCOURT, { seed: +params.get('seed') || (Date.now() % 100000), deploy: true });
const WAVES = AGINCOURT.waves.length;
let field, stand, speed = 2, fieldSpeed = 2, hitT = 0, paused = false, volleyMode = false, toastT = 0, last = 0, acc = 0, clock = 0;
let screen = 'menu', tool = null, selected = null, watching = false;
// Timers on the game's own clock, so they stop while paused and can be stepped frame by frame.
let tick = 0;
const timers = [];
const later = (sec, fn) => timers.push({ at: tick + sec, fn });
const wait = sec => new Promise(r => later(sec, r));
const undo = [];
const said = new Set();
const EARLY_AT = 12;   // French still fighting when the next wave may be called early
const NAMES = { archers: 'Archer company', menAtArms: 'Men-at-arms', cart: 'Arrow cart' };

function toast(text, t = 3, key = text) {
  if (key && said.has(key)) return;
  if (key) said.add(key);
  set('toast', text); $('toast').hidden = false; toastT = t;
}

// A modal card with up to three buttons, each a [label, action] pair.
function card(over, title, html, ...buttons) {
  set('card-over', over); set('card-title', title);
  $('card-text').innerHTML = html;
  ['card-go', 'card-alt', 'card-alt2'].forEach((id, i) => {
    const btn = $(id), spec = buttons[i];
    btn.hidden = !spec;
    if (!spec) return;
    btn.textContent = spec[0];
    btn.onclick = () => { $('card').hidden = true; spec[1](); };
  });
  $('card').hidden = false;
}

// ---------------------------------------------------------------- title menu
function showMenu() {
  screen = 'menu';
  $('menu').hidden = false; $('td').hidden = true;
  S.historicalDeployment(b);           // the army as it stood, behind the title
  field.overlay.routes = true;
  Object.assign(field.view, { x: 0, z: -60, dist: 120, pitch: .62, yaw: .5 });
}
function howTo(back) {
  card('How to play', 'Field of Stakes',
    `<p><b>Before the battle</b>, place archer companies, men-at-arms, arrow carts and lines of stakes. The French come down the three tracks marked with arrows. Horses that reach the stakes at speed are impaled.</p>
     <p><b>In battle</b>, archers loose by themselves. Tap a company to give it orders: <i>Hold</i> saves arrows, <i>Rapid</i> spends them fast, <i>Volley</i> drops every arrow on one spot, and <i>Charge</i> sends the archers in with mallets once the French are spent. Broadheads cut horses and lightly armoured men; bodkins are better against plate.</p>
     <p><b>The mud</b> is deep off the tracks and pools in the hollows. Men who leave the tracks tire and slow.</p>
     <p><b>Between waves</b>, ransoms and plunder pay for arrows, stakes, new companies and better bowmen. Lose the royal standard, or two of the three parts of the line, and the battle is lost.</p>
     <p>Two fingers move the camera: drag, pinch and twist.</p>`,
    ['Back', back]);
}

// ---------------------------------------------------------------- placing the army
const HINTS = {
  null: 'Choose what to place, or drag a company to move it. Two fingers move the camera.',
  archers: 'Tap the ground to place an archer company: twenty men in two ranks.',
  menAtArms: 'Tap the ground to place men-at-arms. They hold the centre against the press.',
  cart: 'Tap behind the line to place an arrow cart. Its pages carry sheaves to the companies.',
  stakes: 'Drag a line where the stakes should stand. Horses at speed will not pass them.',
};
function clearAll() {
  for (const c of [...b.companies]) if (!c.household) S.removePiece(b, c);
  for (const k of [...b.carts]) S.removePiece(b, k);
  S.removeStakes(b, [...b.stakes]);
}
function startDeploy() {
  screen = 'deploy'; b.phase = 'deploy';
  clearAll(); undo.length = 0;
  $('menu').hidden = true; $('td').hidden = false;
  $('deploy').hidden = false; $('cmd').hidden = true; $('council').hidden = true; $('early').hidden = true;
  $('historical').hidden = false; $('remove').hidden = false;
  set('ready', 'Ready');
  field.overlay.zones = true; field.overlay.routes = true;
  Object.assign(field.view, { x: 0, z: -14, dist: 105, pitch: .95, yaw: 0 });
  set('wave-name', 'Place the army'); set('wave-count', ' · before the battle');
  refreshDeploy();
  toast('The French will come down the three tracks marked with arrows.', 4);
}
function refreshDeploy() {
  const left = { archers: b.pool.archers, menAtArms: b.pool.menAtArms, cart: b.pool.cart, stakes: S.stakesLeft(b) };
  for (const btn of all('[data-tool]')) {
    btn.querySelector('span').textContent = left[btn.dataset.tool];
    btn.classList.toggle('on', tool === btn.dataset.tool);
    // In the council only what is still in hand can be placed.
    btn.hidden = screen === 'council' && !left[btn.dataset.tool];
  }
  $('undo').disabled = !undo.length;
  $('remove').disabled = !selected || !!selected.household;
  set('deploy-hint', selected && !tool ? `${describe(selected)}. Drag it to move${screen === 'deploy' ? ', or remove it' : ''}.` : HINTS[tool]);
  $('ready').disabled = !!S.deployReady(b);
  if (screen === 'council') refreshCouncil();
}
function describe(p) {
  if (!p) return '';
  if (p.piece === 'cart') return `Arrow cart, ${Math.floor(p.arrows).toLocaleString()} arrows`;
  if (p.household) return 'The royal standard and the king\'s household';
  const n = b.companies.filter(c => c.unit === p.unit && !c.household).indexOf(p) + 1;
  return `${p.unit === 'archers' ? RANKS[p.rank].name : NAMES[p.unit]} ${n}`;
}
function select(p) {
  selected = p && !p.household ? p : null;
  field.overlay.selected = selected; field.overlay.arcs = !!selected && screen === 'battle';
  if (screen === 'deploy' || screen === 'council') refreshDeploy();
  else refreshOrders();
}
function bindDeploy() {
  for (const btn of all('[data-tool]')) btn.onclick = () => {
    tool = tool === btn.dataset.tool ? null : btn.dataset.tool;
    field.overlay.ghost = null; select(null);
  };
  $('undo').onclick = () => {
    const u = undo.pop();
    if (!u) return;
    if (u.type === 'place') S.removePiece(b, u.piece);
    if (u.type === 'stakes') S.removeStakes(b, u.list);
    if (u.type === 'move') S.movePiece(b, u.piece, u.x, u.z, u.face);
    if (u.type === 'remove') S.place(b, u.unit, u.x, u.z, u.face);
    if (u.type === 'layout') clearAll();
    select(null);
  };
  $('remove').onclick = () => {
    if (!selected || screen !== 'deploy') return;
    const u = { type: 'remove', unit: selected.piece === 'cart' ? 'cart' : selected.unit, x: selected.x, z: selected.z, face: selected.face };
    if (S.removePiece(b, selected)) undo.push(u);
    select(null);
  };
  $('historical').onclick = () => {
    S.historicalDeployment(b); undo.length = 0; undo.push({ type: 'layout' });
    tool = null; field.overlay.ghost = null; select(null);
    toast('Archers on the wings and between the divisions, stakes in front of every archer company.', 3.5, null);
  };
  $('ready').onclick = () => {
    if (screen === 'council') return soundHorn();
    const why = S.deployReady(b);
    if (why) return toast(why, 2.5, null);
    if (S.stakesLeft(b) > 20 && !said.has('stakes-left')) {
      said.add('stakes-left');
      return toast(`${S.stakesLeft(b)} stakes are still in the carts. Tap Ready again to go without them.`, 3.5, null);
    }
    b.phase = 'between';
    openCouncil();
  };
}
function ghostFor(p) {
  if (!tool || tool === 'stakes' || !p) return null;
  const def = ENGLISH[tool];
  const w = def.men ? Math.ceil(def.men / def.ranks) * def.spacing + 1 : 3, d = def.men ? 3.2 : 4;
  return { x: p.x, z: p.z, w, d, face: Math.max(-.35, Math.min(.35, p.x / 190)), ok: !S.canPlace(b, tool, p.x, p.z) };
}

// ---------------------------------------------------------------- the council before each wave
function openCouncil(summary = '') {
  leaveBow();
  screen = 'council'; tool = null; undo.length = 0;
  volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  const w = AGINCOURT.waves[b.wave + 1];
  $('cmd').hidden = true; $('early').hidden = true; $('who').hidden = true;
  $('deploy').hidden = false; $('council').hidden = false;
  $('historical').hidden = true; $('remove').hidden = true;
  set('ready', 'Sound the horn');
  field.overlay.zones = !watching; field.overlay.routes = true;
  set('wave-name', `Before wave ${b.wave + 2}`); set('wave-count', ` of ${WAVES}`);
  set('council-over', `Wave ${b.wave + 2} of ${WAVES}: ${w.name}`);
  $('council-text').textContent = '';
  if (summary) { const s = document.createElement('span'); s.className = 'sum'; s.textContent = summary + ' '; $('council-text').append(s); }
  $('council-text').append(w.herald);
  if (w.history) { const h = document.createElement('span'); h.className = 'lore'; h.textContent = w.history; $('council-text').append(h); }
  const arrows = S.summary(b).arrowsLeft;
  if (arrows < 5000) { const s = document.createElement('span'); s.className = 'warn'; s.textContent = ` Only ${arrows.toLocaleString()} arrows are left: a big wave can spend 4,000.`; $('council-text').append(s); }
  Object.assign(field.view, { x: 0, z: -24, dist: 112, pitch: .95, yaw: 0 });
  select(null);
}
function refreshCouncil() {
  for (const btn of all('[data-buy]')) {
    if (btn.dataset.buy === 'refill') {
      const need = refillCost();
      btn.hidden = !need;
      btn.querySelector('em').textContent = need;
      btn.disabled = !need || b.gold < Math.min(...b.companies.map(c => S.reinforceCost(b, c)).filter(Boolean));
      continue;
    }
    const it = ECONOMY.shop[btn.dataset.buy];
    btn.querySelector('em').textContent = it.cost;
    btn.disabled = b.gold < it.cost;
  }
  const box = $('upgrades');
  box.textContent = '';
  const c = selected;
  const note = text => { const p = document.createElement('p'); p.className = 'hint'; p.textContent = text; box.append(p); };
  if (!c || c.piece === 'cart') return note('Tap a company on the field to train it or fill its ranks.');
  note(`${describe(c)}: ${c.men} of ${c.start} men.`);
  const add = (html, ok, go) => {
    const btn = document.createElement('button');
    btn.innerHTML = html; btn.disabled = !ok; btn.onclick = go;
    box.append(btn);
  };
  for (const u of S.upgradesFor(b, c)) {
    add(`${u.name} <em>${u.cost}</em><small>${u.blurb}</small>`, u.afford,
      () => { if (S.upgrade(b, c, u.id)) { toast(`Trained as ${u.name.toLowerCase()}.`, 2, null); refreshDeploy(); } });
  }
  const cost = S.reinforceCost(b, c);
  if (cost) add(`Fill the ranks <em>${cost}</em><small>${c.start - c.men} fresh men from the baggage guard.</small>`, b.gold >= cost,
    () => { if (S.buy(b, 'reinforce', c)) refreshDeploy(); });
}
// What it costs to bring every company back to full strength.
const refillCost = () => b.companies.reduce((n, c) => n + (S.reinforceCost(b, c) || 0), 0);
function refillAll() {
  let men = 0;
  for (const c of b.companies) {
    const before = c.men;
    if (S.reinforceCost(b, c) && S.buy(b, 'reinforce', c)) men += c.men - before;
  }
  toast(men ? `${men} fresh men from the baggage guard fill the ranks.` : 'Not enough crowns.', 2.5, null);
  refreshDeploy();
}
function bindCouncil() {
  for (const btn of all('[data-buy]')) btn.onclick = () => {
    const item = btn.dataset.buy;
    if (item === 'refill') return refillAll();
    if (!S.buy(b, item)) return toast(item === 'arrows' ? 'Every arrow cart is lost.' : 'Not enough crowns.', 2, null);
    select(null);
    if (item === 'archers') { tool = 'archers'; toast('Tap the ground to place the new company. Its stakes are in the carts.', 3, null); }
    if (item === 'stakes') { tool = 'stakes'; toast('Drag a line to plant the new stakes.', 2.5, null); }
    if (item === 'arrows') toast('A thousand arrows come up from the baggage.', 2, null);
    refreshDeploy();
  };
}
function setWaveTitle() {
  const w = AGINCOURT.waves[b.wave];
  set('wave-name', w.name); set('wave-count', ` · wave ${b.wave + 1} of ${WAVES}`);
}
function soundHorn() {
  $('deploy').hidden = true; $('council').hidden = true; $('cmd').hidden = false;
  field.overlay.zones = false; field.overlay.routes = false; field.overlay.ghost = field.overlay.line = null;
  tool = null; screen = 'battle'; select(null);
  S.startWave(b); setWaveTitle();
  Object.assign(field.view, { x: 0, z: -40, dist: 110, pitch: .8, yaw: 0 });
}
function callEarly() {
  if (!S.canCallEarly(b)) return;
  S.startWave(b); setWaveTitle();
  toast(`${AGINCOURT.waves[b.wave].name}: they come on early. +${ECONOMY.earlyBonus} crowns for your nerve.`, 3, null);
}

// ---------------------------------------------------------------- end and pause
function finish() {
  leaveBow();
  screen = 'end';
  const s = S.summary(b), won = b.result === 'victory';
  card(won ? 'Victory · 25 October 1415' : 'Defeat', won ? 'The French army is broken' : 'The line is broken',
    `<p>${won ? `All ${WAVES} waves beaten.` : `You held through ${b.wave} of ${WAVES} waves.`}
     ${s.frenchLost} of ${s.frenchStart} French killed, routed or captured, ${s.captured} of them held for ransom.
     The English lost ${s.englishLost} men.</p>
     ${stand.state.shots ? `<p>You loosed ${stand.state.shots} arrows from your own bow and hit with ${stand.state.hits}, bringing down ${stand.state.kills}.</p>` : ''}
     <p>${s.arrowsUsed.toLocaleString()} arrows loosed. ${s.impaled} horses impaled on the stakes. ${s.earned} crowns won in ransom and plunder.</p>
     ${won ? '<p><i>On the real day the English lost a few hundred men at most. The French lost several thousand, among them the dukes of Alençon, Bar and Brabant.</i></p>' : ''}`,
    ...(watching ? [['Play it yourself', restart], ['Watch again', () => { location.hash = 'watch'; location.reload(); }]] : [['Fight again', restart]]),
    ['Title', quit]);
}
// A fresh battle is a reload; the hash skips the title.
function restart() { location.hash = 'play'; location.reload(); }
function quit() { history.replaceState(null, '', location.pathname + location.search); location.reload(); }
function pause() {
  if (screen === 'menu' || screen === 'end' || !$('card').hidden) return;
  paused = true;
  const w = AGINCOURT.waves[Math.max(0, b.wave)];
  card('Paused', screen === 'battle' ? w.name : 'Agincourt, 25 October 1415', `<p>The battle waits for you.</p>${(f => `<p class="fact-note">${esc(f.text)}<small>${esc(f.source)}</small></p>`)(pick(LOADING_FACTS))}`,
    ['Resume', () => { paused = false; }], ['Start again', restart], ['Title', quit]);
}

// ---------------------------------------------------------------- battle HUD
function target() { return selected && selected.unit === 'archers' && selected.men > 0 ? selected.id : 'all'; }
function refreshOrders() {
  const t = target(), pick = t === 'all' ? b.companies.find(c => c.unit === 'archers' && c.men > 0) : selected;
  for (const o of all('[data-order]')) o.classList.toggle('on', !!pick && pick.order === o.dataset.order && !volleyMode);
  set('head', pick && pick.arrowhead === 'bodkin' ? 'Bodkin' : 'Broadhead');
  const who = $('who');
  if (screen !== 'battle' || !selected) { who.hidden = true; return; }
  who.hidden = false;
  const c = selected;
  let text;
  if (c.piece === 'cart') text = describe(c);
  else if (c.unit === 'archers') text = `${describe(c)} · ${c.men} men · ${c.arrows} arrows · ${c.state === 'melee' ? 'fighting hand to hand' : c.state === 'broken' ? 'broken' : c.morale < .4 ? 'wavering' : 'steady'}`;
  else text = `${describe(c)} · ${c.men} men${c.engaged ? ' · fighting' : ''}`;
  if (who.textContent !== text) who.textContent = text;
}
function hud() {
  if (screen === 'menu') return;
  const s = S.summary(b);
  set('gold', String(s.gold));
  set('arrows', s.arrowsLeft.toLocaleString());
  set('men', `${s.men}/${s.start}`);
  set('french', b.phase === 'battle' ? String(s.french) : '–');
  if (screen === 'council' && $('gold').dataset.last !== String(s.gold)) { $('gold').dataset.last = String(s.gold); refreshCouncil(); }
  if (screen !== 'battle') return;
  $('bow-btn').disabled = !archerCompanies().length;
  $('charge').disabled = !S.meleeAvailable(b);
  if (!$('charge').disabled) toast('The French are spent in the mud. Order the archers to charge.', 4, 'charge');
  // Only offer the next wave once this one is nearly beaten, not while the field is still full.
  const early = S.canCallEarly(b) && s.french <= EARLY_AT;
  $('early').hidden = !early;
  if (early) set('early-bonus', `+${ECONOMY.earlyBonus}`);
  refreshOrders();
  if (s.arrowsLeft < 800 && b.wave < WAVES - 1) toast('Arrows are running short. Buy more sheaves before the next wave.', 4, 'short' + b.wave);
}
function events() {
  for (const e of b.events) {
    if (e.type === 'impale') toast('Horses impaled on the stakes.', 2.5, 'impale');
    else if (e.type === 'bolt' && e.id) toast('A wounded horse bolts back through its own ranks.', 3, 'bolt');
    else if (e.type === 'captured') toast('A French lord yields and is taken for ransom.', 3, 'captured');
    else if (e.type === 'companyBroken') toast('A company has broken.', 3, 'broken' + e.id);
    else if (e.type === 'standardFell') toast('The royal standard has fallen.', 4, 'standard');
    else if (e.type === 'pageDown') toast('A page carrying arrows has been cut down.', 3, 'page');
    else if (e.type === 'waveOver') {
      const s = S.summary(b);
      later(1.2, () => {
        if (b.phase !== 'between' || screen !== 'battle') return;
        openCouncil(`The wave is spent. ${s.men} of ${s.start} men stand, and ${ECONOMY.waveBonus} crowns come in for holding.`);
        if (watching) watchCouncil();
      });
    } else if (e.type === 'over') later(1.5, finish);
    if (watching) watchEvent(e);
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
  $('pause-btn').onclick = pause;
  $('early').onclick = callEarly;
  $('play').onclick = startDeploy;
  $('watch-btn').onclick = startWatch;
  $('how-btn').onclick = () => { $('menu').hidden = true; howTo(() => { $('menu').hidden = false; }); };
}
function zoneAt(p) {
  const range = Math.hypot(p.x, p.z);
  return { a: ARCHERY.zoneDepth(range) / 2, w: ARCHERY.zoneWidth(18, range) / 2, yaw: Math.atan2(p.x, p.z) };
}

// ---------------------------------------------------------------- your own bow
// Step into the front rank of an archer company and shoot. The battle runs on at its own pace
// (1×) and the companies keep their orders; you are one archer among them.
const archerCompanies = () => b.companies.filter(c => c.unit === 'archers' && c.men > 0 && c.state === 'line');
function bowCompany() {
  const live = archerCompanies();
  if (selected && live.includes(selected)) return selected;
  // Otherwise the company with the nearest Frenchman in front of it.
  let best = null, bd = Infinity;
  for (const c of live) for (const a of b.agents) {
    if (!S.isActive(a) || a.state === 'rout') continue;
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best || live.find(c => Math.abs(c.x) < 25) || live[0];
}
function takeBow() {
  if (screen !== 'battle' || stand.state.active) return;
  const c = bowCompany();
  if (!c) return toast('No archer company is standing to take a bow in.', 2.5, null);
  volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  select(null);
  stand.enter(b, c);
  fieldSpeed = speed; speed = 1;
  document.body.classList.add('fp');
  $('fp').hidden = false; $('fp-hint').style.opacity = 1;
  fpHud();
  if (!said.has('fp-intro')) {
    said.add('fp-intro');
    toast('Longbows raised from the Mary Rose, sunk in 1545, draw 100 lb and more. Archers trained at the butts from boyhood.', 5, null);
  }
}
function leaveBow() {
  if (!stand || !stand.state.active) return;
  stand.exit();
  speed = fieldSpeed;
  document.body.classList.remove('fp');
  $('fp').hidden = true;
  Object.assign(field.view, { x: 0, z: -40, dist: 110, pitch: .8, yaw: 0 });
}
const HIT = {
  kill: 'Down', wound: 'Hit, but he comes on', glance: 'Glanced off', horse: 'Horse down', bolt: 'The horse bolts',
  tired: 'Your arm gives out', empty: 'The company\'s arrows are spent', letdown: '',
};
function bowHit(e) {
  let text = HIT[e.result];
  if (e.result === 'ground') text = `Missed · fell at ${Math.round(e.range)} m`;
  if (e.result === 'glance' && e.agent) text = e.agent.def.pavise ? 'Turned by the pavise' : e.agent.def.armour === 'plate' ? 'Glanced off his plate' : 'Glanced off';
  if (e.result === 'kill' && e.agent) text = `${e.agent.def.name.replace(/s$/, '')} down · ${Math.round(e.range)} m`;
  if (!text) return;
  const el = $('fp-hit');
  el.textContent = text; el.className = 'on' + (e.result === 'kill' || e.result === 'horse' ? ' kill' : '');
  hitT = 1.6;
  if (e.result === 'glance' && e.agent && e.agent.def.armour === 'plate') toast('Broadheads skate off plate. Switch to bodkins, or wait until he is close.', 4, 'fp-plate');
  if (e.result === 'tired') toast('No one can hold a war bow at full draw for long. Draw, aim, and loose.', 4, 'fp-tired');
}
function fpHud() {
  const st = stand.state;
  if (!st.active) return;
  const c = st.company;
  set('fp-quiver', `Arrows ${c.men > 0 ? c.arrows : 0}`);
  set('fp-head', c.arrowhead === 'bodkin' ? 'Bodkin' : 'Broadhead');
  const meter = $('fp-meter');
  meter.querySelector('i').style.transform = `scaleX(${st.draw})`;
  meter.classList.toggle('full', st.draw >= .85 && st.sway === 0);
  meter.classList.toggle('shake', st.sway > 0);
  if (st.shots >= 2) $('fp-hint').style.opacity = 0;
  if (c.men <= 0 || c.state !== 'line') { leaveBow(); toast(c.state === 'melee' ? 'Your company has gone in with mallets and swords.' : 'Your company is broken.', 3, null); }
}
function bindBow() {
  $('bow-btn').onclick = takeBow;
  $('fp-out').onclick = leaveBow;
  $('fp-head').onclick = () => {
    const c = stand.state.company;
    if (c) S.setArrowhead(b, c.id, c.arrowhead === 'bodkin' ? 'broadhead' : 'bodkin');
  };
}

// ---------------------------------------------------------------- pointer
// One finger: place, draw stakes, drag a piece, select, or pan when nothing else applies.
// Two fingers: pan, pinch to zoom, twist to turn.
function bindPointer(canvas) {
  const pts = new Map();
  let moved = 0, pinch = null, gesture = null;
  const placing = () => screen === 'deploy' || screen === 'council';
  const mid = () => { const v = [...pts.values()]; return { x: (v[0].x + v[1].x) / 2, y: (v[0].y + v[1].y) / 2 }; };
  function pan(dx, dy) {
    const v = field.view, k = v.dist / (canvas.clientHeight || 600) * 1.6;
    const cy = Math.cos(v.yaw), sy = Math.sin(v.yaw);
    v.x -= (dx * cy + dy * sy) * k; v.z -= (dy * cy - dx * sy) * k;
  }
  // First person: one finger draws, aims and looses; a second finger is ignored.
  let fpPointer = null;
  canvas.addEventListener('pointerdown', e => {
    if (screen === 'menu') return;
    if (stand.state.active) {
      if (fpPointer !== null || paused || !$('card').hidden) return;
      canvas.setPointerCapture(e.pointerId);
      fpPointer = { id: e.pointerId, x: e.clientX, y: e.clientY };
      stand.press();
      return;
    }
    canvas.setPointerCapture(e.pointerId);
    camTouched = tick;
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
    if (placing() && p) {
      if (tool === 'stakes') gesture = { kind: 'stakes', start: p };
      else if (tool) { gesture = { kind: 'place', start: p }; field.overlay.ghost = ghostFor(p); }
      else {
        const hit = S.pieceAt(b, p.x, p.z);
        if (hit && !hit.household) {
          gesture = { kind: 'drag', piece: hit, from: { x: hit.x, z: hit.z, face: hit.face } };
          select(hit);
        }
      }
    }
  });
  canvas.addEventListener('pointermove', e => {
    if (stand.state.active) {
      if (!fpPointer || fpPointer.id !== e.pointerId) return;
      stand.look(e.clientX - fpPointer.x, e.clientY - fpPointer.y, canvas.clientHeight);
      fpPointer.x = e.clientX; fpPointer.y = e.clientY;
      return;
    }
    if (pts.size) camTouched = tick;
    const hover = field.ground(e.clientX, e.clientY);
    if (volleyMode && e.pointerType === 'mouse' && hover) { const z = zoneAt(hover); field.showZone(hover, z.a, z.w, z.yaw); }
    if (placing() && tool && tool !== 'stakes' && e.pointerType === 'mouse' && !pts.size) field.overlay.ghost = ghostFor(hover);
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    const v = field.view;
    if (pts.size === 2 && pinch) {
      const [a, c] = [...pts.values()], m = mid();
      const d = Math.hypot(a.x - c.x, a.y - c.y), ang = Math.atan2(c.y - a.y, c.x - a.x);
      v.dist = Math.max(25, Math.min(220, pinch.dist * pinch.d / Math.max(20, d)));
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
    if (fpPointer && fpPointer.id === e.pointerId) {
      fpPointer = null;
      const r = stand.release(b);
      if (r === 'empty') bowHit({ result: 'empty' });
      return;
    }
    if (!pts.has(e.pointerId)) return;
    const single = pts.size === 1, p = field.ground(e.clientX, e.clientY), tap = moved < 10;
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!single || !gesture) { gesture = null; return; }
    const g = gesture; gesture = null;
    if (placing()) {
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
        if (!S.stakesLeft(b)) tool = null;
      } else if (g.kind === 'drag') {
        if (moved > 8) undo.push({ type: 'move', piece: g.piece, ...g.from });
      } else if (g.kind === 'pan' && tap) {
        select(null);
      }
      refreshDeploy();
      return;
    }
    if (!tap || !p || screen !== 'battle') return;
    if (volleyMode) {
      const n = S.volleyAt(b, p.x, p.z);
      const z = zoneAt(p); field.showZone(p, z.a, z.w, z.yaw);
      toast(n ? `${n} arrows in the air.` : 'No company is ready, or the point is out of range.', 2, null);
      setTimeout(() => { if (!volleyMode || e.pointerType !== 'mouse') field.showZone(null); }, 900);
      return;
    }
    select(S.pieceAt(b, p.x, p.z));
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); camTouched = tick; if (stand.state.active) return; field.view.dist = Math.max(25, Math.min(220, field.view.dist * Math.exp(e.deltaY * .0012))); }, { passive: false });
  const keys = new Set();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space' && screen === 'battle') { e.preventDefault(); if (!paused) pause(); }
    if (e.code === 'KeyV' && screen === 'battle') $('volley').click();
    if (e.code === 'KeyB' && screen === 'battle') stand.state.active ? leaveBow() : takeBow();
    if (e.code === 'Escape' && stand.state.active) return leaveBow();
    if (e.code === 'Escape') { tool = null; field.overlay.ghost = null; select(null); }
  });
  addEventListener('keyup', e => keys.delete(e.code));
  return dt => {
    if (stand.state.active) return;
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

// ---------------------------------------------------------------- watch mode
// The game plays itself while a few words at a time say what it is doing and why.
let capT = 0, lastCap = '', capAt = -99, brainAt = 0, head = null, order = null, volleyAt = -99;
function caption(text, sec = 2.6) {
  if (text === lastCap && tick - capAt < 6) return;
  lastCap = text; capAt = tick;
  set('caption', text); $('caption').classList.add('on'); capT = sec;
}
const look = (x, z, dist, pitch = .85) => Object.assign(field.view, { x, z, dist, pitch, yaw: 0 });
async function startWatch() {
  watching = true; speed = 3;
  for (const o of all('[data-speed]')) o.classList.toggle('on', o.dataset.speed === '3');
  document.body.classList.add('watching');
  startDeploy();
  field.overlay.zones = false;
  set('wave-name', 'Watch a battle'); set('wave-count', '');
  look(0, -95, 175, .9);
  caption('The French come down three tracks', 3); await wait(3.2);
  caption('Off the tracks: deep mud', 2.6); await wait(2.8);
  look(0, -8, 150, .95);
  const D = AGINCOURT;
  let said = '';
  for (const spec of D.army) {
    const text = spec.unit === 'archers' ? 'Archers along the line' : 'Men-at-arms hold the centre';
    if (text !== said) { caption(text, 2.2); said = text; }
    S.place(b, spec.unit, spec.x, spec.z, spec.face || 0);
    await wait(.45);
  }
  await wait(.6);
  caption('Stakes in front: horses can\'t pass', 3);
  for (const c of b.companies.filter(c => c.unit === 'archers')) {
    const w = c.front + 8, z = c.z - D.stakeGap, per = Math.ceil(c.men * ENGLISH.archers.stakesPerMan / 2);
    S.stakeLine(b, c.x - w / 2, z, c.x + w / 2, z, w / per);
    await wait(.35);
  }
  await wait(1.2);
  caption('Carts behind: spare arrows', 2.4);
  for (const k of D.carts) { S.place(b, 'cart', k.x, k.z); await wait(.5); }
  await wait(1.6);
  b.phase = 'between';
  openCouncil();
  watchCouncil();
}
async function watchCouncil() {
  look(0, -8, 150, .95);
  if (b.wave >= 0) { caption('Wave held. Ransoms pay crowns', 2.6); await wait(2.8); }
  let arrows = S.summary(b).arrowsLeft, bought = 0;
  while (arrows < 4500 && S.buy(b, 'arrows') && bought < 8) { arrows += ECONOMY.shop.arrows.arrows; bought++; }
  if (bought) { caption('Buying arrows before they run out', 2.4); await wait(2.6); }
  let refilled = false;
  for (const c of b.companies) if (S.reinforceCost(b, c) && S.buy(b, 'reinforce', c)) refilled = true;
  if (refilled) { caption('Refilling the ranks', 2); await wait(2.2); }
  for (const c of [...b.companies].sort((p, q) => Math.abs(p.x) - Math.abs(q.x))) {
    const ups = S.upgradesFor(b, c);
    const pick = ups.length > 1 ? ups.find(u => u.id === (Math.abs(c.x) < 30 ? 'warbow' : 'quick')) : ups[0];
    if (!pick || b.gold < pick.cost || !S.upgrade(b, c, pick.id)) continue;
    select(c);
    caption({ yeoman: 'Training yeomen: faster, harder', warbow: 'Heavy bows: they pierce armour', quick: 'Quick bows: more arrows, faster' }[pick.id], 2.4);
    await wait(2.6);
  }
  select(null);
  const w = AGINCOURT.waves[b.wave + 1];
  caption(`Wave ${b.wave + 2}: ${w.name}`, 2.4); await wait(2.6);
  soundHorn();
  head = order = null;
}
// Captions for what happens on the field.
function watchEvent(e) {
  if (e.type === 'impale') caption('Horses hit the stakes', 2.4);
  else if (e.type === 'captured') caption('A lord yields: ransom', 2.2);
  else if (e.type === 'companyBroken') caption('A company breaks', 2.2);
  else if (e.type === 'standardFell') caption('The standard is down!', 3);
}
// The camera follows the nearest French, keeping them and the English line on screen.
// On a phone held upright it comes in closer, so the fight is not lost in a strip of mud.
const portrait = () => innerWidth / innerHeight < .9;
function follow(dt, act) {
  if (!act.length) return;
  const near = act.reduce((m, a) => a.z > m.z ? a : m, act[0]);
  const v = field.view, k = Math.min(1, dt * .8), tall = portrait();
  v.z += (Math.max(-80, Math.min(tall ? -26 : -22, near.z * (tall ? .42 : .5))) - v.z) * k;
  v.dist += (Math.max(tall ? 70 : 85, Math.min(tall ? 160 : 185, -near.z * (tall ? .8 : .95) + (tall ? 42 : 45))) - v.dist) * k;
  v.x += (Math.max(-45, Math.min(45, near.x * (tall ? .9 : .75))) - v.x) * k;
}
// The bot: the same play the tests use. It thinks once a simulated second.
function watchFrame(dt, live) {
  if (screen !== 'battle' || b.phase !== 'battle' || !live) return;
  const act = b.agents.filter(a => S.isActive(a) && a.state !== 'rout');
  follow(dt, act);
  if (b.t < brainAt) return;
  brainAt = b.t + 1;
  const foot = act.some(a => !a.mounted && a.def.armour === 'plate');
  const horse = act.filter(a => a.mounted);
  let nearest = Infinity;
  for (const a of act) nearest = Math.min(nearest, -a.z);
  const h = foot ? 'bodkin' : 'broadhead', o = foot && nearest > 90 ? 'hold' : 'atWill';
  S.setArrowhead(b, 'all', h); S.setOrder(b, 'all', o);
  if (o !== order && act.length) caption(o === 'hold' ? 'Hold: let the armour come close' : 'Loose!', 2.2);
  else if (h !== head && act.length) caption(h === 'bodkin' ? 'Bodkins: they punch through plate' : 'Broadheads: they cut horses', 2.4);
  if (act.length) { order = o; head = h; }
  for (const r of horse) if (r.z > -130 && r.z < -40) {
    if (S.volleyAt(b, r.x + r.vx * 2.5, r.z + r.vz * 2.5) && tick - volleyAt > 10) { volleyAt = tick; caption('Volley on the horsemen', 2.2); }
    break;
  }
  if (S.meleeAvailable(b) && S.meleeCharge(b)) caption('They\'re worn out. Charge!', 2.6);
}

// ---------------------------------------------------------------- loop
let keysTick = () => {};
let camTouched = -99;           // when the player last moved the camera; it follows the fight once they leave it alone
const CAM_IDLE = 4;
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
  last = now;
  keysTick(dt);
  const live = $('card').hidden && !paused;
  if (screen === 'menu') field.view.yaw += dt * .04;
  if (live && b.phase === 'battle') {
    acc += dt * speed;
    const h = 1 / 20;
    let n = 0;
    while (acc >= h && n++ < 12) { S.step(b, h); acc -= h; }
    if (n >= 12) acc = 0;
  }
  const rate = live ? (b.phase === 'battle' ? speed : 1) : 0;
  clock += dt * rate;
  stand.tick(b, dt * rate, bowHit);
  field.render(b, dt * rate, clock);
  events();
  hud();
  toastT -= dt; if (toastT <= 0) $('toast').hidden = true;
  fpHud();
  hitT -= dt; if (hitT <= 0) $('fp-hit').classList.remove('on');
  if (!paused) {
    tick += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= tick) { const t = timers.splice(i, 1)[0]; t.fn(); }
  }
  if (watching) watchFrame(dt, live);
  else if (live && screen === 'battle' && b.phase === 'battle' && !stand.state.active && tick - camTouched > CAM_IDLE)
    follow(dt, b.agents.filter(a => S.isActive(a) && a.state !== 'rout'));
  capT -= dt; if (capT <= 0) $('caption').classList.remove('on');
  requestAnimationFrame(frame);
}

const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

async function boot() {
  const canvas = $('view');
  field = await makeBattlefield(canvas, b);
  stand = makeStand(field);
  field.beforeCamera = () => stand.pose(b);
  addEventListener('resize', field.size);
  bindOrders(); bindDeploy(); bindCouncil(); bindBow();
  keysTick = bindPointer(canvas);
  window.Yew = { b, S, field, stand, takeBow, leaveBow, startDeploy, soundHorn, openCouncil, callEarly, finish };
  $('load').hidden = true;
  if (params.get('play') || location.hash === '#play') startDeploy();
  else if (params.get('watch') || location.hash === '#watch') startWatch();
  else showMenu();
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); set('loading', 'Could not load the battlefield: ' + e.message); });
