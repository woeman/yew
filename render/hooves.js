// Yew • how a horse goes, and how its rider sits. Walk, trot, canter and gallop are worked out here from the
// ground really covered, not played from a clip: a hoof that is down keeps its place on the field until it is
// lifted, and the legs are bent to reach it. The clips of MountRig.bytes still give the seat of the rider, the
// set of the neck and the fall (render/horses.js, mount.js).
// Lengths are metres on a horse drawn at its natural size, angles radians. A leg's angle is measured from
// straight down, forward being positive. Nothing here makes garbage once a horse exists.
const { PI, abs, sin, cos, min, max, sqrt, atan2, acos, exp, hypot, floor, pow } = Math, TAU = 2 * PI, D = PI / 180;
const unit = t => (t < 0 ? 0 : t > 1 ? 1 : t), ease = t => t * t * (3 - 2 * t), ramp = (a, b, t) => ease(unit((t - a) / (b - a)));
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), fract = t => t - floor(t), wrap = t => t - floor(t + .5);

// The joints, by their place in the rig.
const BARREL = 1, CHEST_CLOTH = 2, HIND_CLOTH = 11, HIPS = 12, SPINE = 13, CHEST = 14, NECK = 15, HEAD = 16, SHOULDER_L = 17, SHOULDER_R = 21, ARM_R = 22, ELBOW_R = 23, HAND_R = 24, THIGH_L = 25, POLL = 31, MUZZLE = 32, DOCK = 41, BRUSH = 42;
const ROOTS = [3, 7, 33, 37];                         // the top joint of each leg: near fore, off fore, near hind, off hind
const NF = 0, OF = 1, NH = 2, OH = 3;
const isLeg = j => (j >= 3 && j <= 10) || (j >= 33 && j <= 40);

// ---------------------------------------------------------------- the four gaits
// when: the moment in the stride at which each hoof lands, in the order of ROOTS. Walk: near hind, near fore,
// off hind, off fore, four even beats. Trot: two diagonal pairs. Canter and gallop lead with the off fore.
const WHEN = [[.25, .75, 0, .5], [.5, 0, 0, .5], [.32, .60, 0, .29], [.40, .52, 0, .13]];
const UP = [2.35, 5.3, 8.5], DOWN = [2.05, 4.7, 7.7];   // the speeds at which a horse changes up, and back down, m/s
// One row for each gait. drop: how far the barrel sinks. foreUp, hindUp: how high the hooves are carried. fold: how far
// they are flicked back. sink: how far the fetlock gives under the weight. cap: the most of a stride a hoof may be down.
const ROW = {
  drop: [.018, .028, .035, .045], foreUp: [.075, .15, .20, .27], hindUp: [.055, .11, .17, .25], fold: [38 * D, 62 * D, 72 * D, 84 * D],
  sink: [9 * D, 17 * D, 22 * D, 27 * D], cap: [.68, .50, .40, .30], reach: [1.04, 1.04, 1.08, 1.12],
};
const row = (name, g) => { const r = ROW[name], i = min(2, floor(g)), t = g - i; return r[i] + (r[i + 1] - r[i]) * t; };
// How far one stride carries the horse at v metres a second. Horses go faster mostly by reaching further.
const LONG = [v => 1.78 * pow(max(v, .16) / 2, .55), v => 2.65 * pow(v / 4, .62), v => 4 * pow(v / 7, .74), v => 5.6 * pow(v / 12, .62)];
export function strideAt(v, g) { const i = min(2, floor(g)), t = g - i; return LONG[i](v) * (1 - t) + (t ? LONG[i + 1](v) * t : 0); }

// ---------------------------------------------------------------- the hoof
const FLAT = 50 * D, TOE = .152, TOE_AT = 52 * D - FLAT, HEEL = .122, HEEL_AT = -35 * D - FLAT, PASTERN = 32 * D;
const TOE_AHEAD = TOE * sin(FLAT + TOE_AT);           // the toe, ahead of the hoof's joint when flat
const FORE_HOME = .50 + TOE_AHEAD, HIND_HOME = -.62 + TOE_AHEAD, WIDE = .198;
const FAR = .60, STILL = .25;                         // a planted hoof left further from home than this is lifted. Slower than STILL a horse is standing

// The fall begins with the knees already giving: a horse killed at the gallop must not first stand up straight.
export const buckle = fall => .24 + .76 * fall;

export function makeGait({ joints, bind, clips, stride }) {
  const count = joints.length, [charge, , idle, brace] = clips;
  // The rider's seat and the set of neck, tail and cloth: standing, at the charge, and checked.
  const mean = clip => {
    const m = new Float32Array(stride);
    for (let k = 0; k < clip.last; k++) for (let o = 0; o < stride; o += 7) {
      const a = k * stride + o, d = clip.data, s = d[o + 3] * d[a + 3] + d[o + 4] * d[a + 4] + d[o + 5] * d[a + 5] + d[o + 6] * d[a + 6] < 0 ? -1 : 1;
      for (let i = 0; i < 7; i++) m[o + i] += d[a + i] * (i < 3 ? 1 / clip.last : s);
    }
    for (let o = 0; o < stride; o += 7) { const l = 1 / hypot(m[o + 3], m[o + 4], m[o + 5], m[o + 6]); for (let i = 3; i < 7; i++) m[o + i] *= l; }
    return m;
  };
  const REST = mean(idle), RUN = mean(charge), CHECK = brace.data.slice(19 * stride, 20 * stride);
  const loose = joints.map((_, j) => j).filter(j => j > BARREL && !isLeg(j));
  const size3 = j => hypot(bind[7 * j], bind[7 * j + 1], bind[7 * j + 2]);
  const LONG1 = ROOTS.map(j => size3(j + 1)), LONG2 = ROOTS.map(j => size3(j + 2)), LONG3 = ROOTS.map(j => size3(j + 3));

  // ---------------------------------------------------------------- turning joints
  let now = null;                                     // the pose being written
  // Turn joint j by a about an axis of its parent (before) or of its own (after). Small turns only.
  const S = new Float64Array(2);
  function half(a) { const h = a / 2, k = h * h; S[0] = h * (1 - k / 6); S[1] = 1 - k / 2 + k * k / 24; }
  function before(j, ax, ay, az, a) {
    half(a); const o = 7 * j + 3, x = now[o], y = now[o + 1], z = now[o + 2], w = now[o + 3], c = S[1]; ax *= S[0]; ay *= S[0]; az *= S[0];
    now[o] = c * x + ax * w + ay * z - az * y; now[o + 1] = c * y + ay * w + az * x - ax * z; now[o + 2] = c * z + az * w + ax * y - ay * x; now[o + 3] = c * w - ax * x - ay * y - az * z;
  }
  function pitch(j, a) { half(a); const o = 7 * j + 3, x = now[o], y = now[o + 1], z = now[o + 2], w = now[o + 3], s = S[0], c = S[1]; now[o] = x * c + w * s; now[o + 1] = y * c + z * s; now[o + 2] = z * c - y * s; now[o + 3] = w * c - x * s; }
  function sway(j, a) { half(a); const o = 7 * j + 3, x = now[o], y = now[o + 1], z = now[o + 2], w = now[o + 3], s = S[0], c = S[1]; now[o] = x * c + y * s; now[o + 1] = y * c - x * s; now[o + 2] = z * c + w * s; now[o + 3] = w * c - z * s; }
  // The lateral axis of the horse, as the last of these joints sees it: the forearm that carries the lance, and the arm above.
  const lateral = chain => {
    let x = 0, y = 0, z = 0, w = 1;
    for (const j of chain) {
      const o = 7 * j + 3, a = REST[o], b = REST[o + 1], c = REST[o + 2], d = REST[o + 3];
      [x, y, z, w] = [w * a + x * d + y * c - z * b, w * b + y * d + z * a - x * c, w * c + z * d + x * b - y * a, w * d - x * a - y * b - z * c];
    }
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y)];
  }, SEAT = [BARREL, HIPS, SPINE, CHEST, SHOULDER_R], UPPER = lateral(SEAT), FORE = lateral([...SEAT, ARM_R]), LANCE = lateral([...SEAT, ARM_R, ELBOW_R]);

  // ---------------------------------------------------------------- one horse
  // Everything that makes it itself comes from its number.
  function makeHorse(index) {
    const own = k => fract(sin(index * 127.1 + k * 311.7 + 9.13) * 43758.5453), odd = k => own(k) * 2 - 1;
    return {
      index, fresh: true, x: 0, z: 0, yaw: 0, size: 1, time: 0, turns: 0,
      long: 1 + .085 * odd(1), high: 1 + .24 * odd(2), lively: .55 + .9 * own(3), carriage: odd(4), left: own(5) < .42, quick: odd(6),
      post: own(7) < .62, nod: 1 + .4 * odd(8), lance: odd(9), carry: own(10), slouch: odd(11), wander: 100 * own(12), sitDeep: own(13),
      v: 0, push: 0, side: 0, phase: own(14), g: 0, gait: 0, half: .3, jolt: 0, check: 0, held: 0, still: true, back: 0, aside: 0, asideTo: odd(15) < 0 ? -1 : 1,
      down: new Float64Array(4), air: new Uint8Array(4), swing: new Float64Array(4), px: new Float64Array(4), pz: new Float64Array(4),
      lx: new Float64Array(4), lz: new Float64Array(4), la: new Float64Array(4), ly: new Float64Array(4), lb: new Float64Array(4), at: new Float64Array(16), lift: new Float64Array(4).fill(1), late: new Float64Array(4), stag: new Float64Array(4), tip: new Float64Array(4),
      act: 0, actAt: 0, actFor: 1, actLeg: 0, rest: -1,
      duel: 0, blowAt: -1, blowFor: 1, low: 0, wind: 0, blow: 0, aim: 0, aimTo: 0,
    };
  }
  const chance = (h, k) => fract(sin(h.index * 91.7 + ++h.turns * 47.3 + k * 13.1) * 24634.6345);
  const homeX = (h, i) => (i & 1 ? -WIDE : WIDE) + h.aside;
  const homeZ = (h, i) => (i < 2 ? FORE_HOME + .05 * unit(h.g - 1) + .10 * h.check : HIND_HOME + .17 * h.check) + h.back + h.stag[i] * (h.still ? 1 : 0);
  const landsAt = (h, i) => { const w = WHEN[h.gait], j = h.left && h.gait > 1 ? i ^ 1 : i; return w[j] + (h.left && h.gait > 1 ? .5 : 0) + h.late[i]; };

  // Where a planted hoof lies from the horse, in the horse's own directions, and back again.
  const R = new Float64Array(2);
  function seen(h, i) { const s = sin(h.yaw), c = cos(h.yaw), dx = (h.px[i] - h.x) / h.size, dz = (h.pz[i] - h.z) / h.size; R[0] = dx * c - dz * s; R[1] = dx * s + dz * c; }
  function plant(h, i, x, z) { const s = sin(h.yaw), c = cos(h.yaw); h.px[i] = h.x + (x * c + z * s) * h.size; h.pz[i] = h.z + (z * c - x * s) * h.size; }
  // over: ground covered since the moment of lifting or landing, when that fell between two frames.
  function raise(h, i, over) {
    seen(h, i); h.air[i] = 1; h.swing[i] = 0; h.lx[i] = R[0]; h.lz[i] = R[1] + over; h.la[i] = heelUp(h, i, h.lz[i]); h.ly[i] = 0; h.lb[i] = h.at[4 * i + 3];
    h.lift[i] = h.high * (.84 + .32 * chance(h, i)); h.late[i] = (chance(h, i + 4) - .5) * .035; h.tip[i] = 0;
  }
  const targetX = (h, i) => homeX(h, i) * (1 - .12 * unit(h.g / 3)) + clamp(h.side * .2, -.14, .14);
  const targetZ = (h, i) => homeZ(h, i) + (h.still ? 0 : h.half);
  function land(h, i, over) { h.air[i] = 0; plant(h, i, targetX(h, i), targetZ(h, i) - over); }
  // The heel comes up as the hoof is left behind, and the horse rolls over its toe.
  function heelUp(h, i, z) { const t = homeZ(h, i) - z; return max(h.tip[i], 40 * D * ramp((.42 - .3 * unit(h.g - 1)) * h.half, 1.06 * h.half, t) * min(1, h.half / .4)); }

  // Put the horse down afresh: first seen, moved, or brought back for another man.
  function reset(h, x, z, yaw, size, time, speed) {
    h.fresh = false; h.x = x; h.z = z; h.yaw = yaw; h.size = size; h.time = time; h.v = speed / size; h.push = h.side = 0; h.check = h.jolt = h.held = h.back = h.aside = 0;
    h.gait = h.v > 7.7 ? 3 : h.v > 4.7 ? 2 : h.v > 2.05 ? 1 : 0; h.g = h.gait; h.still = h.v < STILL; h.rest = -1; h.act = 0; h.actAt = time + 1 + 5 * chance(h, 9); h.half = .3;
    for (let i = 0; i < 4; i++) h.stag[i] = (chance(h, i) - .5) * .22;
    const L = strideAt(max(h.v, .2), h.g) * h.long, d = min(row('cap', h.g), row('reach', h.g) / L); h.half = h.still ? .35 : max(.17, d * L / 2);
    for (let i = 0; i < 4; i++) {
      h.tip[i] = 0; h.lift[i] = h.high; h.down[i] = fract(h.phase - landsAt(h, i)); h.air[i] = 0;
      if (h.still) { plant(h, i, homeX(h, i), homeZ(h, i)); h.down[i] = d / 2; } else if (h.down[i] < d) plant(h, i, targetX(h, i), targetZ(h, i) - h.down[i] * L);
      else { h.air[i] = 1; h.swing[i] = (h.down[i] - d) / (1 - d); h.lx[i] = homeX(h, i); h.lz[i] = homeZ(h, i) - h.half; h.la[i] = heelUp(h, i, h.lz[i]); h.ly[i] = h.lb[i] = 0; }
    }
  }

  // ---------------------------------------------------------------- the ground covered since the last pose
  function go(h, x, z, yaw, size, time, speed, recoil, falling, fight) {
    const dt = time - h.time, mx = x - h.x, mz = z - h.z;
    if (h.fresh || !(dt >= 0 && dt < .6) || mx * mx + mz * mz > (1 + 26 * dt) ** 2 * size * size) { reset(h, x, z, yaw, size, time, speed); return 0; }
    if (size !== h.size) {      // the camera climbs and the horse is drawn larger: its hooves go with it
      const k = size / h.size; for (let i = 0; i < 4; i++) { h.px[i] = h.x + (h.px[i] - h.x) * k; h.pz[i] = h.z + (h.pz[i] - h.z) * k; }
      h.size = size;
    }
    // Whipped round faster than legs could follow, its hooves are swept round with it rather than left to cross.
    const spin = yaw - h.yaw - TAU * floor((yaw - h.yaw) / TAU + .5), most = 1.6 * dt;
    if (abs(spin) > most) {
      const e = spin - clamp(spin, -most, most), s = sin(e), c = cos(e);
      for (let i = 0; i < 4; i++) { const px = h.px[i] - h.x, pz = h.pz[i] - h.z; h.px[i] = h.x + px * c + pz * s; h.pz[i] = h.z + pz * c - px * s; }
    }
    h.x = x; h.z = z; h.yaw = yaw; h.time = time;
    if (dt === 0) return 0;
    const s = sin(yaw), c = cos(yaw), ahead = (mx * s + mz * c) / size, across = (mx * c - mz * s) / size, k = 1 - exp(-dt * 9), was = h.v;
    h.v += (ahead / dt - h.v) * k; h.side += (across / dt - h.side) * k; h.push += ((h.v - was) / dt - h.push) * (1 - exp(-dt * 5));
    const jolt = 1 - exp(-dt * 17); h.jolt += (unit(recoil) - h.jolt) * jolt; h.check += (h.jolt - h.check) * jolt; h.held = recoil > .97 ? h.held + dt : 0;
    const v = max(0, h.v), covered = max(abs(ahead), .7 * abs(across));

    // Standing or going, and in which gait. Each horse changes a little sooner or later than its neighbour.
    const speedy = hypot(v, .7 * h.side), q = 1 + .07 * h.quick;
    if (h.still ? speedy > STILL + .08 : speedy < STILL) {
      h.still = !h.still;
      if (!h.still) {           // setting off, with whichever hind foot it likes
        const first = chance(h, 1) < .5 ? NH : OH, L = strideAt(max(v, .5), 0) * h.long, d = min(ROW.cap[0], ROW.reach[0] / L); h.gait = 0; h.rest = -1;
        h.phase = landsAt(h, first) + d + .01;
        for (let i = 0; i < 4; i++) { h.down[i] = fract(h.phase - landsAt(h, i)); if (h.down[i] > d && i !== first) h.down[i] = d * .9; }
      } else for (let i = 0; i < 4; i++) h.stag[i] = (chance(h, i) - .5) * .22;
    }
    while (h.gait < 3 && v > UP[h.gait] * q) { if (++h.gait === 2 && chance(h, 2) < .25) h.left = !h.left; }
    while (h.gait > 0 && v < DOWN[h.gait - 1] * q) h.gait--;
    const long = strideAt(max(v, .16), h.g) * h.long * (1 + .03 * sin(h.phase * 2.399 + h.wander)), beat = covered / long;
    h.g += clamp(h.gait - h.g, -1, 1) * min(1, beat * 1.6 + dt * .8);
    if (abs(h.g - h.gait) < .004) h.g = h.gait;
    const d = min(row('cap', h.g), row('reach', h.g) / long);
    h.half += ((h.still ? .35 : max(.17, d * long / 2)) - h.half) * (1 - exp(-dt * 7));
    if (!h.still) h.phase += beat;

    // A horse that has refused steps back from the stakes and to one side.
    // One in a hand fight will not stand: it shoulders forward with its rider's blow, gives ground, and sidles.
    strike(h, dt, fight && v < 1.2 ? 1 : 0);
    const away = h.held > .45 && v < .9 ? h.check : 0, slow = dt * .55, q1 = time + h.wander, stir = h.duel * h.lively;
    h.back += clamp(-.34 * away + stir * (.16 * sin(q1 * .83) + .12 * h.blow - .10 * h.wind) - h.back, -slow, slow);
    h.aside += clamp(.20 * h.asideTo * away + stir * .15 * sin(q1 * .57 + 2) - h.aside, -slow * .7, slow * .7);

    if (falling) return dt;
    let up = 0, worst = -1, far = .10 + .05 * h.sitDeep;
    for (let i = 0; i < 4; i++) {
      if (h.still) {
        if (h.air[i]) { if (h.act === 3 && i === h.actLeg) { up++; continue; } h.swing[i] += dt / .46; if (h.swing[i] >= 1) { land(h, i, 0); h.down[i] = d / 2; } else up++; continue; }
        seen(h, i); const e = hypot(R[0] - homeX(h, i), R[1] - homeZ(h, i)); if (e > far) { far = e; worst = i; }
        continue;
      }
      // Each leg keeps its own time and is drawn gently toward the beat of the gait, so a change of gait,
      // a stumble or an uneven step never makes a leg jump.
      const e = wrap(h.phase - landsAt(h, i) - h.down[i]), step = beat * (1 + clamp(3 * e, -.45, .6));
      if (!h.air[i]) {
        h.down[i] += step; seen(h, i);
        const dz = R[1] - homeZ(h, i), dx = R[0] - homeX(h, i);
        if (h.down[i] >= d) { const over = (h.down[i] - d) * long; raise(h, i, min(over, .3)); h.swing[i] = (h.down[i] - d) / (1 - d); } else if (dz < -FAR || dz > FAR + .12 || abs(dx) > .26) { raise(h, i, 0); h.down[i] = d; }
      } else h.swing[i] += max(step / (1 - d), dt / .62);
      if (h.air[i]) {
        if (h.swing[i] >= 1) { const over = min((h.swing[i] - 1) * (1 - d), d * .9); land(h, i, over * long); h.down[i] = over; } else h.down[i] = d + (1 - d) * h.swing[i];
      }
    }
    // Standing, but with a foot left behind: bring it up, one at a time unless in a hurry.
    if (h.still && worst >= 0 && (up === 0 || (up === 1 && far > .22))) { if (h.rest === worst) h.rest = -1; raise(h, worst, 0); }
    return dt;
  }

  // The rider in a hand fight. He draws the lance back, drives it down at a man on foot and recovers it, now quickly,
  // now after a pause, now to this side and now to that.
  function strike(h, dt, fight) {
    h.duel += (fight - h.duel) * (1 - exp(-dt * 3.2));
    if (h.duel < .02 && !fight) { h.duel = h.wind = h.blow = 0; h.blowAt = -1; return; }
    if (h.blowAt < 0) { h.blowAt = h.time + .1 + .9 * chance(h, 10); h.blowFor = 1; h.low = 1; }
    if (h.time > h.blowAt + h.blowFor) {
      h.blowAt = h.time + (chance(h, 11) < .3 ? .05 : .25 + 1.3 * chance(h, 12) / h.lively); h.blowFor = .85 + .45 * chance(h, 13);
      h.low = .75 + .5 * chance(h, 14); h.aimTo = (chance(h, 15) - .5) * 2;
    }
    const u = unit((h.time - h.blowAt) / h.blowFor);
    h.wind = h.duel * (u < .36 ? ease(u / .36) : 1 - ramp(.36, .48, u)); h.blow = h.duel * h.low * ramp(.38, .53, u) * (1 - ramp(.60, 1, u));
    h.aim += (h.aimTo - h.aim) * (1 - exp(-dt * 4));
  }

  // A hoof that was pawing is put down from wherever it has got to.
  function putDown(h) { const i = h.actLeg, k = 4 * i; h.act = 0; h.lx[i] = h.at[k]; h.lz[i] = h.at[k + 1]; h.ly[i] = h.at[k + 2]; h.la[i] = FLAT - h.at[k + 3]; h.lb[i] = 0; h.swing[i] = 0; }

  // What a standing horse does to pass the time. 1 tosses its head, 2 swishes its tail, 3 paws, 4 shifts its weight,
  // 5 lowers its head, 6 looks round.
  function passTime(h, dt) {
    if (h.time > h.actAt + h.actFor) {
      if (h.act === 3) putDown(h);
      h.act = 0; h.actAt = h.time + (1.2 + 6 * chance(h, 3)) / h.lively; h.actFor = 1e9;
    }
    if (h.act === 0 && h.time >= h.actAt) {
      const r = chance(h, 5); h.actAt = h.time;
      h.act = !h.still ? (r < .45 ? 1 : 2) : r < .2 ? 1 : r < .42 ? 2 : r < .53 ? 3 : r < .74 ? 4 : r < .87 ? 5 : 6; h.actFor = [0, 1.1, 1.5, 2.4, .1, 3.2, 2.6][h.act];
      if (h.act === 4) h.rest = h.rest >= 0 && chance(h, 6) < .4 ? -1 : h.rest === NH ? OH : h.rest === OH ? NH : chance(h, 7) < .5 ? NH : OH;
      if (h.act === 3) { const i = h.actLeg = chance(h, 8) < .5 ? NF : OF; if (h.air[NF] || h.air[OF] || h.air[NH] || h.air[OH]) h.act = 0; else raise(h, i, 0); }
    }
    if (h.act === 3 && !h.still) putDown(h);
    for (let i = 2; i < 4; i++) { const to = h.still && h.rest === i && !h.air[i] ? 32 * D : 0; h.tip[i] += clamp(to - h.tip[i], -dt * 1.1, dt * 1.1); }
  }

  // ---------------------------------------------------------------- the body, then the legs beneath it
  const B = new Float64Array(7);                      // the barrel: place and turn
  function leg(h, i, sinkBy) {
    const fore = i < 2, j = ROOTS[i], o = 7 * j, l1 = LONG1[i], l2 = LONG2[i], l3 = LONG3[i];
    let tx, tz, ty = 0, a, bend = 0, firm = 1;        // the toe, the hoof's angle, the give of the fetlock, how surely the leg bears
    if (!h.air[i]) {
      seen(h, i); tx = R[0]; tz = R[1]; const t = heelUp(h, i, tz), w = unit((homeZ(h, i) + h.half - tz) / (2 * h.half));
      a = FLAT - t; bend = sinkBy * sin(PI * w) * 1.1; if (h.tip[i] > 0) firm = 1 - h.tip[i];
    } else {
      const s = unit(h.swing[i]), high = row(fore ? 'foreUp' : 'hindUp', h.g) * h.lift[i], paws = h.act === 3 && i === h.actLeg;
      const L = max(.4, 2 * h.half), to = targetZ(h, i), slope = h.still ? 0 : min(.85 + .5 * unit(h.g - 1), L * (.8 + .5 * unit(h.g - 1))), r = s * s, q = r * s;
      tz = (2 * q - 3 * r + 1) * h.lz[i] - (q - 2 * r + s) * slope + (3 * r - 2 * q) * to - (q - r) * slope * (fore ? .7 + .75 * unit(h.g - 1) : .7);
      tx = h.lx[i] + (targetX(h, i) - h.lx[i]) * ease(s);
      const b = 4 * s * (1 - s), f = sin(PI * min(1, s / .74)); const rush = .45 + .85 * unit(h.g - 1); ty = high * b * (rush + (1 - rush) * b) + h.ly[i] * (1 - ease(unit(s / .6)));
      const flick = h.still ? .7 : 1;
      a = FLAT - h.la[i] * (1 - ease(unit(s / .4))) - row('fold', h.g) * flick * f * f + 8 * D * ramp(.7, .88, s) * (1 - ramp(.9, 1, s));
      bend = h.lb[i] * (1 - ease(unit(s / .3))); firm = max(1 - ease(unit(s / .22)), ease(unit((s - .74) / .26)));
      if (paws) {                                     // three scrapes of the ground
        const u = unit((h.time - h.actAt) / h.actFor), env = ramp(0, .15, u) * (1 - ramp(.9, 1, u)), w = u * TAU * 3;
        tx = homeX(h, i); tz = h.lz[i] + (homeZ(h, i) + .05 - h.lz[i]) * env + .17 * sin(w) * env; ty = env * (.10 + .10 * cos(w)); a = FLAT - (20 + 22 * cos(w + .5)) * D * env - h.la[i] * (1 - ramp(0, .15, u)); firm = 1 - env;
      }
    }
    h.at[4 * i] = tx; h.at[4 * i + 1] = tz; h.at[4 * i + 2] = ty; h.at[4 * i + 3] = h.air[i] ? a : bend;
    // The hoof stands on its toe or its heel, whichever is lower.
    const y = max(TOE * cos(a + TOE_AT), HEEL * cos(a + HEEL_AT)) + ty, z = tz - TOE * sin(a + TOE_AT);
    // The pastern above it, giving under the load. In the air it trails.
    const p = a - PASTERN + bend, fy = y + l3 * cos(p), fz = z - l3 * sin(p);
    // The top of the leg: carried by the barrel, and sliding on it as the shoulder blade and the haunch do.
    const bx = bind[o], by = bind[o + 1], bz = bind[o + 2], X = B[0], Y = B[1], Z = B[2], qx = B[3], qy = B[4], qz = B[5], qw = B[6];
    const ux = 2 * (qy * bz - qz * by), uy = 2 * (qz * bx - qx * bz), uz = 2 * (qx * by - qy * bx);
    const sx = X + bx + qw * ux + qy * uz - qz * uy; let sy = Y + by + qw * uy + qz * ux - qx * uz, sz = Z + bz + qw * uz + qx * uy - qy * ux;
    const y0 = sy, z0 = sz, reach = l1 + l2, out = (tx - sx) / max(.4, sy), slant = 1 + out * out;     // out: how far the leg leans aside to the hoof
    sz += fore ? .22 * Math.tanh((fz - sz) / .42) : .17 * Math.tanh((fz - sz + .02) / .5);
    let dz = fz - sz, dy = sy - fy;
    if (fore) {               // a foreleg bears weight nearly straight: the shoulder rides up and down on it
      const want = sqrt(max(.01, ((.9988 * reach) ** 2 - dz * dz) / slant));
      const give = clamp(want - dy, -.13, .14) * firm + .02 * (1 - firm); sy += give; dy += give;
    } else {                  // the hind leg keeps some bend at the hock, more when it is under the horse
      const want = sqrt(max(.01, ((.985 * reach) ** 2 - dz * dz) / slant)); if (dy > want) { const give = max(want - dy, -.13); sy += give; dy += give; }
    }
    const lean = atan2(tx - sx, max(.4, sy)), down = dy * sqrt(slant);
    let far = hypot(down, dz); const line = atan2(dz, down); far = min(far, .9992 * reach); far = max(far, .45 * reach);
    const open = acos(clamp((l1 * l1 + far * far - l2 * l2) / (2 * l1 * far), -1, 1)), a1 = fore ? line + open : line - open;
    const ky = l1 * cos(a1), kz = l1 * sin(a1), a2 = atan2(far * sin(line) - kz, far * cos(line) - ky);
    // Written as turns from one joint to the next, so the fall can be mixed in afterwards.
    let px = 0, py = sy - y0, pz = sz - z0;
    const vx = 2 * (py * qz - pz * qy), vy = 2 * (pz * qx - px * qz), vz = 2 * (px * qy - py * qx);     // by the inverse of the barrel's turn
    now[o] = bx + px + qw * vx + (vz * -qy - vy * -qz); now[o + 1] = by + py + qw * vy + (vx * -qz - vz * -qx); now[o + 2] = bz + pz + qw * vz + (vy * -qx - vx * -qy);
    const h1 = (PI - a1) / 2, cl = cos(lean / 2), sl = sin(lean / 2), ex = cl * sin(h1), ey = sl * sin(h1), ez = sl * cos(h1), ew = cl * cos(h1);
    now[o + 3] = qw * ex - qx * ew - qy * ez + qz * ey; now[o + 4] = qw * ey - qy * ew - qz * ex + qx * ez; now[o + 5] = qw * ez - qz * ew - qx * ey + qy * ex; now[o + 6] = qw * ew + qx * ex + qy * ey + qz * ez;
    hinge(j + 1, l1, a1 - a2); hinge(j + 2, l2, a2 - p); hinge(j + 3, l3, p - a);
  }
  function hinge(j, l, a) { const o = 7 * j; now[o] = 0; now[o + 1] = l; now[o + 2] = 0; now[o + 3] = sin(a / 2); now[o + 4] = now[o + 5] = 0; now[o + 6] = cos(a / 2); }

  // Write the pose of a horse that stands at x, z on the field, at this moment of the battle.
  // recoil: 1 while it refuses, or just after a hit. falling: it has been killed, and only the last of its going is wanted.
  function pose(into, h, x, z, yaw, size, time, speed, recoil, falling = false, fight = 0) {
    now = into; const dt = go(h, x, z, yaw, size, time, speed, recoil, falling, fight); passTime(h, dt);
    const g = h.g, v = max(0, h.v), t = time + h.wander, a = ramp(.15, 1.3, v), still = 1 - a, live = h.lively;
    const f = h.phase - (h.left && h.g > 1 ? .5 : 0), w1 = TAU * f, w2 = 2 * w1, mirror = h.left ? -1 : 1;
    // How much of each gait there is just now.
    const walk = a * unit(1 - g), trot = a * unit(1 - abs(g - 1)), canter = a * unit(1 - abs(g - 2)), gallop = a * unit(g - 2), bound = canter + gallop;
    const check = h.check, run = a * ramp(.7, 2.7, g);
    const breath = sin(t * TAU / (3.4 - .8 * run)), drift = .6 * sin(t * .43) + .4 * sin(t * .97 + 1.3), roam = .55 * sin(t * .29 + 2) + .45 * sin(t * .71 + h.wander);
    // One of the small things it does, rising and falling.
    const u = h.act ? unit((time - h.actAt) / h.actFor) : 0, env = h.act ? sin(PI * u) : 0;
    const toss = h.act === 1 ? env * sin(TAU * 2 * u) * live : 0, swish = h.act === 2 ? env * sin(TAU * 2.5 * u) : 0, low = h.act === 5 ? ease(env) : 0, round = h.act === 6 ? ease(env) * (h.index & 1 ? 1 : -1) : 0;
    const dig = h.act === 3 ? env : 0;

    // The barrel. The withers top each foreleg in turn and the croup each hind leg; from the canter on the whole
    // horse rocks once a stride, forehand up as the hind legs come under and down on to the leading leg.
    const uneven = 1 + .12 * sin(h.phase * 1.7 + h.wander);
    const rise = (trot * -.034 * cos(w2 - .42 * TAU) + walk * .007 * cos(w2 - .08 * TAU) + canter * .042 * cos(w1 - .86 * TAU) + gallop * .052 * cos(w1 - .82 * TAU)) * uneven;
    const resting = (h.tip[OH] - h.tip[NH]) / (32 * D);
    const up = (walk * 1.2 * cos(w2 - .08 * TAU) + trot * .5 * cos(w2 - .3 * TAU) + (canter * 3.6 * cos(w1 - .07 * TAU) + gallop * 4 * cos(w1 - .04 * TAU)) * uneven + clamp(h.push * .55, -3, 3.5) + 6.5 * check + 2.4 * h.wind - 1.8 * h.blow + .4 * breath * still - 1.2 * low) * D;
    const roll = (walk * -2.3 * cos(w1 - .8 * TAU) + trot * .7 * sin(w1) + bound * -1.2 * mirror * (1 + .7 * cos(w1)) + still * (.9 * drift + 2.1 * resting)) * D;
    const twist = (walk * 1.5 * cos(w1 - .55 * TAU) + bound * 1.6 * mirror + still * .8 * roam + check * 5 * h.asideTo * ramp(.3, 1, h.held)) * D;
    B[0] = walk * .016 * cos(w1 - .29 * TAU) + h.aside * .9 + still * (.018 * drift + .022 * resting);
    B[1] = 1.170 - (.004 + (row('drop', g) - .004) * a) + rise - .02 * check - .008 * abs(resting) - .012 * dig + .002 * breath;
    B[2] = h.back * .9 - .05 * check + still * .012 * roam + a * .012 * sin(w2);
    let c1 = cos(twist / 2), s1 = sin(twist / 2), c2 = cos(roll / 2), s2 = sin(roll / 2); const th = (86.5 * D - up) / 2, c3 = cos(th), s3 = sin(th);
    const mx = s1 * s2, my = s1 * c2, mz = c1 * s2, mw = c1 * c2;
    B[3] = mx * c3 + mw * s3; B[4] = my * c3 + mz * s3; B[5] = mz * c3 - my * s3; B[6] = mw * c3 - mx * s3;
    for (let i = 0; i < 7; i++) { now[i] = i === 6 ? 1 : 0; now[7 + i] = B[i]; }

    // The man, the neck, the tail and the cloth start from the poses of the clips.
    const tight = check * .85;
    for (let n = 0; n < loose.length; n++) {
      const j = loose[n], o = 7 * j, arm = j >= SHOULDER_R && j <= HAND_R, w = run * (1 - tight), c = arm ? max(tight, h.carry * .8 * (1 - run)) : tight, r = 1 - (1 - c) * w - c;
      const k0 = arm ? (1 - c) * (1 - run) : r, k1 = arm ? (1 - c) * run : w, k2 = c; let l = 0;
      for (let i = 0; i < 7; i++) {
        const m = o + i, q = REST[m] * k0 + RUN[m] * k1 + CHECK[m] * k2; now[m] = q; if (i > 2) l += q * q;
      }
      l = 1 / sqrt(l); for (let i = 3; i < 7; i++) now[o + i] *= l;
    }

    // The neck. It nods at each step of the walk, is held almost still at the trot, and swings with the stride from the canter on.
    const nod = (walk * 4.6 * cos(w2 - .20 * TAU) + trot * .8 * cos(w2) + canter * 4.2 * cos(w1 - .64 * TAU) + gallop * 5 * cos(w1 - .62 * TAU)) * h.nod;
    const set = -3.5 * h.carriage - still * (4 * roam * live) + 26 * low - 15 * toss + 4 * dig - 5 * check * sin(t * 9) * live;
    pitch(POLL, (nod + set) * D + up * .55);
    sway(POLL, (still * 7 * drift * live + 13 * round + 11 * check * h.asideTo * ramp(.2, .7, h.held) + walk * 1.6 * sin(w1) + clamp(h.side * -3, -7, 7)) * D);
    pitch(MUZZLE, (-.55 * nod * (walk + bound) + 5 * h.carriage + still * 3 * sin(t * .61) - 6 * low - 14 * toss * (h.act === 1 ? cos(TAU * u) + 1 : 1) + 8 * check * live) * D);
    sway(MUZZLE, (still * 6 * roam * live + 20 * round + 5 * toss * sin(u * 40)) * D);
    // Tail and cloth follow late.
    const whip = trot * 3 * cos(w2 - .75 * TAU) + bound * 6 * cos(w1 - .25 * TAU);
    pitch(DOCK, (whip + 2 * breath * still - 7 * abs(swish)) * D); pitch(BRUSH, (1.5 * (trot * 3 * cos(w2 - .95 * TAU) + bound * 6 * cos(w1 - .45 * TAU)) - 10 * abs(swish)) * D);
    sway(DOCK, (walk * 5 * sin(w1 - .6) + still * 3 * drift + 16 * swish) * D); sway(BRUSH, (walk * 8 * sin(w1 - 1.5) + trot * 3 * sin(w1) + bound * 4 * sin(w1 * .5) + 24 * swish) * D);
    pitch(CHEST_CLOTH, (walk * 2 * sin(w2) + trot * 3.5 * sin(w2 - 1) + bound * 5 * sin(w1 - 1)) * D); pitch(HIND_CLOTH, (walk * 1.6 * sin(w2 - 1) + trot * 3 * sin(w2 - 2) + bound * 5 * sin(w1 - 2.2)) * D);
    sway(CHEST_CLOTH, walk * 2.5 * sin(w1 - 1) * D); sway(HIND_CLOTH, (walk * 3 * sin(w1 - 1.4) + trot * 1.5 * sin(w1)) * D);

    // The rider. His seat goes with the horse, his back takes up the rest, and his head stays nearly level.
    const posting = trot * (h.post ? 1 : 0), sitting = trot - posting, posted = posting * (.5 + .5 * cos(w1 - .45 * TAU));
    const lift = .052 * posted + sitting * .012 * cos(w2 - .55 * TAU) + bound * .016 * cos(w1 - .75 * TAU) + gallop * .012;
    now[7 * HIPS + 2] -= max(-.004, lift);
    const lurch = clamp(h.push * 1.1, -8, 6);            // thrown forward when the horse checks, back when it springs on
    const seat = (walk * 1.6 * cos(w2 - .3 * TAU) + sitting * 2 * cos(w2 - .5 * TAU) + bound * 2.6 * cos(w1 - .55 * TAU)) * D + up * .55;
    const back = (walk * -1.7 * cos(w2 - .42 * TAU) + 5 * posted - sitting * 2.4 * cos(w2 - .6 * TAU) - bound * 3.4 * cos(w1 - .65 * TAU) + 2.5 * h.slouch - .6 * lurch + .8 * breath * still - 9 * h.wind + 17 * h.blow + 5 * h.duel) * D + up * .2;
    const chest = (walk * -.9 * cos(w2 - .55 * TAU) - bound * 2 * cos(w1 - .72 * TAU) + 1.5 * h.slouch - .4 * lurch + 1.2 * breath - 6 * h.wind + 13 * h.blow) * D + up * .2;
    pitch(HIPS, seat); pitch(SPINE, back); pitch(CHEST, chest);
    const looks = (still * .9 + .35) * (1 - .6 * h.duel) * (.65 * sin(t * .37 + 4) + .5 * sin(t * .83)), lookNow = clamp(looks * 1.7, -1, 1);
    const tilt = walk * 2.6 * cos(w1 - .75 * TAU) * D;
    before(HIPS, 0, 1, 0, -roll * .35); before(SPINE, 0, 0, 1, -roll * .5 + tilt * .6); before(CHEST, 0, 0, 1, -roll * .3 - tilt * .8);
    before(SPINE, 0, 1, 0, (walk * 2.5 * sin(w1) + still * 5 * lookNow * (1 - h.duel) + trot * 1.2 * sin(w1) - 20 * h.wind + 18 * h.blow + 9 * h.duel * h.aim) * D);
    before(CHEST, 0, 0, 1, (-5 * h.wind + 9 * h.blow) * D);
    before(NECK, 0, 1, 0, 14 * lookNow * D); before(HEAD, 0, 1, 0, 24 * lookNow * D);
    pitch(HEAD, -(seat + back + chest) * .8 + (3 * sin(t * .53) * (still + .3) + 14 * h.duel) * D);      // his eyes on the man below him
    // Feet stay in the stirrups while the seat rises and rocks.
    for (let j = THIGH_L; j < THIGH_L + 6; j += 3) { before(j, 1, 0, 0, -seat * .8 + lift * .9); pitch(j + 1, -lift * 2.2); }
    // Hands stay with the reins and the lance: the arms undo what the back does. The left gives with the horse's mouth.
    const level = -(seat + back + chest) * .85 + lift * 1.6;
    before(SHOULDER_L, 1, 0, 0, level + nod * .28 * D); before(SHOULDER_R, 1, 0, 0, level);
    // Each man has his own way with a lance: some carry it high, some let it dip as they tire, and all bring it down to charge.
    const dip = (h.lance * 6 * (1 - .55 * run) + (3.5 - 1.5 * run) * (.6 * sin(t * .67) + .4 * sin(t * 1.31 + 2)) + walk * 1.3 * cos(w2 - .5 * TAU) + trot * 1.6 * cos(w2 - .7 * TAU) + bound * 1.7 * cos(w1 - .8 * TAU)) * D;
    if (h.duel > .01) {
      const up = -30 * h.duel - 38 * h.wind + 88 * h.blow, bent = 40 * h.wind - 64 * h.blow;
      before(ARM_R, UPPER[0], UPPER[1], UPPER[2], -up * D); before(ELBOW_R, FORE[0], FORE[1], FORE[2], -bent * D);
    }
    before(HAND_R, LANCE[0], LANCE[1], LANCE[2], dip - level * .1 + (30 * h.duel + 6 * h.blow) * D);

    const sinks = .3 * 9 * D * still + a * row('sink', g);
    for (let i = 0; i < 4; i++) leg(h, i, sinks);
  }
  return { makeHorse, pose, count };
}
