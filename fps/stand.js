// Yew • step into the line. The player stands in the front rank of one archer company and
// shoots their own bow while the battle carries on around them. The flight and the hit test
// are in ballistics.js; the sim decides what a hit does (playerLoose and playerHit).
import * as T from '../three.module.min.js';
import { makeBow } from '../bow.js';
import { BOW, GROUND, fly, launch, pointedAt, solve, strike } from './ballistics.js';
import { companySlots, companyVolley, isActive, playerLoose, playerHit } from '../sim/battle.js';

const { sin, cos, tan, max, min, hypot, atan2, exp, PI } = Math;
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
  // The bow hangs in a frame of its own, so narrowing the view on the target does not blow up the hands.
  const frame = new T.Group();
  camera.add(frame); frame.add(bow.root); frame.visible = false;   // drawn only while the player holds it

  // Arrows in flight and arrows stuck in the mud.
  const MAX = 48;
  const arrows = new T.InstancedMesh(arrowGeometry(), new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), MAX);
  arrows.count = 0; arrows.frustumCulled = false; arrows.name = 'Yew • your own arrows';
  scene.add(arrows);
  const flying = [], stuck = [];

  // A pale streak behind each arrow in flight, so the eye can follow it all the way.
  const streakGeo = new T.BufferGeometry();
  {
    const pos = [], col = [];
    for (const [x, y] of [[1, 0], [0, 1]]) {
      pos.push(-x, -y, 0, x, y, 0, 0, 0, 1);
      col.push(1, .93, .78, .75, 1, .93, .78, .75, 1, .8, .5, 0);
    }
    streakGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    streakGeo.setAttribute('color', new T.Float32BufferAttribute(col, 4));
  }
  const streaks = new T.InstancedMesh(streakGeo, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false, blending: T.AdditiveBlending }), 12);
  streaks.count = 0; streaks.frustumCulled = false; streaks.renderOrder = 5; scene.add(streaks);

  const m = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), one = new T.Vector3(1, 1, 1), dir = new T.Vector3(), fwd = new T.Vector3(0, 0, -1);
  const near = [], slots = [], scale = new T.Vector3();
  const st = {
    active: false, company: null, slot: 0,
    x: 0, z: 0, yaw: 0, pitch: 0, base: 0,       // base: the company's facing; yaw is free within ±75°
    drawing: false, draw: 0, held: 0, release: 9,
    sway: 0, shots: 0, hits: 0, kills: 0, perfects: 0, streak: 0, best: 0,
    lock: null,                                  // the man being aimed at
    follow: null, followT: 0,                    // the arrow the camera rides with, and what is left of the look at its end
    since: 9, kick: 0, zoom: 90,
  };

  // A man with a sure arrow already on its way is left to it: the next is for someone else.
  const spoken = a => flying.some(s => s.man === a);
  const aimable = a => isActive(a) && a.state !== 'rout' && a.state !== 'bolt';
  function eye() {
    const c = st.company;
    companySlots(c, slots);
    const s = slots[min(st.slot, slots.length - 1)] || { x: c.x, z: c.z };
    st.x = s.x; st.z = s.z;
  }
  const lookAt = a => {
    const d = hypot(a.x - st.x, a.z - st.z);
    return { yaw: atan2(-(a.x - st.x), -(a.z - st.z)), pitch: atan2((a.mounted ? 1.5 : 1.1) - BOW.eye + GROUND.lift(a.z) - GROUND.lift(st.z), d), d };
  };
  // Face the marked leader, or the nearest Frenchman.
  function faceNearest(b) {
    let best = b.leader && aimable(b.leader) ? b.leader : null, bd = 260;
    if (!best) for (const a of b.agents) {
      if (!aimable(a)) continue;
      const d = hypot(a.x - st.x, a.z - st.z);
      if (d < bd) { bd = d; best = a; }
    }
    st.yaw = st.base; st.pitch = 0;
    if (!best) return;
    const l = lookAt(best);
    st.yaw = clamp(l.yaw, st.base - 1.3, st.base + 1.3); st.pitch = l.pitch;
  }

  function enter(b, c) {
    if (!c) return false;
    st.active = true; st.idle = 0; st.company = c; frame.visible = true;
    // The middle of the front rank.
    st.slot = Math.floor((Math.ceil(c.start / c.def.ranks) - 1) / 2);
    st.base = c.face || 0;
    eye();
    faceNearest(b);
    st.drawing = false; st.draw = 0; st.held = 0; st.release = 9; st.lock = null; st.follow = null; st.followT = 0; st.streak = 0; st.kick = 0;
    field.hideSlot = { company: c.id, slot: st.slot };
    return true;
  }
  function exit() {
    st.active = false; frame.visible = false; st.drawing = false; st.draw = 0; st.lock = null; st.follow = null; st.followT = 0;
    field.hideSlot = null; field.fp = null;
    bow.pose(0, -1, false);
  }

  // Input: touch and hold to draw, drag to aim, let go to loose.
  function press() {
    if (!st.active) return;
    st.follow = null; st.followT = 0;      // a new draw brings the eye back at once
    st.drawing = true; st.held = 0;
  }
  function look(dx, dy, h) {
    if (!st.active) return;
    const k = (camera.fov * PI / 180) / max(300, h) * 1.15;
    st.yaw = clamp(st.yaw + dx * k, st.base - 1.3, st.base + 1.3);
    st.pitch = clamp(st.pitch + dy * k, -.35, .3);
    st.since = 0;
  }
  // 0 before full draw, then 1 falling to 0 while a perfect shot is there to be taken.
  const sweet = () => (st.drawing && st.draw >= 1 && st.held <= BOW.perfectFor ? 1 - st.held / BOW.perfectFor : 0);
  // Returns { shot, perfect, volley } for the HUD and the sound, with shot 'loose', 'letdown', 'empty' or null.
  function release(b) {
    if (!st.active || !st.drawing) return { shot: null };
    const perfect = sweet() > 0, d = st.draw;
    st.drawing = false; st.draw = 0;
    if (d < BOW.minDraw) return { shot: 'letdown' };
    if (!playerLoose(b, st.company)) return { shot: 'empty' };
    let yaw = st.yaw + swayYaw(), pitch = null, land = null;
    const men = b.agents.filter(a => aimable(a) && !spoken(a));
    const man = pointedAt(men, st.x, st.z, yaw, st.pitch + swayPitch(), st.lock, b.leader);
    if (man) {
      land = solve(st.x, st.z, man, d);
      if (land) { yaw = land.yaw; pitch = land.pitch; }
    }
    if (pitch === null) {
      // No one there: shoot at the ground under the sight, as far as this draw carries.
      const look = st.pitch + swayPitch();
      let far = 10;
      while (far < 200 && BOW.eye + far * tan(look) + GROUND.lift(st.z) > GROUND.lift(st.z - cos(yaw) * far)) far += 2;
      while (!land && far > 8) { land = solve(st.x, st.z, { x: st.x - sin(yaw) * far, z: st.z - cos(yaw) * far }, d); far *= .85; }
      pitch = land ? land.pitch : .1;
    }
    // A perfect shot flies true. Otherwise a little scatter, more for a short draw and a shaking arm.
    const err = perfect ? 0 : .0025 + (1 - d) * .014 + st.sway * .5;
    yaw += (Math.random() - .5) * err * 2; pitch += (Math.random() - .5) * err * 1.2;
    const s = launch(st.x, BOW.nock, st.z, yaw, pitch, d);
    s.draw = d; s.ox = st.x; s.oz = st.z; s.perfect = perfect; s.life = land ? land.t : 2; s.man = perfect ? man : null;
    flying.push(s);
    st.release = 0; st.shots++; st.kick = d;
    if (perfect) st.perfects++;
    // A perfect loose at the leader, or every third in a row, is worth watching all the way.
    const volley = perfect && land ? companyVolley(b, st.company, land.x, land.z) : 0;
    if (perfect && man && s.life > .75 && (man === b.leader || st.perfects % 3 === 0)) st.follow = s;
    return { shot: 'loose', perfect, volley, draw: d };
  }
  const swayYaw = () => st.sway * sin(st.held * 2.3) * .8;
  const swayPitch = () => st.sway * sin(st.held * 3.1 + 1) * .6;

  // How fast the battle should run for the archer's eye: slower at full draw and beside a followed arrow.
  function pace() {
    if (!st.active) return 1;
    if (st.follow) return st.follow.t > st.follow.life - .35 ? .3 : .8;
    if (st.followT > 0) return .22;
    return st.drawing && st.draw >= 1 && st.held < BOW.steadyFor ? .5 : 1;
  }

  // Advance the draw, the flights and the hits. dt is battle time, real is the player's own time.
  function tick(b, dt, onHit, real = dt) {
    if (st.active) {
      if (st.company.men <= 0 || st.company.state !== 'line') { st.drawing = false; st.draw = 0; }
      eye();
      if (dt > 0) {
        st.release += real; st.since += real;
        if (st.followT > 0) st.followT -= real;
        st.kick *= exp(-real * 9);
        if (st.drawing) {
          const was = st.draw;
          st.draw = min(1, st.draw + real / BOW.drawTime);
          if (was < 1 && st.draw >= 1) onHit && onHit({ result: 'full' });
          else if (st.draw >= 1) st.held += real;
          if (st.held > BOW.letDownAt) { st.drawing = false; st.draw = 0; st.held = 0; onHit && onHit({ result: 'tired' }); }
        } else st.held = max(0, st.held - real * 2);
        st.sway = st.drawing ? clamp((st.held - BOW.steadyFor) * .012, 0, .035) : 0;
        st.lock = pointedAt(b.agents.filter(a => aimable(a) && !spoken(a)), st.x, st.z, st.yaw + swayYaw(), st.pitch + swayPitch(), st.lock, b.leader);
        if (st.lock) st.zoom += (hypot(st.lock.x - st.x, st.lock.z - st.z) - st.zoom) * min(1, real * 5);
        // Nobody in view and the thumb at rest: the archer looks round for the nearest Frenchman.
        if (!st.lock && !st.drawing && st.since > .9) {
          let to = null, bd = 235;
          for (const a of b.agents) if (aimable(a) && !spoken(a)) { const l = lookAt(a); if (l.d < bd && l.d > 3 && Math.abs(l.yaw - st.base) < 1.35) { bd = l.d; to = l; } }
          st.idle = to ? 0 : (st.idle || 0) + real;
          if (to) { const k = min(1, real * 2.6); st.yaw += (to.yaw - st.yaw) * k; st.pitch += (to.pitch - st.pitch) * k; }
        } else st.idle = 0;
        // Once drawn, the archer's eye goes with his man, so the thumb only has to correct it.
        // It also stays on a marked leader while the thumb rests.
        if (st.lock && (st.drawing || (st.lock === b.leader && st.since > .3))) {
          const l = lookAt(st.lock), k = min(1, real * (st.since < .12 ? .8 : 5));
          st.yaw = clamp(st.yaw + (l.yaw - st.yaw) * k, st.base - 1.3, st.base + 1.3); st.pitch += (l.pitch - st.pitch) * k;
        }
      }
    }
    // Flights, in small steps so a fast arrow cannot pass through a man.
    for (let i = flying.length - 1; i >= 0; i--) {
      const s = flying[i];
      let left = dt, done = false;
      while (left > 0 && !done) {
        const h = min(left, 1 / 120);
        left -= h;
        const prev = { x: s.x, y: s.y, z: s.z };
        // A perfect arrow meets its man even if his horse turns while it is in the air.
        if (s.man && !aimable(s.man)) s.man = null;      // already down or running: it may strike another
        if (s.man && s.t < s.life) {
          const r = max(h, s.life - s.t), v = 1 + BOW.drag * hypot(s.vx, s.vy, s.vz) * r * .5;
          s.vx = ((s.man.x - s.x) / r + (s.man.vx || 0)) * v; s.vz = ((s.man.z - s.z) / r + (s.man.vz || 0)) * v;
          s.vy = ((s.man.mounted ? 1.3 : 1.2) - s.y) / r + BOW.g * r * .5;
        }
        fly(s, h); s.t += h;
        const hit = strike(prev, s, b.hash.near(s.x, s.z, 3, near).filter(a => a !== s.ignore
          // A perfect arrow drops on the man it was meant for, over the heads of those in front.
          && (!s.man || a === s.man || s.t > s.life + .03)));
        if (hit) {
          const range = hypot(hit.x - s.ox, hit.z - s.oz), leader = hit.agent === b.leader;
          const result = playerHit(b, st.company, hit.agent, { draw: s.draw, range, height: hit.height, perfect: s.perfect });
          if (result !== 'glance' && result !== 'miss') { st.hits++; st.streak++; st.best = max(st.best, st.streak); }
          if (result === 'kill' || result === 'horse' || result === 'bolt') st.kills++;
          onHit && onHit({ result, agent: hit.agent, range, leader, perfect: s.perfect, x: hit.x, y: hit.y, z: hit.z });
          if (result === 'glance') { s.ignore = hit.agent; s.vx *= -.15; s.vz *= -.15; s.vy = 2; endFollow(s); }
          else { done = true; flying.splice(i, 1); endFollow(s); }
        } else if (s.y <= 0 || s.t > 12) {
          s.y = .02; done = true; flying.splice(i, 1);
          stuck.push(s); if (stuck.length > MAX - 12) stuck.shift();
          if (!s.ignore) { st.streak = 0; onHit && onHit({ result: 'ground', range: hypot(s.x - s.ox, s.z - s.oz), x: s.x, y: 0, z: s.z }); }
          endFollow(s);
        }
      }
    }
    let k = 0, n = 0;
    for (const s of [...flying, ...stuck]) {
      if (k >= MAX) break;
      dir.set(s.vx, s.vy, s.vz).normalize();
      // Arrows in the mud lean back along their line of flight, sunk a hand deep.
      q.setFromUnitVectors(fwd, dir);
      p.set(s.x, s.y, s.z);
      // Far arrows are drawn a little thicker than life, or they would vanish between pixels.
      const far = p.distanceTo(camera.position), w = max(1, far * .05);
      arrows.setMatrixAt(k++, m.compose(p, q, scale.set(w, w, 1)));
      if (n < 12 && k <= flying.length) {
        const len = min(5, s.t * 30), r = max(.0025, far * .0011) * (s.perfect ? 1.5 : 1);
        streaks.setMatrixAt(n++, m.compose(p, q, scale.set(r, r, len)));
      }
    }
    arrows.count = k; arrows.instanceMatrix.needsUpdate = true;
    streaks.count = n; streaks.instanceMatrix.needsUpdate = true;
  }
  const last = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  function endFollow(s) { if (st.follow === s) { st.follow = null; st.followT = .75; } }

  // Before the scene renders: camera and bow.
  function pose() {
    if (!st.active) return;
    const tall = camera.aspect < .9;
    if (st.follow || st.followT > 0) {
      const s = st.follow;
      if (s) {
        // Ride just behind and above the arrow.
        const v = hypot(s.vx, s.vy, s.vz), back = min(2.4, .4 + s.t * 6);
        last.yaw = atan2(-s.vx, -s.vz); last.pitch = atan2(s.vy, hypot(s.vx, s.vz)) - .1;
        last.x = s.x - s.vx / v * back + cos(last.yaw) * .25; last.y = max(.7, s.y - s.vy / v * back + .42); last.z = s.z - s.vz / v * back - sin(last.yaw) * .25;
      }
      field.fp = { ...last, fov: tall ? 58 : 46, snap: true };
      bow.pose(0, -1, false);
      return;
    }
    const yaw = st.yaw + swayYaw(), pitch = st.pitch + swayPitch();
    const breath = sin(performance.now() / 1000 * 1.7) * .0025;
    // Lean into the target as the bow comes to full draw.
    const pull = st.draw * st.draw * (3 - 2 * st.draw), rest = tall ? 56 : 44;
    // The further off the man, the harder the eye narrows on him: at full draw he stands about a tenth of the view high.
    const full = clamp(2.2 / max(12, st.zoom) / .085 * 180 / PI, tall ? 15 : 13, tall ? 34 : 27), fov = rest + (full - rest) * pull;
    field.fp = { x: st.x, y: BOW.eye + breath, z: st.z, yaw, pitch: pitch + breath * .3 + st.kick * .012, fov, roll: st.kick * .012 };
    const r = tan(camera.fov * PI / 360) / tan(rest * PI / 360);
    frame.scale.set(r, r, 1); frame.position.set(0, -.035 * r, 0);
    bow.pose(st.draw, st.release, field.settled !== false);
  }

  return { state: st, enter, exit, press, look, release, tick, pose, pace, sweet, lookAt };
}
