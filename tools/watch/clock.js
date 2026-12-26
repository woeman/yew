// Put into the page before anything else by shoot.mjs. It takes over the page's clock, so that a slow computer with no
// graphics card can still play minutes of the game, at the right speed, and draw only the moments that are wanted.
// __run(seconds, fps) plays on; __shot is true while a frame is to be drawn. The page never knows.
(() => {
  // A frame inside the page lives by the page's clock.
  if (parent !== window && parent.__run) {
    const P = parent, mine = window.frameElement, on = fn => (...a) => { if (mine?.isConnected && typeof fn === 'function') fn(...a); };
    performance.now = () => P.performance.now(); Date.now = () => P.Date.now(); window.requestAnimationFrame = fn => P.requestAnimationFrame(on(fn)); window.cancelAnimationFrame = i => P.cancelAnimationFrame(i);
    window.setTimeout = (fn, ms, ...a) => P.setTimeout(on(fn), ms, ...a); window.setInterval = (fn, ms, ...a) => P.setInterval(on(fn), ms, ...a); window.clearTimeout = window.clearInterval = i => P.clearTimeout(i);
    Object.defineProperty(window, '__shot', { get: () => P.__shot });
    return quieten();
  }
  const real = { raf: requestAnimationFrame.bind(window), set: setTimeout.bind(window), now: performance.now.bind(performance), date: Date.now };
  let now = 0, id = 1; const frames = new Map(), timers = new Map(), t0 = real.date();
  performance.now = () => now; Date.now = () => t0 + now;
  window.requestAnimationFrame = fn => (frames.set(++id, fn), id); window.cancelAnimationFrame = i => frames.delete(i);
  window.setTimeout = (fn, ms = 0, ...a) => (timers.set(++id, { fn, a, at: now + (+ms || 0) }), id);
  window.setInterval = (fn, ms = 0, ...a) => (timers.set(++id, { fn, a, at: now + (+ms || 0), every: Math.max(4, +ms || 0) }), id);
  window.clearTimeout = window.clearInterval = i => timers.delete(i);
  const breathe = () => new Promise(ok => real.set(ok, 0));
  const step = (ms) => {
    now += ms;
    for (const [i, t] of [...timers].sort((a, b) => a[1].at - b[1].at)) { if (t.at > now || !timers.has(i)) continue; if (t.every) t.at = now + t.every; else timers.delete(i); if (typeof t.fn === 'function') t.fn(...t.a); }
    const go = [...frames.values()]; frames.clear(); for (const fn of go) fn(now);
  };
  quieten();
  function quieten() {
  // Nothing is really drawn unless it is wanted: that is what takes the time without a graphics card.
  // Pictures a page paints for itself, off the screen (the ground, for one), are always drawn.
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) { const bind = C.prototype.bindFramebuffer; C.prototype.bindFramebuffer = function (t, f) { this.__off = !!f; return bind.call(this, t, f); }; }
  for (const C of [window.WebGL2RenderingContext, window.WebGLRenderingContext]) if (C) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements', 'multiDrawArraysWEBGL']) { const f = C.prototype[k]; if (f) C.prototype[k] = function (...a) { if (window.__shot || this.__off) return f.apply(this, a); }; }
  // A copy of a picture that was not drawn is left empty, and not black.
  const copy = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (window.__shot || !(i instanceof HTMLCanvasElement)) return copy.call(this, i, ...a); };
  }
  window.__real = real; window.__shot = true; window.__now = () => now / 1000;
  window.__run = async (secs, fps = 30, most = 40000) => {
    const end = now + secs * 1000, from = real.now(); let n = 0; window.__shot = false;
    while (now < end - 1 && real.now() - from < most) { step(1000 / fps); if (window.__gentle) await new Promise(ok => real.set(ok, 12)); else if (++n % 6 === 0) await breathe(); }
    return now >= end - 1;
  };
  window.__draw = async () => { window.__shot = true; step(1000 / 30); await breathe(); };
})();
