// Yew • battle sounds made by arithmetic when the game opens, so they add nothing to the download.
// Plain functions that return samples, with no page or audio device here, so tests can run them.
export const RATE = 24000;
const { sin, exp, PI, min, max, floor, tanh, abs } = Math;
const TAU = PI * 2;

// The same dice every time, so a sound is the same on every phone.
function dice(seed) {
  return () => { seed = seed + 0x6d2b79f5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const blank = sec => new Float32Array(floor(sec * RATE));

// Two-pole band filter, in place of a whole filter library. `q` is how narrow it rings.
function band(x, freq, q) {
  const w = TAU * freq / RATE, a = sin(w) / (2 * q), b1 = -2 * Math.cos(w), n = 1 + a, out = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const y = (a * (x[i] - x2) - b1 * y1 - (1 - a) * y2) / n; x2 = x1; x1 = x[i]; y2 = y1; y1 = y; out[i] = y; }
  return out;
}
function low(x, freq) {
  const k = 1 - exp(-TAU * freq / RATE), out = new Float32Array(x.length);
  let y = 0, z = 0;
  for (let i = 0; i < x.length; i++) { y += k * (x[i] - y); z += k * (y - z); out[i] = z; }
  return out;
}
function hiss(sec, seed) { const r = dice(seed), x = blank(sec); for (let i = 0; i < x.length; i++) x[i] = r() * 2 - 1; return x; }
function level(x, peak) { let m = 1e-9; for (const v of x) m = max(m, abs(v)); for (let i = 0; i < x.length; i++) x[i] *= peak / m; return x; }
// Adds `s` into `x` from `at` seconds. In a loop the tail wraps round to the start, so there is no seam.
function lay(x, s, at, gain, wrap = false) {
  const o = floor(at * RATE);
  for (let i = 0; i < s.length; i++) { const j = o + i; if (j < x.length) x[j] += s[i] * gain; else if (wrap) x[j % x.length] += s[i] * gain; else break; }
}
// Turns steady noise into a loop by folding its last part over its first.
function fold(x, sec) {
  const n = floor(sec * RATE), len = x.length - n, out = x.slice(0, len);
  for (let i = 0; i < n; i++) { const u = i / n; out[i] = x[i] * Math.sqrt(u) + x[len + i] * Math.sqrt(1 - u); }
  return out;
}

// Steel on steel: a short scrape, a dull blow and partials that do not agree with each other.
export function clash(seed = 1) {
  const r = dice(seed), x = blank(.7), base = 900 + r() * 900;
  for (let k = 0; k < 11; k++) {
    const f = min(11000, base * (1 + k * .73 + r() * .5)), d = 7 + k * 2.4 + r() * 9, g = (.3 + r() * .7) / (1 + k * .22), p = r() * TAU;
    for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] += g * exp(-t * d) * sin(TAU * f * t + p); }
  }
  const n = band(hiss(.7, seed + 90), 3600, .7);
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE;
    x[i] += n[i] * 9 * exp(-t * 58) + 1.6 * exp(-t * 34) * sin(TAU * (190 - 260 * t) * t);
    x[i] = tanh(x[i] * .55) * min(1, t * 1500);
  }
  return level(x, .9);
}
// The same blow stopped by padding, wood or a man behind the steel: it knocks and does not ring. Most blows are these.
export function knock(seed = 1) {
  const x = low(clash(seed), 3600), r = dice(seed + 7), d = 16 + r() * 12, n = low(hiss(.7, seed + 40), 800), f = 130 + r() * 90;
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = x[i] * exp(-t * d) + n[i] * 1.8 * exp(-t * 32) + .5 * exp(-t * 28) * sin(TAU * f * t); }
  return level(x, .88);
}
// A man in armour going down in the mud.
export function fall(seed = 1) {
  const x = blank(.8), r = dice(seed), n = low(hiss(.4, seed), 520);
  for (let i = 0; i < n.length; i++) { const t = i / RATE; n[i] = n[i] * 5 * exp(-t * 15) + .7 * exp(-t * 20) * sin(TAU * 72 * t); }
  lay(x, n, 0, 1);
  for (let k = 0; k < 4; k++) lay(x, clash(seed * 7 + k), .02 + r() * .2, .12 + r() * .12);
  return level(low(x, 5200), .85);
}
// The steel bow of a crossbow let go: a wooden knock and a dead string.
export function latch(seed = 1) {
  const x = band(hiss(.32, seed), 1500, .8), r = dice(seed), f = 150 + r() * 30;
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = x[i] * 6 * exp(-t * 75) + .9 * exp(-t * 26) * sin(TAU * f * t * (1 - t * .5)) + .35 * exp(-t * 60) * sin(TAU * 940 * t); }
  return level(x, .85);
}
// A mallet driving a stake.
export function mallet(seed = 1) {
  const x = low(hiss(.35, seed), 1700), r = dice(seed), f = 170 + r() * 50;
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = x[i] * 3 * exp(-t * 60) + exp(-t * 24) * sin(TAU * f * t) + .4 * exp(-t * 40) * sin(TAU * f * 2.7 * t); }
  return level(x, .85);
}

// A throat is a buzz sent through a few resonances. These are for an open "ah".
const AH = [[680, 5, 1], [1120, 7, .62], [2480, 9, .28], [3300, 9, .12]];
function throat(buzz, shape = AH) {
  const out = new Float32Array(buzz.length);
  for (const [f, q, g] of shape) { const y = band(buzz, f, q); for (let i = 0; i < y.length; i++) out[i] += y[i] * g; }
  return out;
}
// Many men shouting, a little apart from each other, not on one note and not with one mouth.
const MOUTHS = [AH, [[590, 3.5, 1], [960, 5, .8], [2300, 6, .3]], [[760, 3.5, 1], [1350, 5, .6], [2650, 6, .35]], [[480, 3.5, 1], [820, 5, .7], [2200, 6, .2]]];
export function roar(seed = 1, sec = 2.6, men = 28) {
  const r = dice(seed), n = floor(sec * RATE), dry = blank(sec);
  MOUTHS.forEach((shape, k) => {
    const buzz = blank(sec), rough = hiss(sec, seed + k * 9 + 5);
    for (let m = k; m < men; m += MOUTHS.length) {
      const start = r() * sec * .32, long = sec * (.35 + r() * .32), f0 = 130 + r() * 170, lift = .1 + r() * .4, g = .4 + r() * .8, breathy = .25 + r() * .5;
      let p = r(), drift = 0;
      for (let i = floor(start * RATE); i < n; i++) {
        const t = i / RATE - start, u = t / long;
        if (u >= 1) break;
        drift += ((r() - .5) * .02 - drift * .004);        // a shouting voice cracks and wanders
        p += f0 * (1 + lift * sin(PI * min(1, u * 1.3)) + drift) / RATE; if (p > 1) p -= 1;
        const open = p < .45 ? 1 : .25;                     // breath comes through as the throat opens
        buzz[i] += g * ((1 - 2 * p) * (1 - breathy) + rough[i] * breathy * open * 1.5) * min(1, t * 12) * min(1, (1 - u) * 2);
      }
    }
    const y = throat(buzz, shape);
    for (let i = 0; i < n; i++) dry[i] += y[i];
  });
  for (let i = 0; i < n; i++) dry[i] = tanh(dry[i] * .5);
  const x = blank(sec + .5);
  lay(x, dry, 0, 1); lay(x, low(dry, 1500), .09, .35); lay(x, low(dry, 1000), .21, .2);   // off the trees
  for (let i = 0; i < RATE * .4; i++) x[x.length - 1 - i] *= i / (RATE * .4);
  return level(x, .9);
}
// One to three men close by, shouting: at the enemy, to each other, or because they are hurt.
export function yell(seed = 1) { const r = dice(seed + 300); return roar(seed + 60, .55 + r() * .6, 1 + floor(r() * 3)); }
export function hurt(seed = 1) {
  const r = dice(seed), sec = .5 + r() * .35, buzz = blank(sec), rough = hiss(sec, seed + 3), f0 = 170 + r() * 90;
  let p = 0;
  for (let i = 0; i < buzz.length; i++) {
    const u = i / buzz.length;
    p += f0 * (1.25 - .6 * u + .02 * sin(u * 70)) / RATE; if (p > 1) p -= 1;
    buzz[i] = ((1 - 2 * p) * .6 + rough[i] * .7 * (p < .45 ? 1 : .3)) * min(1, u * 14) * (1 - u) ** 1.3;
  }
  const dry = throat(buzz, MOUTHS[floor(r() * 4)]), x = blank(sec + .25);
  for (let i = 0; i < dry.length; i++) dry[i] = tanh(dry[i] * 1.4);
  lay(x, dry, 0, 1); lay(x, low(dry, 1200), .1, .3);
  return level(x, .85);
}
// ---- arrows by the hundred
// A flight going over: every shaft hisses past on its own, a little after the last.
export function flight(seed = 1) {
  const sec = 1.7, x = blank(sec), r = dice(seed), air = [0, 1, 2, 3].map(k => band(hiss(.6, seed + k), 1500 + k * 900, 1.6 + k * .4));
  for (let m = 0; m < 70; m++) {
    const at = .02 + (r() + r()) * .52, long = .16 + r() * .3, g = .2 + r() * .8, a = air[floor(r() * 4)], o = floor(at * RATE), n = floor(long * RATE), from = floor(r() * 2000);
    for (let i = 0; i < n && o + i < x.length; i++) { const u = i / n; x[o + i] += a[from + i] * g * sin(PI * u ** .6) ** 2; }
  }
  const under = low(hiss(sec, seed + 9), 420);
  for (let i = 0; i < x.length; i++) x[i] += under[i] * 1.6 * sin(PI * i / x.length) ** 2;
  return level(x, .85);
}
// The same flight coming down: earth, wood, cloth, and here and there a helmet.
export function hail(seed = 1) {
  const x = blank(1.4), r = dice(seed), thud = [0, 1, 2].map(k => {
    const t = low(hiss(.12, seed + k), 700 + k * 500), f = 120 + k * 45;
    for (let i = 0; i < t.length; i++) { const s = i / RATE; t[i] = t[i] * 3 * exp(-s * 70) + .8 * exp(-s * 50) * sin(TAU * f * s); }
    return level(t, 1);
  }), tick = [0, 1].map(k => knock(seed * 3 + k).slice(0, floor(.16 * RATE)));
  for (const t of tick) for (let i = 0; i < t.length; i++) t[i] *= 1 - i / t.length;
  for (let m = 0; m < 64; m++) lay(x, thud[floor(r() * 3)], (r() + r()) * .55, .2 + r() * .7);
  for (let m = 0; m < 4; m++) lay(x, tick[m % 2], .1 + r() * .9, .1 + r() * .25);
  return level(x, .88);
}
// ---- weight
// Riders or a rush of armed men striking the line: one great blow, then wood, steel and bodies.
export function crash(seed = 1) {
  const x = blank(1.9), r = dice(seed), n = low(hiss(1.2, seed), 900), f = 74 + r() * 14;
  for (let i = 0; i < n.length; i++) { const t = i / RATE; n[i] = tanh(n[i] * 6 * exp(-t * 8) + 1.6 * exp(-t * 7) * sin(TAU * f * t * exp(-t * 1.6)) + .8 * exp(-t * 16) * sin(TAU * f * 2.6 * t)); }
  lay(x, n, 0, 1);
  for (let k = 0; k < 7; k++) {                                              // shafts and stakes breaking
    const s = band(hiss(.1, seed + 20 + k), 900 + r() * 1500, 1.4);
    for (let i = 0; i < s.length; i++) s[i] *= exp(-i / RATE * 55);
    lay(x, level(s, 1), .01 + r() * .35, .2 + r() * .35);
  }
  for (let k = 0; k < 9; k++) lay(x, k % 3 ? knock(seed * 17 + k) : clash(seed * 17 + k), .02 + r() * .7, .12 + r() * .26);
  lay(x, roar(seed + 80, .9, 7), .1, .3);
  for (let i = 0; i < RATE * .3; i++) x[x.length - 1 - i] *= i / (RATE * .3);
  return level(x, .95);
}
// A horse coming down at speed.
export function tumble(seed = 1) {
  const x = blank(1), r = dice(seed), n = low(hiss(.6, seed), 420);
  for (let i = 0; i < n.length; i++) { const t = i / RATE; n[i] = n[i] * 6 * exp(-t * 10) + 1.2 * exp(-t * 11) * sin(TAU * (88 - 30 * t) * t); }
  lay(x, n, 0, 1); lay(x, n, .14 + r() * .08, .6); lay(x, n, .34 + r() * .1, .3);
  for (let k = 0; k < 4; k++) lay(x, low(clash(seed * 9 + k), 3200), .04 + r() * .4, .1 + r() * .13);
  for (let i = 0; i < 1200; i++) x[x.length - 1 - i] *= i / 1200;
  return level(x, .92);
}
// ---- Crécy, 1346
// A bow of horn and sinew, as crossbowmen carried before steel ones were common: a duller knock than `latch`.
export function hornbow(seed = 1) {
  const x = low(hiss(.3, seed), 1300), r = dice(seed), f = 118 + r() * 34;
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = x[i] * 3.4 * exp(-t * 62) + .8 * exp(-t * 30) * sin(TAU * f * t * (1 - t * .7)) + .22 * exp(-t * 80) * sin(TAU * 610 * t); }
  return level(x, .85);
}
// A small gun: the powder spits, then a hard flat crack with little weight behind it.
export function smallgun(seed = 1) {
  const x = blank(1.9), spit = band(hiss(.16, seed), 4200, .8), crack = hiss(1.6, seed + 1), body = low(hiss(1.6, seed + 2), 700), r = dice(seed), f = 105 + r() * 25;
  for (let i = 0; i < spit.length; i++) spit[i] *= min(1, i / RATE * 30) * (.5 + .5 * r());
  lay(x, spit, 0, .5);
  const shot = blank(1.6);
  for (let i = 0; i < shot.length; i++) {
    const t = i / RATE;
    shot[i] = tanh(crack[i] * 2.2 * exp(-t * 48) + body[i] * 5 * exp(-t * 9) + 1.5 * exp(-t * 13) * sin(TAU * f * t * exp(-t * 2.2)));
  }
  lay(x, shot, .15, 1);
  const roll = low(hiss(1.6, seed + 3), 260);                               // the report rolling off down the valley
  for (let i = 0; i < roll.length; i++) { const t = i / RATE; roll[i] *= 2.6 * min(1, t * 14) * exp(-t * 3.2); }
  lay(x, roll, .2, 1);
  lay(x, low(shot, 900), .34, .34); lay(x, low(shot, 500), .58, .22);      // back from the far slope
  for (let i = 0; i < RATE * .3; i++) x[x.length - 1 - i] *= i / (RATE * .3);
  return level(x, .92);
}
// The storm that broke over both armies, going away: a long uneven roll with no crack to it.
export function thunder(seed = 1) {
  const sec = 6.5, a = low(hiss(sec, seed), 95), c = low(hiss(sec, seed + 1), 330), r = dice(seed), x = blank(sec), peals = [];
  for (let k = 0; k < 8; k++) peals.push([.15 + r() * 3.6, .4 + r() * .6, 1.4 + r() * 2.4]);
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE; let e = 0;
    for (const [at, g, d] of peals) if (t > at) e += g * min(1, (t - at) * 7) * exp(-(t - at) * d);
    x[i] = tanh((a[i] * 7 + c[i] * 2.2 * exp(-t * .5)) * e) * min(1, (sec - t) * .9);
  }
  return level(x, .9);
}
// A horse and rider going down into a pit: the drop, the weight, the harness after it.
export function pit(seed = 1) {
  const x = blank(.95), r = dice(seed), n = low(hiss(.6, seed), 380);
  for (let i = 0; i < n.length; i++) { const t = i / RATE; n[i] = n[i] * 6 * exp(-t * 11) + 1.1 * exp(-t * 14) * sin(TAU * (58 - 20 * t) * t); }
  lay(x, n, 0, 1); lay(x, n, .16, .55);
  for (let k = 0; k < 3; k++) lay(x, low(clash(seed * 5 + k), 2600), .06 + r() * .3, .12 + r() * .1);
  for (let i = 0; i < 1200; i++) x[x.length - 1 - i] *= i / 1200;
  return level(x, .9);
}
// A spade into turf and the clod thrown out.
export function spade(seed = 1) {
  const x = blank(.55), cut = band(hiss(.16, seed), 1900, .7), clod = low(hiss(.2, seed + 1), 480);
  for (let i = 0; i < cut.length; i++) { const t = i / RATE; cut[i] *= min(1, t * 90) * exp(-t * 26); }
  for (let i = 0; i < clod.length; i++) clod[i] *= exp(-i / RATE * 30);
  lay(x, level(cut, 1), 0, .6); lay(x, level(clod, 1), .3, .8);
  return level(x, .8);
}

// ---- loops
// August crickets, for the slope after dark.
export function crickets(seed = 14) {
  const x = blank(6), r = dice(seed);
  for (let c = 0; c < 7; c++) {
    const f = 3900 + r() * 1300, every = 6 / (5 + floor(r() * 5)), off = r() * 6, g = .2 + r() * .8, chirp = blank(.16);
    for (let i = 0; i < chirp.length; i++) { const t = i / RATE; chirp[i] = t < .12 ? sin(TAU * f * t) * sin(PI * (t / .04)) ** 2 : 0; }
    for (let t = 0; t < 5.999; t += every) lay(x, chirp, (off + t) % 6, g, true);
  }
  return level(x, .7);
}
// Hundreds of men walking in harness over wet ground.
export function march(seed = 4) {
  const x = blank(4), r = dice(seed), feet = [], ring = [];
  for (let k = 0; k < 6; k++) {
    const n = low(hiss(.2, seed + k), 420 + k * 130), s = band(hiss(.2, seed + 20 + k), 1500 + k * 260, 1.1), f = blank(.2);
    for (let i = 0; i < f.length; i++) { const t = i / RATE; f[i] = n[i] * 4 * exp(-t * 34) + s[i] * 1.6 * exp(-(((t - .05) / .03) ** 2)); }
    feet.push(level(f, 1));
  }
  for (let k = 0; k < 4; k++) ring.push(clash(seed * 31 + k).slice(0, floor(.22 * RATE)));
  for (const t of ring) for (let i = 0; i < t.length; i++) t[i] *= 1 - i / t.length;
  // Nobody keeps step across a ploughed field: a steady trample, thicker and thinner.
  for (let m = 0; m < 260; m++) {
    const at = (m + r()) / 65;
    lay(x, feet[floor(r() * 6)], at, .25 + r() * .5, true);
    if (r() < .16) lay(x, ring[floor(r() * 4)], at, .02 + r() * .045, true);
  }
  return level(x, .8);
}
// Hand to hand: blows near and far, and the noise men make.
export function melee(seed = 6) {
  const x = blank(5), r = dice(seed), blows = [1, 2, 3, 4, 5].map(k => clash(seed * 13 + k)), far = blows.map(s => low(s, 1500)), thud = [1, 2].map(k => fall(seed + k));
  for (let k = 0; k < 34; k++) lay(x, far[floor(r() * 5)], r() * 5, .25 + r() * .4, true);
  for (let k = 0; k < 5; k++) lay(x, blows[k], r() * 5, .14 + r() * .24, true);
  for (let k = 0; k < 12; k++) lay(x, knock(seed * 11 + k % 4), r() * 5, .2 + r() * .3, true);
  for (let k = 0; k < 6; k++) lay(x, thud[k % 2], r() * 5, .3 + r() * .25, true);
  for (let k = 0; k < 5; k++) lay(x, roar(seed + 40 + k, .5 + r() * .7, 4), k + r() * .6, .24 + r() * .16, true);
  return level(x, .85);
}
// The thick of it, where the melee is one noise: laid over `melee`, and of another length so the two never line up twice.
export function press(seed = 12) {
  const x = blank(6.7), r = dice(seed), blows = [1, 2, 3].map(k => clash(seed * 19 + k)), dull = [1, 2, 3, 4, 5, 6, 7].map(k => knock(seed * 23 + k)), thud = [1, 2, 3].map(k => fall(seed + k)), men = [1, 2, 3, 4].map(k => yell(seed + k));
  for (let k = 0; k < 120; k++) lay(x, dull[floor(r() * 7)], r() * 6.7, .15 + r() * .35, true);
  for (let k = 0; k < 9; k++) lay(x, blows[k % 3], r() * 6.7, .08 + r() * .2, true);
  for (let k = 0; k < 20; k++) lay(x, thud[k % 3], r() * 6.7, .3 + r() * .3, true);
  for (let k = 0; k < 22; k++) lay(x, men[k % 4], r() * 6.7, .2 + r() * .3, true);
  return level(x, .85);
}
// Hundreds of men shouting without a pause, near and far.
export function host(seed = 15) {
  const x = blank(7.3), r = dice(seed);
  for (let k = 0; k < 7; k++) { const s = roar(seed + k * 3, 2.4 + r() * .8, 16); lay(x, k % 2 ? s : low(s, 1900), k * 7.3 / 7 + r() * .4, .6 + r() * .4, true); }
  return level(x, .8);
}
// Horses by the score. Each keeps its own three-beat gallop, and the ground hums under them all.
export function hooves(seed = 18) {
  const sec = 4.2, x = blank(sec), r = dice(seed), beat = [0, 1, 2, 3].map(k => {
    const n = low(hiss(.2, seed + k), 520 + k * 160), f = 82 + k * 17;
    for (let i = 0; i < n.length; i++) { const t = i / RATE; n[i] = n[i] * 4 * exp(-t * 38) + exp(-t * 26) * sin(TAU * f * t * (1 - t)) + .45 * exp(-t * 44) * sin(TAU * f * 2.4 * t); }
    return level(n, 1);
  }), bit = clash(seed).slice(0, floor(.14 * RATE));
  for (let i = 0; i < bit.length; i++) bit[i] *= 1 - i / bit.length;
  for (let h = 0; h < 13; h++) {
    const strides = 8 + floor(r() * 3), step = sec / strides, off = r() * sec, g = .3 + r() * .7;
    for (let s = 0; s < strides; s++) for (const [u, v] of [[0, .7], [.2, .8], [.4, 1]]) lay(x, beat[floor(r() * 4)], (off + (s + u) * step + r() * .012) % sec, g * v * (.8 + r() * .4), true);
    lay(x, bit, r() * sec, .1, true);
  }
  return level(x, .85);
}
// What so much weight does to the ground. Mostly too low for a phone, so it carries a growl an octave or two up that a phone can play.
export function rumble(seed = 21) {
  const sec = 5.5, a = low(hiss(sec, seed), 70), c = band(hiss(sec, seed + 1), 170, 1.2), x = new Float32Array(a.length);
  for (let i = 0; i < x.length; i++) { const t = i / RATE, w = .75 + .25 * sin(TAU * t * .9) * sin(TAU * t * .37); x[i] = tanh(a[i] * 9 * w) * .9 + tanh(c[i] * 5 * w) * .6; }
  return level(fold(x, .5), .85);
}
// Kettledrums somewhere behind the banners, small ones struck with sticks. They quicken nothing; there are only more of them to hear.
export function drums(seed = 24) {
  const sec = 4, x = blank(sec), r = dice(seed), skin = [0, 1].map(k => {
    const f = k ? 142 : 96, d = blank(.5), n = low(hiss(.5, seed + k), 1600);
    for (let i = 0; i < d.length; i++) { const t = i / RATE; d[i] = exp(-t * 11) * sin(TAU * f * t * (1 + .25 * exp(-t * 30))) + .5 * exp(-t * 17) * sin(TAU * f * 1.59 * t) + n[i] * 2.2 * exp(-t * 70); }
    return level(d, 1);
  });
  for (let q = 0; q < 8; q++) for (const [u, k, g] of [[0, 0, 1], [.5, 1, .55], [.75, 1, .4], ...(q % 4 === 3 ? [[.25, 1, .5]] : [])])
    for (let m = 0; m < 3; m++) lay(x, skin[k], (q + u) * .5 + r() * .02, g * (.6 + r() * .3), true);
  return level(low(x, 2400), .85);
}
export function fire(seed = 8) {
  const base = low(hiss(4.5, seed), 260), body = band(hiss(4.5, seed + 1), 900, .5), r = dice(seed), x = new Float32Array(base.length);
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = base[i] * 1.1 * (.8 + .2 * sin(TAU * 1.7 * t)) + body[i] * .3; }
  const loop = fold(x, .5);
  for (let k = 0; k < 170; k++) {
    const c = band(hiss(.03, seed + 50 + k), 1800 + r() * 4200, 1.5);
    for (let i = 0; i < c.length; i++) c[i] *= exp(-i / RATE * 190);
    lay(loop, level(c, 1), r() * 4, .1 + r() * r() * .75, true);
  }
  return level(loop, .8);
}
export function river(seed = 9) {
  const a = band(hiss(5.6, seed), 520, .6), c = band(hiss(5.6, seed + 1), 1700, .7), r = dice(seed), x = new Float32Array(a.length);
  for (let i = 0; i < x.length; i++) { const t = i / RATE; x[i] = a[i] * .55 * (.8 + .2 * sin(TAU * .4 * t)) + c[i] * .8 * (.7 + .3 * sin(TAU * .61 * t + 2)); }
  const loop = fold(x, .6);
  // Water turning over: small rising notes.
  for (let k = 0; k < 40; k++) {
    const f = 330 + r() * 640, s = blank(.09);
    for (let i = 0; i < s.length; i++) { const t = i / RATE; s[i] = sin(TAU * (f + f * 3 * t) * t) * exp(-t * 42) * min(1, t * 400); }
    lay(loop, s, r() * 5, .07 + r() * .14, true);
  }
  return level(loop, .8);
}

export const MAKES = {
  clash0: () => clash(11), clash1: () => clash(23), clash2: () => clash(37), clash3: () => clash(58),
  knock0: () => knock(4), knock1: () => knock(12), knock2: () => knock(27), knock3: () => knock(33),
  fall0: () => fall(3), fall1: () => fall(9), latch0: () => latch(2), latch1: () => latch(5),
  mallet: () => mallet(4),
  roar0: () => roar(5), roar1: () => roar(17, 2.2, 20), roar2: () => roar(29, 3, 34),
  yell0: () => yell(1), yell1: () => yell(2), yell2: () => yell(3), yell3: () => yell(4), yell4: () => yell(5), yell5: () => yell(6),
  hurt0: () => hurt(1), hurt1: () => hurt(2), hurt2: () => hurt(3), hurt3: () => hurt(4),
  flight0: () => flight(2), flight1: () => flight(5), flight2: () => flight(9), hail0: () => hail(3), hail1: () => hail(6), hail2: () => hail(8),
  crash0: () => crash(4), crash1: () => crash(9), tumble0: () => tumble(3), tumble1: () => tumble(7),
  hornbow0: () => hornbow(2), hornbow1: () => hornbow(7), smallgun0: () => smallgun(3), smallgun1: () => smallgun(8), smallgun2: () => smallgun(15),
  thunder0: () => thunder(4), thunder1: () => thunder(21), pit0: () => pit(3), pit1: () => pit(10), spade: () => spade(5),
  hooves: () => hooves(), rumble: () => rumble(), melee: () => melee(), march: () => march(), press: () => press(), host: () => host(), drums: () => drums(), fire: () => fire(), river: () => river(), crickets: () => crickets(),
};
export const LOOPS = ['march', 'melee', 'press', 'host', 'hooves', 'rumble', 'drums', 'fire', 'river', 'crickets'];
// Sounds that belong to one kind of ground (`look` in the battle data). The rest are made for every battle.
const ONLY = { hornbow: 'ridge', smallgun: 'ridge', thunder: 'ridge', pit: 'ridge', spade: 'ridge', crickets: 'ridge', river: 'river', fire: 'siege' };
export const needed = look => Object.keys(MAKES).filter(k => (ONLY[k.replace(/\d$/, '')] || look) === look);
