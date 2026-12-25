// Yew • Agincourt, the tower defence build. Wires the simulation, the 3D field and the HUD.
// Screens: title menu → place the army → council before each wave → battle → victory or defeat.
import { ARCHERY, ENGLISH, ECONOMY, RANKS, SEASONS } from './data/agincourt.js';
import * as C from './campaign.js';
import { makeRoad, makeMarch, roll } from './road.js';
import * as S from './sim/battle.js';
import { makeFury } from './sim/fury.js';
import { makeQuake } from './quake.js';
import * as H from './sim/choices.js';
import { makeBattlefield } from './render/battle3d.js';
import { makeStand } from './fps/stand.js';
import { Sound } from './audio.js?v=5';
import { makeField } from './sound/field.js';
import { makeMusic } from './sound/music.js';
import { LOADING_FACTS, pick } from './data/loading.js';
import { battleFor, isMode, showBattles, keepBest, bestOf, marchesFirst } from './modes.js';
import { gunsReady, fireGuns } from './sim/guns.js';
import { tidy } from './data/endless.js';
import { frenchSide } from './french.js';
import { atLevel, FAIR } from './data/levels.js';
import * as honours from './honours.js';
import { makeTutor, firstLesson, teachAgain } from './tutor.js';
import { showTitle } from './title.js';
import { makeOpening } from './opening.js';
import { hallButton, levelButton, openHall, spoils } from './halls.js';

const $ = id => document.getElementById(id);
const set = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const all = sel => [...document.querySelectorAll(sel)];
// A line that must not wrap or be cut: its letters shrink until it fits.
function fit(el, room = el.clientWidth) {
  el.style.fontSize = '';
  if (el.scrollWidth > room && room > 40) el.style.fontSize = `${Math.max(11, Math.floor(parseFloat(getComputedStyle(el).fontSize) * room / el.scrollWidth * .98))}px`;
}
const params = new URLSearchParams(location.search);
// #road plays the campaign from where it was left; modes.js knows the other battles; anything else is Agincourt on its own.
// Each battle is a fresh page, so the field is built for the place it stands in.
// Where a reload should land. The hash says so; the note in sessionStorage covers hosts that drop the hash.
const mode = (() => {
  let note = null;
  try { note = sessionStorage.getItem('yew-next'); sessionStorage.removeItem('yew-next'); } catch { /* closed */ }
  return location.hash.slice(1) || note || '';
})();
// Set when the same battle is being fought again, so its opening is kept short.
const again = (() => { try { const a = sessionStorage.getItem('yew-again'); sessionStorage.removeItem('yew-again'); return !!a; } catch { return false; } })();
const camp = mode === 'road' ? C.load() || C.newCampaign(Date.now() % 100000) : null;
const seed = +params.get('seed') || (Date.now() % 100000);
// The title and a watched battle are always at the level the game was tuned for.
const D = atLevel(camp ? C.battleOf(camp) : battleFor(mode, seed), mode && mode !== 'watch' ? honours.level() : FAIR);
const b = S.createBattle(D, { seed, deploy: !D.side });
const WAVES = D.waves.length;
const sound = new Sound();
const around = makeField(sound, b, S);     // the noise of the field beyond your own bow
const fury = makeFury(b), quake = makeQuake(() => field, fury, () => sound.muted);
const music = makeMusic(sound, D, () => screen);
// The pace the player last chose, kept from battle to battle.
const kept = (() => { try { return +localStorage.getItem('yew-speed') || 2; } catch { return 2; } })();
let field, stand, speed = kept, fieldSpeed = kept, hitT = 0, paused = false, volleyMode = false, toastT = 0, last = 0, acc = 0, clock = 0;
let screen = 'menu', tool = null, selected = null, watching = false;
// Timers on the game's own clock, so they stop while paused and can be stepped frame by frame.
let tick = 0;
const timers = [];
const later = (sec, fn) => timers.push({ at: tick + sec, fn });
const wait = sec => new Promise(r => later(sec, r));
const undo = [];
const said = new Set();
const EARLY_AT = 12;   // French still fighting when the next wave may be called early
// At Crécy the archers dug pits where the stakes would stand. The rules treat them alike; the words do not.
const PITS = !!D.pits;
document.body.classList.toggle('pits', PITS);
const TAUGHT = !!camp && firstLesson(D);     // the first battle, set out for the player and led by the hand
let tutor = null, did = {};      // the tutor (tutor.js), and what the player has done that a lesson may wait for
let french = null;      // the French side's own screens (french.js), when that is the battle
const NAMES = { archers: 'Archer company', menAtArms: 'Men-at-arms', cart: 'Arrow cart' };

function toast(text, t = 3, key = text) {
  // From your own bow only what concerns the shot is said; the rest would cover the target.
  if (stand?.state.active && key && !/^(fp-|gone|broken|standard|rising)/.test(key)) return;
  if (key && (tutor?.speaking() || said.has(key))) return;      // the tutor is not talked over
  if (key) said.add(key);
  set('toast', text); $('toast').hidden = false; toastT = t;
}

// A modal card with up to three buttons, each a [label, action] pair.
function card(over, title, html, ...buttons) {
  delete $('card').dataset.end;
  set('card-over', over); set('card-title', title);
  $('card-text').innerHTML = html;
  ['card-go', 'card-alt', 'card-alt2', 'card-alt3'].forEach((id, i) => {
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
  $('td').hidden = true;
  const c = C.load(), road = c && C.roadOf(c);
  showTitle({ fresh: !c && !honours.honours().battles,
    label: !c ? 'Play' : road ? 'Continue' : 'The roll of 1415',
    note: !c ? 'Harfleur to Agincourt, 1415' : road ? `${C.battleOf(c).name}, ${C.battleOf(c).date} · ${C.armySize(c)} men` : 'Harfleur to Calais' });
  $('again').hidden = !c;
  honours.catchUp(c, bestOf);
  hallButton($('honours-btn'), () => { $('menu').hidden = true; openHall('medals', () => { $('menu').hidden = false; hallButton($('honours-btn'), $('honours-btn').onclick); }); });
  levelButton($('level-btn'));
}
function howTo(back) {
  card('How to play', 'Field of Stakes',
    `<p><b>Before the battle</b>, place archer companies, men-at-arms, arrow carts and lines of stakes. The French come down the three tracks marked with arrows. Horses that reach the stakes at speed are impaled.</p>
     <p><b>In battle</b>, archers loose by themselves. Tap a company to give it orders: <i>Hold</i> saves arrows, <i>Rapid</i> spends them fast, <i>Volley</i> drops every arrow on one spot, and <i>Charge</i> sends the archers in with mallets once the French are spent. Broadheads cut horses and lightly armoured men; bodkins are better against plate.</p>
     <p><b>The mud</b> is deep off the tracks and pools in the hollows. Men who leave the tracks tire and slow.</p>
     <p><b>Between waves</b>, ransoms and plunder pay for arrows, stakes, new companies and better bowmen. Lose the royal standard, or two of the three parts of the line, and the battle is lost.</p>
     <p>Two fingers move the camera: drag, pinch and twist.</p>`,
    ['Back', back], ['Teach me again', () => { teachAgain(); back(); }]);
  $('card-text').insertAdjacentHTML('beforeend', '<p><i>Teach me again brings the tutors back, in each battle as you come to it. The first battle at Harfleur teaches the most.</i></p>');
}

// ---------------------------------------------------------------- placing the army
const HINTS = {
  null: 'Choose what to place, or drag a company to move it. Two fingers move the camera.',
  archers: 'Tap the ground to place an archer company: twenty men in two ranks.',
  menAtArms: 'Tap the ground to place men-at-arms. They hold the centre against the press.',
  cart: 'Tap behind the line to place an arrow cart. Its pages carry sheaves to the companies.',
  stakes: PITS ? 'Drag a line where the pits should be dug. A galloping horse goes down in them.' : 'Drag a line where the stakes should stand. Horses at speed will not pass them.',
};
function clearAll() {
  for (const c of [...b.companies]) if (!c.household) S.removePiece(b, c);
  for (const k of [...b.carts]) S.removePiece(b, k);
  S.removeStakes(b, [...b.stakes]);
}
function startDeploy() {
  screen = 'deploy'; document.body.dataset.screen = 'deploy'; b.phase = 'deploy';
  clearAll(); undo.length = 0;
  if (camp) { S.muster(b, C.hostOf(camp)); camp.stage = 'battle'; C.save(camp); }
  $('menu').hidden = true; $('td').hidden = false;
  $('deploy').hidden = false; $('cmd').hidden = true; $('council').hidden = true;
  $('historical').hidden = false; $('remove').hidden = false;
  set('ready', 'Ready');
  if (TAUGHT) { document.body.classList.add('taught'); S.historicalDeployment(b); }
  field.overlay.zones = true; field.overlay.routes = true;
  Object.assign(field.view, { x: 0, z: -14, dist: 105, pitch: .95, yaw: 0 });
  set('wave-name', 'Place the army'); set('wave-count', D.date);
  refreshDeploy();
  if (!watching) approach();
}
// A battle with ground or rules of its own explains them before the army is placed.
function opening() {
  startDeploy();         // the film waits behind the card, on its first picture
  if (PITS) { document.querySelector('[data-tool=stakes]').lastChild.textContent = 'Pits'; document.querySelector('[data-buy=stakes]').firstChild.textContent = 'Pits '; }
  card(D.date, D.endless ? `${D.name} without end` : D.title,
    (D.endless ? '<p>Hold the line for as long as you can. Each wave is stronger than the last, and every fifth is a great assault. Crowns from ransom and plunder are all you have to rebuild with.</p>' : '') + (D.how || '') + (D.endless ? '' : D.goal || ''),
    ['To the field', () => {}]);
}
function refreshDeploy() {
  const left = { archers: b.pool.archers, menAtArms: b.pool.menAtArms, cart: b.pool.cart, stakes: S.stakesLeft(b) };
  for (const btn of all('[data-tool]')) {
    btn.querySelector('span').textContent = btn.dataset.left = left[btn.dataset.tool];
    btn.classList.toggle('on', tool === btn.dataset.tool);
    // In the council only what is still in hand can be placed.
    btn.hidden = (screen === 'council' && !left[btn.dataset.tool]) || (btn.dataset.tool === 'stakes' && !b.stakeTotal) || (btn.dataset.tool === 'menAtArms' && !!b.late?.menAtArms.length);
  }
  document.body.classList.toggle('hands', screen === 'council' && inHand());
  $('undo').disabled = !undo.length;
  $('remove').disabled = !selected || !!selected.household;
  set('deploy-hint', selected && !tool ? `${describe(selected)}. Drag it to move${screen === 'deploy' ? ', or remove it' : ''}.` : HINTS[tool]);
  $('ready').disabled = !!S.deployReady(b);
  if (screen === 'council') refreshCouncil();
}
// Anything still to be placed before the horn.
const inHand = () => Object.values(b.pool).some(n => n > 0) || (b.stakeTotal && S.stakesLeft(b) > 0);
function describe(p) {
  if (!p) return '';
  if (p.piece === 'cart') return `Arrow cart, ${Math.floor(p.arrows).toLocaleString()} arrows`;
  if (p.household) return D.standard.label;
  if (p.name) return `${p.name}’s ${p.shire} ${p.unit === 'archers' ? (p.rank === 'archer' ? 'archers' : RANKS[p.rank].name.toLowerCase()) : 'men-at-arms'}${p.season ? `, ${SEASONS[p.season].name.toLowerCase()}` : ''}`;
  const n = b.companies.filter(c => c.unit === p.unit && !c.household).indexOf(p) + 1;
  return `${p.unit === 'archers' ? RANKS[p.rank].name : NAMES[p.unit]} ${n}`;
}
function select(p) {
  selected = p && !p.household ? p : null;
  if (screen === 'battle') tray(!!selected && selected.unit === 'archers');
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
    toast(PITS ? 'The Prince’s line along the top of the ridge, with pits dug across the slope in front.' : b.stakeTotal ? 'Archers on the wings and between the divisions, stakes in front of every archer company.' : 'Archers on the wings, men-at-arms in the centre. There are no stakes yet.', 3.5, null);
  };
  $('ready').onclick = () => {
    if (screen === 'council') {
      const men = b.pool.archers + b.pool.menAtArms;
      if (men && !said.has('men-left' + b.wave)) { said.add('men-left' + b.wave); return toast(`${men > 1 ? men + ' companies are' : 'A company is'} not in the line yet. Place ${men > 1 ? 'them' : 'it'}, or sound the horn again to go without.`, 4, null); }
      return soundHorn();
    }
    const why = S.deployReady(b);
    if (why) return toast(why, 2.5, null);
    const out = b.pool.archers + b.pool.menAtArms, carts = b.pool.cart;
    if ((out || carts) && !said.has('hands-left')) {
      said.add('hands-left');
      return toast(`${[out && `${out} ${out > 1 ? 'companies' : 'company'}`, carts && `${carts} arrow ${carts > 1 ? 'carts' : 'cart'}`].filter(Boolean).join(' and ')} not placed yet. Tap Ready again to fight without.`, 4, null);
    }
    if (S.stakesLeft(b) > 20 && !said.has('stakes-left')) {
      said.add('stakes-left');
      return toast(PITS ? `${S.stakesLeft(b)} pits are still to be dug. Tap Ready again to go without them.` : `${S.stakesLeft(b)} stakes are still in the carts. Tap Ready again to go without them.`, 3.5, null);
    }
    b.phase = 'between';
    openCouncil();
    if (TAUGHT) soundHorn();        // nothing to buy or mend yet, so the first lesson is the fight
  };
}
function ghostFor(p) {
  if (!tool || tool === 'stakes' || !p) return null;
  const def = ENGLISH[tool];
  const w = def.men ? Math.ceil(def.men / def.ranks) * def.spacing + 1 : 3, d = def.men ? 3.2 : 4;
  return { x: p.x, z: p.z, w, d, face: Math.max(-.35, Math.min(.35, p.x / 190)), ok: !S.canPlace(b, tool, p.x, p.z) };
}

// ---------------------------------------------------------------- the council before each wave
function openCouncil(summary = '', after = '') {
  leaveBow();
  screen = 'council'; document.body.dataset.screen = 'council'; endCine(true); tool = null; undo.length = 0;
  volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  const w = D.waves[b.wave + 1];
  $('cmd').hidden = true; $('tray').hidden = true; $('who').hidden = true;
  $('deploy').hidden = false; $('council').hidden = false;
  $('historical').hidden = true; $('remove').hidden = true;
  set('ready', 'Sound the horn');
  field.overlay.zones = !watching; field.overlay.routes = true;
  set('wave-name', `Before wave ${b.wave + 2}`); set('wave-count', D.endless ? `${b.frenchLost} felled` : `${WAVES - b.wave - 1} still to come`);
  set('council-over', `Wave ${b.wave + 2}${D.endless ? '' : ` of ${WAVES}`}: ${w.name}`);
  if (D.endless) tidy(b);
  $('council-text').textContent = '';
  const d = H.decisionFor(b);
  $('council').classList.toggle('asking', !!d); $('council').classList.toggle('solemn', !!d?.solemn);
  document.body.classList.toggle('asking', !!d); $('ask').hidden = !d;
  if (d) return ask(d, summary);
  if (after) { const s = document.createElement('span'); s.className = 'after'; s.textContent = after; $('council-text').append(s); }
  if (summary) { const s = document.createElement('span'); s.className = 'sum'; s.textContent = summary + gone() + ' '; $('council-text').append(s); }
  $('council-text').append(w.herald);
  if (w.history && !after) { const h = document.createElement('span'); h.className = 'lore'; h.textContent = w.history; $('council-text').append(h); }
  { const s = document.createElement('span'); s.className = 'warn'; $('council-text').append(s); }
  // The sheet covers the lower half of a phone, so the line is framed in the upper half.
  Object.assign(field.view, { x: 0, z: -14, dist: 105, pitch: .95, yaw: 0 });
  select(null);
  framed = ''; frameLine();
}
// Companies wiped out since the last council. No crowns can fill their ranks again.
const mourned = new Set();
function gone() {
  const lost = b.companies.filter(c => c.men <= 0 && !c.household && !mourned.has(c.id));
  lost.forEach(c => mourned.add(c.id));
  // A part of the line that starts the next wave open is worse news than the names of the dead.
  const parts = ['left', 'centre', 'right'], open = S.danger(b).broken.map(i => parts[i]);
  const gap = open.length ? ` The ${open.join(' and the ')} of your line is as good as broken. ${S.sells(b, 'archers') ? 'Put a new company there' : 'Move a company there'}. If one more part gives way, the battle is lost.` : '';
  if (!lost.length) return gap;
  const who = lost.length === 1 && lost[0].name ? `${lost[0].name}’s company is` : lost.length === 1 ? `${lost[0].unit === 'archers' ? 'An archer company' : 'A company of men-at-arms'} is` : `${lost.length} companies are`;
  return ` ${who} gone to the last man${S.sells(b, 'archers') ? '. Only a new company can fill the gap' : ''}.${gap}`;
}
// On a phone the sheet covers the lower half, more or less of it as the words come and go.
// The camera is set so that the line stands in the middle of what is left.
let framed = '';
const viewKey = v => [v.x, v.z, v.dist, v.pitch, v.yaw].map(n => n.toFixed(1)).join();
function frameLine() {
  if (!portrait() || watching) return;
  // Once the player has moved the camera it is theirs.
  if (framed && viewKey(field.view) !== framed) return;
  const line = b.companies.filter(c => c.men > 0 && !c.household), top = 112, room = $('council').getBoundingClientRect().top - top;
  if (!line.length || room < 40) return;
  const v = field.view, z = line.reduce((n, c) => n + c.z, 0) / line.length;
  v.dist = 128; v.pitch = .95;
  // Metres of ground to a pixel, straight up the middle of the page.
  const step = 2 * v.dist * Math.tan(27.5 * Math.PI / 180) / innerHeight / Math.sin(v.pitch);
  v.z = z + (innerHeight / 2 - (top + room / 2)) * step;
  framed = viewKey(v);
}
new ResizeObserver(() => { if (screen === 'council' && !$('council').hidden && !$('council').classList.contains('asking') && framed) frameLine(); }).observe($('council'));
// A decision Henry faced. The council waits for the player's answer, then says what he did.
function ask(d, summary) {
  field.overlay.zones = field.overlay.routes = false;
  set('council-over', d.title);
  $('council-text').textContent = H.wordsOf(b, d);
  $('ask').textContent = '';
  d.options.forEach((o, i) => {
    const btn = document.createElement('button'), name = document.createElement('b'), what = document.createElement('small');
    name.textContent = o.label; what.textContent = o.effect; btn.append(name, what);
    btn.onclick = () => answer(d, i, summary);
    $('ask').append(btn);
  });
  look(0, d.solemn ? 26 : 0, d.solemn ? 84 : 130, d.solemn ? .8 : .7);
  select(null);
}
function answer(d, i, summary = '') {
  if (!H.decide(b, d, i)) return;
  if (!d.solemn) sound.cue(0);
  if (b.march) return walkForward(() => openCouncil(summary, d.after));
  openCouncil(summary, d.after);
}
// The line walks into bowshot: the camera goes with the archers until the stakes are in again.
let walking = null;
function walkForward(then) {
  $('council').hidden = $('deploy').hidden = true; document.body.classList.add('cine');
  walking = { t: 0, then }; field.fly(.8);
  banner('The archers pull up their stakes', 'Forward', '', 3); sound.cue(1); buzz([30, 200, 30, 200, 30]);
}
function walkFrame(dt) {
  if (!walking) return;
  const w = walking, line = b.standard.z;
  w.t += dt;
  const on = w.done === undefined && H.march(b, w.t > .7 ? dt : 0);
  if (!on && w.done === undefined) { w.done = w.t; sound.hit(0, 4, true); buzz(60); }
  const u = Math.min(1, w.t / 6);
  field.shot = { x: -31 + u * 5, y: 1.9 + u * 1.6, z: line - 8 + u * 2, yaw: .75 - u * .08, pitch: -.03 - u * .07, fov: portrait() ? 56 : 38 };
  if (w.done !== undefined && w.t > w.done + 1.5) {
    walking = null; field.shot = null; field.fly(1); document.body.classList.remove('cine'); w.then();
  }
}
function refreshCouncil() {
  const arrows = S.summary(b).arrowsLeft, warn = $('council-text').querySelector('.warn');
  if (warn) warn.textContent = arrows >= 4000 ? '' : ` Only ${arrows.toLocaleString()} arrows are left${S.sells(b, 'arrows') ? ': a big wave can spend 4,000.' : ', and there are no more to be had on the road.'}`;
  for (const btn of all('[data-buy]')) {
    if (!S.sells(b, btn.dataset.buy === 'refill' ? 'reinforce' : btn.dataset.buy) || (btn.dataset.buy === 'stakes' && !b.stakeTotal)) { btn.hidden = true; continue; }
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
  // With no company chosen, offer the next one worth training, so crowns are never idle for want of a tap.
  const c = selected || b.companies.filter(k => S.upgradesFor(b, k).some(u => u.afford)).sort((p, q) => (p.rank !== 'archer') - (q.rank !== 'archer') || q.men - p.men)[0];
  const note = text => { const p = document.createElement('p'); p.className = 'hint'; p.textContent = text; box.append(p); };
  if (!c || c.piece === 'cart') return note(`Tap a company on the field to train it${S.sells(b, 'reinforce') ? ' or fill its ranks' : '. No fresh men can reach you here'}.`);
  note(`${describe(c)}: ${c.men} of ${c.start} men.${selected ? '' : ' Tap another company to train that one.'}`);
  const add = (html, ok, go) => {
    const btn = document.createElement('button');
    btn.innerHTML = html; btn.disabled = !ok; btn.onclick = go;
    box.append(btn);
  };
  for (const u of S.upgradesFor(b, c)) {
    add(`${u.name} <em>${u.cost}</em><small>${u.blurb}</small>`, u.afford,
      () => { if (S.upgrade(b, c, u.id)) { count('trained'); toast(`Trained as ${u.name.toLowerCase()}.`, 2, null); refreshDeploy(); } });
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
  if (men) count('refill');
  toast(men ? `${men} fresh men from the baggage guard fill the ranks.` : 'Not enough crowns.', 2.5, null);
  refreshDeploy();
}
function bindCouncil() {
  for (const btn of all('[data-buy]')) btn.onclick = () => {
    const item = btn.dataset.buy;
    if (item === 'refill') return refillAll();
    if (!S.buy(b, item)) return toast(item === 'arrows' ? 'Every arrow cart is lost.' : 'Not enough crowns.', 2, null);
    select(null);
    if (item === 'archers') { tool = 'archers'; toast('Tap the ground to place the new company. ' + (PITS ? 'It has pits to dig.' : 'Its stakes are in the carts.'), 3, null); }
    if (item === 'stakes') { tool = 'stakes'; toast(PITS ? 'Drag a line to dig the new pits.' : 'Drag a line to plant the new stakes.', 2.5, null); }
    if (item === 'arrows') toast('A thousand arrows come up from the baggage.', 2, null);
    refreshDeploy();
  };
}
function setWaveTitle() {
  const w = D.waves[b.wave];
  set('wave-name', w.name); set('wave-count', `Wave ${b.wave + 1}${D.endless ? '' : ` of ${WAVES}`}`);
  waveMen = w.groups.reduce((n, g) => n + g.count, 0);
  fit($('wave-name'));
}
let waveMen = 1, bannerT = 0;
// A title across the field: the name of a wave as it opens, and how it ended.
function banner(over, title, line = '', sec = 2.6) {
  const [o, t, p] = $('banner').children;
  o.textContent = over; t.textContent = title; p.textContent = line; fit(t); $('fp-streak').textContent = '';
  $('banner').classList.add('on'); bannerT = sec;
}

// The opening of a wave: for a few seconds the camera stands in front of the French as they come on.
const roman = n => [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, t]) => { while (n >= v) { s += t; n -= v; } return s; }, '');
let cine = null;
function openWave() {
  const w = D.waves[b.wave];
  banner(`Wave ${roman(b.wave + 1)}`, w.name, '', 3.2);
  sound.cue(1); buzz(60); battery(); around.waveOpens();
  cine = { t: 0, for: 3.2, group: null };
}
// At Harfleur the great guns speak as each wave opens.
function battery() {
  field.scenery.fire?.(x => { sound.boom(x / 20); field.shake = Math.min(1, field.shake + .55); buzz(70); });
}
// The first sight of a field: a short film of it with both armies drawn up (opening.js). A battle fought
// again shows only the last shot. `then` is what follows it.
let sight = null;
function approach(then = () => { if (!TAUGHT) toast(D.hint, 5); }) {
  sight = makeOpening({ D, seed, host: camp && C.hostOf(camp), field, root: $('td'), brief: again, tall: portrait,
    onStart: () => { sound.cue(1); around.waveOpens(); }, onGuns: battery,
    done: () => { sight = null; if (!french) field.overlay.zones = field.overlay.routes = true; then(); } });
  if (!sight) return then();
  field.overlay.zones = field.overlay.routes = false;
}
const endSight = () => sight?.end();
const sightFrame = dt => sight?.tick(dt);
function endCine(quick = false) {
  if (!cine) return;
  cine = null; field.shot = null;
  field.fly(quick ? .5 : 1.1);
  document.body.classList.remove('cine');
}
function cineFrame(dt) {
  if (!cine) return;
  cine.t += dt;
  if (!cine.group) cine.group = b.groups.find(g => g.wave === b.wave && !g.rear && g.alive > 0);
  const g = cine.group;
  if (g) {
    let lead = null;
    for (const a of g.agents) if (S.isActive(a) && (!lead || a.z > lead.z)) lead = a;
    if (lead) {
      if (!cine.x) { cine.x = lead.x; cine.z = lead.z; cine.side = lead.x > 0 ? -1 : 1; field.fly(.9); }
      // Stand off to one side and let them come past.
      const u = cine.t / cine.for, ahead = D.gate ? 21 : g.mounted ? 26 : 13;
      const x = cine.x + cine.side * (5.5 - u * 1.5), z = cine.z + ahead - u * 2, p = field.at(lead);
      cine.lx = cine.lx === undefined ? p.x : cine.lx + (p.x - cine.lx) * Math.min(1, dt * 3);
      const dz = z - Math.min(p.z - 1, z - 4);
      field.shot = { x, y: 2.1 + u * .5, z, yaw: Math.atan2(-(cine.lx - x), dz), pitch: -.03, fov: innerWidth < innerHeight * .9 ? 48 : 34 };
      document.body.classList.add('cine');
    }
  }
  if (cine.t > cine.for) endCine();
}
function soundHorn() {
  if (H.decisionFor(b) || walking) return;
  $('deploy').hidden = true; $('council').hidden = true; $('cmd').hidden = false;
  field.overlay.zones = false; field.overlay.routes = false; field.overlay.ghost = field.overlay.line = null;
  tool = null; screen = 'battle'; document.body.dataset.screen = 'battle'; select(null);
  S.startWave(b); setWaveTitle(); openWave();
  Object.assign(field.view, { x: 0, z: -40, dist: 110, pitch: .8, yaw: 0 });
}
function callEarly() {
  if (!S.canCallEarly(b)) return;
  S.startWave(b); setWaveTitle(); sound.cue(1); around.waveOpens(); banner(`Wave ${roman(b.wave + 1)}`, D.waves[b.wave].name);
  toast(`${D.waves[b.wave].name}: they come on early. ${D.waves[b.wave].herald.split('. ')[0].replace(/\.$/, '')}.`, 6, null);
}

// ---------------------------------------------------------------- end and pause
function finish() {
  leaveBow();
  screen = 'end'; document.body.dataset.screen = 'end'; endCine(true);
  const s = S.summary(b), won = b.result === 'victory';
  if (camp) finishRoad(s, won);
  else if (D.endless) finishEndless(s);
  else finishAlone(s, won);
  earned(s, !won && !D.endless);
  ending(won);
}
// The painting at the head of the last card (ui.css).
function ending(won) { $('card').dataset.end = (D.side === 'french' ? 'french-' : '') + (won ? 'victory' : 'defeat'); }
// What the battle earned, on its last card (honours.js, halls.js): first after a win, last after a defeat.
function earned(s, lost) {
  if (watching) return;
  const got = honours.record(b, { s, own: stand.state, mode, camp });
  if (camp) C.save(camp);
  $('card-text')[lost ? 'append' : 'prepend'](spoils(got, lost));
}
function finishAlone(s, won) {
  card(won ? `Victory · ${D.date}` : 'Defeat', won ? 'The French army is broken' : 'The line is broken',
    `${won ? '' : why()}<p>${won ? `All ${WAVES} waves beaten.` : `You held through ${b.wave} of ${WAVES} waves.`}
     ${s.frenchLost} of ${s.frenchStart} French killed, routed or captured, ${s.captured} of them held for ransom.
     The English lost ${s.englishLost} men.</p>
     ${stand.state.shots ? `<p>You loosed ${stand.state.shots} arrows from your own bow and hit with ${stand.state.hits}, bringing down ${stand.state.kills}${s.leaders ? ` and ${s.leaders} of the men who led the attacks` : ''}. ${stand.state.perfects} left the string at the perfect moment.</p>` : ''}
     <p>${Math.round(s.arrowsUsed).toLocaleString()} arrows loosed. ${PITS ? `${s.impaled} horses went down in the pits.` : `${s.impaled} horses impaled on the stakes.`} ${s.earned} crowns won in ransom and plunder.</p>
     ${won ? `<p><i>${D.won}</i></p>` : ''}${beside(H.decisions(b))}`,
    ...(watching ? [['Play it yourself', restart], ['Watch again', () => goTo('watch')]] : [['Fight again', restart]]),
    ['Title', quit]);
}
// Why the battle was lost, and one thing to try.
function why() {
  if (!b.standard.alive) return `<p>The French reached ${D.standard.label.replace(/^The/, 'the')} and cut the guard down. However many men are left elsewhere, that ends the battle. ${D.shop && !b.stakeTotal ? 'With no stakes to stop them, draw your companies in close around it, with the men-at-arms outermost.' : 'Close the gaps in front of it, and keep a company or two near.'}</p>`;
  const parts = ['left', 'centre', 'right'], gone = S.danger(b).broken.map(i => parts[i]);
  return `<p>${gone.length > 1 ? `The ${gone.slice(0, -1).join(', the ')} and the ${gone.at(-1)} of your line were` : 'Your line was'} broken. When two of its three parts are gone, the battle is lost. ${S.sells(b, 'reinforce') ? 'Fill the ranks of the thinnest companies between waves.' : 'Put your fullest companies where the paths meet the line.'}</p>`;
}
// A battle without end is always lost at last. What counts is how long the line stood.
function finishEndless(s) {
  const score = { waves: b.wave, felled: s.frenchLost }, beat = keepBest(mode, score, D.level);
  card(D.name + ' without end', beat ? (beat.waves ? 'Your best yet' : 'The line is broken') : 'The line is broken',
    `<p class="score"><b>${score.waves}</b> ${score.waves === 1 ? 'wave' : 'waves'} held</p>
     <p>${s.frenchLost} French beaten, ${s.captured} of them held for ransom. You lost ${s.englishLost} men and loosed ${Math.round(s.arrowsUsed).toLocaleString()} arrows.${beat?.waves ? ` Your best before was ${beat.waves}.` : ''}</p>
     <p><i>No such battle was fought. The men, their arms and the ground are drawn from the real one.</i></p>`,
    ['Try again', restart], ['Title', quit]);
}
// The end of a battle on the campaign: who is left, and on down the road. A lost battle can be fought again.
function finishRoad(s, won) {
  const chose = H.decisions(b);
  const more = won ? 0 : C.regroup(camp);
  if (more) C.save(camp);
  if (!won) return card(D.name, b.standard.alive ? 'The line is broken' : D.standard.fell.replace(/\.$/, ''),
    `${why()}<p>You held through ${b.wave} of ${WAVES} waves. ${s.frenchLost} of ${s.frenchStart} French were beaten.</p><p>Your companies are kept as they were before the battle${more ? `, and ${more} stragglers have come in to join them` : ''}.</p>`,
    ['Fight it again', restart], ['Title', quit]);
  const report = C.settle(camp, b); camp.beside = [...(camp.beside || []), ...chose]; C.save(camp);
  const rose = report.filter(r => r.rose).length, back = report.reduce((n, r) => n + r.back, 0);
  card(D.date, D.name + (D.id === 'agincourt' ? ' is won' : ' is held'),
    `<p>${D.won}</p><p>${s.englishLost} of your men fell${back ? `, and ${back} of them are only hurt and will march` : ''}. ${s.frenchLost} French beaten, ${s.captured} held for ransom.${rose ? ` ${rose} ${rose > 1 ? 'companies are' : 'company is'} more seasoned for it.` : ''}</p>${ownBow(camp.log.at(-1).own)}${beside(chose)}`,
    [camp.stage === 'done' ? 'On to Calais' : 'Back to the road', () => goTo('road')], ['Title', quit]);
  $('card-text').append(roll(camp, report));
}
// What the player chose, beside what Henry did.
const beside = list => (list.length ? `<div class="beside"><h3>You</h3><h3>${D.king || 'Henry'}</h3>${list.map(d => `<div>${d.yours}</div><div>${d.henry}</div>`).join('')}</div>` : '');
const ownBow = o => (o?.kills ? `<p>With your own bow you loosed ${o.shots} arrows and brought down ${o.kills}.</p>` : '');
// After Calais: the whole campaign on one page.
function chronicle() {
  const sum = k => camp.log.reduce((n, l) => n + l[k], 0), best = [...camp.companies].sort((p, q) => q.kills - p.kills)[0];
  card('Harfleur to Calais', 'The roll of 1415', `<p>${C.armySize(camp)} men reach Calais, under captains who landed with ${camp.companies.reduce((n, k) => n + k.start, 0)}. They loosed ${sum('arrows').toLocaleString('en-GB')} arrows and beat ${sum('french').toLocaleString('en-GB')} French, ${sum('captured')} of them taken for ransom.</p><p>${best.name}’s ${best.shire} men brought down the most: ${best.kills}.</p>${beside(camp.beside || [])}`,
    ['Title', quit], ['March again', () => { C.forget(); goTo('road'); }]);
  $('card-text').append(roll(camp));
}
// A fresh battle is a reload; the hash skips the title.
function goTo(next, over = false) {
  try { if (over) sessionStorage.setItem('yew-again', '1'); sessionStorage.setItem('yew-next', next); } catch { /* closed */ }
  leave(() => { location.hash = next; location.reload(); });
}
function restart() { goTo(camp ? 'road' : isMode(mode) ? mode : 'play', true); }
function quit() { leave(() => { history.replaceState(null, '', location.pathname + location.search); location.reload(); }); }
// The page goes dark before it is changed for another.
function leave(go) { document.body.classList.add('leaving'); setTimeout(go, 300); }
function pause() {
  if (screen === 'menu' || screen === 'road' || screen === 'end' || !$('card').hidden) return;
  paused = true;
  const w = D.waves[Math.max(0, b.wave)];
  card('Paused', screen === 'battle' ? w.name : `${D.name}, ${D.date}`, `<p>The battle waits for you.</p>${(f => `<p class="fact-note">${esc(f.text)}<small>${esc(f.source)}</small></p>`)(pick(LOADING_FACTS))}`,
    ['Resume', () => { paused = false; }], [sound.muted ? 'Sound: off' : 'Sound: on', () => { setMute(!sound.muted); paused = false; pause(); }], ['Start again', restart], ['Title', quit]);
  $('card-text').append(music.slider(), quake.toggle());
}

// ---------------------------------------------------------------- battle HUD
function target() { return selected && selected.unit === 'archers' && selected.men > 0 ? selected.id : 'all'; }
function refreshOrders() {
  const t = target(), pick = t === 'all' ? b.companies.find(c => c.unit === 'archers' && c.men > 0) : selected;
  for (const o of all('[data-order]')) o.classList.toggle('on', !!pick && pick.order === o.dataset.order && !volleyMode);
  set('head', pick && pick.arrowhead === 'bodkin' ? 'Bodkin' : 'Broadhead'); $('head').dataset.head = pick?.arrowhead || 'broadhead';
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
  if (screen === 'menu' || screen === 'road') return;
  if (french) { if (screen === 'battle') french.hud(); return; }
  const s = S.summary(b);
  set('gold', String(s.gold));
  set('arrows', s.arrowsLeft.toLocaleString());
  set('men', `${s.men}/${s.start}`);
  set('french', String(s.french));
  $('french-chip').hidden = $('wave-bar').hidden = screen !== 'battle';
  if (screen === 'council' && $('gold').dataset.last !== String(s.gold)) { $('gold').dataset.last = String(s.gold); refreshCouncil(); }
  if (screen !== 'battle') { $('breath').hidden = true; return; }
  const coming = b.pending.reduce((n, p) => n + p.count, 0);
  $('wave-bar').firstElementChild.style.transform = `scaleX(${Math.min(1, (s.french + coming) / waveMen)})`;
  $('stats').classList.toggle('low', s.arrowsLeft < 1200);
  $('bow-btn').disabled = !archerCompanies().length;
  const near = D.mud ? H.press(b) : null;
  $('charge').disabled = !S.meleeAvailable(b) && !near?.near;
  breathBar(near);
  refreshOrders();
  suggest(s);
  flanks();
  if (s.arrowsLeft < 800 && b.wave < WAVES - 1) toast(S.sells(b, 'arrows') ? 'Arrows are running short. Buy more before the next wave.' : 'Arrows are running short, and no more can reach you here. Hold fire on far targets.', 4, 'short' + b.wave);
}

// What the mud is doing to the men in plate: a bar that drains as they wade towards the line.
function breathBar(p) {
  const show = !!p && p.dist < 130;
  $('breath').hidden = !show;
  if (!show) return;
  const [, bar, word] = $('breath').children;
  bar.firstElementChild.style.transform = `scaleX(${Math.max(.03, p.breath / 100)})`;
  if (word.textContent !== p.word) word.textContent = p.word;
  $('breath').classList.toggle('spent', p.word === 'Spent');
  if (p.near && p.word !== 'Spent') toast('The mud is wearing them down. Charge now and they can still fight; wait, and they can hardly stand.', 4.5, 'mud');
}
// The archers go in: on spent men if there are any, or else on whoever is wading up.
function charge() {
  const p = D.mud ? H.press(b) : null, early = !S.meleeAvailable(b);
  if (!S.meleeCharge(b, target(), p?.near ? p.group : null)) return;
  toast(early && p.word !== 'Spent' ? 'The archers run out to meet them, and the French still have breath to fight.' : 'The archers drop their bows and go in with mallets and swords.', 3, null);
}
// ---------------------------------------------------------------- the orders that matter now
// Two buttons at most, each an order the field is asking for this moment. Everything else is in the
// tray behind the orders button. A button keeps its place while its order still makes sense, and
// ignores taps for a moment after it changes, so a thumb never hits an order that has just moved.
const ACTS = {
  charge: { label: 'Charge!', why: D.mud ? 'They are spent in the mud' : 'They are spent', hot: true, go: () => charge() },
  recall: { label: 'Fall back', why: PITS ? 'Back behind the pits' : 'Back behind the stakes', hot: true, go: () => S.recall(b, target()) },
  volley: { label: 'Volley', why: 'On the horsemen', hot: true, go: () => autoVolley(a => a.mounted) },
  volleyFoot: { label: 'Volley', why: 'On the men in front', go: () => autoVolley() },
  loose: { label: 'Loose!', why: 'They are close enough', hot: true, go: () => S.setOrder(b, target(), 'atWill') },
  hold: { label: 'Hold fire', why: 'Plate turns arrows this far off', go: () => S.setOrder(b, target(), 'hold') },
  bodkin: { label: 'Bodkins', why: 'Points for plate armour', go: () => S.setArrowhead(b, target(), 'bodkin') },
  broadhead: { label: 'Broadheads', why: 'For horses and light men', go: () => S.setArrowhead(b, target(), 'broadhead') },
  rapid: { label: 'Rapid', why: 'Shoot faster while they are near', go: () => S.setOrder(b, target(), 'rapid') },
  guns: { label: 'Fire the guns', why: 'Once in each wave', hot: true, go: () => { if (!fireGuns(b)) toast('Nothing is close enough for the guns.', 2, null); } },
  early: { label: 'Next wave now', why: `+${ECONOMY.earlyBonus + ECONOMY.waveBonus} crowns, but no council`, go: () => callEarly() },
};
function autoVolley(want) {
  const p = S.volleyTarget(b, want);
  const n = p && S.volleyAt(b, p.x, p.z);
  if (!n) return toast('No company is ready to loose.', 2, null);
  const z = zoneAt(p); field.showZone(p, z.a, z.w, z.yaw); later(2, () => { if (!volleyMode) field.showZone(null); });
}
function wanted(s) {
  const list = [], arch = b.companies.filter(c => c.unit === 'archers' && c.men > 0 && c.state === 'line');
  const p = D.mud ? H.press(b) : null;
  // Charging men who still have breath is the player's own gamble, on the Charge button. It is never advised.
  const fresh = p?.near && p.word !== 'Spent';
  if (S.meleeAvailable(b) && arch.length && !fresh) list.push('charge');
  else if (p && p.word !== 'Spent' && b.companies.some(c => c.unit === 'archers' && c.state === 'melee')) list.push('recall');
  else if (p?.near && arch.length && !fresh) list.push('charge');
  let horse = 0, plate = 0, light = 0, near = 999, nearPlate = 999, riders = 0;
  for (const a of b.agents) {
    if (!S.isActive(a) || a.state === 'rout' || a.state === 'down' || a.group.rear) continue;
    const d = -a.z;
    near = Math.min(near, d);
    if (a.mounted) { horse++; if (d > 35 && d < 150) riders++; }
    else if (a.def.armour === 'plate') { plate++; nearPlate = Math.min(nearPlate, d); }
    else light++;
  }
  const lead = target() === 'all' ? arch[0] : selected;
  if (lead && arch.length) {
    const only = plate && !horse && !light;
    if (lead.order === 'hold' && (!only || nearPlate < 90)) list.push('loose');
    if (riders > 3 && S.volleyReady(b)) list.push('volley');
    if (plate > horse + light && lead.arrowhead !== 'bodkin') list.push('bodkin');
    if (horse + light > plate && lead.arrowhead === 'bodkin') list.push('broadhead');
    if (only && nearPlate > 100 && lead.order !== 'hold') list.push('hold');
    if (near < 60 && near > 8 && lead.order === 'atWill' && lead.stamina > 14 && s.arrowsLeft > 2500) list.push('rapid');
    // A volley at plate far off, or with the last sheaves, is arrows thrown away.
    if (!riders && near < 150 && near > 20 && S.volleyReady(b) && lead.order !== 'hold' && !(only && nearPlate > 100) && (s.arrowsLeft > 1500 || near < 70)) list.push('volleyFoot');
  }
  if (gunsReady(b) && near < D.guns.range * .75 && near > 25) list.splice(list[0] === 'charge' ? 1 : 0, 0, 'guns');
  // Only offer the next wave once this one is nearly beaten, not while the field is still full.
  // It takes the second button at best: it is a gamble, not advice.
  // With a part of the line gone or nearly gone the council is worth more than the crowns.
  const risk = S.danger(b);
  if (S.canCallEarly(b) && s.french <= EARLY_AT && !H.decisionFor(b) && !risk.broken.length && risk.line.every(p => p === null || p > .5)) list.splice(1, 0, 'early');
  return list;
}
const acts = [{ key: null, since: -9 }, { key: null, since: -9 }];
// Advice that would undo what the player has only just done has to wait: seconds after each order.
const UNDOES = { bodkin: ['broadhead', 9], broadhead: ['bodkin', 9], hold: ['loose', 4], loose: ['hold', 9], charge: ['recall', 7], recall: ['charge', 6] };
const quiet = {};
const DEAD = new Set(['charge', 'early']);   // these do nothing once their moment has passed
const usable = k => k === 'guns' ? gunsReady(b) : k.startsWith('volley') ? S.volleyReady(b) : !DEAD.has(k);
const settled = {};      // how long each order has made sense without a break
function suggest(s) {
  const now = wanted(s);
  for (const k in settled) if (!now.includes(k)) delete settled[k];
  for (const k of now) settled[k] ??= tick;
  // Apart from the pressing orders, one is offered only when it has made sense for a moment.
  const list = now.filter(k => tick >= (quiet[k] || 0) && (ACTS[k].hot || tick - settled[k] >= .8));
  acts.forEach((slot, i) => {
    const other = acts[1 - i].key, top = list[0] && list[0] !== slot.key && list[0] !== other;
    // A pressing order takes the first button.
    const urgent = top && i === 0 && ACTS[list[0]].hot;
    const keep = slot.key && list.includes(slot.key) && !(urgent && tick - slot.since > 1.8);
    // Once offered it stays long enough to be read and tapped, unless something pressing takes its place.
    if (keep || (slot.key && !urgent && tick - slot.since < 2.2 && usable(slot.key)) || (slot.key && tick - slot.since < .5)) return;
    const next = list.find(k => k !== other) || null;
    if (next === slot.key) return;
    slot.key = next; slot.since = tick;
    const btn = document.querySelectorAll('#now .act')[i], a = ACTS[next];
    btn.hidden = !a;
    if (!a) return;
    btn.dataset.act = next;
    btn.querySelector('b').textContent = a.label; btn.querySelector('small').textContent = a.why;
    btn.classList.toggle('hot', !!a.hot);
    btn.style.animation = 'none'; void btn.offsetWidth; btn.style.animation = '';
  });
}
function act(i) {
  const slot = acts[i];
  if (!slot.key || tick - slot.since < .3) return;
  const go = ACTS[slot.key].go, undo = UNDOES[slot.key];
  if (undo) quiet[undo[0]] = tick + undo[1];
  count(slot.key);
  slot.key = null; slot.since = tick - 1;
  document.querySelectorAll('#now .act')[i].hidden = true;
  sound.cue(0); buzz(15);
  go();
}
// The camera follows one fight. When the other wing is attacked out of sight, say so at that edge.
// The standard is what the battle turns on, so danger there is always called.
let flankAt = 0;
function flanks() {
  if (tick < flankAt) return;
  flankAt = tick + .4;
  const peril = S.danger(b), near = peril.standard > 2;
  $('flank-c').hidden = !near;
  if (near) {
    const text = `The French are at ${D.standard.guns ? 'the guns' : D.id === 'bethencourt' ? 'the causeway' : 'the banners'}`;
    if ($('flank-c').textContent !== text) $('flank-c').firstElementChild.textContent = text;
    $('flank-c').onclick = () => { look(b.standard.x, b.standard.z, 70, .85); camTouched = tick + 2; };
  }
  const parts = ['left', 'centre', 'right'];
  for (const i of peril.broken) toast(`The ${parts[i]} of the line is broken. Lose one more part and the battle is lost.`, 4.5, 'gone' + b.wave + i);
  const hit = { l: null, r: null }, foes = b.agents.filter(a => S.isActive(a) && a.state !== 'rout' && a.state !== 'down');
  for (const c of b.companies) {
    if (c.men <= 0 || c.state === 'broken') continue;
    if (foes.filter(a => Math.hypot(a.x - c.x, a.z - c.z) < 18).length < 2) continue;
    const p = field.screen(c.x, 1, c.z);
    if (p && p.x < -10) hit.l = c; else if (p && p.x > innerWidth + 10) hit.r = c;
  }
  for (const k of ['l', 'r']) { $('flank-' + k).hidden = !hit[k]; if (hit[k]) $('flank-' + k).querySelector('b').textContent = ['Left wing', 'Centre', 'Right wing'][hit[k].sector]; $('flank-' + k).onclick = () => { if (hit[k]) { look(hit[k].x, -16, 75, .8); camTouched = tick + 3; } }; }
}

// ---------------------------------------------------------------- the leader to bring down
let pinned = null;
function leaderFrame() {
  if (french) return;
  if (screen === 'battle' && b.phase === 'battle' && !cine) S.callLeader(b);
  S.watchLeader(b);
  const a = b.leader, pin = $('leader-pin');
  const st = stand.state, own = st.active && st.lock !== a && !st.follow && st.followT <= 0;
  let p = a && (own || !st.active) && !cine && screen === 'battle' ? (q => field.screen(q.x, a.mounted ? 4 : 3.2, q.z))(field.at(a)) : null;
  // From your own bow the pin waits at the edge of the view to show which way to turn.
  if (p && own) p = { x: Math.max(16, Math.min(innerWidth - 16, p.x)), y: p.y };
  const on = !!p && p.x > 0 && p.x < innerWidth && p.y > 90 && p.y < innerHeight - 130;
  pin.hidden = !on;
  if (on) pin.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
  if (pinned !== a) {
    pinned = a;
    const btn = $('bow-btn');
    btn.classList.toggle('call', !!a);
    btn.querySelector('span').textContent = a ? a.leader.name : 'Take a bow';
  }
}

// Words that rise from the field where something happened.
function float(text, x, y, z, cls = '') {
  const p = field.screen(x, y, z);
  if (!p || p.x < 0 || p.x > innerWidth || p.y < 60 || $('floats').childElementCount > 10) return;
  const el = document.createElement('span');
  el.className = cls; el.textContent = text;
  el.style.left = Math.max(60, Math.min(innerWidth - 60, p.x)) + 'px'; el.style.top = p.y + 'px';
  el.onanimationend = () => el.remove();
  $('floats').append(el);
}

// ---------------------------------------------------------------- sound and touch
const buzz = ms => quake.buzz(ms);
// How fierce it is where the player stands with the bow, or looks from above.
function feel(dt, live) {
  const s = stand.state, v = field.view;
  fury.tick(dt, s.active ? { x: s.x, z: s.z, reach: 42 } : { x: v.x, z: v.z, reach: 30 + v.dist * .3 }, live && screen === 'battle' && !sight);
  quake.tick(dt, s.active ? s.draw : 0);
}
function setMute(on) {
  sound.mute(on);
  try { localStorage.setItem('yew-mute', on ? '1' : ''); } catch { /* private window */ }
}
try { sound.muted = !!localStorage.getItem('yew-mute'); } catch { /* private window */ }
addEventListener('pointerdown', () => sound.unlock(), true);
addEventListener('keydown', () => sound.unlock(), true);
const panOf = (x, z) => { const p = field.screen(x, 1, z); return p ? (p.x / innerWidth - .5) * 8 : 0; };
let volleySound = 0;
function soundFrame(dt) {
  sound.pause(paused || !$('card').hidden);
  let riders = 0, near = 999;
  if (screen === 'battle') for (const a of b.agents) {
    if (!a.mounted || !S.isActive(a)) continue;
    if (a.speed > 3) riders++;
    near = Math.min(near, -a.z);
  }
  sound.tick(dt, riders ? 1 - near / 150 : 0, riders, stand.state.drawing ? stand.state.draw : 0);
  around.tick(screen, dt, fury);
}
// Every volley and blow is heard once, however fast the battle runs.
function soundEvent(e) {
  if (e.type === 'loose' && tick - volleySound > .16) {
    volleySound = tick;
    const own = stand.state.active, i = sound.volleys++ % 2;
    sound.play(5 + i, 'Volley' + i, (own ? .09 : .13) * (e.flight.mode === 'volley' ? 1.9 : 1), .94 + Math.random() * .12, Math.max(-.8, Math.min(.8, panOf(e.flight.sx, e.flight.sz) / 6)));
  } else if (e.type === 'land') sound.hit(panOf(e.flight.x, e.flight.z), e.wounds ? 5 : e.hits ? 2 : 0);
  else if (e.type === 'impale') { if (!PITS) sound.hit(panOf(e.x, e.z), 4, true); buzz(35); }
  else if (e.type === 'horseDown') sound.hit(panOf(e.x, e.z), 3);
  else if (e.type === 'contact') { sound.hit(0, 1, true); buzz(25); }
  else if (e.type === 'charge') sound.cue(1);
}
// What the charge into the mud cost, and how much breath it met.
function rushed() {
  const r = b.rush;
  if (!r || !D.mud || r.lost + r.felled < 5) return '';
  return ` Your archers charged men ${r.breath >= 44 ? 'still fresh' : r.breath >= 28 ? 'only half spent' : 'spent by the mud'}: ${r.lost} archers fell, and ${r.felled} French.`;
}
const ransom = { n: 0, x: 0, z: 0, at: null };
function events() {
  if (ransom.at !== null && tick > ransom.at) { if (!stand.state.active) float(`Ransom +${ransom.n}`, ransom.x, 2, ransom.z, 'gold'); ransom.n = 0; ransom.at = null; }
  for (const e of b.events) {
    fury.event(e); soundEvent(e); around.event(e, panOf);
    if (!watching && (e.type === 'wave' || e.type === 'waveOver')) honours.note(b);
    if (french) { frenchEvent(e); continue; }
    if (e.type === 'captured') { ransom.n += Math.max(1, Math.round(e.ransom * ECONOMY.perCapture)); ransom.x = e.x; ransom.z = e.z; ransom.at ??= tick + .7; }
    else if (e.type === 'leader' && !watching) {
      const spec = b.leader?.leader;
      if (spec && !stand.state.active) { if (!tutor?.speaking()) toast(`${spec.name} in bowshot. ${spec.why}`, 4, null); buzz([20, 60, 20]); sound.cue(4); }
    } else if (e.type === 'leaderDown' && e.own) {
      banner('By your own bow', `${e.name} down`, `His men lose heart. +${e.crowns} crowns`, 2.8); buzz([40, 40, 80]); sound.cue(2);
    }
    if (e.type === 'impale') toast(PITS ? 'Horses are going down in the pits.' : 'Horses impaled on the stakes.', 2.5, 'impale');
    else if (e.type === 'guns') field.scenery.fireGuns(e.shots, x => { around.gun(x / 20); field.shake = Math.min(1, field.shake + .3); buzz(50); });
    else if (e.type === 'ridden') toast('The French knights are riding down their own crossbowmen.', 4, 'ridden');
    else if (e.type === 'bolt' && e.id) toast('A wounded horse bolts back through its own ranks.', 3, 'bolt');
    else if (e.type === 'companyBroken') { const c = b.companies.find(c => c.id === e.id); toast(`${c?.name ? `${c.name}’s company` : `A company on the ${['left', 'centre', 'right'][c?.sector ?? 1]}`} has broken.`, 3, 'broken' + e.id); }
    else if (e.type === 'companyLost') { const c = b.companies.find(c => c.id === e.id); toast(`${c?.name ? `${c.name}’s company` : `A company on the ${['left', 'centre', 'right'][c?.sector ?? 1]}`} has been cut down to the last man.`, 4, 'broken-lost' + e.id); }
    else if (e.type === 'rising') toast(`The line is giving way. ${e.count} prisoners have taken up arms behind it.`, 5, 'rising');
    else if (e.type === 'standardFell') toast(D.standard.fell, 4, 'standard');
    else if (e.type === 'arrive') { later(3.4, () => b.pool[e.unit] > 0 && toast(`${e.count} companies of men-at-arms are across the river. Place them.`, 5, null)); }
    else if (e.type === 'pageDown') toast('A page carrying arrows has been cut down.', 3, 'page');
    else if (e.type === 'waveOver') {
      const s = S.summary(b);
      banner(`Wave ${roman(b.wave + 1)}`, 'The wave is broken', `${s.men} of ${s.start} men still stand`, 2.4); sound.cue(2); buzz(40);
      if (stand.state.active) later(.9, leaveBow);
      later(2.4, () => {
        if (b.phase !== 'between' || screen !== 'battle') return;
        openCouncil(`The wave is spent. ${s.men} of ${s.start} men stand, and ${ECONOMY.waveBonus} crowns come in for holding.${rushed()}`);
        if (watching) watchCouncil();
      });
    } else if (e.type === 'over') { sound.cue(e.won ? 2 : 3); later(1.5, finish); }
    if (watching) watchEvent(e);
  }
  b.events.length = 0;
}
// From the French side the same field speaks differently.
function frenchEvent(e) {
  french.event(e);
  if (e.type === 'waveOver') { french.waveOver(); later(2.4, () => { screen = 'council'; french.muster(); }); }
  else if (e.type === 'over') { sound.cue(e.won ? 3 : 2); later(1.8, () => { screen = 'end'; document.body.dataset.screen = 'end'; french.finish(); earned(S.summary(b), b.result === 'victory'); ending(b.result === 'defeat'); }); }
}
function startFrench() {
  screen = 'council'; $('menu').hidden = true; $('td').hidden = false; document.body.classList.add('french');
  field.view.base = Math.PI; speed = 1; set('speed-btn', '1×');
  set('wave-name', D.name); set('wave-count', D.date);
  french = frenchSide(b, { set, card, toast, banner, buzz, sound, field, beside, restart, quit, portrait, film: approach,
    view: v => Object.assign(field.view, { yaw: Math.PI, ...v }),
    battle: () => { screen = 'battle'; document.body.dataset.screen = 'battle'; set('wave-name', D.waves[b.wave].name); } });
  window.Yew.french = french;
  french.start();
}
function tray(open) { $('tray').hidden = !open; $('orders-btn').setAttribute('aria-expanded', open); }
function bindOrders() {
  for (const btn of all('[data-order]')) btn.onclick = () => {
    S.setOrder(b, target(), btn.dataset.order);
    volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  };
  $('volley').onclick = () => {
    volleyMode = !volleyMode; $('volley').classList.toggle('on', volleyMode);
    if (volleyMode) tray(false), toast('Tap the ground where every ready company should loose.', 2.5, null);
    else field.showZone(null);
  };
  $('charge').onclick = charge;
  $('head').onclick = () => {
    const t = target(), pick = t === 'all' ? b.companies.find(c => c.unit === 'archers') : selected;
    S.setArrowhead(b, t, pick && pick.arrowhead === 'bodkin' ? 'broadhead' : 'bodkin');
  };
  $('speed-btn').onclick = () => { speed = speed % 3 + 1; set('speed-btn', speed + '×'); try { localStorage.setItem('yew-speed', speed); } catch { /* private window */ } };
  set('speed-btn', speed + '×');
  $('orders-btn').onclick = () => tray($('tray').hidden);
  document.querySelectorAll('#now .act').forEach((btn, i) => { btn.onclick = () => act(i); });
  $('pause-btn').onclick = pause;
  $('play').onclick = () => goTo('road');
  $('again').onclick = () => card('A new campaign', 'Start again at Harfleur?', '<p>The army you have now will be forgotten.</p>', ['Start again', () => { C.forget(); goTo('road'); }], ['Keep my army', () => {}]);
  $('battles-btn').onclick = () => { $('menu').hidden = true; showBattles(m => goTo(m), () => { $('menu').hidden = false; }); };
  $('watch-btn').onclick = () => goTo('watch');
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
  const all = archerCompanies(), full = all.filter(c => c.arrows > 0), live = full.length ? full : all;
  if (selected && live.includes(selected)) return selected;
  // A marked leader: the company best placed to shoot at him. Otherwise the one with the nearest Frenchman.
  let best = null, bd = Infinity;
  if (b.leader) {
    for (const c of live) { const d = Math.hypot(b.leader.x - c.x, b.leader.z - c.z); if (d < bd) { bd = d; best = c; } }
    if (best) return best;
  }
  for (const c of live) for (const a of b.agents) {
    if (!S.isActive(a) || a.state === 'rout') continue;
    const d = Math.hypot(a.x - c.x, a.z - c.z);
    if (d < bd) { bd = d; best = c; }
  }
  return best || live.find(c => Math.abs(c.x) < 25) || live[0];
}
function takeBow() {
  if (screen !== 'battle' || stand.state.active) return;
  endCine(true);
  const c = bowCompany();
  if (!c) return toast('No archer company is standing to take a bow in.', 2.5, null);
  volleyMode = false; $('volley').classList.remove('on'); field.showZone(null);
  select(null);
  stand.enter(b, c);
  fieldSpeed = speed; speed = 1;
  document.body.classList.add('fp');
  $('fp').hidden = false; $('fp-hint').style.opacity = stand.state.shots >= 3 ? 0 : 1;
  $('toast').hidden = true; tray(false);
  sound.cue(0);
  fpHud();
}
function leaveBow() {
  if (!stand || !stand.state.active) return;
  stand.exit();
  speed = fieldSpeed;
  document.body.classList.remove('fp');
  $('fp').hidden = true;
  Object.assign(field.view, { x: stand.state.x * .6, z: -40, dist: 100, pitch: .8, yaw: 0 });
}
const HIT = {
  kill: 'Down', wound: 'Hit, but he comes on', glance: 'Glanced off', horse: 'Horse down', bolt: 'The horse bolts',
  tired: 'Your arm gives out', empty: 'The company\'s arrows are spent', letdown: '',
};
function bowHit(e) {
  if (e.result === 'full') { buzz(12); return; }
  let text = HIT[e.result];
  if (e.result === 'ground') { text = `Missed · ${Math.round(e.range)} m`; field.fx.burst('mud', e.x, .1, e.z, 8, 1); sound.hit(0, 0, true); }
  if (e.result === 'glance' && e.agent) text = e.agent.def.pavise ? 'Turned by the pavise' : e.agent.def.armour === 'plate' ? 'Glanced off his plate' : 'Glanced off';
  if (e.result === 'kill' && e.agent) text = `${e.agent.def.one} down · ${Math.round(e.range)} m`;
  const down = e.result === 'kill' || e.result === 'horse' || e.result === 'bolt';
  if (e.agent) {
    const plate = e.agent.def.armour === 'plate';
    field.fx.burst('spark', e.x, e.y, e.z, plate ? 14 : 5, plate ? 1.3 : .8);
    if (down) field.fx.burst('dust', e.x, .5, e.z, 5, 1);
    sound.hit(0, e.result === 'glance' ? 2 : e.result === 'horse' ? 3 : plate ? 2 : 5, true);
    if (e.result !== 'glance') {
      field.shake = Math.min(1, field.shake + (down ? .3 : .14)); buzz(down ? 45 : 18);
      const sight = $('fp-sight'); sight.classList.remove('hit', 'down'); void sight.offsetWidth; sight.classList.add(down ? 'down' : 'hit');
    }
  }
  if (e.leader && down) return;      // the banner says it
  const n = stand.state.streak;
  $('fp-streak').textContent = n >= 3 ? `${n} in a row` : '';
  if (!text) return;
  const el = $('fp-hit');
  el.textContent = e.perfect && down ? `Perfect · ${text}` : text; el.className = 'on' + (down ? ' kill' : '');
  hitT = 1.6;
  if (e.result === 'glance' && e.agent && e.agent.def.armour === 'plate' && stand.state.company?.arrowhead === 'broadhead') toast('Broadheads skate off plate. Switch to bodkins, or loose on the gold ring.', 4, 'fp-plate');
  if (e.result === 'tired') toast('No one can hold a war bow at full draw for long. Draw, aim, and loose.', 4, 'fp-tired');
}
function fpRelease() {
  const r = stand.release(b);
  if (r.shot === 'empty') return bowHit({ result: 'empty' });
  if (r.shot !== 'loose') return;
  sound.release(r.perfect, r.volley); buzz(r.perfect ? 30 : 15);
  const el = $('fp-hit');
  if (r.perfect) { el.textContent = r.volley ? 'Perfect · your company looses with you' : 'Perfect'; el.className = 'on kill'; hitT = 1; }
  else if (r.draw < .85) { el.textContent = 'Short draw'; el.className = 'on'; hitT = .8; }
}
function fpHud() {
  const st = stand.state;
  if (!st.active) return;
  const c = st.company, riding = !!st.follow || st.followT > 0;
  $('fp').classList.toggle('riding', riding);
  set('fp-quiver', `${Math.max(0, c.men)} men · ${c.men > 0 ? c.arrows : 0} arrows`);
  set('fp-head', c.arrowhead === 'bodkin' ? 'Bodkin' : 'Broadhead'); $('fp-head').dataset.head = c.arrowhead;
  // The ring closes on the man as the bow comes back, and turns gold for the moment to loose.
  const sight = $('fp-sight'), sweet = stand.sweet();
  const open = st.drawing ? 1 + (1 - st.draw) * 1.5 + st.sway * 45 : 2.5;
  sight.firstElementChild.style.transform = `scale(${open.toFixed(3)})`;
  sight.classList.toggle('drawing', st.drawing);
  sight.classList.toggle('sweet', sweet > 0);
  sight.classList.toggle('shake', st.sway > 0);
  sight.classList.toggle('on', !!st.lock);
  // A tag over the man in the sight: who he is, how far, and whether this arrowhead will bite.
  const tag = $('fp-tag'), a = st.lock, q = a && field.at(a), p = a && !riding ? field.screen(q.x, a.mounted ? 2.9 : 2.1, q.z) : null;
  tag.classList.toggle('on', !!p);
  if (p) {
    const d = Math.hypot(q.x - st.x, q.z - st.z), leader = a === b.leader;
    const hard = a.def.armour === 'plate' && !a.mounted && c.arrowhead === 'broadhead' && d > ARCHERY.nearRange;
    tag.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
    tag.classList.toggle('leader', leader);
    const [n, m] = tag.children, name = leader ? a.leader.name : a.def.one;
    if (n.textContent !== name) n.textContent = name;
    const text = `${Math.round(d / 5) * 5} m${hard ? ' · use bodkins' : a.def.pavise ? ' · behind his pavise' : ''}`;
    if (m.textContent !== text) m.textContent = text;
  }
  if (st.idle > 2.5) toast('No one left in bowshot from here. Step back to command to see the field.', 3, 'fp-none' + b.wave);
  if (st.shots >= 3) $('fp-hint').style.opacity = 0;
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
    if (screen === 'menu' || screen === 'road' || (french && screen !== 'battle')) return;
    if (sight) return;
    if (cine) { if (cine.t > .6) endCine(true); return; }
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
    if (gesture.kind === 'pan') {
      pan(dx, dy);
      if (screen === 'battle' && !french && moved > 60 && gesture.start && S.pieceAt(b, gesture.start.x, gesture.start.z)?.unit) toast('Companies hold their ground once the horn has sounded. Move them between waves.', 4, 'rooted');
    }
    else if (gesture.kind === 'place') field.overlay.ghost = ghostFor(hover);
    else if (gesture.kind === 'stakes' && hover) {
      const s = gesture.start, len = Math.hypot(hover.x - s.x, hover.z - s.z);
      const ok = !S.canPlace(b, 'stakes', s.x, s.z) && !S.canPlace(b, 'stakes', hover.x, hover.z) && S.stakesLeft(b) > 0;
      field.overlay.line = { x1: s.x, z1: s.z, x2: hover.x, z2: hover.z, ok };
      set('deploy-hint', `About ${Math.min(S.stakesLeft(b), Math.round(len / D.deploy.stakeSpacing) * 2 + 2)} ${PITS ? 'pits' : 'stakes'} along ${Math.round(len)} m. ${S.stakesLeft(b)} left.`);
    } else if (gesture.kind === 'drag' && hover && moved > 8) {
      S.movePiece(b, gesture.piece, hover.x, hover.z);
    }
  });
  const up = e => {
    if (fpPointer && fpPointer.id === e.pointerId) {
      fpPointer = null;
      fpRelease();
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
        if (list.length) { undo.push({ type: 'stakes', list }); [0, .24, .45].forEach(t => later(t, around.dig)); }
        else toast(S.stakesLeft(b) ? S.canPlace(b, 'stakes', p.x, p.z) || `No room for ${PITS ? 'pits' : 'stakes'} there.` : PITS ? 'Every pit is dug. Undo a line to dig elsewhere.' : 'Every stake is planted. Undo a line to plant elsewhere.', 2.5, null);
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
    if (!french) select(S.pieceAt(b, p.x, p.z));
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', e => { e.preventDefault(); camTouched = tick; if (stand.state.active) return; field.view.dist = Math.max(25, Math.min(220, field.view.dist * Math.exp(e.deltaY * .0012))); }, { passive: false });
  const keys = new Set();
  addEventListener('keydown', e => {
    keys.add(e.code);
    if (e.code === 'Space' && screen === 'battle') { e.preventDefault(); if (!paused) pause(); }
    if (french) return;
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
  set('speed-btn', '3×');
  document.body.classList.add('watching');
  startDeploy();
  field.overlay.zones = false;
  set('wave-name', 'Watch a battle'); set('wave-count', '');
  look(0, -95, 175, .9);
  caption('The French come down three tracks', 3); await wait(3.2);
  caption('Off the tracks: deep mud', 2.6); await wait(2.8);
  look(0, -8, 150, .95);
  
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
  const d = H.decisionFor(b);
  if (d) {
    caption(d.key === 'advance' ? 'Henry walks the line forward' : 'Henry orders the prisoners killed', 3); await wait(3);
    H.decide(b, d, d.options.findIndex(o => o.henry)); while (H.march(b, .05));
    openCouncil();
  }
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
    caption({ yeoman: 'Training yeomen: faster, harder', warbow: 'Heavy bows: they hit harder', quick: 'Quick bows: more arrows, faster' }[pick.id], 2.4);
    await wait(2.6);
  }
  select(null);
  const w = D.waves[b.wave + 1];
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
// Where men are hand to hand: the fight at the standard first, then the biggest. It stays with one
// fight until that is over, so the view does not swing from wing to wing.
let fight = null, fightAt = 0;
function hotspot(act) {
  if (tick < fightAt) return fight;
  fightAt = tick + .5;
  const close = act.filter(a => a.z > -20 && !a.group.rear), st = b.standard;
  const at = (x, z, r) => { let n = 0, sx = 0, sz = 0; for (const a of close) if (Math.hypot(a.x - x, a.z - z) < r) { n++; sx += a.x; sz += a.z; } return n && { n, x: sx / n, z: sz / n }; };
  const king = st.alive && at(st.x, st.z, 14);
  if (king && king.n > 2) return (fight = king);
  if (fight && (fight = at(fight.x, fight.z, 16) || null)) return fight;
  for (const a of close) { const g = at(a.x, a.z, 14); if (!fight || g.n > fight.n) fight = g; }
  return fight;
}
// The camera follows the nearest French, keeping them and the English line on screen.
// Once they are among the companies it closes on the fight, above the orders at the foot of the screen.
// On a phone held upright it comes in closer, so the fight is not lost in a strip of mud.
const portrait = () => innerWidth / innerHeight < .9;
function follow(dt, act) {
  if (!act.length) return;
  const near = act.reduce((m, a) => a.z > m.z ? a : m, act[0]);
  const v = field.view, k = Math.min(1, dt * .8), tall = portrait();
  const hot = hotspot(act);
  if (hot) {
    const q = Math.min(1, dt * 1.6);
    v.x += (Math.max(-50, Math.min(50, hot.x)) - v.x) * q; v.z += (Math.max(-20, Math.min(34, hot.z + (tall ? 5 : 0))) - v.z) * q;
    v.dist += ((tall ? 78 : 85) - v.dist) * q;
    return;
  }
  v.z += (Math.max(-80, Math.min(tall ? -14 : -22, near.z * (tall ? .42 : .5) + (tall ? 8 : 0))) - v.z) * k;
  v.dist += (Math.max(tall ? 70 : 85, Math.min(tall ? 160 : 185, -near.z * (tall ? .8 : .95) + (tall ? 54 : 45))) - v.dist) * k;
  v.x += (Math.max(-45, Math.min(45, near.x * (tall ? .62 : .75))) - v.x) * k;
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
  else if (h !== head && act.length) caption(h === 'bodkin' ? 'Bodkins: points made for armour' : 'Broadheads: they cut horses', 2.4);
  if (act.length) { order = o; head = h; }
  for (const r of horse) if (r.z > -130 && r.z < -40) {
    if (S.volleyAt(b, r.x + r.vx * 2.5, r.z + r.vz * 2.5) && tick - volleyAt > 10) { volleyAt = tick; caption('Volley on the horsemen', 2.2); }
    break;
  }
  if (S.meleeAvailable(b) && S.meleeCharge(b)) caption('They\'re worn out. Charge!', 2.6);
}

// ---------------------------------------------------------------- loop
let keysTick = () => {}, pace = 1;
let camTouched = -99;           // when the player last moved the camera; it follows the fight once they leave it alone
const CAM_IDLE = 4;
function frame(now) {
  const dt = last ? Math.min(.1, (now - last) / 1000) : 1 / 60;
  last = now;
  keysTick(dt);
  const live = $('card').hidden && !paused;
  // The battle slows for the eye: at full draw, beside a followed arrow, and as each wave opens.
  const want = b.phase !== 'battle' ? 1 : cine ? 1 : speed * stand.pace() * (tutor?.pace() ?? 1);
  pace += (want - pace) * Math.min(1, dt * 14);
  if (live && b.phase === 'battle') {
    acc += dt * pace;
    const h = 1 / 20;
    let n = 0;
    while (acc >= h && n++ < 12) {
      for (const a of b.agents) { a.px = a.x; a.pz = a.z; }
      french?.tick(h); S.step(b, h); H.watchPrisoners(b); acc -= h;
    }
    if (n >= 12) acc = 0;
  }
  field.between = live && b.phase === 'battle' ? Math.min(1, acc * 20) : 1;
  const rate = live ? pace : 0;
  clock += dt * rate;
  if (live) { tutor?.tick(dt); sightFrame(dt); cineFrame(dt); walkFrame(dt); leaderFrame(); }
  stand.tick(b, dt * rate, bowHit, live ? dt : 0);
  feel(dt, live);
  field.render(sight?.stage || b, dt * rate, clock, dt);
  soundFrame(dt);
  events();
  hud();
  bannerT -= dt; if (bannerT <= 0) $('banner').classList.remove('on');
  toastT -= dt; if (toastT <= 0) $('toast').hidden = true;
  fpHud();
  hitT -= dt; if (hitT <= 0) $('fp-hit').classList.remove('on');
  if (!paused) {
    tick += dt;
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= tick) { const t = timers.splice(i, 1)[0]; t.fn(); }
  }
  if (watching) watchFrame(dt, live);
  else if (live && screen === 'battle' && b.phase === 'battle' && !stand.state.active && tick - camTouched > CAM_IDLE)
    (french ? french.follow : follow)(dt, b.agents.filter(a => S.isActive(a) && a.state !== 'rout'));
  capT -= dt; if (capT <= 0) $('caption').classList.remove('on');
  requestAnimationFrame(frame);
}

const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

// What a lesson may ask about the battle (data/tutor.js).
const count = key => { did[key] = (did[key] || 0) + 1; };
function lessons() {
  const foes = () => b.agents.filter(a => S.isActive(a) && a.state !== 'rout' && a.state !== 'down');
  const shown = q => { const e = document.querySelector(q); return e && e.offsetParent ? e : null; };
  return {
    // Whatever the game was saying makes way for the tutor.
    hush: () => { toastT = 0; $('toast').hidden = true; },
    did, pits: PITS, shown: q => !!shown(q), enabled: q => { const e = shown(q); return !!e && !e.disabled; },
    place: () => (sight || cine || walking || document.body.classList.contains('asking') ? null : stand.state.active ? 'bow' : screen === 'battle' && b.phase !== 'battle' ? null : ['deploy', 'council', 'battle'].includes(screen) ? screen : null),
    acts: () => acts.map(a => a.key).filter(Boolean),
    loosed: () => b.stats.arrows > 0, enemies: () => foes().length, near: () => foes().reduce((m, a) => Math.min(m, -a.z), 999),
    breath: () => { const f = foes(); return f.length ? f.reduce((n, a) => n + a.stamina, 0) / f.length : 100; },
    placed: () => b.companies.some(c => !c.household), wave: () => b.wave, stakes: () => S.stakesLeft(b), tool: () => tool, selected: () => selected, shots: () => stand.state.shots, hand: () => b.f?.hand.length || 0,
    company: () => archerCompanies().filter(c => { const p = field.screen(c.x, 1, c.z); return p && p.x > 40 && p.x < innerWidth - 40 && p.y < innerHeight - 150; })[0], screen: (x, y, z) => field.screen(x, y, z),
  };
}

async function boot() {
  const canvas = $('view');
  let road = null;
  if (!mode && !params.get('play') && !params.get('watch')) {
    // The title is a painting. The battlefield is not built until there is a battle.
    bindOrders();
    window.Yew = { fury, C, goTo, sound, music };
    $('load').hidden = true;
    return showMenu();
  }
  if (camp && camp.stage !== 'battle') {
    // The road is read while its battlefield is built behind it.
    $('load').hidden = true;
    addEventListener('pointerdown', () => sound.unlock(), { once: true });
    road = makeRoad($('road'), camp, { onQuit: quit, onStep: k => { sound.cue(k === 'choice' ? 0 : 4); },
      onFight: () => { $('road').hidden = true; if (camp.stage === 'done') chronicle(); else startDeploy(); } });
  } else if (marchesFirst(mode)) {
    $('load').hidden = true;
    addEventListener('pointerdown', () => sound.unlock(), { once: true });
    road = makeMarch($('road'), { onQuit: quit, onStep: () => sound.cue(4), onFight: () => { $('road').hidden = true; opening(); } });
  }
  field = await makeBattlefield(canvas, b);
  stand = makeStand(field);
  field.beforeCamera = () => stand.pose();
  addEventListener('resize', field.size);
  bindOrders(); bindDeploy(); bindCouncil(); bindBow();
  if (mode !== 'watch' && !params.get('watch')) tutor = makeTutor(D, lessons(), $('td'));
  keysTick = bindPointer(canvas);
  window.Yew = { fury, tutor, camp, C, around, music, endSight, goTo, sound, b, S, H, field, stand, takeBow, leaveBow, startDeploy, soundHorn, openCouncil, callEarly, finish, release: fpRelease };
  $('load').hidden = true;
  for (const n of ['victory', 'defeat']) new Image().src = `./assets/ui/${n}.webp`;      // the last card's painting, before it is wanted
  if (road) { screen = 'road'; road.ready(); }
  else if (camp) startDeploy();
  else if (D.side) startFrench();
  else if (isMode(mode)) opening();
  else if (params.get('play') || mode === 'play') startDeploy();
  else startWatch();
  requestAnimationFrame(frame);
}
boot().catch(e => { console.error(e); set('loading', 'Could not load the battlefield: ' + e.message); });
