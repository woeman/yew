// Yew • how fierce the battle is, moment by moment, where the player stands or looks. The shaking of the ground,
// the noise of the field and the buzz of the phone all read these numbers, so they rise and fall together.
// It reads the battle and never changes it. Every value runs from 0 to 1.
import { isActive } from './battle.js';

const { exp, hypot, min, max, sqrt } = Math;
// What one sudden event adds to the blow. A gun or a horse on the stakes is felt far off, a falling man hardly at all.
const BLOWS = { guns: .75, impale: .5, contact: .4, horseDown: .22, ridden: .15, charge: .3, death: .03 };
const full = (n, k) => 1 - exp(-n / k);          // many more men make it only a little fiercer

export function makeFury(b) {
  const f = {
    hooves: 0, feet: 0, clash: 0, storm: 0, blow: 0, level: 0,
    hoofX: 0, feetX: 0,          // where on the field most of that noise is, in metres across
    // ear: { x, z, reach }. Men at `reach` metres count half as much as men beside you.
    tick(dt, ear, live = true) {
      const now = { hooves: 0, feet: 0, clash: 0, storm: 0 };
      let hx = 0, fx = 0;
      if (live) {
        const near = (x, z) => { const d = hypot(x - ear.x, z - ear.z) / ear.reach; return 1 / (1 + d * d); };
        for (const a of b.agents) {
          if (!isActive(a)) continue;
          const n = near(a.x, a.z);
          if (a.state === 'melee') now.clash += n;
          else if (a.speed < .3) continue;
          else if (a.mounted) { const w = n * min(1.6, a.speed / 6) * sqrt(a.speed / 6); now.hooves += w; hx += w * a.x; }
          else { const w = n * min(1.5, a.speed / 1.2); now.feet += w; fx += w * a.x; }
        }
        if (b.march) for (const c of b.companies) if (c.men > 0 && c.z - c.homeZ > .05) { const w = c.men * near(c.x, c.z); now.feet += w; fx += w * c.x; }
        for (const s of b.flights) now.storm += s.n * near(s.x, s.z);
        if (now.hooves > .01) f.hoofX = hx / now.hooves;
        if (now.feet > .01) f.feetX = fx / now.feet;
        now.hooves = full(now.hooves, 9); now.feet = full(now.feet, 45); now.clash = full(now.clash, 14); now.storm = full(now.storm, 160);
      }
      // It comes on in about half a second and dies away over two.
      for (const k in now) f[k] += (now[k] - f[k]) * (1 - exp(-dt / (now[k] > f[k] ? .22 : .8)));
      f.blow *= exp(-dt * 5);
      f.level = 1 - (1 - .75 * f.hooves) * (1 - .35 * f.feet) * (1 - .6 * f.clash) * (1 - .35 * f.storm) * (1 - .5 * f.blow);
    },
    event(e) { const k = BLOWS[e.type]; if (k) f.hit(k); },
    hit(k) { f.blow = min(1, f.blow + k * (1 - .5 * f.blow)); },
    // How hard the ground trembles underfoot: horses first, then the tramp and the press of men.
    get ground() { return max(f.hooves, min(1, .75 * f.hooves + .3 * f.feet + .35 * f.clash)); },
  };
  return f;
}
