// Yew • the film before a battle: the camera sweeps over the field while the armies stand drawn up on it.
// The armies are a second battle made only to be looked at, so nothing here can touch the one to be played.
// What is shown and said is in data/openings.js.
import { OPENINGS } from './data/openings.js';
import { FRENCH } from './data/agincourt.js';
import { lift, slope } from './render/ridge.js';
import * as S from './sim/battle.js';

const { min, max, floor, hypot, atan2, cos } = Math;
const DIP = .22;               // seconds of dark on each side of a cut
const smooth = x => x * x * (3 - 2 * x);

// The film for a battle: its own, the one of the field it is fought on, or none.
export function openingFor(D) {
  const own = OPENINGS[D.id] || OPENINGS[D.base];
  if (!own) return null;
  const last = own.shots.at(-1);
  // A battle that never happened is shown its field but told no history.
  const quiet = D.endless || D.daily;
  return { cast: own.cast || OPENINGS[own.of].cast, shots: quiet ? [{ ...last, say: '' }] : own.shots };
}
export const lengthOf = shots => shots.reduce((n, s) => n + s.sec, 0);

// ---------------------------------------------------------------- the camera
// A smooth curve through every point of the path.
function along(path, u) {
  const n = path.length - 1, f = min(n - 1e-6, max(0, u) * n), i = floor(f), t = f - i;
  const p = path[max(0, i - 1)], a = path[i], c = path[i + 1], q = path[min(n, i + 2)];
  return a.map((_, k) => .5 * (2 * a[k] + (c[k] - p[k]) * t + (2 * p[k] - 5 * a[k] + 4 * c[k] - q[k]) * t * t + (3 * a[k] - p[k] - 3 * c[k] + q[k]) * t * t * t));
}
// The set shot (render/battle3d.js) for a moment of the film. It starts and ends gently but never stands still.
export function shotAt(shot, u, tall) {
  const [x, y, z, tx, ty, tz] = along(shot.path, .35 * u + .65 * smooth(u));
  const dx = tx - x, dz = tz - z, yaw = atan2(-dx, -dz);
  const pitch = atan2(ty + lift(tz) - y - lift(z), hypot(dx, dz)) - slope(z) * cos(yaw);
  return { x, y, z, yaw, pitch, fov: tall ? 52 : 34 };
}

// ---------------------------------------------------------------- the armies
function stageFor(D, seed, host, cast) {
  const b = S.createBattle(D, { seed, deploy: !D.side });
  if (!D.side) { if (host) S.muster(b, host); S.historicalDeployment(b); }
  for (const c of cast) {
    const def = FRENCH[c.type], gx = def.mounted ? 2.3 : 1.25, gz = def.mounted ? 4.2 : 1.6;
    const make = (type, n, place) => {
      const g = { id: b.ids++, type, def: FRENCH[type], mounted: FRENCH[type].mounted, agents: [], alive: n, broken: false, wave: c.wave ?? 0, route: c.centre ? b.routes.centre : null };
      for (let k = 0; k < n; k++) {
        const [x, z] = place(k);
        const a = { id: b.ids++, group: g, def: g.def, type, mounted: g.mounted, x, z, heading: 0, z0: z, speed: c.walk || 0, state: 'advance', stamina: 100, hit: 0 };
        g.agents.push(a); b.agents.push(a);
      }
      b.groups.push(g);
    };
    const row = k => floor(k / c.cols), wide = k => min(c.cols, c.n - row(k) * c.cols);
    make(c.type, c.n, k => [c.at[0] + (k % c.cols - (wide(k) - 1) / 2) * gx + (b.r() - .5) * .5, c.at[1] - row(k) * gz - b.r() * .7]);
    if (c.banners) make('banner', c.banners, k => [c.at[0] + (k - (c.banners - 1) / 2) * 9, c.at[1] + 1.8]);
  }
  b.events.length = 0;
  return b;
}

// ---------------------------------------------------------------- the film
// g: what the page lends it. done() is called once, when the film is over or skipped.
export function makeOpening({ D, seed, host, field, root, brief, tall, onStart, onGuns, done }) {
  const film = openingFor(D);
  if (!film) return null;
  const shots = brief ? film.shots.slice(-1) : film.shots, stage = stageFor(D, seed, host, film.cast);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i = -1, t = 0, over = false, from = 0;
  const missed = lengthOf(film.shots) - lengthOf(shots);       // the French have walked this long before a short film begins
  const march = () => { if (!still) for (const a of stage.agents) a.z = a.z0 + a.speed * (from + missed); };

  const box = document.createElement('section');
  box.id = 'film'; box.className = 'wait'; box.setAttribute('aria-label', 'The opening of the battle');
  // The words and bars come in when the film starts, which may be after a card has been read.
  box.innerHTML = '<i class="dark"></i><i class="bar"></i><div class="name"><small></small><h2></h2><p></p></div><div class="bar foot"><p aria-live="polite"></p><button>Skip</button></div>';
  const dark = box.firstChild, name = box.querySelector('.name'), say = box.querySelector('.foot p');
  name.children[0].textContent = D.date; name.children[1].textContent = D.title; name.children[2].textContent = D.place;
  root.append(box); document.body.classList.add('cine', 'sight');
  const shade = v => { dark.style.opacity = v.toFixed(3); };

  function cut(k) {
    i = k; t = 0;
    say.textContent = shots[i].say; say.style.animation = 'none'; void say.offsetWidth; say.style.animation = '';
    name.classList.toggle('on', i === shots.length - 1);
  }
  function pose() { field.shot = shotAt(shots[i], still ? .5 : t / shots[i].sec, tall()); }
  function end() {
    if (over) return;
    over = true; field.shot = null; removeEventListener('keydown', key, true);
    document.body.classList.remove('cine', 'sight');
    // The armies of the film go while the picture is dark.
    shade(1); box.classList.add('out'); void dark.offsetWidth; shade(0);
    setTimeout(() => box.remove(), 700);
    done();
  }
  box.onclick = () => { if (from > .5) end(); };
  const key = e => { if (from && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); e.stopPropagation(); box.click(); } };
  addEventListener('keydown', key, true);
  cut(0); march(); pose(); shade(0);
  return {
    stage, end, get over() { return over; }, length: lengthOf(shots),
    tick(dt) {
      if (over) return;
      if (!from) { box.classList.remove('wait'); onStart?.(); }
      from += dt; t += dt;
      const s = shots[i];
      if (s.guns && t >= s.guns && t - dt < s.guns) onGuns?.();
      if (t >= s.sec) { if (i === shots.length - 1) return end(); cut(i + 1); }
      march();
      const left = shots[i].sec - t;
      shade(max(0, 1 - left / DIP, i ? 1 - t / DIP : 0));
      pose();
    },
  };
}
