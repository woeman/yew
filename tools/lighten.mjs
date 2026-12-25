// Yew • makes the light versions of the models and textures that phones load and draw.
// Run it again after changing a model:  npm i --no-save meshoptimizer sharp && node tools/lighten.mjs
//   *Mini.bytes      men seen from the commander's height, about 500 triangles
//   StakeFar.bytes   the stake from the same height
//   MountFar.bytes   shorter triangle lists over the full horse's own vertices, one set per outfit
//   *.bytes          sub-millimetre digits rounded off, so the server's gzip has less to send
//   *.webp           pictures at the same size in pixels
import fs from 'node:fs';
import { MeshoptSimplifier as Simplify } from 'meshoptimizer';
import sharp from 'sharp';
import { rig, outfits } from '../mount.js';

await Simplify.ready;
const dir = new URL('../assets/', import.meta.url), at = f => new URL(f, dir), kb = n => (n / 1024).toFixed(0) + ' KB';
const REC = 40;   // bytes per vertex: position, normal, uv (floats), four joints, four weights

function readMesh(file) {
  const b = fs.readFileSync(at(file)), n = b.readUInt16LE(2), v = [];
  for (let i = 0; i < n; i++) {
    const o = 4 + i * REC, f = k => b.readFloatLE(o + 4 * k);
    v.push({ p: [f(0), f(1), f(2)], n: [f(3), f(4), f(5)], uv: [f(6), f(7)], skin: b.subarray(o + 32, o + 40) });
  }
  const o = 4 + n * REC, count = b.readUInt16LE(o), ix = [];
  for (let i = 0; i < count; i++) ix.push(b.readUInt16LE(o + 2 + 2 * i));
  return { v, ix };
}
function writeMesh(file, v, ix) {
  const b = Buffer.alloc(4 + v.length * REC + 2 + ix.length * 2);
  b.writeUInt16LE(1415, 0); b.writeUInt16LE(v.length, 2);
  v.forEach((q, i) => { const o = 4 + i * REC; [...q.p, ...q.n, ...q.uv].forEach((x, k) => b.writeFloatLE(x, o + 4 * k)); q.skin.copy(b, o + 32); });
  const o = 4 + v.length * REC; b.writeUInt16LE(ix.length, o); ix.forEach((x, i) => b.writeUInt16LE(x, o + 2 + 2 * i));
  fs.writeFileSync(at(file), b);
  console.log(file, v.length, 'vertices', ix.length / 3, 'triangles', kb(b.length));
}
const sub = (a, b) => a.map((x, i) => x - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dist = (a, b) => a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0), unit = a => { const l = Math.hypot(...a) || 1; return a.map(x => x / l); };

function shorten(ix, pos, attr, stride, weights, target) {
  const I = new Uint32Array(ix);
  if (I.length <= target * 3) return [...I];
  let [out] = Simplify.simplifyWithAttributes(I, pos, 3, attr, stride, weights, null, target * 3, .08, ['Prune']);
  if (out.length > target * 3.6) [out] = Simplify.simplifySloppy(I, pos, 3, null, target * 3, .1);
  return [...out];
}

// Men. The far models are painted one flat colour per triangle from a swatch picture, so no two triangles
// share a vertex. Joined up, thinned, and repainted from the nearest old triangle in a couple of dozen colours.
async function man(name, body, shaft) {
  const { v, ix } = readMesh(name + 'Far.bytes');
  const { data, info } = await sharp(fs.readFileSync(at(name + 'FarPaint.png'))).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const colour = uv => { const x = Math.min(info.width - 1, Math.floor(uv[0] * info.width)), y = Math.min(info.height - 1, Math.floor((1 - uv[1]) * info.height)), o = (y * info.width + x) * info.channels; return [data[o], data[o + 1], data[o + 2]]; };
  const key = new Map(), joined = [], to = v.map(q => {
    const k = q.p.map(x => x.toFixed(4)).join();
    if (!key.has(k)) { key.set(k, joined.length); joined.push({ ...q, n: [0, 0, 0] }); }
    return key.get(k);
  });
  const tris = [];
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]], P = [a, b, c].map(k => v[k].p), area = Math.hypot(...cross(sub(P[1], P[0]), sub(P[2], P[0]))) / 2;
    for (const k of [a, b, c]) joined[to[k]].n = joined[to[k]].n.map((x, j) => x + v[k].n[j] * area);
    tris.push({ at: P[0].map((_, j) => (P[0][j] + P[1][j] + P[2][j]) / 3), uv: v[a].uv, rgb: colour(v[a].uv), area, i: [to[a], to[b], to[c]] });
  }
  for (const q of joined) q.n = unit(q.n);
  // Two dozen swatches, each a real one from the picture.
  let means = tris.filter((_, i) => i % Math.ceil(tris.length / 24) === 0).map(t => t.rgb);
  for (let pass = 0; pass < 12; pass++) {
    const s = means.map(() => [0, 0, 0, 0]);
    for (const t of tris) { t.k = means.reduce((m, c, i) => dist(c, t.rgb) < dist(means[m], t.rgb) ? i : m, 0); t.rgb.forEach((x, j) => { s[t.k][j] += x * t.area; }); s[t.k][3] += t.area; }
    means = means.map((c, i) => s[i][3] ? s[i].slice(0, 3).map(x => x / s[i][3]) : c);
  }
  const swatch = means.map(c => tris.reduce((m, t) => dist(t.rgb, c) < dist(m.rgb, c) ? t : m).uv);
  const pos = new Float32Array(joined.flatMap(q => q.p)), nor = new Float32Array(joined.flatMap(q => q.n));
  const isShaft = t => t.i.every(k => { const s = joined[k].skin; return s[0] === 8 && s[4] > 127; });
  const thin = (list, n) => shorten(list.flatMap(t => t.i), pos, nor, 3, [.25, .25, .25], n);
  const faces = [...thin(tris.filter(t => !isShaft(t)), body), ...thin(tris.filter(isShaft), shaft)];
  const out = [], seen = new Map(), oi = [];
  for (let i = 0; i < faces.length; i += 3) {
    const f = faces.slice(i, i + 3), mid = [0, 1, 2].map(j => f.reduce((s, k) => s + joined[k].p[j], 0) / 3);
    // The colour that covers most of the ground this triangle replaces.
    const reach = Math.max(...f.map(k => dist(joined[k].p, mid))) * .5, votes = new Map();
    let nearest = tris[0];
    for (const t of tris) { const d = dist(t.at, mid); if (d < dist(nearest.at, mid)) nearest = t; if (d < reach) votes.set(t.k, (votes.get(t.k) || 0) + t.area); }
    const k = votes.size ? [...votes].sort((a, b) => b[1] - a[1])[0][0] : nearest.k;
    for (const g of f) { const id = g + ':' + k; if (!seen.has(id)) { seen.set(id, out.length); out.push({ ...joined[g], uv: swatch[k] }); } oi.push(seen.get(id)); }
  }
  writeMesh(name + 'Mini.bytes', out, oi);
}

function stake() {
  const { v, ix } = readMesh('Stake.bytes');
  const attr = new Float32Array(v.flatMap(q => [...q.n, ...q.uv]));
  const short = shorten(ix, new Float32Array(v.flatMap(q => q.p)), attr, 5, [.2, .2, .2, .1, .1], 110);
  const seen = new Map(), out = [];
  const faces = short.map(k => { if (!seen.has(k)) { seen.set(k, out.length); out.push(v[k]); } return seen.get(k); });
  writeMesh('StakeFar.bytes', out, faces);
}

function horse() {
  const b = fs.readFileSync(at('MountRig.bytes'));
  const wear = outfits(rig(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)).geometry), words = [1415];
  for (const name of ['knight', 'squire', 'ancient']) {
    const g = wear[name], n = g.attributes.position.count, attr = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) attr.set([g.attributes.normal.getX(i), g.attributes.normal.getY(i), g.attributes.normal.getZ(i), g.attributes.uv.getX(i), g.attributes.uv.getY(i)], i * 5);
    let total = 0;
    for (const part of g.groups) {
      const list = Array.from(g.index.array.slice(part.start, part.start + part.count));
      const s = shorten(list, g.attributes.position.array, attr, 5, [.15, .15, .15, .3, .3], Math.max(60, Math.round(list.length / 3 * .2)));
      words.push(s.length, ...s); total += s.length / 3;
    }
    console.log('horse', name, g.index.count / 3, '->', total, 'triangles');
  }
  fs.writeFileSync(at('MountFar.bytes'), Buffer.from(new Uint16Array(words).buffer));
}

// Rounds floats to 13 binary digits (a quarter of a millimetre on a man's height), leaving zeros that gzip well.
function round(file, spans) {
  const b = fs.readFileSync(at(file)), f = new Float32Array(1), u = new Uint32Array(f.buffer);
  for (const [from, count, step = 4] of spans(b)) for (let i = 0; i < count; i++) {
    const o = from + i * step; f[0] = b.readFloatLE(o);
    if (Math.abs(f[0]) < 2e-5) f[0] = 0; else u[0] = (u[0] + 512) & ~1023;
    b.writeFloatLE(f[0], o);
  }
  fs.writeFileSync(at(file), b);
}
const vertices = (o, n) => [0, 1, 2, 3, 4, 5, 6, 7].map(k => [o + 4 * k, n, REC]);
const crowdRig = bow => b => {
  const n = b.readUInt16LE(2), joints = b[4], out = []; let o = 5;
  for (let i = 0; i < joints; i++) o += 2 + b[o + 1];
  out.push([o, 10 * joints]); o += 40 * joints; out.push(...vertices(o, n)); o += n * REC;
  for (let p = 0; p < 2; p++) o += 2 + 2 * b.readUInt16LE(o);
  for (let c = 0; c < 8; c++) { const keys = b.readUInt16LE(o) + 1; o += 6; out.push([o, keys * joints * 10]); o += keys * joints * 40 + (bow && c >= 5 ? 12 : 0); }
  if (o !== b.length) throw Error('unexpected layout');
  return out;
};
const horseRig = b => {
  const [, joints, n, parts] = [0, 2, 4, 6].map(k => b.readUInt16LE(k)), out = []; let o = 8;
  for (let i = 0; i < joints; i++) o += 2 + b[o];
  out.push([o, 7 * joints]); o += 28 * joints; out.push(...vertices(o, n)); o += n * REC;
  for (let p = 0; p < parts; p++) o += 2 + 2 * b.readUInt16LE(o);
  for (let c = 0; c < 5; c++) { const keys = b.readUInt16LE(o); out.push([o + 2, keys * joints * 7]); o += 2 + keys * joints * 28; }
  if (o !== b.length) throw Error('unexpected layout');
  return out;
};

for (const f of ['Billman', 'ManAtArms', 'Bill']) round(f + '.bytes', crowdRig(false));
round('Longbow.bytes', crowdRig(true)); round('MountRig.bytes', horseRig);
for (const f of ['Billman', 'ManAtArms', 'Bill', 'Longbow']) round(f + 'Far.bytes', b => vertices(4, b.readUInt16LE(2)));
round('Stake.bytes', b => vertices(4, b.readUInt16LE(2)));
await man('ManAtArms', 460, 40); await man('Billman', 460, 60);
stake(); horse();

// Pictures: [file, quality]. Quality 0 is nearly lossless, for the relief maps, where lossy colour would show as
// lumps in the light. Alpha in the horse coats is wetness, not transparency, so the colour under it is kept (exact).
const pictures = [['Soil.png', 88], ['FallowBump.png', 90], ['StormBay.png', 88], ['StormBayFace.png', 88], ['StormBlaze.png', 88], ['StormGrey.png', 88], ['StormGreyFace.png', 88], ['StormBayN.bytes', 0], ['StormBlazeN.bytes', 0],
  ...['MountGear', 'LongbowPaint', 'BillPaint', 'BillmanPaint', 'ManAtArmsPaint', 'StakePaint'].map(f => [f + '.jpg', 88])];
for (const [f, quality] of pictures) {
  if (!fs.existsSync(at(f))) continue;
  const out = f.replace(/\.\w+$/, '.webp'), src = fs.readFileSync(at(f));
  const a = await sharp(src).webp({ ...(quality ? { quality, smartSubsample: true } : { nearLossless: true, quality: 40 }), alphaQuality: 78, exact: true, effort: 6 }).toBuffer();
  fs.writeFileSync(at(out), a); fs.unlinkSync(at(f)); console.log(out, kb(src.length), '->', kb(a.length));
}
