// Yew • everything heard on the field beyond the bow: the French on the march, hand-to-hand fighting,
// crossbows, fire and water, the captains, and the music. It shares the audio device that
// audio.js opens, and reads the battle without changing it.
import { MAKES, RATE } from './makes.js';
import { LINES, RECORDED, MUSIC } from '../data/voices.js';
import { ROLL } from '../data/campaign.js';

const KEY = 'yew-volumes', FULL = { battle: 1, music: .7, voices: 1 };
const clamp = x => Math.max(0, Math.min(1, x));
const RAIN = { rain: 1, drizzle: .55 };          // how much of the recorded storm each weather lets through; dry leaves a breath of wind
const REST = { any: 5, same: 14 };               // seconds before a captain speaks again: any of them, or the same man
const URGENT = { broken: 3, charge: 2, close: 1, won: 1 };
const FADE = 3;                                  // seconds the end of a piece overlaps its beginning

export function makeField(sound, { onSay = () => {} } = {}) {
  let vol = { ...FULL };
  try { vol = { ...FULL, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* closed, or not ours */ }
  const clips = {}, loops = {}, lastPlay = {}, used = {}, spokeAt = {};
  let bus = null, now = 0, spoke = -99, rank = 0, shown = 0, talking = null, muffle = 1, piece = null, wanted = null;
  let level = { march: 0, melee: 0, fire: 0, river: 0 };

  // ---- the device
  function open() {
    const c = sound.ctx;
    if (!c || !sound.master) return false;
    if (bus) return true;
    const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
    // Battle and voices stop with the pause card; music only sinks, so it hangs beside the master.
    bus = { battle: gain(vol.battle, sound.master), voices: gain(vol.voices, sound.master), music: gain(0, c.destination) };
    const jobs = Object.keys(MAKES);
    // One sound at a time, so the battlefield never stutters while they are made.
    const next = () => {
      const k = jobs.shift();
      if (!k || sound.disposed) return;
      const x = MAKES[k](), clip = c.createBuffer(1, x.length, RATE);
      clip.getChannelData(0).set(x); clips[k] = clip;
      setTimeout(next, 40);
    };
    setTimeout(next, 400);
    return true;
  }
  const set = (g, v, s = .1) => g.gain.setTargetAtTime(v, sound.ctx.currentTime, s);

  // One sound, once. `gap` keeps a crowd of the same event from becoming noise.
  function hit(name, v, pan = 0, gap = .05, pitch = 1) {
    if (!bus || !clips[name] || sound.silent || vol.battle <= 0) return false;
    const kind = name.replace(/\d$/, '');
    if (now - (lastPlay[kind] ?? -9) < gap) return false;
    lastPlay[kind] = now;
    const c = sound.ctx, src = c.createBufferSource(), g = c.createGain(), side = c.createStereoPanner ? c.createStereoPanner() : null;
    src.buffer = clips[name]; src.playbackRate.value = pitch * (.94 + Math.random() * .12); g.gain.value = v;
    src.connect(g);
    if (side) { side.pan.value = Math.max(-.85, Math.min(.85, pan)); g.connect(side); side.connect(bus.battle); } else g.connect(bus.battle);
    src.onended = () => { src.disconnect(); g.disconnect(); side?.disconnect(); };
    src.start();
    return true;
  }
  const either = (name, n) => name + (Math.random() * n | 0);

  function loop(name, v) {
    level[name] = v;
    if (!bus || !clips[name]) return;
    let l = loops[name];
    if (!l) {
      if (v < .004) return;
      const src = sound.ctx.createBufferSource(), g = sound.ctx.createGain();
      src.buffer = clips[name]; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(bus.battle);
      src.start(0, Math.random() * clips[name].duration);
      l = loops[name] = { g, v: 0 };
    }
    if (Math.abs(l.v - v) > .003 || (v === 0 && l.v)) { l.v = v; set(l.g, v, .35); }
  }

  // ---- the captains
  // In a battle outside the campaign the companies have no names, so they take them from the roll in order.
  function captainOf(b, c) {
    if (!c) return null;
    const key = c.from?.key;
    if (key) return ROLL.find(k => k.key === key) || null;
    const men = ROLL.filter(k => k.unit === c.unit);
    return men[b.companies.filter(o => o.unit === c.unit).indexOf(c)] || null;
  }
  const able = b => b.companies.filter(c => c.men > 0 && (c.unit === 'archers' || c.unit === 'menAtArms') && c.state !== 'broken' && captainOf(b, c));
  function say(b, kind, c = null) {
    if (!c) { const list = able(b); c = list[Math.random() * list.length | 0]; }
    const who = captainOf(b, c), text = who && LINES[who.key]?.[kind], u = URGENT[kind] || 0;
    if (!text) return false;
    // A more pressing call may break in on the wait, never on the same man repeating himself.
    if (now - spoke < (u > rank ? 1.2 : REST.any) || now - (spokeAt[who.key] ?? -99) < (u > 1 ? 4 : REST.same)) return false;
    const id = `${b.wave}.${who.key}.${kind}`;
    if (used[id]) return false;
    used[id] = true; spoke = now; rank = u; spokeAt[who.key] = now;
    shown = Math.max(2.4, text.length * .062 + 1);
    onSay(who, text); voice(who.key, kind);
    return true;
  }
  const tapes = {};
  async function tape(key) {
    if (!RECORDED[key] || !sound.ctx) return null;
    return tapes[key] ||= fetch('./assets/voice/' + RECORDED[key].file).then(r => { if (!r.ok) throw Error('No recording'); return r.arrayBuffer(); })
      .then(a => sound.ctx.decodeAudioData(a)).catch(() => { delete tapes[key]; return null; });
  }
  async function voice(key, kind) {
    const cut = RECORDED[key]?.cuts[kind], asked = now;
    if (!cut || !bus || vol.voices <= 0) return;
    const clip = await tape(key);
    if (!clip || sound.silent || now - asked > .8) return;   // too late to make sense
    try { talking?.stop(); } catch { /* already over */ }
    const src = talking = sound.ctx.createBufferSource();
    src.buffer = clip; src.connect(bus.voices); src.start(0, cut[0], cut[1] - cut[0]);
    muffle = .45;
    src.onended = () => { src.disconnect(); if (talking === src) { talking = null; muffle = 1; } };
  }

  // ---- music: each piece runs over its own beginning, so it goes round without a gap
  async function start(name) {
    const mine = piece = { name, next: 0, clip: null, live: [] };
    try {
      const r = await fetch('./assets/music/' + MUSIC[name]);
      if (!r.ok) throw Error('No music');
      const clip = await sound.ctx.decodeAudioData(await r.arrayBuffer());
      if (piece === mine) mine.clip = clip;
    } catch { /* the game plays without music */ }
  }
  function stopMusic() {
    if (!piece) return;
    const t = sound.ctx.currentTime;
    for (const { src, g } of piece.live) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .5); src.stop(t + 2.5); }
    piece = null;
  }
  function musicTick() {
    const name = MUSIC[wanted] ? wanted : null;
    if (vol.music <= 0 || !name) { if (piece) stopMusic(); return; }
    if (piece?.name !== name) { stopMusic(); start(name); }
    const p = piece, c = sound.ctx, t = c.currentTime;
    if (!p.clip || t < p.next - 1) return;
    const at = Math.max(t + .05, p.next), src = c.createBufferSource(), g = c.createGain(), len = p.clip.duration, fade = Math.min(FADE, len / 4);
    src.buffer = p.clip; src.connect(g); g.connect(bus.music);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fade);
    g.gain.setValueAtTime(1, at + len - fade); g.gain.linearRampToValueAtTime(0, at + len);
    src.start(at); p.next = at + len - fade;
    const one = { src, g }; p.live.push(one);
    src.onended = () => { src.disconnect(); g.disconnect(); p.live = p.live.filter(l => l !== one); };
  }

  // ---- the battle, read once a frame
  function tick(b, screen, dt, S) {
    if (sound.paused || sound.hidden) dt = 0;
    now += dt;
    if (shown > 0 && (shown -= dt) <= 0) onSay(null);
    wanted = screen === 'menu' || screen === 'road' ? 'title' : b.data.id || 'agincourt';
    sound.rain = screen === 'menu' || screen === 'road' ? .55 : RAIN[b.weather] ?? .2;
    if (!open()) return;
    // Muted, hidden or paused: audio.js silences the master, the music follows its own rule.
    set(bus.music, sound.muted || sound.hidden ? 0 : vol.music * .34 * (sound.paused ? .45 : 1) * muffle * (screen === 'battle' ? .8 : 1), .3);
    set(bus.battle, vol.battle * (talking ? .7 : 1)); set(bus.voices, vol.voices);
    if (!sound.muted) musicTick();
    let walk = 0, near = 999, blows = 0, torches = 0;
    if (screen === 'battle') for (const a of b.agents) {
      if (!S.isActive(a)) continue;
      if (a.state === 'melee') blows++;
      else if (!a.mounted && a.speed > .3) { walk++; near = Math.min(near, -a.z); }
      if (a.type === 'torch') torches++;
    }
    loop('march', walk ? .2 * Math.sqrt(clamp(walk / 50)) * (.25 + .75 * clamp(1 - near / 150)) : 0);
    loop('melee', blows ? .13 + .2 * clamp(blows / 18) : 0);
    loop('fire', torches ? .05 + .09 * clamp(torches / 20) : 0);
    loop('river', b.data.look === 'river' && screen !== 'menu' && screen !== 'road' ? (screen === 'battle' ? .045 : .09) : 0);
  }

  // `pan` puts a place on the field between the ears.
  function event(e, b, pan) {
    const at = () => pan(e.x, e.z) / 5;
    const company = id => b.companies.find(c => c.id === id);
    if (e.type === 'contact') { hit(either('clash', 4), .42, 0, .07); say(b, 'close', company(e.company)); }
    else if (e.type === 'englishDown') { if (e.cause === 'melee') hit(either('clash', 4), .2, 0, .22, .9); }
    else if (e.type === 'death') { if (e.plate) hit(either('fall', 2), .22, at(), .09); }
    else if (e.type === 'bolt') { if (e.from !== undefined) hit(either('latch', 2), .16, at(), .06); }     // the same word is used for a horse that bolts
    else if (e.type === 'companyBroken') say(b, 'broken', company(e.id));
    else if (e.type === 'charge') { hit(either('roar', 2), .42, 0, 2); say(b, 'charge', b.companies.find(c => c.state === 'melee')); }
    else if (e.type === 'waveOver') { hit(either('roar', 2), .34, 0, 2, 1.06); say(b, 'won'); }
    else if (e.type === 'over') { if (e.won) hit('roar0', .45, 0, 2, 1.06); }
  }
  // The French shout as they come on, and a captain answers.
  function waveOpens(b) {
    const types = b.data.waves[b.wave].groups.map(g => g.type), horse = types.some(t => t === 'mountedMaa' || t === 'varlet');
    hit(either('roar', 2), .3, 0, 2, .86);
    return () => say(b, horse ? 'horse' : types[0] === 'footMaa' ? 'plate' : 'come');
  }
  // Called now and then: a company with little left to shoot says so.
  function watchQuivers(b) {
    const c = b.companies.find(c => c.unit === 'archers' && c.men > 0 && c.state === 'line' && c.arrows < c.men * 5);
    if (c) say(b, 'short', c);
  }
  return {
    tick, event, waveOpens, watchQuivers, say, hit,
    get volumes() { return { ...vol }; },
    setVolume(k, v) { vol[k] = clamp(v); try { localStorage.setItem(KEY, JSON.stringify(vol)); } catch { /* private window */ } },
    state: () => ({ clips: Object.keys(clips).length, level: { ...level }, music: piece?.name || null, playing: piece?.live.length || 0, wanted, talking: !!talking }),
  };
}

// Three sliders for the pause card and the title.
export function volumeSliders(field) {
  const box = document.createElement('div');
  box.className = 'volumes';
  for (const [k, label] of [['battle', 'Battle'], ['music', 'Music'], ['voices', 'Voices']]) {
    if (k === 'music' && !Object.keys(MUSIC).length || k === 'voices' && !Object.keys(RECORDED).length) continue;
    const row = document.createElement('label'), name = document.createElement('span'), input = document.createElement('input');
    name.textContent = label;
    Object.assign(input, { type: 'range', min: 0, max: 100, step: 5, value: Math.round(field.volumes[k] * 100) });
    input.oninput = () => field.setVolume(k, input.value / 100);
    row.append(name, input); box.append(row);
  }
  return box;
}
