// Yew • the ground shaking underfoot: how much the view trembles, and the same beat in the phone's own buzzer.
// How fierce it is comes from sim/fury.js. A player can turn all of it off, and it starts off for anyone
// whose phone asks for less movement.
const KEY = 'yew-shake', { min, max, round } = Math;

export function makeQuake(view, fury, quiet) {
  let on = !matchMedia('(prefers-reduced-motion: reduce)').matches, busy = 0, beat = 0;
  try { const kept = localStorage.getItem(KEY); if (kept !== null) on = kept === '1'; } catch { /* private window */ }
  const send = p => { if (on && !quiet() && navigator.vibrate) try { navigator.vibrate(p); } catch { /* not allowed yet */ } };
  const q = {
    get on() { return on; },
    // One buzz for one event. It is never cut short by the beat of the hooves.
    buzz(p) { send(p); busy = max(busy, (Array.isArray(p) ? p.reduce((n, v) => n + v, 0) : p) / 1000 + .12); },
    // Once a frame. drawn: how far the bow is drawn, 0 to 1. The archer braces, so the sight stays true.
    tick(dt, drawn = 0) {
      const still = 1 - .88 * min(1, drawn * 1.6);
      const look = view().quake;
      look.ground = on ? fury.ground * still : 0; look.still = on ? still : 0;
      busy -= dt; beat -= dt;
      // Three hoofbeats and a gap, harder and closer together as the horses come on.
      const g = fury.ground;
      if (g < .3 || busy > 0 || beat > 0) return;
      const n = round(5 + 17 * g), gap = round(95 - 30 * g);
      send([n, gap, n, gap, round(n * 1.5)]); beat = .62 - .2 * g;
    },
    // The switch in the pause card.
    toggle() {
      const label = document.createElement('label'), box = document.createElement('input');
      label.className = 'shake-switch'; box.type = 'checkbox'; box.checked = on;
      box.onchange = () => { on = box.checked; try { localStorage.setItem(KEY, on ? '1' : '0'); } catch { /* private window */ } if (on) q.buzz(60); else navigator.vibrate?.(0); };
      label.append('Shaking ground', box);
      return label;
    },
  };
  return q;
}
