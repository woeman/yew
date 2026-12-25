// Yew • everything heard on the field beyond your own bow: men on the march, hand-to-hand fighting,
// crossbows, guns, fire, water and weather. It shares the audio device that audio.js opens, and reads
// the battle without changing it.
import { MAKES, RATE, needed } from './makes.js';

const clamp = x => Math.max(0, Math.min(1, x));
const RAIN = { rain: 1, heavy: 1, drizzle: .55 };     // how much of the recorded storm each weather lets through; dry leaves a breath of wind

export function makeField(sound, b, S) {
  const D = b.data, french = D.side === 'french', ridge = D.look === 'ridge';
  const made = {}, clips = {}, loops = {}, last = {};
  let bus = null, now = 0, rumble = 1.5, wet = null;

  // The sounds are made in a worker while the battlefield loads, or here one at a time where that is not allowed.
  const slowly = () => {
    const jobs = needed(D.look).filter(k => !made[k] && !clips[k]);
    const next = () => { const k = jobs.shift(); if (!k || sound.disposed) return; made[k] = MAKES[k](); setTimeout(next, 60); };
    setTimeout(next, 400);
  };
  try {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    w.onmessage = e => { if (e.data) made[e.data[0]] = e.data[1]; else w.terminate(); };
    w.onerror = () => { w.terminate(); slowly(); };
    w.postMessage(D.look);
  } catch { slowly(); }

  function open() {
    const c = sound.ctx;
    if (!c || !sound.master) return false;
    if (!bus) { bus = c.createGain(); bus.connect(sound.master); }
    for (const k in made) {
      const clip = clips[k] = c.createBuffer(1, made[k].length, RATE);
      clip.getChannelData(0).set(made[k]); delete made[k];
    }
    return true;
  }

  // One sound, once. `gap` keeps a crowd of the same event from becoming noise.
  function hit(name, v, pan = 0, gap = .05, pitch = 1) {
    if (!bus || !clips[name] || sound.silent) return false;
    const kind = name.replace(/\d$/, '');
    if (now - (last[kind] ?? -9) < gap) return false;
    last[kind] = now;
    const c = sound.ctx, src = c.createBufferSource(), g = c.createGain(), side = c.createStereoPanner ? c.createStereoPanner() : null;
    src.buffer = clips[name]; src.playbackRate.value = pitch * (.94 + Math.random() * .12); g.gain.value = v;
    src.connect(g);
    if (side) { side.pan.value = Math.max(-.85, Math.min(.85, pan || 0)); g.connect(side); side.connect(bus); } else g.connect(bus);
    src.onended = () => { src.disconnect(); g.disconnect(); side?.disconnect(); };
    src.start();
    return true;
  }
  const either = (name, n) => name + (Math.random() * n | 0);

  function loop(name, v) {
    if (!clips[name]) return;
    let l = loops[name];
    if (!l) {
      if (v < .004) return;
      const src = sound.ctx.createBufferSource(), g = sound.ctx.createGain();
      src.buffer = clips[name]; src.loop = true; g.gain.value = 0; src.connect(g); g.connect(bus);
      src.start(0, Math.random() * clips[name].duration);
      l = loops[name] = { g, v: 0 };
    }
    if (Math.abs(l.v - v) > .003 || (v === 0 && l.v)) { l.v = v; l.g.gain.setTargetAtTime(v, sound.ctx.currentTime, .35); }
  }

  // Rain is heard as hard as it falls. At Crécy the storm has just gone over: it thins out before the first
  // wave, and thunder is heard going away until the second.
  function weather(screen, dt) {
    const away = screen === 'menu' || screen === 'road', before = b.wave < 0;
    const rain = away ? .55 : ridge && !D.endless ? (before ? .5 : .15) : RAIN[b.weather] ?? .2;
    if (wet === null) wet = rain;
    wet += (rain - wet) * Math.min(1, dt * .5); sound.rain = wet;
    if (!ridge || away || D.endless || b.wave > 0 || !clips.thunder0) return;
    if ((rumble -= dt) > 0) return;
    rumble = 11 + Math.random() * 9;
    hit(either('thunder', 2), before ? .4 : .2, Math.random() * 1.2 - .6, 5, before ? 1 : .86);
  }

  // The battle, read once a frame.
  function tick(screen, dt) {
    if (sound.paused || sound.hidden) return;
    now += dt;
    const live = open(), fight = screen === 'battle';
    weather(screen, dt);
    if (!live) return;
    let walk = 0, near = 999, blows = 0, torches = 0;
    if (fight) for (const a of b.agents) {
      if (!S.isActive(a)) continue;
      if (a.state === 'melee') blows++;
      else if (!a.mounted && a.speed > .3) { walk++; near = Math.min(near, -a.z); }
      if (a.type === 'torch') torches++;
    }
    // From the French side the marching men are your own, and close from the start.
    loop('march', walk ? .2 * Math.sqrt(clamp(walk / 50)) * (french ? .8 : .25 + .75 * clamp(1 - near / 150)) : 0);
    loop('melee', blows ? .13 + .2 * clamp(blows / 18) : 0);
    loop('fire', torches ? .05 + .09 * clamp(torches / 20) : 0);
    loop('river', screen !== 'menu' && screen !== 'road' ? (fight ? .045 : .09) : 0);
    const light = D.light ? D.light[Math.min(D.light.length - 1, Math.max(0, b.wave + (fight ? 0 : 1)))] : 1;
    loop('crickets', light < .4 && screen !== 'menu' ? (fight ? .012 : .035) : 0);
  }

  // `pan` puts a place on the field between the ears.
  function event(e, pan) {
    const at = () => pan(e.x, e.z) / 5;
    if (e.type === 'contact') hit(either('clash', 4), .42, 0, .07);
    else if (e.type === 'englishDown') { if (e.cause === 'melee') hit(either('clash', 4), .2, 0, .22, .9); }
    else if (e.type === 'death') { if (e.plate) hit(either('fall', 2), .22, at(), .09); }
    else if (e.type === 'ridden') hit(either('fall', 2), .3, at(), .12, .85);
    else if (e.type === 'impale') { if (D.pits) hit(either('pit', 2), .5, at(), .1); }
    else if (e.type === 'bolt') { if (e.from !== undefined) hit(either(ridge ? 'hornbow' : 'latch', 2), ridge ? .19 : .16, at(), .06); }     // the same word is used for a horse that bolts
    else if (e.type === 'charge') hit(either('roar', 2), .42, 0, 2);
    else if (e.type === 'rally') hit(either('roar', 2), .46, 0, 2, .92);
    else if (e.type === 'sent') hit(either('roar', 2), .24, 0, 2, .88);
    else if (e.type === 'rising') hit(either('roar', 2), .4, 0, 2, .8);
    else if (e.type === 'planted') [0, .2, .45, .6].forEach((t, i) => setTimeout(() => hit('mallet', .28, i % 2 ? .4 : -.4, .1), t * 1000));
    else if (e.type === 'waveOver') hit(either('roar', 2), french ? .2 : .34, 0, 2, 1.06);     // the English cheer
    else if (e.type === 'over' && e.won) hit('roar0', french ? .25 : .45, 0, 2, 1.06);
  }
  return {
    tick, event, hit,
    waveOpens: () => hit(either('roar', 2), .3, 0, 2, .86),          // the French shout as they come on
    dig: () => hit(D.pits ? 'spade' : 'mallet', D.pits ? .4 : .3, 0, .1),
    gun: pan => hit(either('smallgun', 3), .62, pan, .05) || sound.boom(pan, .5),
    state: () => ({ clips: Object.keys(clips), loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.v.toFixed(3)])), rain: sound.rain }),
  };
}
