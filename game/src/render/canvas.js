// 2D canvas renderer. Reads the game object, never changes it.
// Top-down field with painted art underneath and upright sprites (cut from the ChatGPT unit sheets)
// standing on it, sorted by depth. A 3D renderer using the GLB models could replace this file.
import { tileDef, idx } from '../engine/map.js';
import { structRange } from '../engine/game.js';

const SPRITES = ['archer-back', 'archer-front', 'billman-back', 'billman-front', 'knight-foot-front', 'knight-foot-back',
  'knight-mounted-front', 'knight-mounted-side', 'banner', 'stake-planted', 'stake'];

export async function loadAssets(base = '') {
  const load = (src) => new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = base + src; });
  const A = { sprites: {}, art: {}, tinted: new Map() };
  await Promise.all([
    ...SPRITES.map(async (n) => { A.sprites[n] = await load(`assets/sprites/${n}.png`); }),
    (async () => { A.art.ground = await load('assets/art/ground-tile.jpg'); })(),
  ]);
  return A;
}

export async function loadArt(A, path) {
  if (A.art[path] !== undefined) return A.art[path];
  A.art[path] = await new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = path; });
  return A.art[path];
}

function tinted(A, name, color, amount = 0.45) {
  const key = name + color + amount;
  if (A.tinted.has(key)) return A.tinted.get(key);
  const src = A.sprites[name]; if (!src) return null;
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d');
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = amount; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
  A.tinted.set(key, c);
  return c;
}

export class Renderer {
  constructor(canvas, assets) {
    this.c = canvas; this.ctx = canvas.getContext('2d'); this.A = assets;
    this.pad = { top: 56, bottom: 96, side: 0 };
    this.terrain = null; this.terrainKey = ''; this.decalC = null; this.decalN = 0; this.decalRef = null;
    this.ui = { select: null, placing: null, aim: false, ghost: null, ping: null, heroSel: false };
    this.rain = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.6 }));
    this.time = 0;
    this.cam = null; // { x, y, s } current camera, eased toward this.camGoal
  }

  resize(g) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = this.c.clientWidth, h = this.c.clientHeight;
    this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
    this.dpr = dpr; this.w = w; this.h = h;
    if (g) this.fit(g);
  }

  fit(g) {
    const availW = this.w - this.pad.side * 2, availH = this.h - this.pad.top - this.pad.bottom;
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
    const availW = this.w - this.pad.side * 2, availH = this.h - this.pad.top - this.pad.bottom;
    const fitS = Math.min(availW / g.W, availH / g.H);
    const goal = target.fit ? { x: g.W / 2, y: g.H / 2, s: fitS } : { x: target.x, y: target.y, s: Math.max(fitS, availW / target.span) };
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

  toWorld(px, py) { return { x: (px - this.ox) / this.s, y: (py - this.oy) / this.s }; }
  toScreen(x, y) { return { x: this.ox + x * this.s, y: this.oy + y * this.s }; }

  // ---------------------------------------------------------------- static layers
  buildTerrain(g) {
    const T = 48, W = g.W, H = g.H;
    const c = this.terrain || document.createElement('canvas');
    c.width = W * T; c.height = H * T;
    const x = c.getContext('2d');
    const art = g.map.art ? this.A.art[g.map.art] : null;
    // ground: tile colours painted at one pixel per tile, then scaled up smoothly so
    // terrain blends like brushwork, with the painted ground texture laid over it.
    if (art) x.drawImage(art, 0, 0, c.width, c.height);
    else {
      const small = document.createElement('canvas'); small.width = W; small.height = H;
      const sx = small.getContext('2d');
      for (let i = 0; i < W * H; i++) { sx.fillStyle = tileDef(g, i).color; sx.fillRect(i % W, (i / W) | 0, 1, 1); }
      if (this.A.art.ground) {
        const pat = x.createPattern(this.A.art.ground, 'repeat');
        x.save(); x.scale(0.6, 0.6); x.fillStyle = pat; x.fillRect(0, 0, c.width / 0.6, c.height / 0.6); x.restore();
      }
      x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
      x.save(); x.globalAlpha = this.A.art.ground ? 0.62 : 1; x.drawImage(small, 0, 0, c.width, c.height); x.restore();
      // water and woods read better solid
      for (let i = 0; i < W * H; i++) {
        const t = tileDef(g, i); if (!t.water) continue;
        x.fillStyle = g.tiles[i] === '~' ? 'rgba(80,110,118,0.45)' : 'rgba(46,72,84,0.7)'; x.fillRect((i % W) * T, ((i / W) | 0) * T, T, T);
      }
    }
    const rnd = mulberry(g.mapId.length * 977 + W * 31);
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx, t = tileDef(g, i), ch = g.tiles[i];
      const X = tx * T, Y = ty * T;
      if (art && ch === 'R') { x.fillStyle = t.color; x.fillRect(X, Y, T, T); }
      if (ch === 'E') { x.fillStyle = 'rgba(120,20,20,0.16)'; x.fillRect(X, Y, T, T); }
      if (t.water) {
        x.strokeStyle = 'rgba(210,225,225,0.22)'; x.lineWidth = 1.5;
        for (let k = 0; k < 3; k++) { const yy = Y + 8 + k * 14 + rnd() * 6; x.beginPath(); x.moveTo(X + 4 + rnd() * 8, yy); x.quadraticCurveTo(X + T / 2, yy - 4, X + T - 6, yy); x.stroke(); }
      }
      if (ch === 'x') { for (let k = 0; k < 6; k++) { x.strokeStyle = 'rgba(150,160,90,0.5)'; x.beginPath(); const rx = X + rnd() * T, ry = Y + rnd() * T; x.moveTo(rx, ry); x.lineTo(rx + 2, ry - 8); x.stroke(); } }
      if (t.height && !art) {
        for (const [dx, dy, sx2, sy2, sw, sh] of [[0, -1, 0, 0, T, 6], [0, 1, 0, T - 6, T, 6], [-1, 0, 0, 0, 6, T], [1, 0, T - 6, 0, 6, T]]) {
          const j = idx(g, tx + dx, ty + dy); if (j < 0) continue;
          const h2 = tileDef(g, j).height || 0;
          if (h2 < t.height) {
            x.fillStyle = 'rgba(25,18,10,0.35)'; x.fillRect(X + sx2, Y + sy2, sw, sh);
          }
        }
        if (rnd() < 0.5) { x.fillStyle = 'rgba(120,130,70,0.35)'; for (let k = 0; k < 6; k++) { x.fillRect(X + rnd() * T, Y + rnd() * T, 2, 5); } }
      }
      if (ch === 'R') { for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(${150 + rnd() * 40},${140 + rnd() * 30},${120 + rnd() * 30},0.9)`; x.beginPath(); x.arc(X + rnd() * T, Y + rnd() * T, 3 + rnd() * 5, 0, 7); x.fill(); } }
    }
    // tall things drawn after ground so they overlap neighbours
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
      const i = ty * W + tx, ch = g.tiles[i];
      const X = tx * T, Y = ty * T;
      if (ch === 'T' && !art) drawTrees(x, X, Y, T, rnd);
      if (ch === 'H') drawHedge(x, X, Y, T, rnd);
      if (ch === 'h') drawHouse(x, X, Y, T, rnd);
      if (ch === '#') drawWallBase(x, X, Y, T);
    }
    this.terrain = c; this.T = T;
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
        if (spr) { const h = T * 0.7 * (e.scale || 1), w = h * spr.width / spr.height; x.filter = 'brightness(0.55) saturate(0.6)'; x.drawImage(spr, -h / 2, -w / 2, h, w); x.filter = 'none'; }
        x.restore();
      }
    }
  }

  // ---------------------------------------------------------------- frame
  draw(g, dt) {
    this.time += dt;
    const ctx = this.ctx, s = this.s, dpr = this.dpr;
    if (!this.terrain || this.terrainKey !== g.mapId + ':' + g.terrainVersion) { this.buildTerrain(g); this.terrainKey = g.mapId + ':' + g.terrainVersion; }
    this.ensureDecals(g);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#14110d'; ctx.fillRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.translate(this.ox, this.oy); ctx.scale(s, s);
    const k = 1 / this.T;
    ctx.drawImage(this.terrain, 0, 0, g.W, g.H);
    // mud
    for (let i = 0; i < g.mud.length; i++) {
      const m = g.mud[i]; if (m < 0.05) continue;
      const x = i % g.W, y = (i / g.W) | 0;
      ctx.fillStyle = `rgba(42,30,18,${m * 0.42})`; ctx.fillRect(x, y, 1.01, 1.01);
      if (m > 0.5) { ctx.fillStyle = `rgba(190,200,205,${(m - 0.5) * 0.25})`; ctx.beginPath(); ctx.ellipse(x + 0.3 + ((i * 7) % 5) * 0.08, y + 0.6, 0.22, 0.07, 0, 0, 7); ctx.fill(); }
    }
    ctx.drawImage(this.decalC, 0, 0, g.W, g.H);
    // ground structures (ditches)
    for (const st of g.structs) if (st.def.ground) drawDitch(ctx, st, g);
    // placement grid (only while placing)
    if (this.ui.placing) this.drawGrid(g);
    // range ring for the selected unit
    const sel = this.ui.select;
    if (sel && !sel.dead && sel.s.attack) ring(ctx, sel.x, sel.y, sel.s.attack.kind === 'bow' ? structRange(g, sel) : sel.s.attack.range, 'rgba(240,230,200,0.7)', true);
    if (this.ui.placing && this.ui.ghost) {
      const u = g.D.UNITS[this.ui.placing];
      if (u?.attack) ring(ctx, this.ui.ghost.x + 0.5, this.ui.ghost.y + 0.5, u.attack.range + 0.6 * (tileDef(g, idx(g, this.ui.ghost.x, this.ui.ghost.y))?.height || 0), 'rgba(240,230,200,0.55)', true);
    }
    if (g.hero && g.hero.down <= 0 && (this.ui.heroSel || this.ui.moving)) ring(ctx, g.hero.x, g.hero.y, g.hero.def.command ?? g.hero.def.aura.radius, 'rgba(230,190,90,0.6)', true);
    // marching companies: a line to where they are going
    for (const st of g.structs) if (st.moving && !st.dead) {
      const m = st.moving; const tx = m.x ?? (m.to % g.W) + 0.5, ty = m.y ?? ((m.to / g.W) | 0) + 0.5;
      ctx.strokeStyle = 'rgba(240,230,200,0.5)'; ctx.lineWidth = 0.05; ctx.setLineDash([0.2, 0.15]);
      ctx.beginPath(); ctx.moveTo(st.x, st.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.setLineDash([]);
      corners(ctx, Math.floor(tx), Math.floor(ty), 1, 1);
    }

    // depth-sorted actors
    const actors = [];
    for (const st of g.structs) if (!st.def.ground) actors.push([st.y, 0, st]);
    for (const e of g.enemies) actors.push([e.y, 1, e]);
    if (g.hero && g.hero.down <= 0) actors.push([g.hero.y, 2, g.hero]);
    for (const r of g.runners || []) actors.push([r.y, 3, r]);
    actors.sort((a, b) => a[0] - b[0]);
    for (const [, kind, o] of actors) {
      if (kind === 0) this.drawStruct(ctx, g, o);
      else if (kind === 1) this.drawEnemy(ctx, g, o);
      else if (kind === 2) this.drawHero(ctx, g, o);
      else this.drawRunner(ctx, g, o);
    }
    // selection corners
    if (sel && !sel.dead) corners(ctx, sel.x - 0.5, sel.y - 0.5, 1, 1);

    // effects
    for (const ef of g.effects) {
      const p = ef.t / ef.max;
      if (ef.kind === 'embers') { for (let n = 0; n < 5; n++) { const a = n * 1.3 + this.time * 3; ctx.fillStyle = `rgba(255,${120 + n * 20},40,${0.8 * p})`; ctx.fillRect(ef.x + Math.cos(a) * 0.2 * (n % 3) * 0.6, ef.y + Math.sin(a * 1.3) * 0.15, 0.05, 0.05); } }
      if (ef.kind === 'fire') { for (let n = 0; n < 7; n++) { const fx = ef.x - 0.45 + n * 0.15, fh = 0.25 + 0.2 * Math.abs(Math.sin(this.time * 9 + n)); ctx.fillStyle = `rgba(255,${100 + n * 15},30,${0.75 * Math.min(1, p * 3)})`; ctx.beginPath(); ctx.moveTo(fx - 0.07, ef.y + 0.1); ctx.lineTo(fx, ef.y + 0.1 - fh); ctx.lineTo(fx + 0.07, ef.y + 0.1); ctx.fill(); } }
      if (ef.kind === 'dust') { ctx.fillStyle = `rgba(160,150,130,${0.5 * p})`; ctx.beginPath(); ctx.arc(ef.x, ef.y, 0.3 + (1 - p) * 0.6, 0, 7); ctx.fill(); }
    }

    // the sea of arrows: shadows first, then shafts
    ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(0,0,0,0.13)'; ctx.lineWidth = 0.03; ctx.beginPath();
    for (const sh of g.shots) { if (sh.t < 0 || sh.arrowId === 'gunstone') continue; const [dx, dy] = dir(sh); ctx.moveTo(sh.x - dx * 0.16, sh.y - dy * 0.16); ctx.lineTo(sh.x + dx * 0.16, sh.y + dy * 0.16); }
    ctx.stroke();
    ctx.strokeStyle = '#1c140b'; ctx.lineWidth = 0.035; ctx.beginPath();
    const fletch = [];
    for (const sh of g.shots) {
      if (sh.t < 0 || sh.arrowId === 'gunstone' || sh.a.burn) continue;
      const [dx, dy] = dir(sh); const vz = (1 - 2 * (sh.p ?? 0)) * sh.peak * 4 / Math.max(0.3, sh.T) / (sh.a.speed || 12);
      const len = sh.arrowId === 'bolt' ? 0.2 : 0.3;
      const ax = sh.x, ay = sh.y - sh.h;
      const ex = dx, ey = dy - vz; const el = Math.hypot(ex, ey) || 1;
      ctx.moveTo(ax - (ex / el) * len, ay - (ey / el) * len); ctx.lineTo(ax + (ex / el) * len * 0.4, ay + (ey / el) * len * 0.4);
      fletch.push(ax - (ex / el) * len, ay - (ey / el) * len);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(232,224,205,0.9)';
    for (let i = 0; i < fletch.length; i += 2) ctx.fillRect(fletch[i] - 0.025, fletch[i + 1] - 0.025, 0.05, 0.05);
    for (const sh of g.shots) {
      if (sh.t < 0) continue;
      if (sh.a.burn) { ctx.fillStyle = 'rgba(255,170,60,0.95)'; ctx.beginPath(); ctx.arc(sh.x, sh.y - sh.h, 0.05, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,120,30,0.25)'; ctx.beginPath(); ctx.arc(sh.x, sh.y - sh.h, 0.14, 0, 7); ctx.fill(); }
      if (sh.arrowId === 'gunstone') { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.arc(sh.x, sh.y, 0.12, 0, 7); ctx.fill(); ctx.fillStyle = '#2b2825'; ctx.beginPath(); ctx.arc(sh.x, sh.y - sh.h, 0.16, 0, 7); ctx.fill(); }
    }
    // volley aim
    if (this.ui.aim) { ctx.strokeStyle = 'rgba(160,30,30,0.9)'; ctx.lineWidth = 0.05; ctx.setLineDash([0.15, 0.1]); ctx.strokeRect(0.05, 0.05, g.W - 0.1, g.H - 0.1); ctx.setLineDash([]); }
    if (this.ui.focus) { const f = this.ui.focus; f.t -= dt; if (f.t > 0) { const a = Math.min(1, f.t) * (0.6 + 0.4 * Math.sin(this.time * 6)); ring(ctx, f.x, f.y, 0.7, `rgba(240,200,90,${a})`); ring(ctx, f.x, f.y, 1.1, `rgba(240,200,90,${a * 0.5})`); } else this.ui.focus = null; }
    if (this.ui.ping) { const p = this.ui.ping; p.t -= dt; if (p.t > 0) ring(ctx, p.x, p.y, 1.1 + (0.6 - p.t), `rgba(${p.color || '200,40,40'},${p.t * 1.5})`); else this.ui.ping = null; }
    ctx.restore();
    this.drawWeather(g, dt);
    // dusk and night
    const dark = 1 - Math.min(1, g.light ?? 1);
    if (dark > 0.02) { ctx.fillStyle = `rgba(12,16,38,${dark * 0.62})`; ctx.fillRect(0, 0, this.w, this.h); }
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
    ctx.lineWidth = 0.02;
    for (let i = 0; i < g.tiles.length; i++) {
      const t = tileDef(g, i); if (g.sAt[i] || t.spawn || t.goal) continue;
      if (place === 'build' ? !t.build : !t.walk) continue;
      const x = i % g.W, y = (i / g.W) | 0;
      ctx.strokeStyle = 'rgba(240,230,200,0.22)'; ctx.strokeRect(x + 0.04, y + 0.04, 0.92, 0.92);
    }
    if (this.ui.ghost) corners(ctx, this.ui.ghost.x, this.ui.ghost.y, 1, 1);
  }

  sprite(name, tint) { return tint ? tinted(this.A, name, tint) : this.A.sprites[name]; }

  drawFigure(ctx, name, x, y, h, opt = {}) {
    const im = this.sprite(name, opt.tint); if (!im) { ctx.fillStyle = opt.tint || '#555'; ctx.fillRect(x - 0.12, y - h, 0.24, h); return; }
    const w = h * im.width / im.height;
    ctx.save();
    ctx.translate(x, y);
    if (opt.flip) ctx.scale(-1, 1);
    if (opt.sink) { ctx.beginPath(); ctx.rect(-w, -h - 1, w * 2, h + 1 - opt.sink); ctx.clip(); }
    ctx.drawImage(im, -w / 2, -h + (opt.sink || 0), w, h);
    ctx.restore();
  }

  drawStruct(ctx, g, st) {
    const u = st.def;
    if (st.unit === 'wall' || st.unit === 'gate') return drawWallTop(ctx, st, g);
    const hpR = st.s.hp ? st.hp / st.s.hp : 1;
    shadow(ctx, st.x, st.y + 0.25, 0.45, 0.14);
    if (st.unit === 'stakes') {
      for (const [ox, oy] of [[-0.3, -0.15], [0, 0], [0.3, -0.15], [-0.15, 0.25], [0.15, 0.25]]) this.drawFigure(ctx, 'stake-planted', st.x + ox, st.y + oy + 0.2, 0.75, { flip: ox > 0 });
    } else if (st.unit === 'cart') {
      ctx.fillStyle = '#4a3420'; ctx.fillRect(st.x - 0.4, st.y - 0.3, 0.8, 0.35);
      ctx.fillStyle = '#c9b78e'; for (let n = 0; n < 6; n++) ctx.fillRect(st.x - 0.33 + n * 0.12, st.y - 0.5, 0.03, 0.22);
      ctx.fillStyle = '#2a1d12'; ctx.beginPath(); ctx.arc(st.x - 0.25, st.y + 0.08, 0.12, 0, 7); ctx.arc(st.x + 0.25, st.y + 0.08, 0.12, 0, 7); ctx.fill();
    } else {
      const men = Math.max(1, Math.ceil((st.s.men || 1) * Math.max(0.01, hpR)));
      const cols = men > 6 ? 4 : men > 2 ? 3 : men, rows = Math.ceil(men / cols);
      const h = 1.25;
      if (st.s.height) { ctx.fillStyle = 'rgba(95,75,50,0.9)'; ctx.beginPath(); ctx.ellipse(st.x, st.y + 0.15, 0.5, 0.26, 0, 0, 7); ctx.fill(); }
      const draw = (st.draw || 0) > 0 ? 1 : 0;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const n = r * cols + c; if (n >= men) break;
        const ox = (c - (cols - 1) / 2) * 0.32 + (r % 2) * 0.12, oy = r * 0.26 - 0.14;
        const lift = draw ? Math.sin(this.time * 20 + n) * 0.01 : 0;
        this.drawFigure(ctx, u.sprite || 'archer-back', st.x + ox, st.y + oy + 0.25 - lift, h, { tint: u.tint, flip: (n % 2) === 1 && st.unit !== 'archers' });
      }
      if (st.dry) { ctx.fillStyle = '#e9dfc4'; ctx.font = '0.32px serif'; ctx.textAlign = 'center'; ctx.fillText('no arrows', st.x, st.y - 0.6); }
      if (st.arrow === 'fire') { ctx.fillStyle = 'rgba(255,140,40,0.8)'; ctx.beginPath(); ctx.arc(st.x + 0.38, st.y + 0.25, 0.06 + 0.02 * Math.sin(this.time * 12), 0, 7); ctx.fill(); }
      if (st.arrow === 'bodkin') { ctx.fillStyle = '#d8d2c2'; ctx.fillRect(st.x + 0.34, st.y + 0.2, 0.08, 0.08); }
    }
    if (st.s.hp && hpR < 0.999) bar(ctx, st.x, st.y - 0.85, hpR, st.ai ? '#4a6bb5' : '#c8b46a');
    if (st.quiver != null && !st.ai) { const q = st.quiver / Math.max(1, (st.s.men || 1) * g.D.RULES.quiver.perMan); bar(ctx, st.x, st.y - 0.75, Math.min(1, q), q < 0.25 ? '#c0702a' : '#d8d2c2'); }
    if (st.state && st.state !== 'steady') {
      ctx.fillStyle = st.state === 'broken' ? '#c03a2a' : '#e2b54a'; ctx.font = 'bold 0.42px serif'; ctx.textAlign = 'center';
      ctx.fillText(st.state === 'broken' ? '✕' : '!', st.x + 0.42, st.y - 0.55);
    }
    if (st.flanked) { ctx.strokeStyle = 'rgba(200,50,40,0.8)'; ctx.lineWidth = 0.05; ctx.strokeRect(st.x - 0.48, st.y - 0.48, 0.96, 0.96); }
    if (st.rank) { ctx.fillStyle = '#e2b54a'; for (let n = 0; n < st.rank; n++) { const cx = st.x - 0.45, cy = st.y - 0.55 + n * 0.1; ctx.beginPath(); ctx.moveTo(cx - 0.08, cy); ctx.lineTo(cx, cy - 0.06); ctx.lineTo(cx + 0.08, cy); ctx.lineTo(cx + 0.08, cy + 0.03); ctx.lineTo(cx, cy - 0.03); ctx.lineTo(cx - 0.08, cy + 0.03); ctx.fill(); } }
    if (g.hero?.retinue?.includes(st.id)) { ctx.fillStyle = '#e2b54a'; ctx.beginPath(); ctx.arc(st.x, st.y + 0.45, 0.06, 0, 7); ctx.fill(); }
    if (st.hitFlash > 0) { ctx.fillStyle = 'rgba(200,40,30,0.25)'; ctx.fillRect(st.x - 0.5, st.y - 0.5, 1, 1); }
  }

  drawEnemy(ctx, g, e) {
    const d = e.def; const h = (d.move === 'horse' ? 1.6 : 1.2) * (d.scale || 1);
    const bob = Math.abs(Math.sin(e.step)) * 0.03;
    const sink = e.bogged ? 0.08 : 0;
    shadow(ctx, e.x, e.y, d.size * 1.2, d.size * 0.45);
    if (e.routing) ctx.globalAlpha = 0.7;
    const name = d.move === 'horse' && Math.abs(e.vx) > Math.abs(e.vy) * 1.2 ? 'knight-mounted-side' : d.sprite;
    this.drawFigure(ctx, name, e.x, e.y + 0.05 - bob, h, { tint: d.tint, flip: name.endsWith('side') && e.face < 0, sink: sink * 3 });
    if (e.bogged) { ctx.fillStyle = 'rgba(45,32,20,0.85)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + 0.03, d.size * 0.9, 0.08, 0, 0, 7); ctx.fill(); }
    if (d.flag) this.drawFigure(ctx, 'banner', e.x + 0.22, e.y - 0.1, 1.5);
    if (e.burn) { ctx.fillStyle = `rgba(255,140,40,${0.6 + 0.3 * Math.sin(this.time * 15)})`; ctx.beginPath(); ctx.arc(e.x, e.y - h * 0.5, 0.08, 0, 7); ctx.fill(); }
    if (e.hitFlash > 0) { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(e.x, e.y - h * 0.5, 0.14, 0, 7); ctx.fill(); }
    if (e.hp < e.maxHp) bar(ctx, e.x, e.y - h - 0.08, e.hp / e.maxHp, '#a8322a');
    ctx.globalAlpha = 1;
  }

  drawHero(ctx, g, h) {
    shadow(ctx, h.x, h.y, 0.35, 0.13);
    ring(ctx, h.x, h.y, 0.38, this.ui.heroSel ? 'rgba(240,200,90,0.95)' : 'rgba(230,190,90,0.6)');
    this.drawFigure(ctx, h.def.sprite, h.x, h.y + 0.05, 1.05, { tint: '#7a1515' });
    ctx.fillStyle = '#e2b54a'; ctx.beginPath(); // crown
    const cy = h.y - 1.02;
    ctx.moveTo(h.x - 0.1, cy + 0.06); ctx.lineTo(h.x - 0.1, cy - 0.03); ctx.lineTo(h.x - 0.05, cy + 0.02); ctx.lineTo(h.x, cy - 0.05); ctx.lineTo(h.x + 0.05, cy + 0.02); ctx.lineTo(h.x + 0.1, cy - 0.03); ctx.lineTo(h.x + 0.1, cy + 0.06); ctx.fill();
    if (h.hp < h.maxHp) bar(ctx, h.x, h.y - 1.15, h.hp / h.maxHp, '#e2b54a');
  }

  drawWeather(g, dt) {
    const W = g.D.WEATHER[g.weather]; const ctx = this.ctx;
    if (W.rain) {
      ctx.strokeStyle = 'rgba(200,210,220,0.28)'; ctx.lineWidth = 1; ctx.beginPath();
      const n = Math.round(this.rain.length * W.rain), wx = g.wind.x * 0.2;
      for (let i = 0; i < n; i++) {
        const r = this.rain[i]; r.y += dt * 1.6 * r.s; r.x += dt * wx; if (r.y > 1) { r.y = 0; r.x = Math.random(); }
        const x = ((r.x % 1) + 1) % 1 * this.w, y = r.y * this.h;
        ctx.moveTo(x, y); ctx.lineTo(x - 3 + wx * 20, y + 14 * r.s);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(40,50,60,0.08)'; ctx.fillRect(0, 0, this.w, this.h);
    }
    if (W.rangeMul && W.rangeMul < 1) {
      const gr = ctx.createLinearGradient(0, 0, 0, this.h * 0.6);
      gr.addColorStop(0, 'rgba(200,205,205,0.45)'); gr.addColorStop(1, 'rgba(200,205,205,0)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, this.w, this.h * 0.6);
    }
    // vignette
    const v = ctx.createRadialGradient(this.w / 2, this.h / 2, Math.min(this.w, this.h) * 0.35, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.75);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, this.w, this.h);
  }
}

// ---------------------------------------------------------------- helpers
function dir(sh) { const dx = sh.tx - sh.x0, dy = sh.ty - sh.y0, d = Math.hypot(dx, dy) || 1; return [dx / d, dy / d]; }
function shadow(ctx, x, y, rx, ry) { ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); }
function bar(ctx, x, y, r, col) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(x - 0.3, y, 0.6, 0.07); ctx.fillStyle = col; ctx.fillRect(x - 0.3, y, 0.6 * Math.max(0, r), 0.07); }
function ring(ctx, x, y, r, col, dashed) { ctx.strokeStyle = col; ctx.lineWidth = 0.04; if (dashed) ctx.setLineDash([0.18, 0.12]); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
function corners(ctx, x, y, w, h) {
  const l = 0.25; ctx.strokeStyle = '#efe6cf'; ctx.lineWidth = 0.06; ctx.beginPath();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { ctx.moveTo(cx + sx * l, cy); ctx.lineTo(cx, cy); ctx.lineTo(cx, cy + sy * l); }
  ctx.stroke();
}
function drawDitch(ctx, st, g) {
  ctx.fillStyle = g.flags.has('pitch') ? 'rgba(20,15,10,0.85)' : 'rgba(45,32,20,0.8)';
  ctx.beginPath(); ctx.ellipse(st.x, st.y, 0.46, 0.2, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(140,110,70,0.7)'; ctx.lineWidth = 0.05; ctx.beginPath(); ctx.ellipse(st.x, st.y - 0.04, 0.46, 0.2, 0, Math.PI, 0); ctx.stroke();
}
function drawWallTop(ctx, st, g) {
  const r = st.hp / st.s.hp; const x = st.x - 0.5, y = st.y - 0.5;
  const isGate = st.unit === 'gate';
  ctx.fillStyle = isGate ? '#5a4128' : `rgb(${130 + 20 * r},${124 + 18 * r},${110 + 15 * r})`;
  ctx.fillRect(x, y - 0.3, 1, 1.05);
  ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(x, y + 0.6, 1, 0.15);
  if (!isGate) { ctx.fillStyle = '#9b958a'; for (let k = 0; k < 3; k++) ctx.fillRect(x + 0.05 + k * 0.34, y - 0.45, 0.22, 0.17); }
  else { ctx.strokeStyle = '#2b1d10'; ctx.lineWidth = 0.04; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + k * 0.25, y - 0.3); ctx.lineTo(x + k * 0.25, y + 0.75); ctx.stroke(); } }
  if (r < 0.66) { ctx.strokeStyle = 'rgba(30,25,20,0.8)'; ctx.lineWidth = 0.035; ctx.beginPath(); ctx.moveTo(x + 0.3, y - 0.2); ctx.lineTo(x + 0.45, y + 0.2); ctx.lineTo(x + 0.35, y + 0.5); ctx.stroke(); }
  if (r < 0.33) { ctx.beginPath(); ctx.moveTo(x + 0.7, y - 0.25); ctx.lineTo(x + 0.6, y + 0.3); ctx.stroke(); }
  if (r < 0.999) bar(ctx, st.x, st.y - 0.85, r, '#c8b46a');
}
function drawWallBase(x, X, Y, T) { x.fillStyle = 'rgba(40,35,30,0.5)'; x.fillRect(X, Y + T * 0.8, T, T * 0.25); }
function drawTrees(x, X, Y, T, rnd) {
  for (let k = 0; k < 4; k++) {
    const cx = X + rnd() * T, cy = Y + rnd() * T, r = T * (0.3 + rnd() * 0.25);
    const gr = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
    gr.addColorStop(0, `rgb(${70 + rnd() * 30},${70 + rnd() * 20},${40})`); gr.addColorStop(1, 'rgba(22,26,16,0.95)');
    x.fillStyle = gr; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
}
function drawHedge(x, X, Y, T, rnd) {
  for (let k = 0; k < 6; k++) {
    const cx = X + T * 0.15 + rnd() * T * 0.7, cy = Y + rnd() * T, r = T * (0.18 + rnd() * 0.12);
    x.fillStyle = `rgb(${40 + rnd() * 20},${55 + rnd() * 20},${28})`; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
  }
}
function drawHouse(x, X, Y, T, rnd) {
  // a roof seen from above: two pitches with a ridge, slates or thatch
  const thatch = rnd() < 0.5, inset = 3 + rnd() * 3;
  const base = thatch ? [128, 104, 66] : [92, 86, 84];
  x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(X + inset + 3, Y + inset + 4, T - inset * 2, T - inset * 2);
  x.fillStyle = `rgb(${base[0] + 18},${base[1] + 14},${base[2] + 10})`; x.fillRect(X + inset, Y + inset, T - inset * 2, (T - inset * 2) / 2);
  x.fillStyle = `rgb(${base[0] - 22},${base[1] - 20},${base[2] - 16})`; x.fillRect(X + inset, Y + T / 2, T - inset * 2, (T - inset * 2) / 2);
  x.strokeStyle = 'rgba(30,22,15,0.5)'; x.lineWidth = 1;
  for (let k = 1; k < 5; k++) { const yy = Y + inset + k * (T - inset * 2) / 5; x.beginPath(); x.moveTo(X + inset, yy); x.lineTo(X + T - inset, yy); x.stroke(); }
  x.strokeStyle = 'rgba(20,14,8,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + inset, Y + T / 2); x.lineTo(X + T - inset, Y + T / 2); x.stroke();
}
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
