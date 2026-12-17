export function makeRng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.disc = (rad) => { const a2 = r() * Math.PI * 2, d = Math.sqrt(r()) * rad; return [Math.cos(a2) * d, Math.sin(a2) * d]; };
  return r;
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };

export function deepClone(o) {
  if (o === null || typeof o !== 'object') return o;
  if (Array.isArray(o)) return o.map(deepClone);
  const r = {};
  for (const k in o) r[k] = typeof o[k] === 'function' ? o[k] : deepClone(o[k]);
  return r;
}

// Apply declarative effects: { 'attack.reload': ['*', 0.8], hp: ['+', 20] }
export function applyEffects(target, effects, times = 1) {
  for (const path in effects) {
    const [op, val] = effects[path];
    const keys = path.split('.');
    let o = target;
    for (let i = 0; i < keys.length - 1; i++) { if (o[keys[i]] == null) o[keys[i]] = {}; o = o[keys[i]]; }
    const k = keys[keys.length - 1];
    for (let n = 0; n < times; n++) {
      const cur = o[k] ?? (op === '*' ? 1 : 0);
      o[k] = op === '*' ? cur * val : op === '+' ? cur + val : val;
    }
  }
}

// Small binary heap keyed by priority, for Dijkstra.
export class Heap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k, p = this.p; k.push(key); p.push(pri);
    let i = k.length - 1;
    while (i > 0) {
      const j = (i - 1) >> 1;
      if (p[j] <= p[i]) break;
      [k[i], k[j]] = [k[j], k[i]]; [p[i], p[j]] = [p[j], p[i]]; i = j;
    }
  }
  pop() {
    const k = this.k, p = this.p; const top = k[0];
    const lk = k.pop(), lp = p.pop();
    if (k.length) {
      k[0] = lk; p[0] = lp; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < k.length && p[l] < p[m]) m = l;
        if (r < k.length && p[r] < p[m]) m = r;
        if (m === i) break;
        [k[i], k[m]] = [k[m], k[i]]; [p[i], p[m]] = [p[m], p[i]]; i = m;
      }
    }
    return top;
  }
}
