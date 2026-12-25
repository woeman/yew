// Yew • everything that grows, and the picture sheet that grass, leaves, bark, timber and cloth are cut from.
// One sheet and one material serve all of it, so a whole wood or a whole camp is only a few draws.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';
import { AIR } from './wind.js';

const { sin, cos, abs, max, min, floor, sqrt, PI, hypot } = Math;
const V = (x, y, z) => new T.Vector3(x, y, z);

// ---------------------------------------------------------------- the sheet
const CELL = 256, ACROSS = 8, DOWN = 4;
export const AT = { grass: 0, meadow: 1, weed: 2, flower: 3, leaves: 4, sprays: 5, autumn: 6, twigs: 7, reeds: 8, stubble: 9, fern: 10, ivy: 11, bark: 12, plank: 13, canvas: 14, stripe: 15,
  wattle: 16, thatch: 17, stone: 18, iron: 19, wicker: 20, char: 21, plain: 22, rope: 23, hay: 24, log: 25, corn: 26 };
let sheet = null;
export function plantSheet(rand) {
  if (sheet) return sheet;
  const c = document.createElement('canvas'); c.width = CELL * ACROSS; c.height = CELL * DOWN;
  const x = c.getContext('2d'), r = (a = 0, b = 1) => rand(a, b), grey = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
  const cell = (i, draw) => { x.save(); x.translate(i % ACROSS * CELL, floor(i / ACROSS) * CELL); x.beginPath(); x.rect(1, 1, CELL - 2, CELL - 2); x.clip(); draw(); x.restore(); };
  // Blades grow from the foot of the cell. Grey is taken as light; the ground beneath gives the colour.
  const blade = (px, py, long, lean, wide, v0, v1) => {
    const tx = px + lean * long, ty = py - long * sqrt(max(.1, 1 - lean * lean * .6)), mx = px + lean * long * .28, my = py - long * .55;
    const g = x.createLinearGradient(px, py, tx, ty); g.addColorStop(0, grey(v0)); g.addColorStop(1, grey(v1));
    x.fillStyle = g; x.beginPath(); x.moveTo(px - wide, py); x.quadraticCurveTo(mx - wide * .7, my, tx, ty); x.quadraticCurveTo(mx + wide * .7, my, px + wide, py); x.fill();
  };
  const tuft = (n, lo, hi, spread, wide, base = 60, tip = 235) => { for (let i = 0; i < n; i++) { const u = i / n; blade(128 + r(-spread, spread) * .55, 254, r(lo, hi) * (.7 + .3 * u), r(-.62, .62), r(wide * .6, wide), base * (.7 + .5 * u), tip * (.62 + .4 * u)); } };
  cell(AT.grass, () => tuft(46, 90, 215, 150, 5));
  cell(AT.meadow, () => {
    tuft(26, 70, 150, 130, 4.5);
    for (let i = 0; i < 13; i++) { const px = 128 + r(-60, 60), lean = r(-.4, .4), long = r(170, 236); blade(px, 254, long, lean, 2.2, 90, 215);
      const tx = px + lean * long, ty = 254 - long * sqrt(1 - lean * lean * .6); for (let k = 0; k < 11; k++) { x.fillStyle = grey(r(175, 250)); x.beginPath(); x.ellipse(tx - lean * k * 4.5 + r(-4, 4), ty + k * 4.4, 2.3, 5, lean + r(-.5, .5), 0, 7); x.fill(); } }
  });
  cell(AT.weed, () => { for (let i = 0; i < 17; i++) { const a = -PI / 2 + r(-1.25, 1.25), l = r(80, 190), px = 128 + r(-22, 22); x.save(); x.translate(px, 250); x.rotate(a); const v = r(100, 215); x.fillStyle = grey(v); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * .5, -r(14, 30), l, 0); x.quadraticCurveTo(l * .5, r(14, 30), 0, 0); x.fill(); x.strokeStyle = grey(v * 1.2); x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * .9, 0); x.stroke(); x.restore(); } });
  cell(AT.flower, () => {
    tuft(20, 50, 130, 120, 4);
    const hue = ['#e9c33a', '#f0d358', '#d9dcc8', '#c9a4d8', '#e9c33a'];
    for (let i = 0; i < 15; i++) { const px = 128 + r(-66, 66), lean = r(-.45, .45), long = r(110, 228), tx = px + lean * long, ty = 254 - long * sqrt(1 - lean * lean * .6); blade(px, 254, long, lean, 1.8, 80, 170);
      const h = hue[floor(r(0, 5))]; for (let k = 0; k < 7; k++) { x.fillStyle = h; x.beginPath(); x.arc(tx + r(-9, 9), ty + r(-5, 8), r(3, 5.5), 0, 7); x.fill(); } }
  });
  const leaf = (px, py, a, l, w, v, tone) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = tone ? tone(v) : grey(v); x.beginPath(); x.moveTo(-l * .5, 0); x.quadraticCurveTo(0, -w, l * .5, 0); x.quadraticCurveTo(0, w, -l * .5, 0); x.fill(); x.fillStyle = 'rgba(255,255,255,.13)'; x.beginPath(); x.moveTo(-l * .5, 0); x.quadraticCurveTo(0, -w, l * .5, 0); x.fill(); x.restore(); };
  // A mass of leaves seen from outside: dark within, bright at the front.
  const mass = (n, size, reach, tone) => { for (let i = 0; i < n; i++) { const u = i / n, a = r(0, 2 * PI), d = sqrt(r()) * reach * (1 + .18 * sin(a * 5 + 1) + .12 * sin(a * 9)); leaf(128 + cos(a) * d, 128 + sin(a) * d, r(0, 7), size * r(.7, 1.3), size * r(.26, .42), (46 + 190 * u) * r(.8, 1.08), tone); } };
  const boughs = (n, dark = 60) => { x.strokeStyle = `rgb(${dark},${dark * .82 | 0},${dark * .66 | 0})`; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI + r(-.3, .3); let px = 128, py = 128, t = a; x.lineWidth = 5; for (let k = 0; k < 5; k++) { const q = t + r(-.5, .5), l = r(17, 27); x.beginPath(); x.moveTo(px, py); px += cos(q) * l; py += sin(q) * l; x.lineTo(px, py); x.stroke(); x.lineWidth *= .68; const s = q + (k % 2 ? .8 : -.8); x.beginPath(); x.moveTo(px, py); x.lineTo(px + cos(s) * l, py + sin(s) * l); x.stroke(); } } };
  const fresh = v => { const k = r(.78, 1.12); return `rgb(${v * k | 0},${min(255, v * r(.94, 1.06)) | 0},${v * r(.4, .72) | 0})`; };
  cell(AT.leaves, () => { boughs(5, 50); mass(980, 17, 113, fresh); });
  cell(AT.sprays, () => { boughs(7, 56); mass(620, 17, 115, fresh); });
  const gold = v => { const k = r(.75, 1.15); return `rgb(${min(255, v * 1.14 * k) | 0},${min(255, v * r(.78, 1.05)) | 0},${v * r(.45, .8) | 0})`; };
  cell(AT.autumn, () => { boughs(8, 62); mass(360, 22, 114, gold); });
  cell(AT.twigs, () => { boughs(10, 74); boughs(6, 90); mass(60, 20, 112, gold); });
  cell(AT.reeds, () => { for (let i = 0; i < 30; i++) blade(128 + r(-92, 92), 254, r(150, 246), r(-.2, .2), r(2.4, 4.6), 70, r(170, 240)); for (let i = 0; i < 8; i++) { const px = 40 + i * 25 + r(-8, 8), h = r(180, 236); x.fillStyle = '#7a5a36'; x.fillRect(px - 1.4, 254 - h, 2.8, h); x.beginPath(); x.ellipse(px, 254 - h, 5, 17, r(-.1, .1), 0, 7); x.fillStyle = '#6b472a'; x.fill(); } });
  cell(AT.stubble, () => { for (let i = 0; i < 70; i++) { const px = r(8, 248), h = r(60, 130); x.strokeStyle = grey(r(120, 250)); x.lineWidth = r(3, 5); x.beginPath(); x.moveTo(px, 254); x.lineTo(px + r(-14, 14), 254 - h); x.stroke(); } });
  // Ripe wheat, heavy in the ear.
  cell(AT.corn, () => { for (let i = 0; i < 74; i++) { const px = r(4, 252), h = r(165, 232), lean = r(-.10, .16), v = r(.62, 1.1), tx = px + lean * h, ty = 254 - h; x.strokeStyle = `rgb(${190 * v | 0},${146 * v | 0},${70 * v | 0})`; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, 254); x.quadraticCurveTo(px, 254 - h * .6, tx, ty); x.stroke();
    x.fillStyle = `rgb(${min(255, 236 * v) | 0},${188 * v | 0},${92 * v | 0})`; for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { x.beginPath(); x.ellipse(tx + s * 2.6 + lean * k * -5, ty + k * 5.6, 2.5, 5, s * .45, 0, 7); x.fill(); } } });
  cell(AT.fern, () => { for (let i = 0; i < 11; i++) { const a = -PI / 2 + r(-1.1, 1.1), l = r(120, 225); for (let k = 0; k < 17; k++) { const u = k / 17, px = 128 + cos(a) * l * u, py = 252 + sin(a) * l * u + u * u * 34; for (const s of [-1, 1]) leaf(px + cos(a + s * 1.2) * 14 * (1 - u), py + sin(a + s * 1.2) * 14 * (1 - u), a + s * 1.2, 36 * (1.1 - u), 6, r(100, 220), gold); } } });
  cell(AT.ivy, () => mass(420, 21, 124));
  // ---- solid stuffs: bark, timber, cloth, wicker, thatch, stone
  const fill = col => { x.fillStyle = col; x.fillRect(0, 0, CELL, CELL); };
  const streaks = (n, lo, hi, w, a, down = true) => { for (let i = 0; i < n; i++) { x.fillStyle = grey(r(lo, hi), a); const l = r(20, 130); if (down) x.fillRect(r(0, CELL), r(-40, CELL), r(1, w), l); else x.fillRect(r(-40, CELL), r(0, CELL), l, r(1, w)); } };
  cell(AT.bark, () => { fill('#8d857a'); streaks(300, 30, 110, 5, .5); streaks(160, 170, 235, 3, .4); });
  cell(AT.plank, () => { fill('#b3a592'); streaks(260, 70, 160, 2.4, .35); streaks(90, 200, 245, 2, .3); for (let i = 0; i < 5; i++) { x.fillStyle = 'rgba(25,18,14,.85)'; x.fillRect(i * 51.2, 0, 3.4, CELL); x.fillStyle = 'rgba(40,30,24,.8)'; for (const y of [14, 240]) x.fillRect(i * 51.2 + 24, y, 4, 4); } });
  const cloth = () => { for (let i = 0; i < 26; i++) { const px = r(0, CELL), g = x.createLinearGradient(px, 0, px + r(10, 34), 0); g.addColorStop(0, 'rgba(60,45,35,0)'); g.addColorStop(.5, `rgba(60,45,35,${r(.05, .2)})`); g.addColorStop(1, 'rgba(60,45,35,0)'); x.fillStyle = g; x.fillRect(px, 0, 36, CELL); }
    const g = x.createLinearGradient(0, 0, 0, CELL); g.addColorStop(0, 'rgba(255,255,255,.12)'); g.addColorStop(.7, 'rgba(90,70,50,0)'); g.addColorStop(1, 'rgba(80,62,40,.5)'); x.fillStyle = g; x.fillRect(0, 0, CELL, CELL); x.strokeStyle = 'rgba(80,66,50,.5)'; x.lineWidth = 1.6; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, CELL); x.stroke(); } };
  cell(AT.canvas, () => { fill('#ddd0b4'); cloth(); });
  cell(AT.stripe, () => { fill('#e6dabf'); x.fillStyle = '#a2322a'; for (let i = 0; i < 4; i++) x.fillRect(i * 64, 0, 32, CELL); cloth(); });
  cell(AT.wattle, () => { fill('#2e241b'); for (let j = 0; j < 22; j++) for (let i = 0; i < 9; i++) { const v = r(110, 205), up = (i + j) % 2; x.fillStyle = `rgb(${v},${v * .84 | 0},${v * .62 | 0})`; x.beginPath(); x.ellipse(i * 32, j * 12 + 6 + (up ? -1 : 1), 19, 5.4, r(-.04, .04), 0, 7); x.fill(); } for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(74,56,40,.9)'; for (let j = 0; j < 22; j++) if ((i + j) % 2) x.fillRect(i * 32 - 4, j * 12, 8, 12); } });
  cell(AT.wicker, () => { fill('#33271c'); for (let j = 0; j < 26; j++) for (let i = 0; i < 17; i++) { const v = r(115, 205) * ((i + j) % 2 ? 1 : .72); x.fillStyle = `rgb(${v},${v * .82 | 0},${v * .58 | 0})`; x.beginPath(); x.ellipse(i * 16, j * 10 + 5, 10, 4.6, 0, 0, 7); x.fill(); } });
  cell(AT.thatch, () => { fill('#8d7a58'); for (let i = 0; i < 1300; i++) { const v = r(90, 215); x.fillStyle = `rgba(${v | 0},${v * .86 | 0},${v * .6 | 0},.8)`; x.fillRect(r(0, CELL), r(-20, CELL), r(1, 2.6), r(14, 44)); } });
  cell(AT.hay, () => { fill('#a08650'); for (let i = 0; i < 1500; i++) { const v = r(110, 240); x.strokeStyle = `rgba(${v | 0},${v * .84 | 0},${v * .5 | 0},.75)`; x.lineWidth = 1.5; const px = r(0, CELL), py = r(0, CELL), a = r(-.5, .5), l = r(12, 40); x.beginPath(); x.moveTo(px, py); x.lineTo(px + cos(a) * l, py + sin(a) * l + 6); x.stroke(); } });
  cell(AT.stone, () => { fill('#5c564e'); for (let j = 0; j < 9; j++) for (let i = -1; i < 8; i++) { const v = r(130, 205); x.fillStyle = `rgb(${v | 0},${v * .97 | 0},${v * .9 | 0})`; x.beginPath(); x.roundRect(i * 38 + (j % 2) * 19 + r(0, 4), j * 28.4 + 2, r(30, 35), r(22, 25), 5); x.fill(); } streaks(110, 40, 90, 3, .2); });
  cell(AT.iron, () => { fill('#8f8d92'); streaks(180, 40, 120, 4, .3); streaks(60, 190, 240, 2, .4, false); });
  cell(AT.char, () => { fill('#231f1e'); streaks(200, 4, 26, 6, .7); streaks(110, 90, 160, 2, .4); streaks(90, 100, 150, 2, .35, false); });
  cell(AT.plain, () => { fill('#ffffff'); });
  cell(AT.rope, () => { fill('#a8946c'); for (let i = -9; i < 34; i++) { x.strokeStyle = 'rgba(50,38,24,.7)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, i * 10); x.lineTo(CELL, i * 10 + 80); x.stroke(); } });
  cell(AT.log, () => { fill('#c0a47c'); for (let i = 9; i > 0; i--) { x.strokeStyle = `rgba(90,62,38,${.25 + .05 * i})`; x.lineWidth = 4; x.beginPath(); x.arc(128, 128, i * 14, 0, 7); x.stroke(); } });
  const t = new T.CanvasTexture(c);
  // Colour is stored already multiplied by cover, and divided out again in the shader, so no dark rim shows at the edges of leaves.
  t.premultiplyAlpha = true; t.colorSpace = T.NoColorSpace; t.anisotropy = 4; t.flipY = false;
  return sheet = t;
}
const cellUv = (i, u, v) => { const e = .012; return [(i % ACROSS + e + u * (1 - 2 * e)) / ACROSS, (floor(i / ACROSS) + e + v * (1 - 2 * e)) / DOWN]; };

// ---------------------------------------------------------------- one mesh of many small pieces
// v runs down the picture. sway: how far the wind moves it. dye: 1 takes the colour of each tree or tent, 0 keeps its own.
export class Kit {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.s = []; this.i = []; }
  get count() { return this.p.length / 3; }
  vert(p, n, cell, u, v, c = 1, sway = 0, dye = 0) {
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(...cellUv(cell, u, v)); this.s.push(sway, dye);
    if (c.isColor) this.c.push(c.r, c.g, c.b); else this.c.push(c, c, c);
  }
  tri() { const k = this.count - 3; this.i.push(k, k + 1, k + 2); }
  // Four corners in order round the edge. heart: a point within the solid this belongs to, so its light side faces out.
  face(a, b, c, d, cell, tint = 1, o = {}) {
    const n = o.n || b.clone().sub(a).cross((d.equals(c) ? c : d).clone().sub(a)).normalize(), k = this.count, [t0, t1] = Array.isArray(tint) ? tint : [tint, tint], { u0 = 0, u1 = 1, v0 = 0, v1 = 1, sway = 0, dye = 0 } = o;
    if (o.heart && n.dot(a.clone().sub(o.heart)) < 0) n.negate();
    this.vert(a, n, cell, u0, v1, t0, sway, dye); this.vert(b, n, cell, u1, v1, t0, sway, dye); this.vert(c, n, cell, u1, v0, t1, sway, dye); this.vert(d, n, cell, u0, v0, t1, sway, dye);
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // A box on its base, turned by yaw. tint may be [foot, head].
  box(x, y, z, w, h, d, cell, tint = 1, yaw = 0, o = {}) {
    const c = cos(yaw), s = sin(yaw), P = (a, b, e) => V(x + a * w / 2 * c + e * d / 2 * s, y + b * h, z - a * w / 2 * s + e * d / 2 * c), top = Array.isArray(tint) ? tint[1] : tint;
    this.face(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), cell, tint, o); this.face(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), cell, tint, o);
    this.face(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), cell, tint, o); this.face(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), cell, tint, o);
    this.face(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), cell, top, o);
  }
  // A tapering round pole from a to b.
  rod(a, b, r0, r1, cell, tint = 1, sides = 5, o = {}) {
    const d = b.clone().sub(a).normalize(), u = d.clone().cross(abs(d.z) > .84 ? V(1, 0, 0) : V(0, 0, 1)).normalize(), v = d.clone().cross(u), k = this.count, [t0, t1] = Array.isArray(tint) ? tint : [tint, tint];
    for (let i = 0; i <= sides; i++) {
      const t = i * 2 * PI / sides, n = u.clone().multiplyScalar(cos(t)).addScaledVector(v, sin(t));
      this.vert(a.clone().addScaledVector(n, r0), n, cell, i / sides, 1, t0, o.sway0 || 0, o.dye || 0); this.vert(b.clone().addScaledVector(n, r1), n, cell, i / sides, 0, t1, o.sway || 0, o.dye || 0);
      if (i < sides) { const j = k + 2 * i; this.i.push(j, j + 2, j + 3, j, j + 3, j + 1); }
    }
    if (o.cap !== undefined) { const j = this.count; for (let i = 0; i < sides; i++) { const t = i * 2 * PI / sides; this.vert(b.clone().addScaledVector(u, cos(t) * r1).addScaledVector(v, sin(t) * r1), d, o.cap, .5 + .45 * cos(t), .5 + .45 * sin(t), t1, 0, o.dye || 0); } for (let i = 1; i < sides - 1; i++) this.i.push(j, j + i, j + i + 1); }
  }
  geometry() {
    const g = new T.BufferGeometry(), a = (n, v, k) => g.setAttribute(n, new T.Float32BufferAttribute(v, k));
    a('position', this.p, 3); a('normal', this.n, 3); a('uv', this.u, 2); a('color', this.c, 3); a('sway', this.s, 2); g.setIndex(this.i); return g;
  }
  draw(scene, name, mat) { const m = new T.Mesh(this.geometry(), mat); m.name = name; m.userData.casts = mat.map; scene.add(m); return m; }
}

// ---------------------------------------------------------------- the material all of it shares
export function kitMaterial(map, clock, air) {
  const m = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: .42 });
  m.alphaToCoverage = true;
  m.onBeforeCompile = s => {
    s.uniforms.wind = clock; Object.assign(s.uniforms, air);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 sway; uniform float wind; varying float dyed;' + AIR)
      .replace('#include <color_vertex>', 'vColor=color;\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz*=mix(vec3(1.),instanceColor.xyz,sway.y);\n#endif\ndyed=sway.y;')
      .replace('#include <fog_vertex>', '#ifdef USE_FOG\nvFogDepth=length(mvPosition.xyz);\n#endif')      // the same haze as the land they stand on
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        { vec3 root=vec3(modelMatrix[3]);
        #ifdef USE_INSTANCING
        root=vec3(instanceMatrix[3]);
        #endif
        float blow=gustAt(root.xz), gust=.5+1.5*blow+sin(wind*1.1+root.x*.4+root.z*.3)*.45+(.35+.9*blow)*sin(wind*4.3+root.x*1.7+position.y*1.9+position.x*2.3+position.z)*.5;
        transformed.xz+=sway.x*gust*vec2(.92,.39); vColor.xyz*=.62+.38*cloudAt(root.xz+position.xz*step(abs(root.x)+abs(root.z),.01)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float dyed;')
      .replace('#include <map_fragment>', 'vec4 cut=texture2D(map,vMapUv); cut.rgb/=max(cut.a,.03); diffuseColor.rgb*=pow(cut.rgb,vec3(2.2)); diffuseColor.a=clamp(cut.a*1.25,0.,1.); if(dyed>.5) diffuseColor.a*=smoothstep(10.,32.,length(vViewPosition));')
      .replace('#include <alphatest_fragment>', '#include <alphatest_fragment>\nif(length(vViewPosition)>110.){ if(diffuseColor.a<.5) discard; diffuseColor.a=1.; }')      // far off, half-covered pixels show as dark specks
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb=mix(gl_FragColor.rgb,pow(fogColor,vec3(2.2)),min(.86,smoothstep(fogNear,fogFar,vFogDepth)));\n#endif')      // haze never quite closes over them
      // The last line thins out leaves close to the eye, so a tree never hides the fight behind it.
      // Leaves and cloth are lit by the way the whole tree or tent faces, not by which side of the picture is seen.
      .replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;');
  };
  m.customProgramCacheKey = () => 'yew-kit';
  return m;
}

// ---------------------------------------------------------------- trees
// A trunk, boughs, and masses of leaf cut from the sheet, lit as if each crown were one round body.
function tree(r, { h = 10, crown = .62, wide = .3, blobs = 6, cards = 14, size = .25, cell = AT.leaves, low = false, lean = .04, thick = .032 }) {
  const k = new Kit(), top = V(r(-lean, lean) * h, h * .74, r(-lean, lean) * h), fork = top.clone().multiplyScalar(.45), bark = [new T.Color(.15, .115, .085), new T.Color(.25, .20, .15)], branch = new T.Color(.22, .175, .13);
  k.rod(V(0, -.8, 0), fork, thick * h, thick * .72 * h, AT.bark, bark, low ? 4 : 6); k.rod(fork, top, thick * .7 * h, thick * .3 * h, AT.bark, branch, low ? 3 : 5, { sway: .05 });
  const heart = V(top.x * .8, h * (1 - crown * .52), top.z * .8);
  for (let i = 0; i < blobs; i++) {
    const a = i / blobs * 2 * PI + r(-.5, .5), up = i === 0 ? .9 : r(1 - crown * .86, .86), out = i === 0 ? .02 : wide * r(.45, .8) * (up > .7 ? .7 : 1), at = V(cos(a) * out * h + top.x * up, up * h, sin(a) * out * h + top.z * up), rad = h * wide * r(.42, .6);
    if (!low) k.rod(fork.clone().lerp(top, r(0, .5)), at, thick * .34 * h, thick * .1 * h, AT.bark, branch, 3, { sway: .06 });
    for (let j = 0; j < cards; j++) {
      // Spread evenly over the ball, thinner beneath.
      const v = 1 - 1.62 * (j + .5) / cards, s = sqrt(max(0, 1 - v * v)), t = j * 2.4 + i * 1.3, dir = V(cos(t) * s, v, sin(t) * s), c = at.clone().addScaledVector(dir, rad * .74);
      const n = c.clone().sub(heart).normalize().add(V(0, .35, 0)).normalize(), z = dir.clone().add(V(r(-.5, .5), r(-.1, .6), r(-.5, .5))).normalize(), spin = r(0, 7), e = h * size * r(.75, 1.2);
      const ux = z.clone().cross(abs(z.y) > .9 ? V(1, 0, 0) : V(0, 1, 0)).normalize(), uy = z.clone().cross(ux), p = ux.clone().multiplyScalar(cos(spin)).addScaledVector(uy, sin(spin)).multiplyScalar(e / 1.5), q = ux.clone().multiplyScalar(-sin(spin)).addScaledVector(uy, cos(spin)).multiplyScalar(e / 1.5);
      const deep = min(1, hypot(c.x - heart.x, (c.y - heart.y) * .9, c.z - heart.z) / (h * wide)), shade = (.52 + .52 * deep) * (.66 + .42 * (c.y / h - (1 - crown)) / crown) * r(.88, 1.12);
      k.face(c.clone().sub(p).sub(q), c.clone().add(p).sub(q), c.clone().add(p).add(q), c.clone().sub(p).add(q), cell, shade, { n, sway: .05 + .16 * c.y / h, dye: 1 });
    }
  }
  return k.geometry();
}
function shrub(r, cell) {
  const k = new Kit();
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, d = i ? r(.15, .75) : 0, c = V(cos(a) * d, r(.35, .95) * (1 - d * .35), sin(a) * d), e = r(.55, .85), t = r(0, 3), n = V(c.x, .8, c.z).normalize();
    const p = V(cos(t), r(-.3, .3), sin(t)).multiplyScalar(e), q = V(-sin(t) * .35, 1, cos(t) * .35).multiplyScalar(e * .9);
    k.face(c.clone().sub(p).sub(q), c.clone().add(p).sub(q), c.clone().add(p).add(q), c.clone().sub(p).add(q), cell, (.6 + .55 * c.y) * r(.85, 1.1), { n, sway: .05, dye: 1 });
  }
  return k.geometry();
}

// season: 'summer', 'september', 'october' or 'late'. at: a list of { x, y, z, h, kind, tint }.
const LEAF = {
  summer: { cells: [AT.leaves, AT.leaves, AT.sprays], tones: [[.115, .175, .045], [.155, .20, .055], [.085, .145, .045], [.20, .22, .07]] },
  september: { cells: [AT.leaves, AT.sprays, AT.leaves], tones: [[.15, .185, .05], [.20, .205, .055], [.12, .16, .05], [.27, .23, .06]] },
  october: { cells: [AT.autumn, AT.leaves, AT.autumn], tones: [[.34, .22, .06], [.42, .25, .06], [.22, .21, .06], [.40, .17, .05], [.27, .24, .08]] },
  late: { cells: [AT.autumn, AT.twigs, AT.autumn], tones: [[.38, .20, .075], [.30, .165, .07], [.44, .26, .08], [.24, .15, .08], [.33, .24, .10]] },
};
export function makeTrees(scene, mat, r, season, at) {
  if (!at.length) return;
  const { cells, tones } = LEAF[season], late = season === 'late', near = late ? { cards: 9, size: .25 } : {};
  const make = {
    oak: tree(r, { h: 10, crown: .72, wide: .36, blobs: 7, cell: cells[0], thick: .042, ...near }),
    elm: tree(r, { h: 10, crown: .74, wide: .25, blobs: 7, cell: cells[1], ...near }),
    ash: tree(r, { h: 10, crown: .62, wide: .29, blobs: 6, cell: cells[2], ...near }),
    bare: tree(r, { h: 10, crown: .7, wide: .28, blobs: 7, cards: 6, size: .29, cell: AT.twigs }),
    far: tree(r, { h: 10, crown: .76, wide: .31, blobs: 4, cards: 7, size: .32, cell: cells[0], low: true }),
    shrub: shrub(r, late ? AT.autumn : cells[0]),
  };
  const m = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0), c = new T.Color(), groups = new Map();
  for (const t of at) { const key = t.kind + (t.kind === 'far' ? '' : t.x < 0 ? '-' : '+'); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(t); }
  for (const [key, list] of groups) {
    const mesh = new T.InstancedMesh(make[key.replace(/[+-]$/, '')], mat, list.length), unit = key.startsWith('shrub') ? 1 : 10;
    list.forEach((t, i) => {
      const s = t.h / unit; mesh.setMatrixAt(i, m.compose(V(t.x, t.y, t.z), q.setFromAxisAngle(up, r(0, 6.3)), V(s * r(.88, 1.14), s, s * r(.88, 1.14))));
      const k = r(.8, 1.18) * .9; mesh.setColorAt(i, c.setRGB(...tones[floor(r(0, tones.length))].map(v => v * k)));
    });
    mesh.name = 'Trees • ' + key; mesh.userData.casts = mat.map; mesh.computeBoundingSphere(); scene.add(mesh);
  }
}

// ---------------------------------------------------------------- grass
// Tufts stand where the painted ground has grass, take their colour from it, and lie down where it has been churned.
const TUFTS = { grass: [.42, .8], meadow: [.6, 1.05], weed: [.35, .6], flower: [.5, .85], stubble: [.22, .34], reeds: [1.5, 2.6], fern: [.6, 1], corn: [1.15, 1.45] };
export function makeGrass(scene, ground, map, r, list) {
  const size = 46, chunks = new Map();
  for (const t of list) { const wide = t.kind === 'corn' ? 2 * size : size, k = (t.kind === 'corn' ? 'corn' : '') + floor(t.x / wide) + ',' + floor(t.z / wide); if (!chunks.has(k)) chunks.set(k, []); chunks.get(k).push(t); }
  const shape = new T.InstancedBufferGeometry(), p = [], uv = [], ix = [];
  for (let k = 0; k < 2; k++) { const c = cos(k * 1.6 + .3), s = sin(k * 1.6 + .3), j = k * 4; for (const [u, v] of [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]]) { p.push(u * c, v, u * s); uv.push(u + .5, 1 - v); } ix.push(j, j + 1, j + 2, j, j + 2, j + 3); }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { ...ground.uniforms, map: { value: map } },
    vertexShader: `
      attribute vec4 place; attribute vec3 cut; varying vec2 vUv; varying vec3 tone,lit; varying float high,far;
      uniform sampler2D paintA,paintB,churn; uniform vec4 area,grid; uniform vec3 key,shade,sun; uniform float t,day;${bend()}${AIR}
      void main(){
        vec2 uv0=(place.xz-area.xy)/area.zw; vec4 A=texture2D(paintA,uv0); float dark=texture2D(paintB,uv0).b;
        float wet=texture2D(churn,(place.xz-grid.xy)/grid.zw).r;
        float grows=smoothstep(cut.z-.12,cut.z+.12,A.a)*(1.-.8*smoothstep(.5,.9,wet));
        float yaw=cut.x*17., c=cos(yaw), s=sin(yaw); vec3 q=vec3(position.x*c-position.z*s,position.y,position.x*s+position.z*c);
        // From high up one picture turned to the eye does for the pair that cross.
        if(cameraPosition.y>26.){ float a=(cut.x-.5)*1.1; vec2 R=normalize(vec2(viewMatrix[0][0],viewMatrix[2][0])); R=mat2(cos(a),sin(a),-sin(a),cos(a))*R; q.xz=R*(uv.x-.5); if(gl_VertexID>3) q=vec3(0.); }
        q*=place.w*vec3(1.25,1.,1.25)*step(.12,grows)*(.45+.55*grows);
        float blow=gustAt(place.xz), gust=.35+2.3*blow+sin(t*3.7+place.x*1.3+place.z*.9+cut.x*6.)*(.3+.5*blow); vec2 lean=vec2(.92,.39)*min(.62,.17*gust)*position.y*position.y*place.w; q.xz+=lean; q.y-=dot(lean,lean)*.5/max(.3,place.w);
        vec3 w=vec3(place.x,place.y+ridge(place.z)-.03,place.z)+q;
        float cell=floor(cut.y+.5); vUv=(vec2(mod(cell,8.),floor(cell/8.))+.012+uv*.976)/vec2(8.,4.);
        tone=A.rgb*A.rgb; high=position.y; lit=shade*(1.-.22*dark)+(.52+.34*blow*position.y)*key*(1.-.86*dark)*cloudAt(place.xz);
        far=distance(cameraPosition,w); gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
        lit*=(1.+.30*smoothstep(10.,50.,cameraPosition.y))*mix(vec3(.2,.27,.44),vec3(1.),day);
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 tone,lit; varying float high,far; uniform sampler2D map; uniform vec3 fogTint; uniform float fogNear,fogFar;
      void main(){ vec4 c=texture2D(map,vUv); c.rgb/=max(c.a,.03); float a=clamp(c.a*1.3,0.,1.); a=smoothstep(.4,.4+max(fwidth(a),.02),a); if(a<.02) discard;
        float bright=max(c.r,max(c.g,c.b)), hue=smoothstep(.12,.34,bright-min(c.r,min(c.g,c.b)));
        vec3 own=mix(tone*(.42+1.5*bright*bright)*mix(vec3(.86,.95,.95),vec3(1.30,1.20,.96),high)*(.72+.75*high),c.rgb*c.rgb*(.30+.34*high),hue);
        gl_FragColor=vec4(mix(own*lit,fogTint,smoothstep(fogNear,fogFar,far)),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  mat.alphaToCoverage = true;
  const meshes = [];
  for (const [key, tufts] of chunks) {
    const corn = key.startsWith('corn'); if (corn) for (let i = tufts.length - 1; i > 0; i--) { const j = floor(r(0, i + 1)); [tufts[i], tufts[j]] = [tufts[j], tufts[i]]; }
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', shape.attributes.position || new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const a = [], c = [], mid = V(0, 0, 0);
    for (const t of tufts) { const [lo, hi] = TUFTS[t.kind]; a.push(t.x, t.y, t.z, r(lo, hi) * (t.s || 1)); c.push(r(), AT[t.kind], t.need ?? .42); mid.add(t); }
    g.setAttribute('place', new T.InstancedBufferAttribute(new Float32Array(a), 4)); g.setAttribute('cut', new T.InstancedBufferAttribute(new Float32Array(c), 3));
    mid.multiplyScalar(1 / tufts.length); g.boundingSphere = new T.Sphere(mid, size * (corn ? 1.5 : .78) + 14); g.instanceCount = tufts.length;
    const m = new T.Mesh(g, mat); m.name = 'Grass'; m.userData = { mid, all: tufts.length, corn }; scene.add(m); meshes.push(m);
  }
  const eye = new T.Vector3();
  // Far off, fewer tufts do. They are in no order, so any part of a chunk is spread over the whole of it.
  return function thin(camera) {
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const m of meshes) { const d = eye.distanceTo(m.userData.mid); m.geometry.instanceCount = floor(m.userData.all * (m.userData.corn ? d < 100 ? 1 : d < 190 ? .72 : .4 : d < 60 ? 1 : d < 110 ? .5 : d < 190 ? .24 : .12)); }
  };
}
