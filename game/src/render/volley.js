// Use the simulated arc and its tangent to draw shafts, fletching and a brief
// motion trail. Paths are batched so a full volley only costs a few strokes.
export function drawVolley(ctx, g, art) {
  if (!g.shots.length) return;
  const shafts = new Path2D(), fletch = new Path2D(), wakes = new Path2D();
  const shadow = new Path2D(), flaming = new Path2D();
  for (const sh of g.shots) {
    if (sh.t < 0) continue;
    const x = sh.x, y = sh.y - sh.h;
    if (sh.arrowId === 'gunstone') {
      ctx.beginPath(); ctx.ellipse(x, sh.y, .17, .08, 0, 0, 7); ctx.fillStyle = '#160e0966'; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, .16, 0, 7); ctx.fillStyle = '#2b2825'; ctx.fill();
      ctx.beginPath(); ctx.arc(x - .05, y - .05, .07, 3.2, 5.1); ctx.strokeStyle = '#948877'; ctx.lineWidth = .035; ctx.stroke();
      continue;
    }
    const dx = sh.tx - sh.x0, dy = sh.ty - sh.y0;
    const vy = dy - 4 * sh.peak * (1 - 2 * (sh.p || 0));
    const scale = (sh.arrowId === 'bolt' ? .27 : .43) / (Math.hypot(dx, vy) || 1);
    const u = dx * scale, v = vy * scale;
    const sx = x - u, sy = y - v;
    shadow.moveTo(x, sh.y); shadow.lineTo(x - dx * .06, sh.y - dy * .06);
    shafts.moveTo(sx, sy); shafts.lineTo(x, y);
    fletch.moveTo(sx, sy); fletch.lineTo(x - u * .75, y - v * .75);
    wakes.moveTo(sx, sy); wakes.lineTo(sx - u * 1.2, sy - v * 1.2);
    if (sh.a.burn) {
      ctx.drawImage(art.warm, x - .39, y - .39, .78, .78);
      flaming.moveTo(x, y); flaming.lineTo(x - u * .6, y - v * .6);
    }
  }
  ctx.save(); ctx.lineCap = 'round';
  ctx.lineWidth = .05; ctx.strokeStyle = '#180f093d'; ctx.stroke(shadow);
  ctx.lineWidth = .024; ctx.strokeStyle = '#fff1c960'; ctx.stroke(wakes);
  ctx.lineWidth = .06; ctx.strokeStyle = '#1c120c'; ctx.stroke(shafts);
  ctx.lineWidth = .023; ctx.strokeStyle = '#b19366'; ctx.stroke(shafts);
  ctx.lineWidth = .053; ctx.strokeStyle = '#fff3d4'; ctx.stroke(fletch);
  ctx.lineWidth = .067; ctx.strokeStyle = '#ffab3b'; ctx.stroke(flaming);
  ctx.lineWidth = .024; ctx.strokeStyle = '#fff2a4'; ctx.stroke(flaming);
  ctx.restore();
}

export function impact(ctx, x, y, flash, steel) {
  const p = Math.min(1, flash * 7);
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = steel ? '#ffe59d' : '#d59b68'; ctx.lineWidth = .042;
  ctx.globalAlpha = Math.sqrt(p);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4 + x * 2, dx = Math.cos(a), dy = Math.sin(a);
    const s = (.3 + (i % 3) * .1) * (1 - p);
    ctx.moveTo(x + dx * s, y + dy * s); ctx.lineTo(x + dx * (s + .16), y + dy * (s + .16));
  }
  ctx.stroke(); ctx.restore();
}

export function drawEffects(ctx, g, art) {
  const wind = g.wind.x;
  for (const ef of g.effects) {
    const { x, y } = ef, p = ef.t / ef.max, t = ef.max - ef.t;
    ctx.save();
    if (ef.kind === 'dust') {
      ctx.globalAlpha = p * .88;
      for (let i = 0; i < 6; i++) {
        const d = .4 + t * (i % 3 + 1) * .65;
        ctx.drawImage(art.grit, x + Math.cos(i * 2.4) * t + wind * t - d/2, y - t * (i % 3) * .52 - d/2, d, d);
      }
    } else if (ef.kind === 'embers' || ef.kind === 'fire') {
      const blaze = ef.kind === 'fire';
      const d = blaze ? 2.5 : 1.1;
      ctx.globalAlpha = Math.min(1, p * 3) * (blaze ? .9 : .48);
      ctx.drawImage(art.warm, x - d/2, y - d * .54, d, d);
      for (let i = 0; i < (blaze ? 12 : 5); i++) {
        const a = (t * (1.6 + i * .05) + i * .38) % 1;
        const fx = x + .42 * Math.sin(i * 2.4) + a * wind * .5;
        const fy = y - a * (blaze ? .66 : .36) + .12;
        ctx.globalAlpha = Math.min(1, p * 3) * (1 - a);
        ctx.fillStyle = i % 2 ? '#ff9129' : '#fff7aa';
        ctx.beginPath(); ctx.ellipse(fx, fy, .036, blaze ? .18 * (1-a) + .04 : .05, -wind + Math.sin(i+t * 5) * .24, 0, 7); ctx.fill();
      }
    }
    ctx.restore();
  }
}
