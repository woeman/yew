// Yew • the flight of one hand-loosed arrow. Pure maths, no three.js, so the tests can run it.
// Metres and seconds. y is up. A war arrow leaves a heavy longbow at about 50-55 m/s and
// carries 220-250 m at a high angle; a short draw carries a good deal less.
export const BOW = {
  drawTime: .95,        // seconds from rest to full draw
  steadyFor: 1.8,       // a strong man holds full draw this long before the bow starts to shake
  letDownAt: 5.5,       // then the arm gives out and he lets the string down
  minDraw: .3,          // a release below this is a let-down, not a shot
  speed: d => 24 + 33 * d,   // launch speed for a draw from 0 to 1
  drag: .0021,          // quadratic drag per metre
  g: 9.81,
  eye: 1.62,            // the archer's eye
  nock: 1.5,            // the arrow leaves the bow about here
};

// Advance one arrow by dt. s = { x, y, z, vx, vy, vz }.
export function fly(s, dt) {
  const v = Math.hypot(s.vx, s.vy, s.vz), k = BOW.drag * v;
  s.vx -= s.vx * k * dt; s.vz -= s.vz * k * dt;
  s.vy -= (BOW.g + s.vy * k) * dt;
  s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
  return s;
}

// A new arrow from (x, y, z) loosed along yaw/pitch (yaw 0 = towards -z, the French).
export function launch(x, y, z, yaw, pitch, draw) {
  const v = BOW.speed(draw), c = Math.cos(pitch);
  return { x, y, z, vx: -Math.sin(yaw) * c * v, vy: Math.sin(pitch) * v, vz: -Math.cos(yaw) * c * v, t: 0 };
}

// Where an arrow loosed now would come to earth, and every few points along the way for the sight.
export function predict(x, y, z, yaw, pitch, draw, out = [], step = 1 / 30) {
  out.length = 0;
  const s = launch(x, y, z, yaw, pitch, draw);
  for (let i = 0; i < 400 && s.y > 0; i++) { fly(s, step); if (i % 3 === 2) out.push(s.x, s.y, s.z); }
  return { x: s.x, z: s.z, range: Math.hypot(s.x - x, s.z - z) };
}

// Does a man or a horse stand in the arrow's path this step? Returns { agent, height } or null.
// Men are taken as upright cylinders 0.35 m across the shoulders and 1.8 m tall; a rider and
// horse as a broader, taller one where hits above 1.75 m strike the rider.
export function strike(prev, s, nearby) {
  let best = null, bt = 2;
  for (const a of nearby) {
    const r = a.mounted ? .95 : .38, top = a.mounted ? 2.6 : a.state === 'down' ? .5 : 1.8;
    // Closest approach of the segment to the agent's axis, in the ground plane.
    const dx = s.x - prev.x, dz = s.z - prev.z, len2 = dx * dx + dz * dz || 1e-9;
    let t = ((a.x - prev.x) * dx + (a.z - prev.z) * dz) / len2;
    t = Math.max(0, Math.min(1, t));
    const px = prev.x + dx * t, pz = prev.z + dz * t, y = prev.y + (s.y - prev.y) * t;
    if ((px - a.x) ** 2 + (pz - a.z) ** 2 > r * r || y < 0 || y > top || t >= bt) continue;
    bt = t; best = { agent: a, height: y, x: px, y, z: pz };
  }
  return best;
}

// Help for a thumb on a phone: if the sight's landing ring is on or near a man, bend the shot
// onto him, leading him by the arrow's flight time. `men` are { x, z, vx, vz }. The ring is
// generous at long range, as a real archer reads a crowd rather than one man. Returns
// { yaw, pitch, man } or null when no one is near enough to help with.
export function assist(men, x, z, yaw, pitch, draw) {
  const land = predict(x, BOW.nock, z, yaw, pitch, draw);
  const reach = 2.5 + land.range * .025;
  let best = null, bestD = reach;
  for (const m of men) {
    const d = Math.hypot(m.x - land.x, m.z - land.z);
    if (d < bestD) { bestD = d; best = m; }
  }
  if (!best) return null;
  // Lead him: where he will be when the arrow arrives. Two passes settle the flight time.
  let tx = best.x, tz = best.z, aim = null;
  for (let pass = 0; pass < 2; pass++) {
    const dist = Math.hypot(tx - x, tz - z);
    const ny = Math.atan2(-(tx - x), -(tz - z));
    // The low arc that carries this far: bisect the pitch, range rises with pitch below 40 degrees.
    let lo = -.2, hi = .7, t = 0;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2, r = flight(x, z, ny, mid, draw);
      if (r.range < dist) lo = mid; else hi = mid;
      t = r.t;
    }
    if (flight(x, z, ny, hi, draw).range < dist - 1) return null;   // out of reach at this draw
    aim = { yaw: ny, pitch: (lo + hi) / 2, man: best };
    tx = best.x + (best.vx || 0) * t; tz = best.z + (best.vz || 0) * t;
  }
  return aim;
}
// Range and time of flight to a point at chest height, for the assist.
function flight(x, z, yaw, pitch, draw) {
  const s = launch(x, BOW.nock, z, yaw, pitch, draw);
  let t = 0;
  while (s.y > 1.1 || s.vy > 0) { fly(s, 1 / 60); t += 1 / 60; if (t > 12) break; }
  return { range: Math.hypot(s.x - x, s.z - z), t };
}
