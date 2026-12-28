// Yew • everything heard on the field beyond your own bow: hooves, men on the march, arrow storms, hand-to-hand
// fighting, crossbows, guns, fire, water and weather. It shares the audio device that audio.js opens, and reads
// the battle without changing it. How loud and how crowded it gets follows sim/fury.js, as the shaking ground does.
import { MAKES, RATE, needed } from './makes.js';

const clamp = x => Math.max(0, Math.min(1, x));
const CROWD = 30;                                // sounds at once; past two thirds of it only the ones that matter are let in
const over = (v, from) => clamp((v - from) / (1 - from));
const CALM = { hooves: 0, feet: 0, clash: 0, storm: 0, blow: 0, level: 0, ground: 0, hoofX: 0, feetX: 0 };
const RAIN = { rain: 1, heavy: 1, drizzle: .55 };     // how much of the recorded storm each weather lets through; dry leaves a breath of wind

export function makeField(sound, b, S) {
  const D = b.data, french = D.side === 'french', ridge = D.look === 'ridge';
  const made = {}, clips = {}, loops = {}, last = {};
  let bus = null, bed = null, now = 0, rumble = 1.5, wet = null, busy = 0, fury = CALM, steel = 0, voices = 0, gave = 0;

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
    if (!bus) {
      // One squeeze over the whole field, so a great press of men sounds thick instead of broken.
      const squeeze = c.createDynamicsCompressor();
      squeeze.threshold.value = -17; squeeze.knee.value = 14; squeeze.ratio.value = 3.5; squeeze.attack.value = .006; squeeze.release.value = .22;
      bus = c.createGain(); bus.connect(squeeze); squeeze.connect(sound.master);
      bed = c.createGain(); bed.connect(bus);            // the steady noise, which gives way for a moment to a great blow
    }
    for (const k in made) {
      const clip = clips[k] = c.createBuffer(1, made[k].length, RATE);
      clip.getChannelData(0).set(made[k]); delete made[k];
    }
    return true;
  }

  // One sound, once. `gap` keeps a crowd of the same event from becoming noise.
  function hit(name, v, pan = 0, gap = .05, pitch = 1, matters = false) {
    if (!bus || !clips[name] || sound.silent || busy >= CROWD || (!matters && busy > CROWD * .67)) return false;
    const kind = name.replace(/\d$/, '');
    if (now - (last[kind] ?? -9) < gap) return false;
    last[kind] = now;
    const c = sound.ctx, src = c.createBufferSource(), g = c.createGain(), side = c.createStereoPanner ? c.createStereoPanner() : null;
    src.buffer = clips[name]; src.playbackRate.value = pitch * (.94 + Math.random() * .12); g.gain.value = v;
    src.connect(g);
    if (side) { side.pan.value = Math.max(-.85, Math.min(.85, pan || 0)); g.connect(side); side.connect(bus); } else g.connect(bus);
    src.onended = () => { busy--; src.disconnect(); g.disconnect(); side?.disconnect(); };
    src.start(); busy++;
    return true;
  }
  // The rest of the field drops back under a great blow, then comes up again.
  function blow(name, v, pan, gap, pitch) {
    if (!hit(name, v, pan, gap, pitch, true)) return false;
    const t = sound.ctx.currentTime;
    bed.gain.setTargetAtTime(.45, t, .02); gave = now + .22;
    return true;
  }
  const either = (name, n) => name + (Math.random() * n | 0);

  function loop(name, v, pan = 0) {
    if (!clips[name]) return;
    let l = loops[name];
    if (!l) {
      if (v < .004) return;
      const c = sound.ctx, src = c.createBufferSource(), g = c.createGain();
      const side = c.createStereoPanner ? c.createStereoPanner() : null;
      src.buffer = clips[name]; src.loop = true; g.gain.value = 0; src.connect(g);
      if (side) { g.connect(side); side.connect(bed); } else g.connect(bed);
      src.start(0, Math.random() * clips[name].duration);
      l = loops[name] = { g, side, v: 0, pan: 0 };
    }
    if (Math.abs(l.v - v) > .003 || (v === 0 && l.v)) { l.v = v; l.g.gain.setTargetAtTime(v, sound.ctx.currentTime, .18); }
    if (l.side && Math.abs(l.pan - pan) > .04) { l.pan = pan; l.side.pan.setTargetAtTime(pan, sound.ctx.currentTime, .3); }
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

  // Blows and shouts heard one by one over the steady noise, more of them the fiercer it gets.
  function scatter(dt) {
    const side = () => Math.random() * 1.7 - .85, some = v => v * (.5 + Math.random() * .5);
    steel += dt * 11 * fury.clash ** 1.3; voices += dt * (fury.level > .2 ? 3.4 * over(fury.level, .2) : 0);
    if (steel > 1) { steel = Math.random() * .5; hit(either(Math.random() < .3 ? 'clash' : 'knock', 4), some(.16 + .24 * fury.clash), side(), .04, .8 + Math.random() * .4); }
    if (voices > 1) { voices = Math.random() * .5; hit(either('yell', 6), some(.14 + .2 * fury.level), side(), .1, .9 + Math.random() * .2); }
  }
  // The battle, read once a frame.
  function tick(screen, dt, fierce = CALM) {
    if (sound.paused || sound.hidden) return;
    now += dt; fury = fierce;
    const live = open(), fight = screen === 'battle';
    weather(screen, dt);
    if (!live) return;
    let torches = 0;
    if (fight) for (const a of b.agents) if (a.type === 'torch' && S.isActive(a)) torches++;
    bus.gain.setTargetAtTime(sound.talking ? .45 : 1, sound.ctx.currentTime, .08);      // room for a captain to be heard
    if (now > gave) bed.gain.setTargetAtTime(1 - .42 * clamp(sound.pull), sound.ctx.currentTime, .16);      // the field falls away as you draw
    const across = x => Math.max(-.7, Math.min(.7, (x || 0) / 60));
    loop('march', .25 * fury.feet, across(fury.feetX));
    loop('hooves', .6 * fury.hooves, across(fury.hoofX));
    loop('rumble', .46 * fury.ground + .2 * fury.blow);
    loop('melee', fury.clash > .02 ? .1 + .46 * fury.clash : 0);
    loop('press', .8 * over(fury.clash, .15));
    loop('host', .6 * over(fury.level, .25));
    loop('drums', .26 * over(fury.level, .35));
    if (fight) scatter(dt);
    loop('fire', torches ? .05 + .09 * clamp(torches / 20) : 0);
    loop('river', screen !== 'menu' && screen !== 'road' ? (fight ? .045 : .09) : 0);
    const light = D.light ? D.light[Math.min(D.light.length - 1, Math.max(0, b.wave + (fight ? 0 : 1)))] : 1;
    loop('crickets', light < .4 && screen !== 'menu' ? (fight ? .012 : .035) : 0);
  }

  // `pan` puts a place on the field between the ears.
  function event(e, pan) {
    const at = () => pan(e.x, e.z) / 5;
    if (e.type === 'contact') { hit(either(Math.random() < .4 ? 'clash' : 'knock', 4), .42, 0, .07); blow(either('crash', 2), .34 + .3 * fury.level, Math.random() * .8 - .4, 1.1); }
    else if (e.type === 'loose') hit(either('flight', 3), .1 + .3 * clamp(e.flight.n / 130), pan(e.flight.sx, e.flight.sz) / 6, .14);
    else if (e.type === 'land') hit(either('hail', 3), .08 + .3 * clamp(e.flight.n / 130), pan(e.flight.x, e.flight.z) / 6, .12);
    else if (e.type === 'horseDown') hit(either('tumble', 2), .5, at(), .13, 1, true);
    else if (e.type === 'englishDown') { if (e.cause === 'melee') hit(either('knock', 4), .24, 0, .22, .9); hit(either('hurt', 4), .24, Math.random() - .5, .5); }
    else if (e.type === 'death') { if (e.plate) hit(either('fall', 2), .24, at(), .09); if (Math.random() < .4) hit(either('hurt', 4), .22, at(), .28); }
    else if (e.type === 'ridden') hit(either('fall', 2), .3, at(), .12, .85);
    else if (e.type === 'impale') { if (D.pits) hit(either('pit', 2), .5, at(), .1); else blow(either('crash', 2), .5, at(), .45); }
    else if (e.type === 'bolt') { if (e.from !== undefined) hit(either(ridge ? 'hornbow' : 'latch', 2), ridge ? .19 : .16, at(), .06); }     // the same word is used for a horse that bolts
    else if (e.type === 'charge') { hit(either('roar', 3), .6, 0, 2, 1, true); blow(either('crash', 2), .55, 0, 1); }
    else if (e.type === 'rally') hit(either('roar', 2), .46, 0, 2, .92);
    else if (e.type === 'sent') hit(either('roar', 2), .24, 0, 2, .88);
    else if (e.type === 'rising') hit(either('roar', 2), .4, 0, 2, .8);
    else if (e.type === 'planted') [0, .2, .45, .6].forEach((t, i) => setTimeout(() => hit('mallet', .28, i % 2 ? .4 : -.4, .1), t * 1000));
    else if (e.type === 'waveOver') hit(either('roar', 3), french ? .24 : .5, 0, 2, 1.06, true);     // the English cheer
    else if (e.type === 'over' && e.won) hit('roar0', french ? .25 : .45, 0, 2, 1.06);
  }
  return {
    tick, event, hit,
    waveOpens: () => hit(either('roar', 3), .42, 0, 2, .86, true),          // the French shout as they come on
    dig: () => hit(D.pits ? 'spade' : 'mallet', D.pits ? .4 : .3, 0, .1),
    gun: pan => blow(either('smallgun', 3), .62, pan, .05) || sound.boom(pan, .5),
    state: () => ({ clips: Object.keys(clips), loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.v.toFixed(3)])), rain: sound.rain, busy, level: fury.level }),
  };
}
