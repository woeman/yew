// Yew • every horse and rider on the field, drawn together. The model, clips and paint are those of mount.js;
// here each horse has a row in a palette texture, as the men do, so forty horses take a handful of draw
// calls instead of four each. Seen from high up they use shorter triangle lists (MountFar.bytes).
import * as T from '../three.module.min.js';
import { mountParts, gearMaterial, outfits } from '../mount.js?v=5';
import { skin, boneRows } from '../line.js?v=6';
import { loadAsset } from '../assets.js';
import { view, level, UNSEEN, SMALL, SMALL_STEP } from './view.js';
import { makeGait, buckle } from './hooves.js';

const { min, max, floor } = Math;
const unit = t => min(1, max(0, t)), ease = x => x * x * (3 - 2 * x);
const TALL = 2.5, REACH = 3.8, SMALL_HORSE = 84;      // metres, metres, and pixels
const COATS = [0xf4efea, 0xa3acc6, 0xffffff, 0xd4c4c9, 0xfbfdff, 0x8997b7].map(c => new T.Color(c));
const WOOL = [0x6e5a44, 0x5b4a48, 0x54583f, 0x4d5564].map(c => new T.Color(c));
const RIDER = [12, 30];                                // the joints of the man in the saddle, first and last
const HEAD = 16;
const GREY = 2;                                        // which of the six coats is the grey

async function farLists() {
  const r = await fetch(new URL('../assets/MountFar.bytes', import.meta.url));
  if (!r.ok) throw Error('MountFar could not be read (' + r.status + ')');
  const w = new Uint16Array(await r.arrayBuffer());
  if (w[0] !== 1415) throw Error('Unknown horse list');
  let at = 1;
  const outfit = () => [0, 1, 2, 3].map(() => { const n = w[at++], list = w.subarray(at, at + n); at += n; return list; });
  return { knight: outfit(), squire: outfit(), ancient: outfit() };
}
let reading = null;
const read = () => reading ??= Promise.all([mountParts(), loadAsset(farLists)]);
export const fetchHorses = () => { read().catch(() => { /* makeHorses reports it */ }); };

// ancient: the knights of 1346, with shields and bare-headed horses.
// helms: heads to wear in place of the model's own, from render/helms1346.js.
export async function makeHorses(sheet, limit, ancient = false, helms = null) {
  const [[bank, gear, , bay, blaze, dark, grey, greyFace, normal, faceNormal], lists] = await read();
  const { joints, bind, clips, stride } = bank, count = joints.length;
  const death = clips[4], gait = makeGait(bank);
  const { bones, texture, send } = boneRows(count, limit);

  // ---------------------------------------------------------------- materials
  // hue: the horse's own tint, and which painted coat and face it has. wear: where a knight's cloth lies on
  // the household sheet, or the colour of a squire's wool.
  function dressed(material, key, declare, paint, uniforms = {}) {
    const own = material.onBeforeCompile;
    skin(material, texture);
    const skinned = material.onBeforeCompile;
    material.customProgramCacheKey = () => 'yew-horse-' + key;
    material.onBeforeCompile = s => {
      own.call(material, s); skinned(s);
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = 'attribute vec4 hue; attribute vec3 wear; varying vec4 vHue; varying vec3 vWear;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHue=hue; vWear=wear;');
      s.fragmentShader = 'varying vec4 vHue; varying vec3 vWear;\n' + declare + s.fragmentShader.replace('#include <map_fragment>', paint);
    };
    return material;
  }
  // Alpha in the painted horse maps stores local wetness, not transparency.
  const wet = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(1.-.96*sampledDiffuseColor.a,.18,.96);'); }; return m; };
  const hide = (map, normalMap, scale) => wet(new T.MeshStandardMaterial({ map, normalMap, normalScale: new T.Vector2(scale, scale), metalness: 0 }));
  const coat = dressed(hide(bay, normal, .96), 'coat', 'uniform sampler2D greyMap;\n',
    `vec4 sampledDiffuseColor=mix(texture2D(map,vMapUv),texture2D(greyMap,vMapUv),step(1.5,vHue.a));
     diffuseColor*=sampledDiffuseColor; diffuseColor.rgb*=vHue.rgb;`, { greyMap: { value: grey } });
  const face = dressed(hide(blaze, faceNormal, .86), 'face', 'uniform sampler2D darkMap,greyMap;\n',
    `vec4 sampledDiffuseColor=mix(mix(texture2D(map,vMapUv),texture2D(darkMap,vMapUv),step(.5,vHue.a)),texture2D(greyMap,vMapUv),step(1.5,vHue.a));
     diffuseColor*=sampledDiffuseColor; diffuseColor.rgb*=vHue.rgb;`, { darkMap: { value: dark }, greyMap: { value: greyFace } });
  // A painted sheet of eight household cloths, four across and two down, laid out as in MountArms.jpg.
  const cloth = dressed(new T.MeshStandardMaterial({ map: sheet, side: T.DoubleSide, metalness: .02, roughness: .9 }), 'cloth', '',
    'diffuseColor*=texture2D(map,vMapUv*vec2(.246,.492)+vWear.xy); diffuseColor.rgb*=1.-vWear.z;');
  const wool = dressed(new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .95, metalness: 0 }), 'wool', '', 'diffuseColor.rgb*=vWear;');
  const plain = m => {      // the tack: its own shader changes, plus the shared skeleton
    const own = m.onBeforeCompile; skin(m, texture); const skinned = m.onBeforeCompile;
    m.customProgramCacheKey = () => 'yew-horse-gear'; m.onBeforeCompile = s => { own.call(m, s); skinned(s); };
    return m;
  };
  const equipment = plain(gearMaterial(gear)), leather = plain(gearMaterial(gear));
  leather.color.set(0xc9b8a4); leather.metalness = .2;

  // ---------------------------------------------------------------- one mesh for each outfit and size
  const root = new T.Group(); root.name = 'Destriers, riders and lances';
  const wear = outfits(bank.geometry), lance = ancient ? 'ancient' : 'knight';
  function batch(name, outfit, small) {
    const from = wear[outfit], g = new T.BufferGeometry();
    for (const [k, a] of Object.entries(from.attributes)) g.setAttribute({ skinIndex: 'jointId', skinWeight: 'influence' }[k] || k, a);
    if (small) {
      const all = [];
      lists[outfit].forEach((list, i) => { g.addGroup(all.length, list.length, i); for (const v of list) all.push(v); });
      g.setIndex(all);
    } else { g.setIndex(from.index); for (const p of from.groups) g.addGroup(p.start, p.count, p.materialIndex); }
    if (helms) bareheaded(g);
    return ride(name, g, outfit === 'squire' ? [leather, wool, coat, face] : [equipment, cloth, coat, face]);
  }
  function bareheaded(g) {
    const joint = g.attributes.jointId, from = g.index.array, keep = [], parts = [...g.groups];
    g.clearGroups();
    parts.forEach((p, i) => {
      const start = keep.length;
      for (let k = p.start; k < p.start + p.count; k += 3) if (![0, 1, 2].every(n => joint.getX(from[k + n]) === HEAD)) keep.push(from[k], from[k + 1], from[k + 2]);
      g.addGroup(start, keep.length - start, i);
    });
    g.setIndex(keep);
  }
  function ride(name, g, material) {
    g.boundingSphere = new T.Sphere(new T.Vector3(0, 1.4, 0), REACH);
    const slot = (key, n) => { const a = new T.InstancedBufferAttribute(new Float32Array(limit * n), n).setUsage(T.DynamicDrawUsage); g.setAttribute(key, a); return a; };
    const mesh = new T.InstancedMesh(g, material, limit);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.name = name; mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    root.add(mesh);
    const own = { mesh, k: 0, row: slot('warrior', 1), hue: slot('hue', 4), wear: slot('wear', 3) };
    own.sent = [[mesh.instanceMatrix, 16], [own.row, 1], [own.hue, 4], [own.wear, 3]];
    return own;
  }
  const sets = {
    knight: [batch('Knights’ horses', lance, false), batch('Knights’ horses • small', lance, true)],
    squire: [batch('Squires’ horses', 'squire', false), batch('Squires’ horses • small', 'squire', true)],
  };
  const worn = {};
  for (const h of Object.values(helms || {})) { const m = h.material(texture); worn[h.helm] = [ride('Riders • ' + h.helm, h.geometry, m), ride('Riders • ' + h.helm + ' • small', h.small, m)]; }
  const batches = [...sets.knight, ...sets.squire, ...Object.values(worn).flat()];

  // ---------------------------------------------------------------- pose
  // Keys are a 48th of a second apart, so a straight blend made whole again is as good as a true arc.
  const now = new Float32Array(stride);
  function blend(j, a, ia, b, ib, t) {
    const o = 7 * j, u = 1 - t;
    for (let k = 0; k < 3; k++) now[o + k] = a[ia + k] * u + b[ib + k] * t;
    const s = a[ia + 3] * b[ib + 3] + a[ia + 4] * b[ib + 4] + a[ia + 5] * b[ib + 5] + a[ia + 6] * b[ib + 6] < 0 ? -t : t;
    let len = 0;
    for (let k = 3; k < 7; k++) { const v = a[ia + k] * u + b[ib + k] * s; now[o + k] = v; len += v * v; }
    len = 1 / Math.sqrt(len || 1);
    for (let k = 3; k < 7; k++) now[o + k] *= len;
  }
  const key = new Float32Array(stride);
  function mix(j, clip, phase, w) {
    const exact = phase * clip.last, row = min(clip.last - 1, floor(exact)), u = exact - row, a = row * stride + 7 * j;
    if (w === 1) { blend(j, clip.data, a, clip.data, a + stride, u); return; }
    const o = 7 * j;
    for (let k = 0; k < 7; k++) key[o + k] = now[o + k];
    blend(j, clip.data, a, clip.data, a + stride, u);
    for (let k = 0; k < 7; k++) { const v = now[o + k]; now[o + k] = key[o + k]; key[o + k] = v; }
    blend(j, now, o, key, o, w);
  }
  // Where every joint of the horse in hand stands, twelve numbers each, column by column. Written out in full,
  // since this runs forty-three times for every horse in every frame.
  const world = new Float64Array(12 * count), above = joints.map(j => 12 * j.parent);
  function compose() {
    for (let j = 0, o = 0, w = 0; j < count; j++, o += 7, w += 12) {
      const x = now[o + 3], y = now[o + 4], z = now[o + 5], r = now[o + 6], x2 = x + x, y2 = y + y, z2 = z + z;
      const xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2, rx = r * x2, ry = r * y2, rz = r * z2;
      const a = above[j];
      if (a < 0) {
        world[w] = 1 - yy - zz; world[w + 1] = xy + rz; world[w + 2] = xz - ry; world[w + 3] = xy - rz; world[w + 4] = 1 - xx - zz; world[w + 5] = yz + rx;
        world[w + 6] = xz + ry; world[w + 7] = yz - rx; world[w + 8] = 1 - xx - yy; world[w + 9] = now[o]; world[w + 10] = now[o + 1]; world[w + 11] = now[o + 2];
      } else times(world, w, 3, a, 1 - yy - zz, xy + rz, xz - ry, xy - rz, 1 - xx - zz, yz + rx, xz + ry, yz - rx, 1 - xx - yy, now[o], now[o + 1], now[o + 2]);
    }
  }
  // to = the joint at a, times the twelve numbers. step: 3 to a column, or 4 for the graphics chip.
  function times(to, i, step, a, b0, b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, b11) {
    const c = i + step, d = c + step, e = d + step;
    for (let k = 0; k < 3; k++) {
      const p = world[a + k], q = world[a + 3 + k], r = world[a + 6 + k];
      to[i + k] = p * b0 + q * b1 + r * b2; to[c + k] = p * b3 + q * b4 + r * b5; to[d + k] = p * b6 + q * b7 + r * b8; to[e + k] = p * b9 + q * b10 + r * b11 + world[a + 9 + k];
    }
  }
  now.set(bind); compose();
  const unbind = new Float64Array(12 * count);
  for (let j = 0; j < count; j++) {
    const e = new T.Matrix4(), w = world.subarray(12 * j, 12 * j + 12);
    e.set(w[0], w[3], w[6], w[9], w[1], w[4], w[7], w[10], w[2], w[5], w[8], w[11], 0, 0, 0, 1).invert();
    for (let c = 0; c < 4; c++) for (let k = 0; k < 3; k++) unbind[12 * j + 3 * c + k] = e.elements[4 * c + k];
  }
  function skinned(row) {
    for (let j = 0, u = 0, i = 16 * row * count; j < count; j++, u += 12, i += 16) {
      times(bones, i, 4, u, unbind[u], unbind[u + 1], unbind[u + 2], unbind[u + 3], unbind[u + 4], unbind[u + 5], unbind[u + 6], unbind[u + 7], unbind[u + 8], unbind[u + 9], unbind[u + 10], unbind[u + 11]);
      bones[i + 3] = bones[i + 7] = bones[i + 11] = 0; bones[i + 15] = 1;
    }
  }

  function makeHorse(index) {
    const going = gait.makeHorse(index), c = COATS[index % 6], set = index % 6 === GREY ? 2 : index % 6 === 0 || index % 6 === 3 ? 0 : 1;
    let posed = -1e9, still = false;
    const horse = {
      index, dist: 0, dead: 0, x: 0, z: 0, yaw: 0, size: 1, seen: 1, squire: false, wear: [0, 0, 0], hue: [c.r, c.g, c.b, set],
      // Dress a horse that is being used again: a household's cloth, or a squire's plain gear.
      dress(house, squire) {
        const i = house % 8, w = WOOL[house % 4];
        this.squire = !!squire; this.wear = squire ? [w.r, w.g, w.b] : [.002 + .25 * (i % 4), i < 4 ? .504 : .004, 0];
        still = false; posed = -1e9; going.fresh = true; this.soiled = false; this.hue = [c.r, c.g, c.b, set];
      },
      // Down for good: the coat and the cloth go dull with mud.
      soil() {
        const k = this.squire ? .45 : 1; this.soiled = true;
        this.hue = [c.r * .4, c.g * .36, c.b * .33, set]; this.wear = this.squire ? this.wear.map(v => v * k) : [this.wear[0], this.wear[1], .58];
      },
      place(x, z, yaw, size) { this.x = x; this.z = z; this.yaw = yaw; this.size = size; this.seen = level(x, 0, z, TALL * size, REACH * size, SMALL_HORSE); },
      pose(distance, time, speed, recoil, fall, fight = 0) {
        // Out of sight, or already lying still. A horse that comes back into sight is set down afresh.
        if (this.seen === UNSEEN) going.fresh = true;
        if (this.seen === UNSEEN || (still && fall >= 1) || (this.seen === SMALL && view.now - posed < SMALL_STEP)) return;
        posed = view.now; still = fall >= 1;
        const collapse = unit(fall), b = ease(unit(collapse / .19));
        if (b < 1) gait.pose(now, going, this.x, this.z, this.yaw, this.size, time, speed, recoil, fall > 0, fight);
        if (b > 0) for (let j = 0; j < count; j++) mix(j, death, buckle(collapse), b);
        compose(); skinned(index);
        // Once the horse is down its rider is a man on foot, or lies beside it: the saddle is empty.
        if (collapse > .55) for (let j = RIDER[0]; j <= RIDER[1]; j++) {
          const i = 16 * (index * count + j);
          for (let c = 0; c < 3; c++) for (let k = 0; k < 3; k++) bones[i + 4 * c + k] = world[12 + 3 * c + k] * 1e-4;
          for (let k = 0; k < 3; k++) bones[i + 12 + k] = world[21 + k];
        }
      },
    };
    return horse;
  }
  const m = new T.Matrix4(), up = new T.Vector3(0, 1, 0), s = new T.Vector3(), p = new T.Vector3(), q = new T.Quaternion();
  return {
    root, makeHorse,
    commit(horses) {
      for (const b of batches) b.k = 0;
      let last = -1;
      for (const h of horses) {
        if (h.seen === UNSEEN) continue;
        const small = h.seen === SMALL ? 1 : 0;
        m.compose(p.set(h.x, 0, h.z), q.setFromAxisAngle(up, h.yaw), s.setScalar(h.size));
        for (const set of [sets[h.squire ? 'squire' : 'knight'], worn[h.helm]]) if (set) {
          const b = set[small], k = b.k++;
          m.toArray(b.mesh.instanceMatrix.array, 16 * k);
          b.row.array[k] = h.index; b.hue.array.set(h.hue, 4 * k); b.wear.array.set(h.wear, 3 * k);
        }
        last = max(last, h.index);
      }
      for (const { mesh, k, sent } of batches) {
        mesh.count = k; mesh.visible = k > 0;
        if (k) for (const [a, n] of sent) { a.clearUpdateRanges(); a.addUpdateRange(0, k * n); a.needsUpdate = true; }
      }
      if (last >= 0) send(last + 1);
    },
  };
}
