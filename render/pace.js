// Yew • keeps the battle smooth on slower phones, and gets the graphics chip ready before the first frame.
const STEPS = [1, .86, .74, .64];     // how sharp the picture is, against the best this screen is given
const WINDOW = 1.5, SLOW = 1 / 40;    // seconds watched before judging, and the frame time that counts as slow

// Watches how long frames take. If they run slow the 3D picture is drawn at fewer pixels (words and buttons
// stay sharp). If fewer pixels did not help, the wait is elsewhere, so the sharp picture comes back for good.
export function makePacer(resize) {
  let step = 0, time = 0, frames = 0, before = 0, settled = false, skip = 1, calm = 0, climbs = 0;
  function move(to) { step = to; skip = .5; resize(); }
  return {
    get sharpness() { return STEPS[step]; },
    tick(dt) {
      if (dt <= 0 || dt >= .1) { time = frames = 0; return; }       // paused, hidden, or a single long hitch
      if (skip > 0) { skip -= dt; time = frames = 0; return; }
      time += dt; frames++;
      if (time < WINDOW) return;
      const mean = time / frames; time = frames = 0;
      if (settled) return;
      if (before) {
        const helped = mean < before * .93; before = 0;
        if (!helped) { settled = true; move(step - 1); return; }
      }
      if (mean > SLOW && step < STEPS.length - 1) { calm = 0; before = mean; move(step + 1); return; }
      // Comfortable for a good while: try a sharper picture again, but only twice, so it does not flicker.
      calm = mean < 1 / 55 ? calm + 1 : 0;
      if (calm >= 14 && step > 0 && climbs < 2) { climbs++; calm = 0; move(step - 1); }
    },
  };
}

// Builds every shader and sends every picture while the loading screen is still up. Otherwise the first
// horseman or the first close view would freeze the battle for a moment.
// field: the lit scene that `things` will be added to, when they are not in it yet.
export async function warm(renderer, things, camera, field = null) {
  const seen = new Set();
  things.traverse(o => {
    for (const m of [].concat(o.material || [])) for (const t of Object.values(m)) if (t?.isTexture && t.image && !seen.has(t)) { seen.add(t); renderer.initTexture(t); }
  });
  await Promise.race([renderer.compileAsync(things, camera, field), new Promise(r => setTimeout(r, 6000))]);
}
