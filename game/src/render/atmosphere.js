// Painterly layers in map coordinates. Large textures are cached when the map
// changes. A low resolution mud mask interpolates the simulation's tile values.
function layer(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c.getContext('2d');
}

function softSpot(centre, edge) {
  const c = layer(96, 96);
  const v = c.createRadialGradient(48, 48, 0, 48, 48, 48);
  v.addColorStop(0, centre); v.addColorStop(1, edge);
  c.fillStyle = v; c.fillRect(0, 0, 96, 96);
  return c.canvas;
}

export class Atmosphere {
  constructor() {
    this.mist = softSpot('rgba(227,229,212,0.6)', 'rgba(227,229,212,0)');
    this.warm = softSpot('rgba(255,165,67,0.68)', 'rgba(255,112,28,0)');
    this.grit = softSpot('rgba(202,184,152,0.7)', 'rgba(116,98,79,0)');
    this.storm = Array.from({ length: 192 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random() * 0.7 }));
    this.motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.time = 0;
  }

  prepare(g, terrain) {
    this.mud = layer(g.W, g.H);
    this.mud.fillStyle = '#22190f';
    this.lastMud = -Infinity;
    // Echo the landscape beyond the playable edge under a dark glaze. No
    // extra game cells are exposed. The gilt hairline marks the actual limit.
    const c = layer(terrain.width / 3, terrain.height / 3);
    const w = c.canvas.width, h = c.canvas.height;
    c.drawImage(terrain, 0, 0, w, h);
    c.fillStyle = 'rgba(12,13,11,.56)'; c.fillRect(0, 0, w, h);
    this.edge = c.canvas;
  }

  ground(r, g, dt) {
    const { ctx, terrain, s } = r, { W, H } = g;
    if (!this.motion.matches && !g.paused) this.time += dt;
    const ox = r.ox / s, oy = r.oy / s;
    const width = r.w / s, height = r.h / s;
    const mx = Math.max(ox, width - ox - W), my = Math.max(oy, height - oy - H);
    if (mx > 0 || my > 0) {
      ctx.fillStyle = '#171610'; ctx.fillRect(-ox, -oy, width, height);
      if (mx > 0) {
        const side = Math.max(W, mx);
        ctx.save(); ctx.scale(-1, 1);
        ctx.drawImage(this.edge, 0, 0, side, H);
        ctx.drawImage(this.edge, -W - side, 0, side, H);
        ctx.restore();
      }
      if (my > 0) {
        ctx.save(); ctx.scale(1, -1);
        ctx.drawImage(this.edge, 0, 0, W, H);
        ctx.drawImage(this.edge, 0, -2 * H, W, H);
        ctx.restore();
      }
    }
    ctx.drawImage(terrain, 0, 0, W, H);

    if (g.t < this.lastMud || g.t - this.lastMud > .25 || this.tileRef !== g.mud) {
      const m = this.mud;
      this.tileRef = g.mud; this.lastMud = g.t;
      m.clearRect(0, 0, W, H); this.hasMud = false;
      for (let i = 0; i < g.mud.length; i++) {
        if (g.mud[i] < .035) continue;
        this.hasMud = true; m.globalAlpha = g.mud[i] * .46;
        m.fillRect(i % W, Math.floor(i / W), 1, 1);
      }
    }
    if (this.hasMud) ctx.drawImage(this.mud.canvas, 0, 0, W, H);
    ctx.fillStyle = 'rgba(214,221,207,0.21)';
    ctx.beginPath();
    for (let i = 0; i < g.mud.length; i++) {
      const m = g.mud[i]; if (m < .45 || i % 3 === 1) continue;
      const x = (i % W) + .25 + (i * 17 % 23) * .022, y = Math.floor(i / W) + .3 + (i % 7) * .07;
      ctx.moveTo(x, y); ctx.ellipse(x, y, (m - .4) * .56, (m - .4) * .12, Math.sin(i) * .36, 0, 7);
    }
    ctx.fill();

    // Cool the soil before the figures are painted, so the archers and their
    // equipment stay legible even during the night assault.
    const dark = 1 - Math.min(1, g.light ?? 1);
    const wet = g.D.WEATHER[g.weather].wet || 0;
    const haze = ctx.createLinearGradient(0, 0, W * .26, H);
    haze.addColorStop(0, dark > .3 ? 'rgba(237,153,98,.36)' : 'rgba(192,199,187,.23)');
    haze.addColorStop(.5, wet ? 'rgba(78,99,106,.04)' : 'rgba(245,192,98,.05)');
    haze.addColorStop(1, 'rgba(49,27,12,.25)');
    ctx.fillStyle = haze; ctx.fillRect(0, 0, W, H);
    if (dark > .02) {
      ctx.fillStyle = 'rgba(9,20,45,' + dark * .87 + ')'; ctx.fillRect(-ox, -oy, width, height);
    }
    if (mx > .12 || my > .12) {
      ctx.lineWidth = 1 / s; ctx.strokeStyle = 'rgba(211,178,115,.48)';
      ctx.strokeRect(0, 0, W, H);
    }
    // Inlaid boundary under the last line. A small pennon marks each approach
    // in the planning phase, also when the road enters in separated lanes.
    const line = (i, y, color, entry) => {
      const l = i % W; let end = i;
      while (end % W < W - 1 && g.tiles[end+1] === g.tiles[i]) end++;
      const right = end % W + 1, mid = (l + right) / 2;
      ctx.beginPath(); ctx.moveTo(l + .06, y); ctx.lineTo(right - .06, y);
      ctx.lineWidth = .1; ctx.strokeStyle = '#20130eb3'; ctx.stroke();
      ctx.lineWidth = .042; ctx.strokeStyle = color; ctx.stroke();
      const h = entry ? .37 : -.24;
      ctx.beginPath(); ctx.moveTo(mid - .29, y); ctx.lineTo(mid, y + h); ctx.lineTo(mid + .29, y);
      ctx.closePath(); ctx.fillStyle = entry ? '#892b20' : '#182e41'; ctx.fill(); ctx.stroke();
    };
    for (const i of g.goals) if (!(i % W) || g.tiles[i - 1] !== g.tiles[i]) line(i, Math.floor(i / W) + .55, '#f3d291', false);
    if (g.phase === 'build') for (const i of g.spawns.main || []) {
      if (!(i % W) || g.tiles[i - 1] !== g.tiles[i]) line(i, Math.floor(i / W) + .22, '#d9b27b', true);
    }
  }

  weather(r, g, dt) {
    const { ctx, w, h } = r;
    const wet = g.D.WEATHER[g.weather];
    const dark = 1 - Math.min(1, g.light ?? 1);
    const rain = wet.rain || (g.weather === 'drizzle' ? .32 : 0);
    const wind = g.wind.x, fog = wet.rangeMul < 1;
    if (rain || dark > .02) {
      ctx.fillStyle = 'rgba(14,30,53,' + (dark * .22 + rain * .04) + ')';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.globalAlpha = fog ? .41 : rain ? .12 : .06;
    for (let i = 0; i < (fog ? 7 : 3); i++) {
      const t = this.time * (.06 + (i % 4) * .02);
      const x = w * ((i * 17 % 7) / 7 - .58 + .38 * Math.sin(t + 2*i) * (wind < 0 ? -1 : 1));
      const y = h * (i * .098 + .05 * Math.sin(t + i) - .08);
      ctx.drawImage(this.mist, x, y, w * 1.48, h * .38);
    }
    ctx.globalAlpha = 1;
    if (rain && !this.motion.matches) {
      const count = Math.round(rain * this.storm.length);
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        for (let i = k; i < count; i += 2) {
          const a = this.storm[i], v = a.s * (k ? 1.52 : .94);
          if (!g.paused) {
            a.y = (a.y + dt * v) % 1;
            a.x = (a.x + 1 + dt * v * wind * .53) % 1;
          }
          const x = a.x * w, y = a.y * h;
          ctx.moveTo(x, y); ctx.lineTo(x + v * 10 * wind * .53 * w/h, y + v * 10);
        }
        ctx.lineWidth = k ? .9 : .6;
        ctx.strokeStyle = k ? 'rgba(220,231,238,.27)' : 'rgba(220,231,238,.21)'; ctx.stroke();
      }
    }
    // The vignette is independent of scale and only needs painting once.
    if (!this.vignette) {
      const c = layer(128, 192);
      c.scale(128, 192);
      const v = c.createRadialGradient(.5, .48, .3, .5, .48, .75);
      v.addColorStop(0, 'rgba(9,7,4,0)'); v.addColorStop(1, 'rgba(9,7,4,.53)');
      c.fillStyle = v; c.fillRect(0, 0, 1, 1); this.vignette = c.canvas;
    }
    ctx.drawImage(this.vignette, 0, 0, w, h);
  }
}
