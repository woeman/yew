// Preparation aid for the field camera. Use existing tapField only on release.
// Screen coordinates are CSS pixels. The glass reads from the backing store.
let aimTouch = null;

function canAim(g, r) {
  return g && g.phase === 'build' && !g.paused && !g.pendingDecision &&
    view.screen === 'battle' && view.cam === 'field' && !view.layer && !view.sheet &&
    g.side !== 'french-attack' && r.ui.placing && !r.ui.aim && !r.ui.heroSel && !r.ui.moving;
}

function aimLive(a, g, r) {
  return a && a.g === g && canAim(g, r) && a.unit === r.ui.placing &&
    a.stage === g.stageIndex && a.wave === g.waveIndex && !a.cancelled;
}

function aimPoint(e) {
  const b = canvas.getBoundingClientRect();
  return R.toWorld(e.clientX - b.left, e.clientY - b.top);
}

function aimHero(g, x, y) {
  return g.hero && g.hero.down <= 0 && Math.hypot(g.hero.x - x, g.hero.y + .3 - y) < .6;
}

function aimTrack(a, e, finish) {
  const p = aimPoint(e), g = a.g;
  a.out = p.x < 0 || p.y < 0 || p.x >= g.W || p.y >= g.H;
  if (a.out) return;
  // A release that jumps a tile without any sampled drag should never buy it.
  if (finish && Math.hypot(p.x - a.last.x, p.y - a.last.y) > Math.max(.76, 14 / R.s)) {
    a.cancelled = true; return;
  }
  a.last = p;
  if (!a.drag && Math.hypot(e.clientX - a.px, e.clientY - a.py) < Math.min(19, Math.max(12, .68 * R.s))) return;
  a.drag = true;
  // Hold the present cell at a shared edge, then follow a deliberate move.
  const margin = Math.min(5 / R.s, .2);
  for (const k of ['x','y']) if (p[k] < a[k] - margin || p[k] >= a[k] + 1 + margin) a[k] = Math.floor(p[k]);
}

function aimQuote(a) {
  const {g, unit, x, y} = a;
  const s = g.sAt[idx(g, x, y)];
  const hero = aimHero(g, x + .5, y + .5) || (!a.drag && aimHero(g, a.first.x, a.first.y));
  if (a.out) return { ok:false, why:'Release to cancel' };
  if (hero || s?.unit === unit) {
    const original = !a.drag && (hero ? aimHero(g, a.first.x, a.first.y) : true);
    return { ok:false, inspect:original, why:original ? (hero ? 'Select commander' : 'Inspect ' + (g.mode.unitNames?.[unit] || s.def.name).toLowerCase()) : 'Occupied' };
  }
  return Y.canPlace(g, unit, x, y);
}

function bindAim() {
  const cancel = () => { aimTouch = null; };
  addEventListener('blur', cancel);
  addEventListener('resize', cancel);
  addEventListener('pagehide', cancel);
  document.addEventListener?.('visibilitychange', cancel);
  addEventListener('keydown', e => { if (e.key === 'Escape') cancel(); });
  addEventListener('pointerdown', e => {
    if (aimTouch && e.pointerId !== aimTouch.id) aimTouch.cancelled = true;
  }, true);
  canvas.addEventListener('contextmenu', e => {
    if (aimTouch) { e.preventDefault(); cancel(); }
  });
  canvas.addEventListener('pointerdown', e => {
    if (!canAim(G, R)) return;
    e.stopImmediatePropagation();
    if (e.button !== 0 || e.isPrimary === false || aimTouch) {
      if (aimTouch) aimTouch.cancelled = true;
      return;
    }
    const p = aimPoint(e);
    if (p.x < 0 || p.y < 0 || p.x >= G.W || p.y >= G.H) return;
    R.ui.ghost = null;
    aimTouch = { g:G, unit:R.ui.placing, id:e.pointerId, stage:G.stageIndex, wave:G.waveIndex,
      x:Math.floor(p.x), y:Math.floor(p.y), first:p, last:p, px:e.clientX, py:e.clientY };
    try { canvas.setPointerCapture?.(e.pointerId); } catch { cancel(); }
  }, true);
  for (const name of ['pointercancel','lostpointercapture']) canvas.addEventListener(name, e => {
    if (aimTouch?.id === e.pointerId) cancel();
  }, true);
  for (const name of ['pointermove','pointerup']) canvas.addEventListener(name, e => {
    const a = aimTouch;
    if (!a || a.id !== e.pointerId) return;
    e.stopImmediatePropagation();
    if (!aimLive(a, G, R)) return cancel();
    aimTrack(a, e, name === 'pointerup');
    if (name !== 'pointerup') return;
    cancel();
    if (a.out || a.cancelled) return;
    const quote = aimQuote(a);
    if (quote.inspect) return tapField(a.first.x, a.first.y);
    if (!quote.ok) return toast(quote.why);
    tapField(a.x + .5, a.y + .5);
    R.ui.ghost = null;
  }, true);
}

// Read the real range without creating a unit, rolling a name or consuming a reserve.
function aimRange(g, unit, x, y, reserve) {
  const probe = {unit, i:idx(g, x, y), def:g.D.UNITS[unit], upgrades:reserve?.upgrades || {}};
  Y.refreshStats(g, probe);
  const attack = probe.s.attack;
  if (attack?.kind === 'bow') return Y.structRange(g, probe);
  return attack?.range || probe.s.repair?.range || 0;
}

function drawAim(c, g, r) {
  const a = aimTouch;
  if (!aimLive(a, g, r)) return;
  const {unit, x, y} = a, quote = aimQuote(a);
  const reserve = g.reserve.find(s => s.unit === unit);
  const cost = reserve ? 'Free' : Y.unitCost(g, unit) + ' silver';
  const label = g.mode.unitNames?.[unit] || g.D.UNITS[unit].short || g.D.UNITS[unit].name;
  const range = quote.ok ? aimRange(g, unit, x, y, reserve) : 0;
  const status = quote.ok ? 'Release to place' + (range ? '  ·  ' + 'Range ' + range.toFixed(1) : '') : quote.why;
  const spot = r.toScreen(x + .5, y + .5), s = r.s;
  const top = r.pad.top, bottom = r.h - r.pad.bottom;
  const light = quote.ok || quote.inspect, ink = light ? '#ffe8ad' : '#ffb9a2';
  const circle = (x, y, radius) => { c.beginPath(); c.arc(x, y, radius, 0, 2 * Math.PI); };
  c.save();
  c.beginPath(); c.rect(0, top, r.w, bottom - top); c.clip();
  if (!a.out) {
    c.save();
    c.beginPath(); c.rect(r.ox, r.oy, g.W * s, g.H * s); c.clip();
    if (range) {
      circle(spot.x, spot.y, s * range);
      c.fillStyle = 'rgba(255,220,141,.085)'; c.fill();
      c.lineWidth = 3; c.strokeStyle = '#21150ec7'; c.stroke();
      c.setLineDash([5, 3]); c.lineWidth = 1.5; c.strokeStyle = '#fce0a1'; c.stroke(); c.setLineDash([]);
    }
    c.translate(spot.x, spot.y);
    const d = s * .46;
    c.fillStyle = light ? '#f8cd6749' : '#8f170fbc'; c.fillRect(-d,-d,2*d,2*d);
    c.beginPath();
    for (const dx of [-d,d]) for (const dy of [-d,d]) {
      c.moveTo(.27*dx,dy); c.lineTo(dx,dy); c.lineTo(dx,.27*dy);
    }
    if (!light) {
      c.moveTo(-.43*d,-.43*d); c.lineTo(.43*d,.43*d);
      c.moveTo(.43*d,-.43*d); c.lineTo(-.43*d,.43*d);
    } else { c.moveTo(-1,0); c.lineTo(1,0); }
    c.strokeStyle = '#201008'; c.lineWidth = 3; c.stroke();
    c.strokeStyle = ink; c.lineWidth = 1.4; c.stroke();
    c.restore();
  }
  // Float above the finger, or below when close to the north edge of the map.
  const width = Math.min(252, r.w - 12), height = 64;
  const left = Math.max(6, Math.min(spot.x - width/2, r.w - width - 6));
  const above = spot.y - top >= height + 62 || spot.y > (top + bottom) / 2;
  const y0 = Math.max(top + 4, Math.min(bottom - height - 4, spot.y + (above ? -height - 56 : 56)));
  c.translate(left, y0);
  const gold = c.createLinearGradient(0, 0, 0, height);
  gold.addColorStop(0,'#ffe3a3'); gold.addColorStop(.47,'#8c5929'); gold.addColorStop(1,'#e2b061');
  const leather = c.createLinearGradient(0,0,0,height);
  leather.addColorStop(0,light ? '#3e281c' : '#6d221c'); leather.addColorStop(1,'#140d0a');
  c.shadowBlur = 9; c.shadowOffsetY = 3; c.shadowColor = '#050403ce';
  c.beginPath(); c.moveTo(32,1); c.lineTo(width-9,1); c.lineTo(width-1,9); c.lineTo(width-1,55);
  c.lineTo(width-9,63); c.lineTo(32,63); c.arc(32,32,31,Math.PI/2,3*Math.PI/2); c.closePath();
  c.fillStyle = leather; c.fill(); c.shadowColor = 'transparent';
  c.lineWidth = 1.4; c.strokeStyle = gold; c.stroke();
  circle(32,32,27); c.fillStyle = '#181209'; c.fill();
  if (!a.out) {
    const size = 1.86 * s * r.dpr;
    c.save(); circle(32,32,25); c.clip();
    c.drawImage(r.c,spot.x*r.dpr-size/2,spot.y*r.dpr-size/2,size,size,7,7,50,50);
    if (quote.ok && r.A?.orders) {
      const i=['archers','stakes','billmen','ditch','cart','crossbows','garrison','masons'].indexOf(unit)+4;
      if(i>=4){
        const t=r.A.orders.width/4;
        c.save();c.globalAlpha=.85;c.beginPath();circle(32,32,14);c.clip();
        c.drawImage(r.A.orders,i%4*t+1,Math.floor(i/4)*t+1,t-2,t-2,18,18,28,28);c.restore()
      }
    }
    c.restore();
  } else {
    c.beginPath(); c.moveTo(23,23); c.lineTo(41,41); c.moveTo(23,41); c.lineTo(41,23);
    c.strokeStyle = ink; c.lineWidth = 2; c.stroke();
  }
  circle(32,32,26); c.lineWidth = 1.5; c.strokeStyle = gold; c.stroke();
  circle(32,32,29); c.lineWidth = .65; c.stroke();
  const body = width - 81;
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#fff0d0';
  c.font = '18px Fell, Georgia, serif';
  c.fillText(label, 67, 20, body - 60);
  if (!quote.inspect) {
    c.textAlign = 'right'; c.fillStyle = '#ffd990'; c.font = '600 13px Cinzel, Georgia, serif';
    c.fillText(cost, width - 14, 20, 60);
  }
  c.fillStyle = gold; c.fillRect(67,31,body,.85);
  c.textAlign = 'left'; c.fillStyle = ink; c.font = '15px Fell, Georgia, serif';
  if(range){
    c.fillText('Release to place',67,45,body-68);
    c.fillStyle='#f2cd8a';c.font='600 11px Cinzel, Georgia, serif';c.textAlign='right';
    c.fillText('Range '+range.toFixed(1),width-14,45,63)
  }else c.fillText(status,67,45,body);
  c.restore();
}
