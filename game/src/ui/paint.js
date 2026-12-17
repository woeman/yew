// A single set of small oils for the equipment rack, advisers and company sheets.
// Positions in the 4 by 4 atlas. A one-pixel inset keeps neighbouring paint out.
const miniatures = [
  'centenar', 'masterBowman', 'sergeant', 'squire',
  'archers', 'stakes', 'billmen', 'ditch',
  'cart', 'crossbows', 'garrison', 'masons',
  'council', 'spawn', 'muster', 'crown',
];
export function painting(name, fallback = '') {
  const i = miniatures.indexOf(name);
  if (i < 0) return fallback;
  return `<span class="miniature" aria-hidden="true"><i style="background-position:${i % 4 * 100 / 3}% ${Math.floor(i / 4) * 100 / 3}%"></i></span>`;
}

// Small metal fittings, drawn at their final screen size.
export const fillet = `<svg class="fillet" viewBox="0 0 232 20" aria-hidden="true" fill="currentColor">
  <path d="M0 10 99 9 108 10 99 11ZM232 10 133 9 124 10 133 11Z"/>
  <path d="m116 3 5 7-5 7-5-7zM90 7l3 3-3 3-3-3zM142 7l3 3-3 3-3-3z"/>
  <path d="M105 5q10 4 11-4 1 8 11 4M105 15q10-4 11 4 1-8 11-4" fill="none" stroke="currentColor" stroke-width=".7"/>
</svg>`;
export const frame = '<div class="gilt" aria-hidden="true"><i></i><i></i><i></i><i></i></div>';
export const arrow = `<svg class="arrow" aria-hidden="true" viewBox="0 0 300 20" fill="currentColor">
<path d="M2 2 37 4l7 5H31L22 5l6 4H15zm0 16 35-2 7-5H31L22 15l6-4H15zM7 10l263-1-4-4 33 5-33 5 4-4z"/>
<path d="M56 6v8m4-8v8m196-8v8m3-8v8" stroke="currentColor"/>
</svg>`;

const seals = {
  agincourt: '<path d="m6 6 20 20M26 6 6 26M6 20v6h6m8 0h6v-6M5 5l6 2-4 4zm22 0-6 2 4 4z"/>',
  crecy: '<path d="m3 24 9-15 5 7 4-6 8 14ZM9 14l3 2 3-2M17 16l-3 5M20 4h7m-3.5-2v5"/>',
  harfleur: '<path d="M5 26V13L3 11V6h4v3h3V6h4v5h4V6h4v3h3V6h4v5l-2 2v13H5zm8 0v-6q3-6 6 0v6M9 15v3m14-3v3"/>',
  march: '<path d="M9 28V4q5-3 10 0t9 0l-3 6 3 5q-4 3-9 0t-10 0M5 28h8"/>',
};
export function seal(id) {
  return `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${seals[id] || seals.march}</svg>`;
}

// Two depths of wind-blown rain over the painted frontispiece.
export function shower(canvas) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  const rain = Array.from({ length: 128 }, (_, i) =>
    ({ x: Math.random(), y: Math.random(), speed: 0.54 + Math.random() * 0.55, near: i < 30 }));
  let last = 0;
  function tick(t) {
    if (!canvas.isConnected) return;
    requestAnimationFrame(tick);
    if (t - last < 32) return;
    const dt = Math.min(0.09, (t - last) / 1000);
    last = t;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    ctx.clearRect(0, 0, w, h);
    const lean = 0.31 + Math.sin(t * 0.0009) * 0.08;
    for (const drop of rain) {
      const v = drop.speed * (drop.near ? 1.5 : 0.76);
      drop.y = (drop.y + v * dt) % 1;
      drop.x = (drop.x + 1 - v * dt * lean * h / w) % 1;
      const x = drop.x * w, y = drop.y * h;
      ctx.strokeStyle = drop.near ? 'rgba(218,226,242,.23)' : 'rgba(226,232,244,.13)';
      ctx.lineWidth = drop.near ? 0.95 : 0.65;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 15 * lean * v, y - 15 * v); ctx.stroke();
    }
  }
  requestAnimationFrame(tick);
}
