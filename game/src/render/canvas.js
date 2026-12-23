// 2D canvas renderer. Reads the game object, never changes it.
// Top-down field with painted art underneath and upright sprites (cut from the ChatGPT unit sheets)
// standing on it, sorted by depth. A 3D renderer using the GLB models could replace this file.
import { tileDef, idx } from '../engine/map.js';
import { structRange } from '../engine/game.js';
import { buildTerrain, drawWallTop, loadTerrain } from './terrain.js';
import { Atmosphere } from './atmosphere.js';
import { drawVolley, impact, drawEffects } from './volley.js';
import { battlefield16 } from './relief/web.js';
import { plan16, chase16 } from './relief/scene.js';
import { marks16 } from './relief/overlay.js';

const SPRITES = ['archer-back', 'archer-front', 'billman-back', 'billman-front', 'knight-foot-front', 'knight-foot-back',
  'knight-mounted-front', 'knight-mounted-side', 'banner', 'stake-planted', 'stake'];

export async function loadAssets(base = '') {
  const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = base + src; });
  const A = { sprites: {}, art: {}, tinted: new Map() };
  await Promise.all([
    loadTerrain(A, load),
    (async () => { A.orders = await load('assets/art/orders.webp'); })(),
    ...SPRITES.map(async (n) => { A.sprites[n] = await load(`assets/sprites/${n}.png`); }),
    (async () => { A.art.ground = await load('assets/art/ground-tile.jpg'); })(),
  ]);
  if (A.orders) {
    // Cut out the cart and crown from the same miniature paintings that the
    // order rack uses. Paths use 192 units per square in the 4x4 atlas.
    const cut = (col, row, outline) => {
      const size = A.orders.width / 4, ctx = document.createElement('canvas').getContext('2d');
      ctx.canvas.width = ctx.canvas.height = 192;
      ctx.clip(new Path2D(outline));
      ctx.drawImage(A.orders, col * size, row * size, size, size, 0, 0, 192, 192);
      return ctx.canvas;
    };
    A.cart = cut(0, 2, 'M1 148L9 145Q4 111 19 97L14 64L52 54L64 24L91 27L99 11L136 17L147 13L182 22L159 55L182 51L177 85Q199 118 171 170Q128 211 105 150L77 151L51 173L28 157L1 169Z');
    A.crown = cut(3, 3, 'M5 98L19 105L25 46L52 79L60 57L58 38L69 28L83 63L95 62L98 28L113 11L140 33L135 66L154 58L158 18L170 21L183 102Q206 143 55 167L23 157Z');
  }
  return A;
}

export async function loadArt(A, path) {
  if (A.art[path] !== undefined) return A.art[path];
  A.art[path] = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = path; });
  return A.art[path];
}

// A small, cached highlight pass keeps weapon silhouettes distinct on dark
// ploughland. Dyes affect clothing, without flattening the painted armour.
function figure(A, name, tint) {
  const key = name + (tint || '');
  if (A.tinted.has(key)) return A.tinted.get(key);
  const src = A.sprites[name]; if (!src) return null;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d');
  x.filter = 'brightness(1.29) contrast(1.18) saturate(1.25)';
  x.drawImage(src, 0, 0); x.filter = 'none';
  if (!tint && (name === 'billman-back' || name === 'archer-back')) {
    // A small sewn cross in the middle of the padded jack.
    x.fillStyle = '#ecd9a2c9'; x.fillRect(17, 27, 13, 17);
    x.fillStyle = '#9a2418'; x.fillRect(22, 27, 3, 17); x.fillRect(17, 33, 13, 3);
  }
  if (tint) {
    x.globalCompositeOperation = 'source-atop';
    x.globalAlpha = .43; x.fillStyle = tint;
    x.fillRect(0, c.height * .21, c.width, c.height * .44);
  }
  A.tinted.set(key, c);
  return c;
}

export class Renderer {
  constructor(canvas, assets) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.A = assets;
    this.pad = { top: 56, bottom: 96, side: 0 };
    this.terrain = null; this.terrainKey = ''; this.decalC = null; this.decalN = 0; this.decalRef = null;
    this.ui = { select: null, placing: null, aim: false, ghost: null, ping: null, heroSel: false };
    this.atmosphere = new Atmosphere();
    this.time = 0;
    this.cam = null; // { x, y, s } current camera, eased toward this.camGoal
    this.relief = null; this.use3D = false; this.k = 1; this.sy = 0; this.track = {};
  }

  async initRelief(enabled) {
    try {
      this.relief = await battlefield16();
      this.use3D = !!enabled;
    } catch (e) {
      this.relief = null; this.use3D = false;
      console.warn('Using painted field', e);
    }
  }

  chase(g, pan) { return chase16(g, this.ui.select, pan, this.track); }

  field16(g, dt) {
    if (!this.use3D || !this.relief) return false;
    const c = this.ctx;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    try {
      if (!this.atmosphere.motion.matches && !g.paused) this.atmosphere.time += dt;
      this.relief.paint(this, g, dt);
      marks16(c, g, this, this.ui, this.time);
      return true;
    } catch (e) {
      console.warn('Returning to painted field', e);
      this.use3D = false; this.relief = null; this.cam = null; this.k = 1; this.sy = 0;
      this.onFallback?.(); this.fit(g); return false;
    }
  }

  resize(g) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = this.c.clientWidth, h = this.c.clientHeight;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.dpr = dpr; this.w = w; this.h = h;
    if (g) this.fit(g);
  }

  fit(g) {
    if (this.use3D) {
      this.setCamera(g, this.camGoal || { fit: true }, 0, !this.cam);
      return;
    }
    this.sy = 0; this.k = 1;
    const availW = Math.max(1, this.w - this.pad.side * 2), availH = Math.max(1, this.h - this.pad.top - this.pad.bottom);
    this.s = Math.min(availW / g.W, availH / g.H);
    this.ox = (this.w - g.W * this.s) / 2;
    this.oy = this.pad.top + (availH - g.H * this.s) / 2;
    this.fitS = this.s;
    if (this.cam && this.camGoal?.fit) this.cam = { x: g.W / 2, y: g.H / 2, s: this.s };
  }

  // Camera: target comes from engine/camera.js cameraTarget(). The 2D view uses x, y and span;
  // a 3D renderer would also use pitch, height and yaw. snap = jump without easing.
  setCamera(g, target, dt, snap = false) {
    this.camGoal = target;
    if (this.use3D) {
      Object.assign(this, plan16(g, target, this.w, this.h, this.pad, this.cam, dt, snap));
      return;
    }
    this.k = 1; this.sy = 0;
    const availW = Math.max(1, this.w - this.pad.side * 2), availH = Math.max(1, this.h - this.pad.top - this.pad.bottom);
    const fitS = Math.min(availW / g.W, availH / g.H);
    const goal = target.fit ? { x: target.x ?? g.W / 2, y: target.y ?? g.H / 2, s: fitS } : { x: target.x, y: target.y, s: Math.max(fitS, availW / target.span) };
    if (!this.cam || snap) this.cam = { ...goal };
    const k = 1 - Math.exp(-dt * 5);
    for (const key of ['x', 'y', 's']) this.cam[key] += (goal[key] - this.cam[key]) * k;
    // keep the field filling the view when zoomed in
    const c = this.cam;
    const halfW = availW / 2 / c.s, halfH = availH / 2 / c.s;
    const cx = g.W <= halfW * 2 ? g.W / 2 : Math.min(Math.max(c.x, halfW), g.W - halfW);
    const cy = g.H <= halfH * 2 ? g.H / 2 : Math.min(Math.max(c.y, halfH), g.H - halfH);
    this.s = c.s;
    this.ox = this.pad.side + availW / 2 - cx * c.s;
    this.oy = this.pad.top + availH / 2 - cy * c.s;
  }

  toWorld(px, py) { return { x: (px - this.ox) / this.s, y: (py - this.oy) / (this.sy || this.s) }; }
  toScreen(x, y) { return { x: this.ox + x * this.s, y: this.oy + y * (this.sy || this.s) }; }

  // ---------------------------------------------------------------- static layers
  buildTerrain(g) {
    buildTerrain(this, g);
    this.atmosphere.prepare(g, this.terrain);
  }

  ensureDecals(g) {
    if (!this.decalC || this.decalRef !== g.decals || this.decalC.width !== g.W * this.T) {
      this.decalC = document.createElement('canvas'); this.decalC.width = g.W * this.T; this.decalC.height = g.H * this.T;
      this.decalRef = g.decals; this.decalN = 0;
    }
    const x = this.decalC.getContext('2d'), T = this.T;
    for (; this.decalN < g.decals.length; this.decalN++) {
      const d = g.decals[this.decalN];
      if (d.kind === 'arrow') {
        x.save(); x.translate(d.x * T, d.y * T); x.rotate(d.rot);
        x.strokeStyle = d.fire ? 'rgba(40,20,10,0.9)' : 'rgba(35,25,15,0.85)'; x.lineWidth = 1.2;
        x.beginPath(); x.moveTo(-7, -2.5); x.lineTo(2, 0.5); x.stroke();
        x.fillStyle = 'rgba(225,215,190,0.85)'; x.fillRect(-9, -3.6, 3, 2);
        x.restore();
      } else if (d.kind === 'body') {
        const e = g.D.ENEMIES[d.type];
        const spr = e?.sprite && this.A.sprites[e.sprite];
        x.save(); x.translate(d.x * T, d.y * T); x.rotate(Math.PI / 2 * Math.sign(d.rot || 1) + d.rot * 0.3);
        x.globalAlpha = 0.75;
        if (spr) { const h = T * 0.7 * (e.scale || 1), w = h * spr.width / spr.height; x.filter = 'brightness(0.55) saturate(0.6)'; x.drawImage(spr, -w / 2, -h / 2, w, h); x.filter = 'none'; }
        x.restore();
      }
    }
  }

  // ---------------------------------------------------------------- frame
  draw(g, dt) {
    this.time += dt;
    const active = this.field16(g, dt);
    const ctx = this.ctx, s = this.s, dpr = this.dpr;
    if (!active && (!this.terrain || this.terrainKey !== g.mapId + ':' + g.terrainVersion)) { this.buildTerrain(g); this.terrainKey = g.mapId + ':' + g.terrainVersion; }
    if (!active) this.ensureDecals(g);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.save();
    ctx.translate(this.ox, this.oy); ctx.scale(s, this.sy || s);
    if (!active) this.atmosphere.ground(this, g, dt);
    // Keep order cues and volleys inside the map even at the widest zoom.
    ctx.beginPath(); ctx.rect(0, 0, g.W, g.H); ctx.clip();
    if (!active && this.decalN) ctx.drawImage(this.decalC, 0, 0, g.W, g.H);
    // ground structures (ditches)
    if (!active) for (const st of g.structs) if (st.def.ground) drawDitch(ctx, st, g);
    // placement grid (only while placing)
    if (this.ui.placing) this.drawGrid(g);
    // range ring for the selected unit
    const sel = this.ui.select;
    if (sel && !sel.dead && sel.s.attack) ring(ctx, sel.x, sel.y, sel.s.attack.kind === 'bow' ? structRange(g, sel) : sel.s.attack.range, 'rgba(240,230,200,0.7)', true);
    if (this.ui.placing && this.ui.ghost) {
      const u = g.D.UNITS[this.ui.placing];
      if (u?.attack) ring(ctx, this.ui.ghost.x + 0.5, this.ui.ghost.y + 0.5, u.attack.range + 0.6 * (tileDef(g, idx(g, this.ui.ghost.x, this.ui.ghost.y))?.height || 0), 'rgba(240,230,200,0.55)', true);
    }
    if (this.ui.aim && this.ui.volley) {
      for (const c of this.ui.volley.companies) if (c.n) ring(ctx, c.s.x, c.s.y, 0.55, 'rgba(255,220,120,0.9)', true);
    }
    if (g.hero && g.hero.down <= 0 && (this.ui.heroSel || this.ui.moving)) ring(ctx, g.hero.x, g.hero.y, g.hero.def.command ?? g.hero.def.aura.radius, 'rgba(230,190,90,0.6)', true);
    // A line follows the actual destination even if a nearby spot was taken.
    for (const st of g.structs) if (st.moving && !st.dead) {
      route(ctx, st.x, st.y, st.moving.x, st.moving.y, this.atmosphere.time);
    }
    const hero = g.hero;
    if (hero && hero.down <= 0 && Math.hypot(hero.x - hero.tx, hero.y - hero.ty) > .15) {
      route(ctx, hero.x, hero.y, hero.tx, hero.ty, this.atmosphere.time);
    }

    // depth-sorted actors
    if (!active) {
    const actors = [];
    for (const st of g.structs) if (!st.def.ground) actors.push([st.y, 0, st]);
    for (const e of g.enemies) actors.push([e.y, 1, e]);
    if (g.hero && g.hero.down <= 0) actors.push([g.hero.y, 2, g.hero]);
    for (const r of g.runners || []) actors.push([r.y, 3, r]);
    actors.sort((a, b) => a[0] - b[0]);
    const left = -this.ox / s - 2, right = (this.w - this.ox) / s + 2;
    const near = -this.oy / s - 1, far = (this.h - this.oy) / s + 2.5;
    for (const [, kind, o] of actors) {
      if (o.x < left || o.x > right || o.y < near || o.y > far) continue;
      if (kind === 0) this.drawStruct(ctx, g, o);
      else if (kind === 1) this.drawEnemy(ctx, g, o);
      else if (kind === 2) this.drawHero(ctx, g, o);
      else this.drawRunner(ctx, g, o);
    }
    // Lamps illuminate each surviving gate half in low light.
    if (g.light < .75 && g.mapId === 'harfleur') {
      ctx.save();
      ctx.globalAlpha = Math.min(1, (.75 - g.light) * 3);
      for (const gate of g.structs) if (gate.unit === 'gate') {
        const x = gate.x + (gate.x < g.W/2 ? -.38 : .38), y = gate.y - .39;
        const d = 2.1 + Math.sin(this.atmosphere.time * 6.5 + x) * .14;
        ctx.drawImage(this.atmosphere.warm, x - d/2, y - d/2, d, d);
        ctx.fillStyle = '#ffcf69'; ctx.fillRect(x - .04, y - .12, .08, .18);
      }
      ctx.restore();
    }
    }
    // selection corners
    if (sel && !sel.dead) corners(ctx, sel.x - 0.5, sel.y - 0.5, 1, 1);

    if (!active) drawEffects(ctx, g, this.atmosphere);
    if (!active) drawVolley(ctx, g, this.atmosphere);
    // volley aim
    if (this.ui.aim) { ctx.strokeStyle = 'rgba(160,30,30,0.9)'; ctx.lineWidth = 0.05; ctx.setLineDash([0.15, 0.1]); ctx.strokeRect(0.05, 0.05, g.W - 0.1, g.H - 0.1); ctx.setLineDash([]); }
    if (this.ui.focus) { const f = this.ui.focus; f.t -= dt; if (f.t > 0) { const a = Math.min(1, f.t) * (0.6 + 0.4 * Math.sin(this.time * 6)); ring(ctx, f.x, f.y, 0.7, `rgba(240,200,90,${a})`); ring(ctx, f.x, f.y, 1.1, `rgba(240,200,90,${a * 0.5})`); } else this.ui.focus = null; }
    if (this.ui.ping) { const p = this.ui.ping; p.t -= dt; if (p.t > 0) ring(ctx, p.x, p.y, 1.1 + (0.6 - p.t), `rgba(${p.color || '200,40,40'},${p.t * 1.5})`); else this.ui.ping = null; }
    ctx.restore();
    if (!active) this.atmosphere.weather(this, g, dt);
  }

  drawRunner(ctx, g, r) {
    // a page with a sheaf of arrows under his arm
    shadow(ctx, r.x, r.y, 0.18, 0.07);
    const bob = Math.abs(Math.sin(this.time * 14 + r.x)) * 0.04;
    this.drawFigure(ctx, 'archer-front', r.x, r.y - bob, 0.85, { tint: '#6b5a3a' });
    if (!r.back) { ctx.fillStyle = '#d9c99a'; for (let n = 0; n < 4; n++) ctx.fillRect(r.x + 0.1 + n * 0.035, r.y - 0.62 - bob, 0.02, 0.3); }
  }

  drawGrid(g) {
    const ctx = this.ctx; const u = g.D.UNITS[this.ui.placing]; const place = u?.place || 'build';
    ctx.save();
    ctx.beginPath();
    const occupied = new Set(g.enemies.map(e => Math.floor(e.y) * g.W + Math.floor(e.x)));
    for (let i = 0; i < g.tiles.length; i++) {
      const t = tileDef(g, i); if (g.sAt[i] || t.spawn || t.goal || occupied.has(i)) continue;
      if (place === 'build' ? !t.build : !t.walk) continue;
      const x = i % g.W, y = Math.floor(i / g.W);
      ctx.rect(x + .055, y + .055, .89, .89);
    }
    ctx.fillStyle = 'rgba(250,224,157,.085)'; ctx.fill();
    ctx.lineWidth = .029; ctx.strokeStyle = 'rgba(255,236,185,.44)'; ctx.stroke();
    ctx.restore();
    if (this.ui.ghost) corners(ctx, this.ui.ghost.x, this.ui.ghost.y, 1, 1);
  }

  drawFigure(ctx, name, x, y, h, opt = {}) {
    const im = figure(this.A, name, opt.tint); if (!im) { ctx.fillStyle = opt.tint || '#555'; ctx.fillRect(x - 0.12, y - h, 0.24, h); return; }
    const w = h * im.width / im.height;
    ctx.save();
    ctx.translate(x, y);
    if (opt.tilt) ctx.rotate(opt.tilt);
    if (opt.flip) ctx.scale(-1, 1);
    if (opt.sink) { ctx.beginPath(); ctx.rect(-w, -h - 1, w * 2, h + 1); ctx.clip(); }
    ctx.drawImage(im, -w / 2, -h + (opt.sink || 0), w, h);
    ctx.restore();
  }

  drawStruct(ctx, g, st) {
    const u = st.def;
    if (st.unit === 'wall' || st.unit === 'gate') return drawWallTop(ctx, st, g, this.A);
    const hpR = st.s.hp ? st.hp / st.s.hp : 1;
    shadow(ctx, st.x, st.y + 0.25, 0.45, 0.14);
    if (st.unit === 'stakes') {
      // The painted sprite is angled and its foot is at its left edge.
      for (let n = 0; n < 5; n++) {
        const flip = (n % 2) === 1;
        const x = (n % 3 - 1) * .33 + (n > 2 ? .15 : 0);
        this.drawFigure(ctx, 'stake-planted', st.x + x, st.y + (n < 3 ? .03 : .38), .63, { flip });
      }
    } else if (st.unit === 'cart') {
      if (this.A.cart) ctx.drawImage(this.A.cart, st.x - .56, st.y - .75, 1.12, 1.12);
      else drawCart(ctx, st.x, st.y);
    } else {
      const men = Math.max(1, Math.ceil((st.s.men || 1) * Math.max(0.01, hpR)));
      const cols = men > 6 ? 4 : men > 2 ? 3 : men, rows = Math.ceil(men / cols);
      const h = (rows > 1 ? .93 : 1.08) * (st.form === 'heavy' ? 1.08 : st.form === 'quick' ? 0.94 : st.form === 'braced' ? 1.02 : st.form === 'hooked' ? 1.05 : 1) * (1 + 0.02 * (st.drill || 0));
      if (st.s.height) { ctx.fillStyle = 'rgba(95,75,50,0.9)'; ctx.beginPath(); ctx.ellipse(st.x, st.y + 0.15, 0.5, 0.26, 0, 0, 7); ctx.fill(); }
      const lunge = st.s.attack?.kind === 'melee' && st.target ? Math.max(0, 1 - (st.s.attack.reload - st.cd) / .24) : 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = r * cols + c; if (n >= men) break;
        const stride = st.moving ? Math.sin(g.t * 11 + n * 1.7) : 0;
        const release = st.draw > 0 ? Math.max(0, 1 - Math.abs(.35 - st.draw - n * .05) * 9) : 0;
        const variation = Math.sin(st.id * 23.8 + n * 13.71);
        const ox = (c - (cols - 1) / 2) * .315 + (r % 2 ? .05 : -.03) + .022 * variation;
        const oy = (rows > 1 ? r * .36 : .26) + .043 * variation;
        const px = st.x + ox, py = st.y + oy - release * .065 - Math.abs(stride) * .065 - lunge * .12;
        shadow(ctx, px, st.y + oy, .17, .065);
        this.drawFigure(ctx, u.sprite || 'archer-back', px, py, h + Math.cos(n * 2.7 + st.id) * .05,
          { tint: companyTint(st, u), flip: n % 2 && st.unit !== 'archers', tilt: variation * .055 + stride * .045 + lunge * .11 + release * .12 });
      }
      if (st.dry) { ctx.fillStyle = '#e9dfc4'; ctx.font = '0.32px serif'; ctx.textAlign = 'center'; ctx.fillText('no arrows', st.x, st.y - 0.6); }
      if (st.arrow === 'fire') { ctx.fillStyle = 'rgba(255,140,40,0.8)'; ctx.beginPath(); ctx.arc(st.x + 0.38, st.y + 0.25, 0.06 + 0.02 * Math.sin(this.time * 12), 0, 7); ctx.fill(); }
      if (st.arrow === 'bodkin') { ctx.fillStyle = '#d8d2c2'; ctx.fillRect(st.x + 0.34, st.y + 0.2, 0.08, 0.08); }
    }
    if (st.s.hp && hpR < 0.999) bar(ctx, st.x, st.y - 1.13, hpR, st.ai ? '#4a6bb5' : '#c8b46a');
    if (st.quiver != null && !st.ai) {
      const q = st.quiver / Math.max(1, (st.s.men || 1) * g.D.RULES.quiver.perMan);
      if (q < .999 || this.ui.select === st) bar(ctx, st.x, st.y - 1.02, Math.min(1, q), q < .25 ? '#ed913e' : '#d8d2c2');
    }
    if (st.state && st.state !== 'steady') {
      ctx.fillStyle = st.state === 'broken' ? '#c03a2a' : '#e2b54a'; ctx.font = 'bold 0.42px serif'; ctx.textAlign = 'center';
      ctx.fillText(st.state === 'broken' ? '✕' : '!', st.x + 0.42, st.y - 0.55);
    }
    if (st.flanked) { ctx.strokeStyle = 'rgba(200,50,40,0.8)'; ctx.lineWidth = 0.05; ctx.strokeRect(st.x - 0.48, st.y - 0.48, 0.96, 0.96); }
    if (st.rank) { ctx.fillStyle = '#e2b54a'; for (let n = 0; n < st.rank; n++) { const cx = st.x - 0.45, cy = st.y - 0.55 + n * 0.1; ctx.beginPath(); ctx.moveTo(cx - 0.08, cy); ctx.lineTo(cx, cy - 0.06); ctx.lineTo(cx + 0.08, cy); ctx.lineTo(cx + 0.08, cy + 0.03); ctx.lineTo(cx, cy - 0.03); ctx.lineTo(cx - 0.08, cy + 0.03); ctx.fill(); } }
    if (st.drill || st.form) { ctx.fillStyle = st.form === 'heavy' || st.form === 'braced' ? '#c4b48a' : st.form ? '#8aa070' : '#a89068'; ctx.fillRect(st.x - 0.42, st.y + 0.38, 0.18 + 0.08 * (st.drill || 0), 0.05); }
    if (st.campaign && st.name) { ctx.fillStyle = '#e2b54a'; ctx.font = '0.22px serif'; ctx.textAlign = 'center'; ctx.fillText(st.name.split(' ')[0], st.x, st.y + 0.62); }
    if (g.hero?.retinue?.includes(st.id)) { ctx.fillStyle = '#e2b54a'; ctx.beginPath(); ctx.arc(st.x, st.y + 0.45, 0.06, 0, 7); ctx.fill(); }
    if (st.hitFlash > 0) impact(ctx, st.x, st.y - .25, st.hitFlash, false);
  }

  drawEnemy(ctx, g, e) {
    const d = e.def, horse = d.move === 'horse';
    const h = (horse ? 1.64 : 1.23) * (d.scale || 1);
    const side = horse && Math.abs(e.vx) > Math.abs(e.vy) * 1.2;
    const moving = Math.abs(e.vx) + Math.abs(e.vy) > .02;
    const stride = moving ? Math.sin(e.step) : 0;
    const bob = Math.abs(stride) * (horse ? .095 : .045);
    const lunging = e.swing && e.cd > 0 && !moving ? Math.max(0, 1 - ((d.melee?.reload || 1) - e.cd) / .23) : 0;
    shadow(ctx, e.x, e.y, d.size * 1.35, d.size * .49);
    if (e.routing) ctx.globalAlpha = .64;
    const name = side ? 'knight-mounted-side' : d.sprite;
    this.drawFigure(ctx, name, e.x, e.y + .04 - bob + lunging * .085, h,
      { tint: d.tint, flip: side && e.face > 0, sink: e.bogged ? .17 : 0, tilt: stride * .033 + lunging * .13 * e.face });
    if (e.bogged) {
      ctx.fillStyle = 'rgba(45,32,20,0.85)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + .03, d.size * .9, .08, 0, 0, 7); ctx.fill();
    }
    if (d.flag) this.drawFigure(ctx, 'banner', e.x + .47, e.y - .1, 1.9,
      { tilt: g.wind.x * .16 + Math.sin(this.atmosphere.time * 2.5 + e.x) * .025 });
    if (e.burn) ctx.drawImage(this.atmosphere.warm, e.x - .5, e.y - h * .5 - .5, 1, 1);
    if (e.hitFlash > 0) impact(ctx, e.x, e.y - h * .52, e.hitFlash, d.heavy);
    if (e.hp < e.maxHp) bar(ctx, e.x, e.y - h - 0.08, e.hp / e.maxHp, '#a8322a');
    ctx.globalAlpha = 1;
  }

  drawHero(ctx, g, h) {
    const x = h.x, y = h.y;
    const step = h.moving ? Math.sin(g.t * 10) : 0;
    const swing = (h.swing || 0) * .9 * (h.face || 1);
    shadow(ctx, x, y, .56, .22);
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, .48);
    ctx.lineWidth = .11; ctx.strokeStyle = '#2a170d';
    ctx.beginPath(); ctx.arc(0, 0, .5, 0, 7); ctx.stroke();
    ctx.lineWidth = .055; ctx.strokeStyle = '#f8d589'; ctx.stroke();
    if (this.ui.heroSel) ring(ctx, 0, 0, .66, '#f8e0af');
    ctx.restore();
    const fy = y + .055 - Math.abs(step) * .075;
    this.drawFigure(ctx, h.def.sprite, x, fy, 1.48, { tint: '#b12319', tilt: step * .032 + swing });
    if (h.hitFlash > 0) impact(ctx, x, y - .74, h.hitFlash, true);
    ctx.save(); ctx.translate(x, fy - 1.46);
    if (this.A.crown) {
      ctx.rotate(.28);
      ctx.drawImage(this.A.crown, -.4, -.56, .8, .64);
    } else {
      ctx.beginPath();
      ctx.moveTo(-.21, .02); ctx.lineTo(-.28, -.24); ctx.lineTo(-.1, -.13); ctx.lineTo(0, -.31);
      ctx.lineTo(.1, -.13); ctx.lineTo(.28, -.24); ctx.lineTo(.21, .02); ctx.closePath();
      ctx.lineWidth = .094; ctx.lineJoin = 'round'; ctx.strokeStyle = '#2a170c'; ctx.stroke();
      ctx.fillStyle = '#f5d28a'; ctx.fill();
      ctx.fillStyle = '#852013'; ctx.fillRect(-.04, -.11, .08, .085);
    }
    ctx.restore();
    if (h.hp < h.maxHp) bar(ctx, x, fy - 2.1, h.hp / h.maxHp, '#e2b54a');
  }
}

// ---------------------------------------------------------------- helpers
function route(ctx, x, y, tx, ty, time) {
  ctx.save();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty);
  ctx.lineWidth = .08; ctx.strokeStyle = '#1b0e0a7d'; ctx.stroke();
  ctx.lineWidth = .042; ctx.strokeStyle = '#ffe6ad'; ctx.setLineDash([.19, .13]);
  ctx.lineDashOffset = -time * .63; ctx.stroke(); ctx.restore();
  corners(ctx, tx - .42, ty - .42, .84, .84);
}

function drawCart(ctx, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(-.09);
  ctx.fillStyle = '#251910'; ctx.fillRect(-.43, -.43, .85, .59);
  for (let n = 0; n < 10; n++) {
    const a = -.32 + n * .07;
    ctx.fillStyle = '#c89c61'; ctx.fillRect(a, -.71, .028, .32);
    ctx.fillStyle = '#f6e4c2'; ctx.fillRect(a - .012, -.81 + Math.sin(n) * .052, .052, .14);
  }
  for (let n = 0; n < 4; n++) {
    ctx.fillStyle = ['#bd9360','#936138','#754627','#5e381f'][n];
    ctx.fillRect(-.4, -.4 + n * .12, .79, .097);
  }
  for (const a of [-.29, .29]) {
    ctx.fillStyle = '#33261a'; ctx.fillRect(a - .02, -.4, .05, .51);
    ctx.beginPath(); ctx.ellipse(a, .1, .17, .23, 0, 0, 7);
    ctx.fillStyle = '#24180e'; ctx.fill(); ctx.lineWidth = .033; ctx.strokeStyle = '#b58c55'; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(a, -.12); ctx.lineTo(a, .33); ctx.moveTo(a - .16, .1); ctx.lineTo(a + .16, .1); ctx.stroke();
  }
  ctx.restore();
}
function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(19,10,6,.38)';
  ctx.beginPath(); ctx.ellipse(x + .035, y + .03, rx, ry, 0, 0, 7); ctx.fill();
}
function bar(ctx, x, y, r, col) {
  ctx.fillStyle = 'rgba(21,13,7,.83)'; ctx.fillRect(x - .33, y - .02, .66, .095);
  ctx.fillStyle = col; ctx.fillRect(x - .31, y, .62 * Math.max(0, r), .055);
}
function ring(ctx, x, y, r, col, dashed) { ctx.strokeStyle = col; ctx.lineWidth = 0.04; if (dashed) ctx.setLineDash([0.18, 0.12]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
function corners(ctx, x, y, w, h) {
  const l = .25; ctx.strokeStyle = '#ffe399'; ctx.lineWidth = .06; ctx.beginPath();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + sx * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * l); }
  ctx.stroke();
}
function companyTint(st, u) {
  if (u.tint) return u.tint;
  if (st.form === 'heavy') return '#3d2c1c';
  if (st.form === 'quick') return '#4a4634';
  if (st.form === 'braced') return '#3a3428';
  if (st.form === 'hooked') return '#4a3224';
  if ((st.drill || 0) >= 3) return '#52402c';
  if ((st.drill || 0) >= 2) return '#463828';
  if ((st.drill || 0) >= 1) return '#3e3428';
  return null;
}
function drawDitch(ctx, st, g) {
  ctx.save(); ctx.translate(st.x, st.y); ctx.rotate(Math.sin(st.i * 17) * .13);
  ctx.fillStyle = g.flags.has('pitch') ? '#140e08' : '#291e14';
  ctx.beginPath(); ctx.ellipse(0, 0, .46, .19, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#845b38'; ctx.lineWidth = .046; ctx.stroke();
  ctx.fillStyle = '#65452f';
  for (let n = 0; n < 7; n++) {
    const x = -.38 + n * .124, y = .18 - .42 * x * x;
    ctx.beginPath(); ctx.ellipse(x, y, .09, .05 + Math.sin(n + st.i) * .025, .16 * Math.sin(n), 0, 7); ctx.fill();
  }
  ctx.strokeStyle = '#af8a56'; ctx.lineWidth = .028;
  ctx.beginPath(); ctx.ellipse(0, 0, .39, .12, 0, .2, Math.PI); ctx.stroke();
  ctx.restore();
}
