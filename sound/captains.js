// Yew • the captains. In the battles of 1415 the men who lead your companies call out what they see: the words
// are shown, and heard if the man has been recorded (data/voices.js). They are invented, as docs/campaign-history.md
// says, so they are not at Crécy, and nobody speaks when you lead the French.
import { LINES, RECORDED } from '../data/voices.js';
import { ROLL } from '../data/campaign.js';

const FIELDS = ['harfleur', 'corbie', 'bethencourt', 'agincourt'];
const REST = { any: 5, same: 14 };               // seconds before a captain speaks again: any of them, or the same man
const URGENT = { broken: 3, charge: 2, close: 1, won: 1 };
const LOUD = .8;
const KEY = 'yew-voices';

export function makeCaptains(sound, b, { onSay = () => {}, silent = false } = {}) {
  const D = b.data, here = !silent && D.side !== 'french' && FIELDS.includes(D.base || D.id);
  const used = {}, spokeAt = {}, bytes = {}, tapes = {};
  let on = true, now = 0, spoke = -99, rank = 0, shown = 0, talking = null, opens = 0, look = 0, packed = false;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* closed */ }

  // Outside the campaign the companies have no names, so they take them from the roll in order.
  function captainOf(c) {
    if (!c) return null;
    const key = c.from?.key;
    if (key) return ROLL.find(k => k.key === key) || null;
    return ROLL.filter(k => k.unit === c.unit)[b.companies.filter(o => o.unit === c.unit).indexOf(c)] || null;
  }
  const able = () => b.companies.filter(c => c.men > 0 && c.state !== 'broken' && captainOf(c));

  function say(kind, c = null) {
    if (!here || !on) return false;
    if (!c) { const list = able(); c = list[Math.random() * list.length | 0]; }
    const who = captainOf(c), text = who && LINES[who.key]?.[kind], u = URGENT[kind] || 0;
    if (!text) return false;
    // A more pressing call may break in on the wait, never on the same man repeating himself.
    if (now - spoke < (u > rank ? 1.2 : REST.any) || now - (spokeAt[who.key] ?? -99) < (u > 1 ? 4 : REST.same)) return false;
    const id = `${b.wave}.${who.key}.${kind}`;
    if (used[id]) return false;
    used[id] = true; spoke = spokeAt[who.key] = now; rank = u;
    shown = Math.max(2.4, text.length * .062 + 1);
    onSay(who, text); speak(who.key, kind);
    return true;
  }

  // ---- the recordings: fetched before the fight, unpacked when a man first speaks
  function fetchAll() {
    packed = true;
    const keys = new Set(able().map(c => captainOf(c).key).filter(k => RECORDED[k]));
    for (const k of keys) fetchOne(k);
  }
  const fetchOne = k => bytes[k] ||= fetch('./assets/voice/' + RECORDED[k].file).then(r => { if (!r.ok) throw Error('No recording'); return r.arrayBuffer(); }).catch(() => { delete bytes[k]; return null; });
  async function tape(k) {
    if (tapes[k]) return tapes[k];
    const raw = await fetchOne(k);
    if (!raw) return null;
    try { return tapes[k] = await sound.ctx.decodeAudioData(raw.slice(0)); } catch { return null; }
  }
  async function speak(key, kind) {
    const cut = RECORDED[key]?.cuts[kind], asked = now;
    if (!cut || !sound.ctx || !sound.master || sound.silent) return;
    const clip = await tape(key);
    if (!clip || sound.silent || now - asked > .8) return;   // too late to make sense
    try { talking?.stop(); } catch { /* already over */ }
    const c = sound.ctx, src = talking = c.createBufferSource(), g = c.createGain();
    src.buffer = clip; g.gain.value = LOUD; src.connect(g); g.connect(sound.master); src.start(0, cut[0], cut[1] - cut[0]);
    sound.talking = true;                                    // the field and the music drop back while he speaks
    src.onended = () => { src.disconnect(); g.disconnect(); if (talking === src) { talking = null; sound.talking = false; } };
  }

  function tick(screen, dt) {
    if (!here || sound.paused || sound.hidden) return;
    now += dt;
    if (shown > 0 && (shown -= dt) <= 0) onSay(null);
    if (screen !== 'battle') return;
    if (on && !packed) fetchAll();
    if (opens > 0 && (opens -= dt) <= 0) {
      const types = D.waves[b.wave]?.groups.map(g => g.type) || [];
      say(types.some(t => t === 'mountedMaa' || t === 'varlet') ? 'horse' : types[0] === 'footMaa' ? 'plate' : 'come');
    }
    if (!on || (look -= dt) > 0) return;
    look = .5;
    // Horsemen tell of their own arrival; men on foot are noticed when the first of them reaches a company.
    const met = b.agents.find(a => a.state === 'melee' && a.foe?.men > 0 && !used[`${b.wave}.met.${a.foe.id}`]);
    if (met) { used[`${b.wave}.met.${met.foe.id}`] = true; say('close', met.foe); }
    if (now - spoke > REST.any) {
      const dry = b.companies.find(c => c.unit === 'archers' && c.men > 0 && c.state === 'line' && c.arrows < c.men * 5);
      if (dry) say('short', dry);
    }
  }
  const company = id => b.companies.find(c => c.id === id);
  function event(e) {
    if (e.type === 'contact') say('close', company(e.company));
    else if (e.type === 'companyBroken') say('broken', company(e.id));
    else if (e.type === 'charge') say('charge', b.companies.find(c => c.unit === 'archers' && c.state === 'melee'));
    else if (e.type === 'waveOver') say('won');
  }
  // The switch on the pause card, only where there are captains to hear.
  function toggle() {
    if (!here) return '';
    const row = document.createElement('label'), input = document.createElement('input');
    row.className = 'shake-switch'; input.type = 'checkbox'; input.checked = on;
    input.onchange = () => { on = input.checked; if (!on) onSay(null); try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private window */ } };
    row.append('Captains call out', input);
    return row;
  }
  return { tick, event, say, toggle, waveOpens: wait => { opens = wait; }, state: () => ({ here, on, talking: !!talking, bytes: Object.keys(bytes), tapes: Object.keys(tapes) }) };
}
