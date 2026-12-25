// Yew • how men on foot go. The models came with clips for standing, bracing and striking but none for walking,
// so every step is worked out here from the ground a man really covers. A foot that is down keeps its place on the
// field until he lifts it, and line.js bends the leg to reach it. Hips, back, arms and head follow from the step.
// Every man has a gait of his own from his number: long-legged or short, stooped, stiff, rolling, a little lame.
// Lengths are metres on a man drawn at his natural size, angles radians. He looks towards -z in his own axes, and
// his left is -x. Nothing here makes garbage once a man exists.
const { PI, sin, cos, min, max, abs, sqrt, hypot, exp, floor, atan2 } = Math, TAU = 2 * PI;
const unit = t => (t < 0 ? 0 : t > 1 ? 1 : t), ease = t => t * t * (3 - 2 * t), ramp = (a, b, t) => ease(unit((t - a) / (b - a)));
const fract = t => t - floor(t), turnTo = d => atan2(sin(d), cos(d));
const pick = (id, k) => fract(sin(id * 91.17 + k * 47.63) * 43758.5453);

const ANKLE = .092, HIP = .9, LEG = .812;             // the ankle above the sole, the hip, and the leg all but straight
const BALL = .185, HEEL = .055;                        // where the foot rolls: ahead of the ankle, and behind it
const START = .24, STOP = .13;                        // speeds at which he sets off, and comes to a stand, m/s
const LOST = .3;                                      // seconds unseen after which his feet are simply set down afresh

// What a man is wearing, or carrying, changes how he goes. step: how far he reaches. wide: half the width of his
// track. lift: how high he carries his feet. sway, roll and swing: hips, shoulders and free arm.
const KIND = {
  plate: { step: .90, wide: .080, lift: .055, sway: 1.35, roll: 1.4, swing: .62, bob: .85, lean: .055 },
  light: { step: 1.0, wide: .056, lift: .034, sway: 1, roll: 1, swing: 1, bob: 1, lean: .035 },
};

export function makeMan(id, kind = 'light') {
  const r = k => pick(id, k), about = (k, by) => 1 + (r(k) - .5) * 2 * by, K = KIND[kind];
  const lame = r(20) < .09 ? .5 + .5 * r(21) : 0;     // about one in eleven has marched his feet raw
  return {
    id, n: 0, kind,
    // His own way of going.
    stride: K.step * about(1, .11), wide: K.wide * about(2, .30), lift: K.lift * about(3, .4), sway: K.sway * about(4, .35),
    roll: K.roll * about(5, .4), swing: K.swing * about(6, .5), bob: K.bob * about(7, .3), lean: K.lean + (r(8) - .4) * .09,
    toes: .10 + .22 * r(9), odd: (r(10) - .5) * .035 + lame * .045, lame, bad: r(11) < .5 ? 0 : 1, chin: (r(12) - .5) * .16, cock: (r(13) - .5) * .10,
    hunch: r(14) ** 2 * .10, shy: (r(15) - .5) * .12, restless: .6 + .9 * r(16), jog: about(19, .09),
    home: [-(.075 + .10 * r(22)), (r(23) - .5) * .26, .075 + .10 * r(24), (r(25) - .5) * .26],      // where his feet stand at rest: x, ahead
    // Where he is now.
    t: -1e9, x: 0, z: 0, yaw: 0, size: 1, vx: 0, vz: 0, v: 0, go: 0, going: false, phase: r(26), run: 0, trip: 0, snag: 0, jolt: 0, tired: 0, duck: 0, ready: 0,
    hipY: HIP - .05, push: 0, look: 0, gaze: 0, nod: 0, dip: 0, lookAt: 0, rest: r(27) < .5 ? -1 : 1, restAt: 0, onto: 0, blow: 0, heave: r(28) * 9, act: 0, flinch: 0, mud: 0, step: .6, duty: .6, heed: 0, next: 0, from: 0, last: 1, clip: 6, force: 1, hit: 1, cut: 0, aside: 0, swung: 0, raise: 0, give: 0, bow: false, draw: 0, every: 6, shot: 0, fresh: true, shaped: 0,
    // Each foot: its place on the field and the way it points, where it was lifted, how far through its swing, how it is rolled.
    feet: [0, 1].map(() => ({ x: 0, z: 0, yaw: 0, fx: 0, fz: 0, fyaw: 0, tx: 0, tz: 0, down: true, u: 0, p: 0, roll: 0, off: 0, lx: 0, lz: 0, y: 0, way: 0, dir: 0, far: 0, slip: 0, bias: 0 })),
    // The pose, for line.js.
    hx: 0, hy: 0, hz: 0, turn: 0, list: 0, bend: 0, twist: 0, cant: 0, arm: 0, neck: 0, tip: 0, slope: r(17) < .55 ? .7 + .3 * r(18) : 0, lay: (r(29) - .5) * .14,
  };
}
let DT = 0;
const soft = k => 1 - exp(-DT * k);                    // how far to go towards a goal in this moment
const dice = m => pick(m.id + 13, ++m.n);

// How far one step carries him at v metres a second. Men lengthen the step and quicken it together.
export const stepAt = (v, run) => { const walk = min(.88, .56 * sqrt(max(v, .12))), jog = min(1.25, max(.42, v / 2.75)); return walk + (jog - walk) * run; };
const dutyAt = (v, run) => { const walk = .69 - .045 * min(v, 1.9); return walk + (.40 - walk) * run; };      // share of a stride that a foot is down

// Set his feet down where they would be at this moment of his stride.
function plant(m, x, z, yaw, size, t) {
  m.t = t; m.x = x; m.z = z; m.yaw = yaw; m.size = size; m.vx = m.vz = m.v = 0; m.go = 0; m.going = false; m.trip = m.snag = 0; m.push = 0; m.fresh = true;
  for (let i = 0; i < 2; i++) { const f = m.feet[i]; home(m, f, i, 0); f.x = f.tx; f.z = f.tz; f.yaw = f.dir; f.down = true; f.u = 0; f.roll = f.off = 0; }
}
function home(m, f, i, wider) {
  const s = m.size, side = m.home[2 * i] * (1 + wider * .55), ahead = m.home[2 * i + 1] + wider * (i === m.bad ? -.13 : .15) + f.bias, c = cos(m.yaw), n = sin(m.yaw);
  f.tx = m.x + (n * ahead - c * side) * s; f.tz = m.z + (c * ahead + n * side) * s;
  f.dir = m.yaw - (i ? 1 : -1) * m.toes * 1.25;
}
function lift(m, f) { f.down = false; f.u = 0; f.fx = f.x; f.fz = f.z; f.fyaw = f.yaw; f.off = f.roll; f.far = (dice(m) - .5) * .09; f.slip = (dice(m) - .5) * .035; }
function land(m, f, sure) {
  f.x = f.tx; f.z = f.tz; f.yaw = f.dir; f.down = true; f.u = 0;
  // Now and then the mud holds a boot, or a tired man misjudges the furrow.
  if (m.going && dice(m) < sure) m.snag = .75 + .45 * dice(m);
}

// One moment of his life. x, z, yaw: where he stands and faces, on the field. t: the battle's clock.
// hurry: how much faster than life the battle is shown. A step then covers more ground, so his legs do not whirr.
// o: { run, fight, tired, mud, duck, ready }, each 0 to 1.
export function tread(m, x, z, yaw, size, t, hurry, o) {
  const dt = t - m.t, gone = hypot(x - m.x, z - m.z);
  if (dt > LOST || dt < 0 || gone > max(.25, 8 * dt) * size) plant(m, x, z, yaw, size, t);
  else if (dt <= 0) { m.x = x; m.z = z; m.size = size; }
  else {
    m.t = t; m.size = size;
    DT = dt; const fast = m.fresh ? 1 : soft(9); m.fresh = false;
    const wx = (x - m.x) / dt / size, wz = (z - m.z) / dt / size, was = m.v;
    m.vx += (wx - m.vx) * fast; m.vz += (wz - m.vz) * fast; m.v = hypot(m.vx, m.vz);
    m.x = x; m.z = z;
    // He comes round at the pace of a man, not of a compass needle.
    const d = turnTo(yaw - m.yaw), most = 3.4 * dt; m.yaw += max(-most, min(most, d * soft(8)));
    m.push += (max(-1, min(1, (m.v - was) / dt / 3)) - m.push) * soft(5);
    m.tired += (o.tired - m.tired) * soft(1.5); m.duck += (o.duck - m.duck) * soft(3); m.ready += (o.ready - m.ready) * soft(2.2); m.mud += (o.mud - m.mud) * soft(3); m.flinch *= exp(-dt * 6);
    m.snag *= exp(-dt * 3.4); m.trip += (m.snag - m.trip) * soft(9); m.jolt += (m.flinch - m.jolt) * soft(22);
    move(m, dt, hurry, o);
    idle(m, dt, t, o);
  }
  shape(m, t, o);
}

function move(m, dt, hurry, o) {
  const s = m.size, F = m.feet, v = m.v, show = v * hurry;
  const going = !o.fight && (m.going ? v > STOP : v > START);
  m.run += (max(o.run * ramp(.3, .9, v), (m.kind === 'plate' ? .7 * ramp(2.3, 2.9, v) : ramp(1.95 * m.jog, 2.45 * m.jog, v)) * (1 - m.tired * .6)) - m.run) * soft(4);
  m.go += ((going ? 1 : 0) - m.go) * soft(going ? 9 : 6);
  const step = stepAt(show, m.run) * m.stride * (1 - .16 * o.mud - .10 * m.tired) * (1 - .25 * m.trip), D = dutyAt(show, m.run) + .03 * o.mud * (1 - m.run);
  m.step = step; m.duty = D;
  if (going && !m.going) {
    // The foot in the air carries on. Otherwise he leads off with the one further behind.
    const n = sin(m.yaw), c = cos(m.yaw), at = f => (f.x - m.x) * n + (f.z - m.z) * c, k = !F[0].down ? 0 : !F[1].down ? 1 : at(F[0]) < at(F[1]) ? 0 : 1;
    m.phase = fract(D + F[k].u * (1 - D) - (k ? .5 + m.odd : 0));
    for (const f of F) f.bias = 0;
  }
  m.going = going;
  if (going) {
    m.phase = fract(m.phase + v * dt / (2 * step));
    const ux = m.vx / v, uz = m.vz / v, sure = .006 + .045 * o.mud + .03 * m.tired;
    for (let i = 0; i < 2; i++) {
      const f = F[i], p = fract(m.phase + (i ? .5 + m.odd : 0)), sore = m.lame && i === m.bad ? 1 - .22 * m.lame : 1;
      if (p < D) {
        if (!f.down) land(m, f, sure);
        f.p = p / D;
      } else {
        if (f.down) { if (p > D + (1 - D) * .75) { f.p = 1; continue; } lift(m, f); }      // too late to lift it: wait for the next
        f.u = max(f.u, (p - D) / (1 - D));
        // Where he will be when it lands, and as far ahead of that as his reach allows.
        const left = (1 - p) * 2 * step, reach = (D * 2 * step * (.44 - .09 * m.run) + f.far * step) * sore, wide = (i ? -1 : 1) * m.wide * (1 - .5 * m.run) + f.slip;
        const c = cos(m.yaw), n = sin(m.yaw);
        f.tx = m.x + (ux * (left + reach) + c * wide) * s; f.tz = m.z + (uz * (left + reach) - n * wide) * s;
        f.dir = m.yaw - (i ? 1 : -1) * m.toes * (1 - .7 * m.run);
      }
    }
    return;
  }
  // Standing, or fighting where he stands: a foot left too far from where it should be is picked up and moved.
  const wider = o.fight, slack = (o.fight ? .15 : .085) * s, rate = dt / (o.fight ? .27 : .40);
  let worst = -1, most = 1;
  for (let i = 0; i < 2; i++) {
    const f = F[i]; home(m, f, i, wider); f.p = .3;
    if (!f.down) { f.u += rate; worst = -2; if (f.u >= 1) land(m, f, 0); continue; }
    const off = max(hypot(f.tx - f.x, f.tz - f.z) / slack, abs(turnTo(f.dir - f.yaw)) / .6);
    if (off > most && worst > -2) { most = off; worst = i; }
  }
  if (worst >= 0) lift(m, F[worst]);
}

// What he does with himself when nothing is asked of him: shift his weight, look about, shuffle his feet.
function idle(m, dt, t, o) {
  if (t > m.restAt) {
    if (m.restAt) { m.rest = -m.rest * (.4 + .7 * dice(m)) || 1; if (!m.going && dice(m) < .45) m.feet[dice(m) < .5 ? 0 : 1].bias = (dice(m) - .5) * .22; }
    m.restAt = t + (2.5 + 7 * dice(m)) / m.restless;
  }
  m.onto += (m.rest * (1 - m.go) * (1 - o.fight * .6) - m.onto) * soft(1.8);
  if (t > m.lookAt) {
    // To the next man, at the enemy, at his own feet in the mud. Men under arrows, or spent, look down and stay so.
    const bored = 1 - o.fight, far = dice(m);
    m.gaze = (dice(m) < .45 ? 0 : (dice(m) - .5) * (far < .2 ? 2.1 : 1.0)) * bored * (1 - m.duck * .7); m.nod = dice(m) < .3 + .3 * o.mud ? .10 + .20 * dice(m) : -.04;
    if (o.run && o.flee && dice(m) < .3) m.gaze = m.rest > 0 ? 1.15 : -1.15;       // a man running away looks over his shoulder
    m.lookAt = t + (.7 + 4 * dice(m)) / m.restless;
  }
  m.look += max(-3.2 * dt, min(3.2 * dt, (m.gaze - m.look) * soft(4.5))); m.dip += (m.nod - m.dip) * soft(3);
}

// From the feet, the rest of him.
function shape(m, t, o) {
  const F = m.feet, g = m.go, run = m.run, walk = g * (1 - run), v = min(m.v, 3), a = TAU * m.phase, s = m.size, still = 1 - g;
  const pace = ramp(.2, 1.3, v), sore = m.lame * walk * cos(a + (m.bad ? PI : 0) - 1.9);
  for (let i = 0; i < 2; i++) foot(m, F[i], g, run);
  // The hips ride over the foot that is down, dip on the side of the leg that swings, and turn with the stride.
  m.hx = -.030 * m.sway * g * (1 - .5 * run) * sin(a - .32) + m.onto * .050 * m.sway;
  m.turn = -(.13 * pace + .05 * run) * m.sway ** .5 * g * cos(a) - .12 * m.blow;
  m.list = -(.062 * pace) * m.sway * g * sin(a + .63) - m.onto * .055;
  m.hz = -.012 * g - .03 * m.push - .10 * m.blow;
  const bob = walk * -.017 * m.bob * cos(2 * a - .75) + g * run * -.026 * cos(2 * a - 2.4);
  let low = HIP - .005 - .008 * abs(m.onto) - g * (.006 + .034 * run) - .030 * o.fight - .05 * m.trip - .025 * m.duck - .02 * m.tired + bob - .022 * max(0, sore);
  // He can stand no higher than his planted legs allow, and softly gives at the knee before they are straight.
  for (let i = 0; i < 2; i++) {
    const f = F[i], side = i ? .098 : -.098, dx = f.lx - side - m.hx, dz = f.lz - .008 - m.hz, flat = dx * dx + dz * dz;
    const top = f.y + sqrt(max(.09, LEG * LEG - flat)); if (f.down && top < low) low = max(top, HIP - .15);
  }
  const dt = min(.1, t - (m.shaped)); m.shaped = t;
  m.hipY += (low - m.hipY) * (dt >= .1 ? 1 : 1 - exp(-dt * 26)); m.hy = m.hipY - HIP;
  // The back leans into the going and against a blow. The shoulders turn against the hips and stay nearer level than they do.
  const breath = sin(t * (1.5 + 2.4 * m.tired) + m.heave) * (.006 + .030 * m.tired) * (1 - .5 * g);
  m.bend = (m.lean + .030 * v + .10 * run + .05 * o.mud + .07 * m.tired) * g + m.hunch * (.4 + .6 * g) + .10 * m.push + .15 * m.duck + .34 * m.trip + .11 * o.fight + .26 * m.blow - 1.0 * min(.5, m.jolt) + breath + .022 * walk * cos(2 * a - .3);
  m.twist = (.15 * pace + .10 * run) * m.roll ** .5 * g * cos(a - .12) + m.shy * still - .30 * m.blow;
  m.cant = (.050 * m.roll * pace * g * sin(a + .3) + m.onto * .062) + .04 * sin(t * .43 + m.heave) * still * m.restless * .5 + sore * .05;
  m.arm = (.30 * pace + .20 * run) * m.swing * g * cos(a - .15) + .22 * m.trip;
  // The arm that carries the weapon gives a little at each footfall.
  m.give = (.045 * pace + .05 * run) * m.swing ** .5 * g * cos(2 * a - 1.1) + .02 * still * sin(t * .37 * m.restless + m.heave * 2);
  // His head stays level and looks where he looks while the rest goes on below it.
  m.neck = -(m.turn + m.twist) * .85 - m.look; m.tip = -m.bend * .62 + m.dip + m.chin + .30 * m.duck + .12 * m.tired * (1 - o.fight);
  m.heed = -(m.list + m.cant) * .8 + m.cock + m.look * .10;
}

// Where a foot is at this moment, in his own axes, and how it is rolled: heel, sole, then off the toes.
function foot(m, f, g, run) {
  let x, z, up = 0, yaw = f.yaw, roll;
  const strike = -(.30 - .24 * run) * g, off = (.62 + .22 * run) * g * min(1, .35 + m.v * .55);
  if (f.down) {
    x = f.x; z = f.z;
    roll = m.going ? (f.p < .16 ? strike * (1 - ease(f.p / .16)) : f.p > .52 ? off * ((f.p - .52) / .48) ** 1.6 : 0) : f.roll * .8;
  } else {
    // The foot leaves gently, is flung forward, and is all but still again as it comes down.
    const u = min(1, f.u), k = .72 * u * u * u * (10 - 15 * u + 6 * u * u) + .28 * ease(u), h = m.lift * (1 + 1.6 * m.mud) + .075 * run * g + .018 * m.size;
    x = f.fx + (f.tx - f.fx) * k; z = f.fz + (f.tz - f.fz) * k; yaw = f.fyaw + turnTo(f.dir - f.fyaw) * k;
    up = h * sin(PI * u ** .8) ** 1.2;
    roll = u < .30 ? f.off + (.22 * run * g) * ease(u / .30) : f.off * (1 - ease(min(1, (u - .30) / .5))) + (.22 * run * g) * (1 - ease(min(1, (u - .30) / .4))) + strike * ease(max(0, (u - .45) / .55));
  }
  f.roll = roll;
  const c = cos(roll), n = sin(roll); let on;
  if (roll >= 0) { on = BALL - BALL * c + ANKLE * n; up += ANKLE * c + BALL * n; } else { on = HEEL * c + ANKLE * n - HEEL; up += ANKLE * c - HEEL * n; }
  // Into his own axes: ahead is -z, his left -x.
  const dx = (x - m.x) / m.size, dz = (z - m.z) / m.size, sy = sin(m.yaw), cy = cos(m.yaw), way = yaw - m.yaw;
  f.lx = -dx * cy + dz * sy - sin(way) * on; f.lz = -(dx * sy + dz * cy) - cos(way) * on; f.y = up; f.way = way;
}

// ---------------------------------------------------------------- fighting on foot
// Blows come when each man sees his chance, not to a beat: a rush of two or three, then a guard while he gets his
// breath and shifts his ground. Sets m.clip and m.hit (how far through the blow), m.cut (how much of it shows) and m.blow (how far he has gone in).
export function spar(m, t) {
  if (!(t < m.next)) {
    if (m.next && t - m.next > 3) m.next = t + dice(m) * 1.5; else {
      m.from = t; m.last = .80 + .45 * dice(m) + .25 * m.tired; m.clip = dice(m) < .5 ? 6 : 7; m.force = .55 + .6 * dice(m);
      const wait = dice(m); m.next = t + m.last + (wait < .35 ? .05 : .3 + 1.9 * wait * wait) * (1 + .8 * m.tired);
    }
  }
  const u = t < m.from ? 1 : min(1, (t - m.from) / m.last);
  m.hit = u; m.cut = ease(min(1, u * 5)) * ease(min(1, (1 - u) * 4));
  // He gathers himself, drives in fast, and comes back slowly.
  m.blow = (u < .32 ? -.42 * ease(u / .32) : u < .5 ? -.42 + 1.42 * ramp(.32, .5, u) : 1 - ramp(.52, 1, u)) * m.force - .12 * (1 - m.cut) * (.5 + .5 * sin(t * .9 + m.heave));
  m.swung = u < .32 ? .22 + .78 * ease(u / .32) : u < .5 ? 1 - .85 * ramp(.32, .5, u) : .15 + .07 * ramp(.6, 1, u);
  m.aside = .17 * sin(t * .47 * m.restless + m.heave * 3) + .08 * sin(t * 1.13 + m.heave);
}
// Out of the fight, or not yet ready for it: he recovers.
export function rest(m, dt) { const k = exp(-dt * 7); m.blow *= k; m.cut *= k; m.aside *= exp(-dt * 3); m.swung *= k; }
// An archer at his work: takes his place in the rhythm when shooting begins, and lets the last arrow go when it ends.
export function shoot(m, shooting, t, dt, every) {
  if (m.going) m.bow = false;                         // nobody shoots on the move
  else if (shooting && !m.bow) { m.bow = true; m.draw = t - every * (.05 + .55 * pick(m.id, 31)); m.every = every * (1 + (pick(m.id, 32) - .5) * .16); m.clip = 5 + floor(pick(m.id, 4) * 3); }
  let u = m.bow ? (t - m.draw) / m.every : 0;
  if (u >= 1) { if (shooting) { m.draw = t; m.every = every * (.9 + .2 * dice(m)); if (dice(m) < .3) m.clip = 5 + floor(dice(m) * 3); } else m.bow = false; u = 0; }
  m.shot = u; m.act += ((m.bow ? 1 : 0) - m.act) * (1 - exp(-dt * 7));
}
