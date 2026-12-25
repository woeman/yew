// Yew • what an army leaves standing about it: tents, fires, carts, hurdles, stores, and what fire leaves of houses.
// Everything goes into one Kit (plants.js), so a whole camp is one draw.
import * as T from '../three.module.min.js';
import { AT } from './plants.js';

const { sin, cos, abs, max, floor, PI } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z), C = (r, g, b) => new T.Color(r, g, b);
const OAK = [C(.30, .22, .15), C(.24, .175, .12), C(.36, .27, .185)], PALE = C(.55, .44, .30), IRON = C(.13, .13, .145), ROPE = C(.45, .38, .26);
const put = (x, y, z, yaw) => { const c = cos(yaw), s = sin(yaw); return (a, h, b) => V(x + a * c + b * s, y + h, z - a * s + b * c); };

// A round pavilion: upright wall, a cut valance, a steep roof on one pole, and a pennon.
export function roundTent(k, r, x, y, z, s, cloth, tint, yaw = r(0, 6), flag = null) {
  const n = 12, wall = 1.75 * s, high = 4.1 * s, rad = 2.1 * s, at = (i, d, h) => { const a = yaw + i / n * 2 * PI; return V(x + cos(a) * d, y + h, z + sin(a) * d); };
  const dim = t => tint.clone().multiplyScalar(t), door = floor(r(0, 3)) + 2, heart = V(x, y + wall * .7, z);
  for (let i = 0; i < n; i++) {
    const u0 = i % 4 / 4, o = { u0, u1: u0 + .25, heart };
    if (i === door) { k.face(at(i, rad * .9, 0), at(i + 1, rad * .9, 0), at(i + 1, rad * .94, wall), at(i, rad * .94, wall), AT.plain, C(.03, .025, .022)); k.face(at(i, rad * 1.02, -.1), at(i + .24, rad * 1.12, 0), at(i + .1, rad, wall), at(i, rad, wall), cloth, [dim(.6), dim(.9)], o); }
    else k.face(at(i, rad * 1.04, -.15), at(i + 1, rad * 1.04, -.15), at(i + 1, rad, wall), at(i, rad, wall), cloth, [dim(.52), dim(.86)], o);
    // The roof sags a little between pole and eave.
    k.face(at(i, rad * 1.14, wall * .98), at(i + 1, rad * 1.14, wall * .98), at(i + 1, rad * .5, wall + (high - wall) * .42), at(i, rad * .5, wall + (high - wall) * .42), cloth, [dim(.84), dim(1.02)], o);
    k.face(at(i, rad * .5, wall + (high - wall) * .42), at(i + 1, rad * .5, wall + (high - wall) * .42), at(i + 1, .05, high), at(i, .05, high), cloth, [dim(1.02), dim(1.12)], o);
    k.face(at(i, rad * 1.16, wall * .78), at(i + 1, rad * 1.16, wall * .78), at(i + 1, rad * 1.14, wall), at(i, rad * 1.14, wall), cloth, dim(i % 2 ? .95 : .62), { ...o, v0: .8, v1: 1 });
    if (i % 3 === 0) { k.rod(at(i, rad * 1.1, wall), at(i, rad * 1.9, 0), .018, .018, AT.rope, ROPE, 3); k.rod(at(i, rad * 1.9, -.1), at(i, rad * 1.95, .28), .04, .03, AT.bark, OAK[0], 3); }
  }
  k.rod(V(x, y + high - .2, z), V(x, y + high + .9 * s, z), .05, .03, AT.bark, OAK[0], 4);
  if (flag) { const t = V(x, y + high + .85 * s, z); k.face(t.clone().add(V(0, -.5 * s, 0)), t.clone().add(V(.9 * s, -.32 * s, .25)), t.clone().add(V(.9 * s, -.12 * s, .25)), t, AT.plain, flag, { sway: .06 }); }
}
// A common soldier's tent: one sheet over a ridge pole.
export function ridgeTent(k, r, x, y, z, s, tint, yaw) {
  const P = put(x, y, z, yaw), w = 1.5 * s, l = 2.3 * s, h = 2.0 * s, dim = t => tint.clone().multiplyScalar(t), heart = P(0, h * .3, 0);
  for (const e of [-1, 1]) k.face(P(e * w, -.1, e * l), P(e * w, -.1, -e * l), P(0, h, -e * l), P(0, h, e * l), AT.canvas, [dim(.6), dim(1.05)], { heart });
  k.face(P(-w, 0, -l), P(w, 0, -l), P(0, h, -l), P(0, h, -l), AT.canvas, [dim(.5), dim(.8)], { heart });
  k.face(P(-w, 0, l * .97), P(-w * .3, 0, l), P(0, h, l), P(0, h, l), AT.canvas, [dim(.55), dim(.9)], { heart }); k.face(P(w * .3, 0, l), P(w, 0, l * .97), P(0, h, l), P(0, h, l), AT.canvas, [dim(.55), dim(.9)], { heart });
  k.face(P(-w * .32, 0, l * .9), P(w * .32, 0, l * .9), P(0, h * .92, l * .9), P(0, h * .92, l * .9), AT.plain, C(.03, .025, .02));
  for (const e of [-1, 1]) { k.rod(P(0, -.1, e * l * 1.03), P(0, h + .25, e * l * 1.03), .05, .04, AT.bark, OAK[1], 4); k.rod(P(0, h, e * l), P(0, 0, e * l * 1.75), .018, .018, AT.rope, ROPE, 3); }
}
export function barrel(k, x, y, z, s = 1, tint = OAK[2]) {
  k.rod(V(x, y, z), V(x, y + .45 * s, z), .27 * s, .34 * s, AT.plank, [tint.clone().multiplyScalar(.6), tint], 9); k.rod(V(x, y + .45 * s, z), V(x, y + .9 * s, z), .34 * s, .27 * s, AT.plank, tint, 9, { cap: AT.plank });
  for (const h of [.14, .72]) k.rod(V(x, y + h * s, z), V(x, y + (h + .07) * s, z), .33 * s, .335 * s, AT.iron, IRON, 9);
}
export function basket(k, x, y, z, s, r) { const a = r(.62, .95); k.rod(V(x, y - .05, z), V(x, y + 1.35 * s, z), .6 * s, .68 * s, AT.wicker, [C(a * .6, a * .55, a * .5), C(a, a, a)], 10); k.rod(V(x, y + 1.2 * s, z), V(x, y + 1.42 * s, z), .62 * s, .30 * s, AT.hay, C(.20, .15, .11), 8, { cap: AT.hay }); }
export function hurdle(k, a, b, h, r) {
  const u = b.clone().sub(a), n = max(2, floor(u.length() / .9)), t = r(.7, 1);
  k.face(a, b, b.clone().add(V(0, h, 0)), a.clone().add(V(0, h, 0)), AT.wattle, [C(t * .5, t * .5, t * .5), C(t, t, t)], { u1: Math.min(1, u.length() / 3.2) });
  for (let i = 0; i <= n; i++) { const p = a.clone().addScaledVector(u, i / n); k.rod(p.clone().add(V(0, -.2, 0)), p.clone().add(V(r(-.05, .05), h + r(.1, .3), 0)), .045, .035, AT.bark, OAK[0], 4); }
}
export function ball(k, x, y, z, rad, tint) {
  const at = (i, j) => { const a = i / 7 * 2 * PI, e = -PI / 2 + j / 4 * PI; return V(cos(a) * cos(e), sin(e), sin(a) * cos(e)); }, base = k.count;
  for (let j = 0; j <= 4; j++) for (let i = 0; i <= 7; i++) { const n = at(i, j); k.vert(V(x + n.x * rad, y + n.y * rad, z + n.z * rad), n, AT.stone, .06 + i * .012, .1 + j * .015, tint.clone().multiplyScalar(.62 + .38 * (n.y + 1) / 2 + .1)); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const q = base + j * 8 + i; k.i.push(q, q + 8, q + 9, q, q + 9, q + 1); }
}
// Cut stone shot, piled as gunners pile it.
export function shotPile(k, x, y, z, rad = .27, size = 3) {
  const g = C(.62, .60, .55); for (let l = 0; l < size; l++) for (let i = 0; i < size - l; i++) for (let j = 0; j < size - l; j++) ball(k, x + (i - (size - l - 1) / 2) * rad * 2, y + rad + l * rad * 1.45, z + (j - (size - l - 1) / 2) * rad * 2, rad, g);
}
export function campfire(k, r, x, y, z, pot = true) {
  for (let i = 0; i < 9; i++) { const a = i / 9 * 2 * PI; ball(k, x + cos(a) * .62, y + .06, z + sin(a) * .62, r(.12, .19), C(.34, .32, .30)); }
  for (let i = 0; i < 5; i++) { const a = r(0, 6); k.rod(V(x + cos(a) * .5, y + .08, z + sin(a) * .5), V(x - cos(a) * .12, y + .3, z - sin(a) * .12), .07, .05, AT.char, .8, 4); }
  if (!pot) return;
  for (let i = 0; i < 3; i++) { const a = i / 3 * 2 * PI + .4; k.rod(V(x + cos(a) * .85, y, z + sin(a) * .85), V(x, y + 1.75, z), .035, .03, AT.bark, OAK[0], 4); }
  k.rod(V(x, y + 1.7, z), V(x, y + .85, z), .012, .012, AT.iron, IRON, 3); k.rod(V(x, y + .5, z), V(x, y + .85, z), .2, .27, AT.iron, IRON, 8, { cap: AT.char });
}
export function logPile(k, r, x, y, z, yaw, n = 5) {
  const P = put(x, y, z, yaw); for (let l = 0; l < 3; l++) for (let i = 0; i < n - l; i++) { const a = (i - (n - l - 1) / 2) * .34, e = r(-.12, .12); k.rod(P(a, .17 + l * .29, -1.1 + e), P(a, .17 + l * .29, 1.1 + e), .165, .155, AT.bark, C(.34, .27, .2), 6, { cap: AT.log }); }
}
export function wheel(k, P, a, b, rad) {
  const n = 12; for (let i = 0; i < n; i++) { const p = i / n * 2 * PI, q = (i + 1) / n * 2 * PI; k.rod(P(a, rad + sin(p) * rad, b + cos(p) * rad), P(a, rad + sin(q) * rad, b + cos(q) * rad), .06, .06, AT.plank, OAK[1], 4); if (i % 2) k.rod(P(a, rad, b), P(a, rad + sin(p) * rad, b + cos(p) * rad), .035, .03, AT.bark, OAK[2], 3); }
  k.rod(P(a - .12, rad, b), P(a + .12, rad, b), .11, .11, AT.bark, OAK[0], 6, { cap: AT.log });
}
export function cart(k, r, x, y, z, yaw, load = 'hay') {
  const P = put(x, y, z, yaw), box = (a, h, b, w, t, d, cell, tint) => { const q = P(a, h, b); k.box(q.x, q.y, q.z, w, t, d, cell, tint, yaw); }, o = OAK[floor(r(0, 3))];
  box(0, .85, 0, 1.5, .1, 2.9, AT.plank, o);
  for (const s of [-1, 1]) { box(s * .76, .95, 0, .07, .5, 2.9, AT.plank, o); wheel(k, P, s * .98, -.1, .68); k.rod(P(s * .5, .9, 1.4), P(s * .42, .55, 3.5), .05, .04, AT.bark, OAK[2], 4); }
  k.rod(P(-1.05, .68, -.1), P(1.05, .68, -.1), .06, .06, AT.bark, OAK[0], 5);
  if (load === 'hay') { box(0, .98, 0, 1.45, .75, 2.7, AT.hay, [C(.5, .5, .5), C(.95, .95, .95)]); box(0, 1.7, .1, 1.1, .3, 2.1, AT.hay, C(1, 1, 1)); }
  else if (load === 'barrels') for (const a of [-.36, .36]) for (const b of [-.95, -.2, .55]) { const q = P(a, .95, b); barrel(k, q.x, q.y, q.z, .95); }
  else if (load === 'cover') for (let i = 0; i < 6; i++) { const p = i / 6 * PI, q = (i + 1) / 6 * PI, t = .62 + .4 * sin((p + q) / 2); k.face(P(-cos(p) * .82, 1.35 + sin(p) * .95, 1.45), P(-cos(p) * .82, 1.35 + sin(p) * .95, -1.45), P(-cos(q) * .82, 1.35 + sin(q) * .95, -1.45), P(-cos(q) * .82, 1.35 + sin(q) * .95, 1.45), AT.canvas, C(t, t * .96, t * .88), { heart: P(0, .9, 0) }); }
}
// A house that burned: sills, stumps of posts, a fallen roof tree, and the hearth still standing.
export function burntHouse(k, r, x, y, z, w, d, yaw) {
  const P = put(x, y, z, yaw), hw = w / 2, hd = d / 2, black = .85;
  for (const [a, b, c, e] of [[-hw, -hd, hw, -hd], [hw, -hd, hw, hd], [hw, hd, -hw, hd], [-hw, hd, -hw, -hd]]) {
    k.rod(P(a, .12, b), P(a + (c - a) * r(.55, 1), .12, b + (e - b) * r(.55, 1)), .16, .14, AT.char, black, 4);
    for (let i = 0; i < 4; i++) { const u = i / 4, h = r() < .25 ? r(1.7, 2.9) : r(.3, 1.3); k.rod(P(a + (c - a) * u, -.1, b + (e - b) * u), P(a + (c - a) * u + r(-.25, .25), h, b + (e - b) * u + r(-.25, .25)), .13, .08, AT.char, black, 4); }
  }
  for (let i = 0; i < 4; i++) k.rod(P(r(-hw, hw), r(.1, .3), r(-hd, hd)), P(r(-hw, hw), r(.1, 1.3), r(-hd, hd)), .12, .08, AT.char, black, 4);
  const q = P(r(-.2, .2) * w, 0, -hd * .55); k.box(q.x, q.y - .1, q.z, 1.6, r(1.6, 3.4), 1.0, AT.stone, [C(.16, .15, .14), C(.42, .39, .36)], yaw);
  for (let i = 0; i < 12; i++) { const s = P(r(-hw, hw) * 1.2, .04, r(-hd, hd) * 1.2); k.box(s.x, s.y - .05, s.z, r(.2, .5), r(.12, .3), r(.2, .45), AT.stone, C(.3, .28, .26), r(0, 3)); }
}
export function stump(k, r, x, y, z) { const s = r(.22, .42); k.rod(V(x, y - .15, z), V(x + r(-.05, .05), y + r(.3, .65), z), s * 1.3, s, AT.bark, [C(.22, .18, .14), C(.4, .33, .25)], 8, { cap: AT.log }); }
// Eight or ten sheaves leaned together in a row to dry.
export function stook(k, r, x, y, z, yaw) {
  const P = put(x, y, z, yaw);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { const b = (i - 1.5) * .46 + r(-.05, .05), t = r(.82, 1.08), at = P(s * .36, -.05, b), top = P(s * .05 + r(-.05, .05), 1.02, b + r(-.06, .06)); k.rod(at, at.clone().lerp(top, .62), .24, .12, AT.hay, [C(.55, .5, .42).multiplyScalar(t), C(1.05, .98, .8).multiplyScalar(t)], 6); k.rod(at.clone().lerp(top, .62), top.clone().add(V(0, .2, 0)), .12, .25, AT.hay, [C(.9, .82, .62).multiplyScalar(t), C(1.25, 1.12, .8).multiplyScalar(t)], 6, { sway: .03 }); }
}
export function rick(k, r, x, y, z, s = 1) { k.rod(V(x, y - .2, z), V(x, y + 2 * s, z), 1.9 * s, 2.3 * s, AT.hay, [C(.5, .48, .44), C(.82, .8, .74)], 12); k.rod(V(x, y + 1.9 * s, z), V(x, y + 4.3 * s, z), 2.55 * s, .1, AT.thatch, [C(.62, .6, .55), C(.95, .92, .84)], 12); }

// An English cog at anchor: a round hull, castles fore and aft, one mast, the sail furled on its yard.
export function cog(k, r, x, y, z, s, yaw) {
  const P = (a, h, b) => { const c = cos(yaw), t = sin(yaw); return V(x + (a * c + b * t) * s, y + h * s, z + (-a * t + b * c) * s); };
  const n = 9, ribs = [[-.35, .15], [.7, .66], [1.5, .9], [2.7, 1]], hull = (u, j) => { const e = (1 - Math.abs(u) ** 2.6) ** .6, [h, w] = ribs[j]; return [2.6 * e * w, h + 1.1 * u * u * (j / 3), 7.6 * u * (.86 + .14 * j / 3)]; };
  const heart = P(0, 1.2, 0);
  for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) for (const m of [-1, 1]) { const u = -1 + 2 * i / n, w = -1 + 2 * (i + 1) / n, q = (u, j) => { const [a, h, b] = hull(u, j); return P(a * m, h, b); }, t = .4 + .22 * j; k.face(q(u, j), q(w, j), q(w, j + 1), q(u, j + 1), AT.plank, C(.42 * t, .30 * t, .2 * t), { heart }); }
  for (let i = 0; i < n; i++) { const u = -1 + 2 * i / n, w = -1 + 2 * (i + 1) / n, [a, h, b] = hull(u, 3), [c, g, d] = hull(w, 3); k.face(P(-a, h - .7, b), P(a, h - .7, b), P(c, g - .7, d), P(-c, g - .7, d), AT.plank, C(.36, .28, .2)); }
  for (const [b, l, h] of [[-6, 2.6, 3.7], [5.7, 3.4, 4.1]]) for (const m of [-1, 1]) { k.face(P(m * 1.7, h, b - l / 2), P(m * 1.7, h, b + l / 2), P(m * 1.7, h + 1.3, b + l / 2), P(m * 1.7, h + 1.3, b - l / 2), AT.plank, C(.32, .23, .16)); k.face(P(-1.7, h, b + m * l / 2), P(1.7, h, b + m * l / 2), P(1.7, h + 1.3, b + m * l / 2), P(-1.7, h + 1.3, b + m * l / 2), AT.plank, C(.3, .22, .15)); k.face(P(-1.7, h, b - l / 2), P(1.7, h, b - l / 2), P(1.7, h, b + l / 2), P(-1.7, h, b + l / 2), AT.plank, C(.24, .18, .13)); }
  k.rod(P(0, 1, 0), P(0, 14.5, 0), .26 * s, .15 * s, AT.bark, OAK[1], 6); k.rod(P(-4.6, 11.3, .2), P(4.6, 11.3, .2), .14 * s, .14 * s, AT.bark, OAK[1], 5); k.rod(P(-4.2, 10.95, .3), P(4.2, 10.95, .3), .34 * s, .34 * s, AT.canvas, C(.75, .7, .6), 6);
  for (const m of [-1, 1]) for (const b of [-1.6, 0, 1.6]) k.rod(P(m * 2.5, 2.8, b), P(0, 13.2, 0), .035 * s, .03 * s, AT.rope, C(.2, .17, .13), 3);
  for (const b of [-7.2, 7]) k.rod(P(0, 4, b), P(0, 13.6, 0), .035 * s, .03 * s, AT.rope, C(.2, .17, .13), 3);
  const f = (a, h, w, t, c) => k.face(P(a, h - t, 0), P(a + w, h - t - .1, .5), P(a + w, h - .1, .5), P(a, h, 0), AT.plain, c, { sway: .1 * s });
  f(0, 14.5, 2.6, 1.2, C(.85, .82, .75)); f(0, 14.0, 2.62, .28, C(.55, .05, .04)); f(.75, 14.5, .32, 1.2, C(.55, .05, .04));
}
