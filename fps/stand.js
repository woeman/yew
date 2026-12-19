// Yew • step into the line. The player stands in the front rank of one archer company and
// shoots their own bow while the battle carries on around them. The flight and the hit test
// are in ballistics.js; the sim decides what a hit does (playerLoose and playerHit).
import * as T from '../three.module.min.js';
import { makeBow } from '../bow.js';
import { BOW, assist, fly, launch, predict, strike } from './ballistics.js';
import { companySlots, isActive, playerLoose, playerHit } from '../sim/battle.js';

const { sin, cos, max, min, abs, hypot, atan2, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// One plain war arrow: ash shaft, dark goose fletchings, a steel head.
function arrowGeometry() {
  const shaft = new T.CylinderGeometry(.006, .006, .78, 5).rotateX(PI / 2);
  const head = new T.ConeGeometry(.012, .06, 4).rotateX(-PI / 2).translate(0, 0, -.42);
  const fl = [];
  for (let k = 0; k < 3; k++) {
    const f = new T.PlaneGeometry(.028, .16).rotateY(PI / 2).translate(0, .016, .3);
    fl.push(f.rotateZ(k * PI * 2 / 3));
  }
  const parts = [shaft, head, ...fl];
  const colours = [[.55, .42, .27], [.42, .44, .47], [.2, .19, .18], [.2, .19, .18], [.62, .14, .12]];
  const pos = [], col = [], idx = [];
  parts.forEach((g, i) => {
    const g2 = g.index ? g.toNonIndexed() : g, p = g2.attributes.position;
    for (let j = 0; j < p.count; j++) { pos.push(p.getX(j), p.getY(j), p.getZ(j)); col.push(...colours[i]); }
  });
  for (let i = 0; i < pos.length / 3; i++) idx.push(i);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function makeStand(field) {
  const { scene, camera } = field;
  const bow = makeBow(camera);
  bow.pose(0, -1, false);

  // Arrows in flight and arrows stuck in the mud.
  const MAX = 48;
  const arrows = new T.InstancedMesh(arrowGeometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), MAX);
  arrows.count = 0; arrows.frustumCulled = false; arrows.name = 'Yew • your own arrows';
  scene.add(arrows);
  const flying = [], stuck = [];

  // The sight: a ring painted on the ground where the arrow would come down, and faint dots along the way.
  const ink = new T.MeshBasicMaterial({ color: 0xf5d08d, transparent: true, opacity: .8, depthWrite: false, fog: false });
  const ring = new T.Mesh(new T.RingGeometry(.85, 1, 40).rotateX(-PI / 2), ink);
  ring.renderOrder = 4; ring.visible = false; scene.add(ring);
  const DOTS = 40;
  const dots = new T.InstancedMesh(new T.SphereGeometry(.07, 6, 4), new T.MeshBasicMaterial({ color: 0xf5d08d, transparent: true, opacity: .45, depthWrite: false, fog: false }), DOTS);
  dots.count = 0; dots.frustumCulled = false; dots.renderOrder = 4; scene.add(dots);
  const path = [];

  const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1), dir = new T.Vector3(), fwd = new T.Vector3(0, 0, -1);
  const near = [], slots = [], scale = new T.Vector3();
  const st = {
    active: false, company: null, slot: 0,
    x: 0, z: 0, yaw: 0, pitch: .1, base: 0,      // base: the company's facing; yaw is free within ±75°
    drawing: false, draw: 0, held: 0, release: 9,
    sway: 0, shots: 0, hits: 0, kills: 0,
  };

  function eye() {
    const c = st.company;
    companySlots(c, slots);
    const s = slots[min(st.slot, slots.length - 1)] || { x: c.x, z: c.z };
    st.x = s.x; st.z = s.z;
  }
  // Face the nearest Frenchman and lift the bow to roughly the right height for him.
  function faceNearest(b) {
    let best = null, bd = 260;
    for (const a of b.agents) {
      if (!isActive(a) || a.state === 'rout') continue;
      const d = hypot(a.x - st.x, a.z - st.z);
      if (d < bd) { bd = d; best = a; }
    }
    if (!best) { st.yaw = st.base; st.pitch = .12; return; }
    st.yaw = clamp(atan2(-(best.x - st.x), -(best.z - st.z)), st.base - 1.3, st.base + 1.3);
    // Bisect for the full-draw pitch that lands on him.
    let lo = -.1, hi = .75;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (predict(st.x, BOW.nock, st.z, st.yaw, mid, 1, path).range < bd) lo = mid; else hi = mid;
    }
    // Look along the line of the shot but not straight into the clouds.
    st.pitch = min(.2, (lo + hi) / 2);
  }

  function enter(b, c) {
    if (!c) return false;
    st.active = true; st.company = c;
    // The middle of the front rank.
    st.slot = Math.floor((Math.ceil(c.start / c.def.ranks) - 1) / 2);
    st.base = c.face || 0;
    eye();
    faceNearest(b);
    st.drawing = false; st.draw = 0; st.held = 0; st.release = 9;
    field.hideSlot = { company: c.id, slot: st.slot };
    return true;
  }
  function exit() {
    st.active = false; st.drawing = false; st.draw = 0;
    field.hideSlot = null; field.fp = null;
    bow.pose(0, -1, false);
    ring.visible = false; dots.count = 0;
  }

  // Input: touch and hold to draw, drag to aim, let go to loose.
  function press() { if (st.active) { st.drawing = true; st.held = 0; } }
  function look(dx, dy, h) {
    if (!st.active) return;
    const k = (camera.fov * PI / 180) / max(300, h) * (st.drawing ? .55 : 1);
    st.yaw = clamp(st.yaw + dx * k, st.base - 1.3, st.base + 1.3);
    st.pitch = clamp(st.pitch + dy * k, -.3, .95);
  }
  // Returns what happened, for the HUD: 'loose', 'letdown', 'empty' or null.
  function release(b) {
    if (!st.active || !st.drawing) return null;
    st.drawing = false;
    const d = st.draw;
    st.draw = 0;
    if (d < BOW.minDraw) return 'letdown';
    if (!playerLoose(b, st.company)) return 'empty';
    // A little natural scatter, more for a short draw and a shaking arm.
    const err = .004 + (1 - d) * .01 + st.sway * .5;
    let yaw = st.yaw + swayYaw(), pitch = st.pitch + swayPitch();
    // With the ring on a man, the shot goes to him (led for his movement); scatter still applies.
    const men = b.agents.filter(a => isActive(a) && a.state !== 'rout' && a.state !== 'captured');
    const help = assist(men, st.x, st.z, yaw, pitch, d);
    if (help) { yaw = help.yaw; pitch = help.pitch; }
    yaw += (Math.random() - .5) * err * 2; pitch += (Math.random() - .5) * err * 2;
    // The arrow leaves the bow a hand's width left of the eye.
    const s = launch(st.x - cos(yaw) * .12, BOW.nock, st.z + sin(yaw) * .12, yaw, pitch, d);
    s.draw = d; s.ox = st.x; s.oz = st.z;
    flying.push(s);
    st.release = 0; st.shots++;
    return 'loose';
  }
  const swayYaw = () => st.sway * sin(st.held * 2.3) * .8;
  const swayPitch = () => st.sway * sin(st.held * 3.1 + 1) * .6;

  // Advance the draw, the flights and the hits. dt is battle time. Returns hits for the HUD.
  function tick(b, dt, onHit) {
    if (!st.active && !flying.length) { arrows.count = stuck.length ? arrows.count : 0; }
    if (st.active) {
      if (st.company.men <= 0 || st.company.state !== 'line') { st.drawing = false; st.draw = 0; }
      eye();
      st.release += dt;
      if (st.drawing) {
        st.draw = min(1, st.draw + dt / BOW.drawTime);
        if (st.draw >= 1) st.held += dt;
        if (st.held > BOW.letDownAt) { st.drawing = false; st.draw = 0; st.held = 0; onHit && onHit({ result: 'tired' }); }
      } else st.held = max(0, st.held - dt * 2);
      st.sway = st.drawing ? clamp((st.held - BOW.steadyFor) * .012, 0, .035) : 0;
    }
    // Flights, in small steps so a fast arrow cannot pass through a man.
    for (let i = flying.length - 1; i >= 0; i--) {
      const s = flying[i];
      let left = dt, done = false;
      while (left > 0 && !done) {
        const h = min(left, 1 / 120);
        left -= h;
        const prev = { x: s.x, y: s.y, z: s.z };
        fly(s, h); s.t += h;
        const hit = strike(prev, s, b.hash.near(s.x, s.z, 3, near).filter(a => a !== s.ignore));
        if (hit) {
          const range = hypot(hit.x - s.ox, hit.z - s.oz);
          const result = playerHit(b, st.company, hit.agent, { draw: s.draw, range, height: hit.height });
          if (result !== 'glance') st.hits++;
          if (result === 'kill' || result === 'horse') st.kills++;
          onHit && onHit({ result, agent: hit.agent, range });
          if (result === 'glance') { s.ignore = hit.agent; s.vx *= -.15; s.vz *= -.15; s.vy = 2; }
          else { done = true; flying.splice(i, 1); }
        } else if (s.y <= 0 || s.t > 12) {
          s.y = .02; done = true; flying.splice(i, 1);
          stuck.push(s); if (stuck.length > MAX - 12) stuck.shift();
          onHit && onHit({ result: 'ground', range: hypot(s.x - s.ox, s.z - s.oz) });
        }
      }
    }
    let k = 0;
    for (const s of [...flying, ...stuck]) {
      if (k >= MAX) break;
      dir.set(s.vx, s.vy, s.vz).normalize();
      // Arrows in the mud lean back along their line of flight, sunk a hand deep.
      q.setFromUnitVectors(fwd, dir);
      m.compose(p.set(s.x, s.y, s.z), q, one);
      arrows.setMatrixAt(k++, m);
    }
    arrows.count = k; arrows.instanceMatrix.needsUpdate = true;
  }

  // Before the scene renders: camera, bow and sight.
  function pose(b) {
    if (!st.active) return;
    const yaw = st.yaw + swayYaw(), pitch = st.pitch + swayPitch();
    // Lean in a little at full draw; breathe.
    const breath = sin(performance.now() / 1000 * 1.7) * .004;
    field.fp = { x: st.x, y: BOW.eye + breath, z: st.z, yaw, pitch: pitch + breath * .3 + st.draw * .015, fov: (camera.aspect < .9 ? 66 : 52) - st.draw * (camera.aspect < .9 ? 20 : 12) };
    bow.pose(st.draw, st.release, true);
    // The sight: shown while drawing, from the current draw.
    if (st.drawing && st.draw >= BOW.minDraw) {
      const land = predict(st.x, BOW.nock, st.z, yaw, pitch, st.draw, path);
      ring.visible = true;
      const r = 1 + land.range * .012 + (1 - st.draw) * 1.5 + st.sway * 40;
      ring.position.set(land.x, .15, land.z); ring.scale.set(r, 1, r);
      ink.color.set(st.draw >= .85 ? 0xffe2a8 : 0xc9a068);
      let n = 0;
      for (let i = 4; i < path.length / 3 && n < DOTS; i += 2) {
        p.set(path[3 * i], path[3 * i + 1], path[3 * i + 2]);
        // Dots keep about the same size on screen however far along the arc they are.
        const k = max(1, p.distanceTo(camera.position) * .06);
        dots.setMatrixAt(n++, m.compose(p, q.identity(), scale.set(k, k, k)));
      }
      dots.count = n; dots.instanceMatrix.needsUpdate = true;
    } else { ring.visible = false; dots.count = 0; }
  }

  return { state: st, enter, exit, press, look, release, tick, pose };
}
