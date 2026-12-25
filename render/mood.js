// Yew • the light of the day. Each field has two or three moments, and the battle moves between them wave by
// wave: Harfleur's haze thickens with smoke, night comes down on the Somme, and rain closes over Agincourt
// before a low sun breaks under the cloud. Colours are linear light unless written as 0x numbers.
import * as T from '../three.module.min.js';

const { min, max, floor, exp, abs } = Math;
// sky: low and high open sky, dark cloud, horizon, glow of the hidden sun, blush on the cloud edges.
// mist: the far haze. hemi, sun, fill: light on men and buildings. key, shade: light on the ground.
const M = (sky, mist, hemi, sun, fill, ground) => ({ sky, mist, hemi, sun, fill, ground });
export const MOODS = {
  siege: [
    // A September morning, dry, with gun smoke lying about.
    M({ low: [.72, .62, .48], high: [.20, .28, .40], dark: [.26, .27, .30], horizon: [.50, .46, .40], glow: [.55, .42, .24], blush: [.05, .035, .02] },
      [.46, .43, .39], [0xd6deea, 0x6f6455, 1.65], [0xffe6c6, 3.0], [0xf4f0ec, 2.5], { key: [1.28, 1.06, .80], shade: [.62, .70, .84] }),
    // Late afternoon, the sun low and brown through the smoke.
    M({ low: [.80, .47, .22], high: [.17, .20, .28], dark: [.16, .13, .14], horizon: [.44, .32, .23], glow: [.75, .40, .14], blush: [.10, .04, .02] },
      [.40, .30, .22], [0xdcd2cc, 0x6e5a48, 1.6], [0xffcf98, 3.3], [0xffeedd, 2.4], { key: [1.45, .98, .62], shade: [.60, .60, .74] }),
  ],
  fields: [
    M({ low: [.44, .45, .45], high: [.13, .17, .23], dark: [.08, .095, .12], horizon: [.30, .33, .35], glow: [.24, .23, .19], blush: [.02, .022, .025] },
      [.28, .305, .32], [0xd4dce6, 0x5f6a58, 1.9], [0xf4ead8, 2.5], [0xf0f2ff, 2.5], { key: [1.05, 1.0, .88], shade: [.66, .73, .84] }),
    M({ low: [.38, .37, .35], high: [.085, .105, .15], dark: [.045, .055, .075], horizon: [.23, .245, .26], glow: [.36, .28, .17], blush: [.02, .018, .018] },
      [.21, .225, .24], [0xc4cedc, 0x555c50, 1.75], [0xffe4bc, 2.7], [0xe6ebff, 2.3], { key: [1.12, .98, .76], shade: [.56, .64, .78] }),
  ],
  river: [
    // From early afternoon to an hour after nightfall.
    M({ low: [.62, .58, .50], high: [.17, .23, .32], dark: [.13, .15, .19], horizon: [.42, .42, .41], glow: [.42, .34, .22], blush: [.03, .025, .02] },
      [.37, .375, .375], [0xdce4ee, 0x666a5c, 1.8], [0xfff0d8, 2.7], [0xf6f4f4, 2.5], { key: [1.14, 1.0, .82], shade: [.64, .71, .84] }),
    M({ low: [.78, .40, .20], high: [.13, .15, .25], dark: [.09, .08, .12], horizon: [.38, .27, .24], glow: [.70, .30, .10], blush: [.10, .035, .03] },
      [.31, .235, .235], [0xd4cce0, 0x64564e, 1.65], [0xffba80, 3.1], [0xf2e4e8, 2.2], { key: [1.42, .86, .54], shade: [.52, .56, .78] }),
    M({ low: [.13, .14, .20], high: [.03, .045, .09], dark: [.018, .022, .042], horizon: [.095, .10, .155], glow: [.13, .09, .07], blush: [.012, .008, .014] },
      [.075, .085, .13], [0xa2b4dc, 0x3c4250, 1.55], [0xb4c4f0, 1.5], [0xc8d4ff, 1.9], { key: [.50, .55, .72], shade: [.42, .50, .76] }),
  ],
  ridge: [
    // Crécy: washed gold low in the west after a storm, slate cloud above. Then the night.
    M({ low: [.92, .58, .28], high: [.13, .16, .25], dark: [.07, .07, .10], horizon: [.46, .36, .28], glow: [.75, .42, .16], blush: [.28, .037, .083] },
      [.40, .33, .29], [0xe9dcc8, 0x74664e, 1.75], [0xffcf98, 3.3], [0xffecd6, 2.8], { key: [1.56, .98, .62], shade: [.61, .66, .88] }),
    M({ low: [.06, .075, .13], high: [.012, .018, .045], dark: [.008, .01, .022], horizon: [.045, .058, .10], glow: [.05, .06, .10], blush: [.014, .002, .004] },
      [.040, .052, .092], [0x8fa6d8, 0x262b3c, .8], [0x9db4e6, .85], [0xa9bce8, 1.05], { key: [1.56, .98, .62], shade: [.61, .66, .88] }),
  ],
  agincourt: [
    // Cold first light after a night of rain.
    M({ low: [.50, .46, .40], high: [.12, .155, .21], dark: [.06, .072, .095], horizon: [.29, .295, .30], glow: [.46, .34, .18], blush: [.03, .022, .018] },
      [.265, .27, .28], [0xd2dae6, 0x665c50, 1.8], [0xffe2ba, 2.7], [0xf2f0f4, 2.6], { key: [1.16, .97, .74], shade: [.62, .68, .80] }),
    // The rain comes on hard.
    M({ low: [.25, .265, .285], high: [.055, .072, .10], dark: [.022, .029, .043], horizon: [.165, .18, .20], glow: [.13, .125, .115], blush: [.008, .009, .012] },
      [.155, .168, .188], [0xbccadc, 0x545250, 1.85], [0xdfe6f0, 1.9], [0xe4ebfa, 2.4], { key: [.80, .82, .84], shade: [.58, .66, .80] }),
    // Late on, a low sun under the cloud.
    M({ low: [.92, .56, .27], high: [.09, .11, .17], dark: [.035, .035, .052], horizon: [.36, .24, .17], glow: [.95, .46, .14], blush: [.09, .04, .02] },
      [.27, .21, .18], [0xcac8d4, 0x64503f, 1.65], [0xffc387, 3.5], [0xf4e6dc, 2.2], { key: [1.62, 1.14, .72], shade: [.54, .60, .80] }),
  ],
};

const RAIN = { dry: 0, drizzle: .42, heavy: 1 };
const hex = h => new T.Color(h);

// Holds the live values. Everything that is tinted by the sky keeps a reference to these and moves with them.
// A battle whose data carries `light` (how much of the day is left as each wave comes) follows that instead.
export function makeMood(name, b) {
  const set = MOODS[name] || MOODS.agincourt;
  const v = a => new T.Vector3(...a), stage = set.map(s => ({ ...Object.fromEntries(Object.entries(s.sky).map(([k, a]) => [k, v(a)])), mist: v(s.mist), key: v(s.ground.key), shade: v(s.ground.shade),
    hemi: hex(s.hemi[0]), under: hex(s.hemi[1]), hemiI: s.hemi[2], sun: hex(s.sun[0]), sunI: s.sun[1], fill: hex(s.fill[0]), fillI: s.fill[1] }));
  const live = {};
  for (const [k, x] of Object.entries(stage[0])) live[k] = typeof x === 'number' ? x : x.clone();
  let at = -1, wet = null;
  function mix(p) {
    const f = p * (stage.length - 1), i = min(stage.length - 2, floor(f)), u = f - i, a = stage[i], b = stage[i + 1];
    for (const k in a) if (typeof live[k] === 'number') live[k] = a[k] + (b[k] - a[k]) * u; else live[k].copy(a[k]).lerp(b[k], u);
  }
  const lit = b.data.light, day = b => lit[min(lit.length - 1, max(0, b.phase === 'between' ? b.wave + 1 : b.wave))];
  const dusk = k => min(1, (1 - k) * 1.2);
  live.day = lit ? day(b) : 1;
  mix(lit ? dusk(live.day) : 0);
  // A battle without end runs through the day and back again.
  const hour = b => { const n = b.data.endless ? 6 : b.data.waves.length, w = max(0, b.wave) % (2 * n - 2); return n > 1 ? min(w, 2 * n - 2 - w) / (n - 1) : 0; };
  return {
    live, rain: 0,
    // Returns true when the light has changed enough to be worth passing on.
    tick(b, dt) {
      const goal = lit ? 0 : hour(b);
      const before = at;
      at = at < 0 ? goal : at + (goal - at) * (1 - exp(-dt * .12));      // a change takes about half a minute
      if (abs(at - goal) < .001) at = goal;
      const r = RAIN[b.weather] ?? 0;
      wet = wet === null ? r : wet + (r - wet) * (1 - exp(-dt * .25));
      this.rain = wet;
      if (lit) {
        const was = live.day;
        live.day += max(-dt * .12, min(dt * .5, day(b) - was));
        if (live.day === was) return false;
        mix(dusk(live.day)); return true;
      }
      if (at === before) return false;
      mix(at); return true;
    },
  };
}
