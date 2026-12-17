// Where each camera view looks. Pure data out, no drawing: any renderer can use it.
import { clamp } from './util.js';
import { facing } from './game.js';

export function cameraViews(g) {
  const C = { ...g.D.CAMERAS, ...(g.mode.cameras || {}) };
  return (g.mode.cameraOrder || g.D.CAMERA_ORDER).filter((k) => C[k]).map((k) => ({ id: k, ...C[k] }));
}

// Returns { x, y, span, pitch, height, yaw, view } in tile units. `sel` is the selected company, if any.
export function cameraTarget(g, viewId, sel = null, pan = { x: 0, y: 0 }) {
  const C = { ...g.D.CAMERAS, ...(g.mode.cameras || {}) };
  const v = C[viewId] || C.field;
  let x = g.W / 2, y = g.H / 2, span = g.W;
  if (v.anchor === 'line' && g.goals.length) {
    let gx = 0, gy = 0; for (const i of g.goals) { gx += (i % g.W) + 0.5; gy += ((i / g.W) | 0) + 0.5; }
    gx /= g.goals.length; gy /= g.goals.length;
    const [fx, fy] = facing(g, gx, gy);
    x = gx + fx * (v.ahead || 0); y = gy + fy * (v.ahead || 0); span = v.span || 8;
  } else if (v.follow) {
    const h = g.hero && g.hero.down <= 0 ? g.hero : null;
    const t = h || (sel && !sel.dead ? sel : null);
    if (t) { x = t.x; y = t.y - 1; span = v.span || 6; }
    else { span = v.span || 6; }
  }
  if (!v.fit) { x += pan.x; y += pan.y; }
  // keep the view on the field
  const half = span / 2;
  x = span >= g.W ? g.W / 2 : clamp(x, half, g.W - half);
  y = clamp(y, Math.min(half, g.H / 2), Math.max(g.H - half, g.H / 2));
  return { x, y, span, fit: !!v.fit, pitch: v.pitch, height: v.height, yaw: v.yaw || 0, view: viewId };
}
