// "Watch me play", played from end to end without a page: every chapter of every style must finish, keep to the rules
// and keep the camera above the ground. The drawing is a stand-in. Run: node tests/watch.test.mjs [style] [seed]
import * as S from '../sim/battle.js';
import { STYLES, planFor, IDS } from '../watch/styles.js';
import { battleFor } from '../modes.js';
import { atLevel, FAIR } from '../data/levels.js';
import { ROADS } from '../data/campaign.js';
import { BATTLES } from '../data/battles.js';

let bad = 0;
const ok = (is, text) => { if (!is) bad++; if (!is || /:$|^#/.test(text) || verbose) console.log(is ? 'ok  ' : 'FAIL', text); };
const only = process.argv[2], seed = +process.argv[3] || 5, verbose = true;

// A page that agrees to everything.
const any = (over = {}) => { const t = function () {}; Object.assign(t, over); const p = new Proxy(t, { get: (o, k) => (k in over ? over[k] : k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? undefined : k === 'then' ? undefined : (over[k] = any())), set: (o, k, v) => { over[k] = v; return true; }, apply: () => any(), construct: () => any() }); return p; };
const said = [];
globalThis.devicePixelRatio = 1; globalThis.innerWidth = 1920; globalThis.innerHeight = 1080;
globalThis.document = any({ createElement: () => { const kids = []; return any({ children: [any(), any()], isConnected: true, closest: () => null, offsetWidth: 1, append() {}, getBoundingClientRect: () => ({ width: 1920, height: 1080, left: 0, top: 0 }), decode: async () => {}, width: 1920, height: 1080, kids }); }, body: any(), fonts: undefined });
globalThis.location = { origin: 'x', pathname: '/', search: '', replace() {} };
globalThis.window = globalThis; globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
globalThis.parent = { location: { origin: 'x' }, postMessage: m => said.push(m) };
globalThis.matchMedia = () => ({ matches: true }); globalThis.ResizeObserver = class { observe() {} }; globalThis.Image = class { set src(v) {} };
let frames = []; globalThis.requestAnimationFrame = f => frames.push(f);

const { makeShow } = await import('../watch/run.js');
const { setHill } = await import('../render/ridge.js');
async function play(id, at) {
  const plan = { ...planFor(`?watch=1&style=${id}&chapter=${at}&tv=1&seed=${seed}`) }, ch = plan.chapter;
  const D = atLevel(ch.road === undefined ? battleFor(ch.mode, seed) : BATTLES[ROADS[ch.road].battle], FAIR), b = S.createBattle(D, { seed, deploy: !D.side });
  setHill(null); said.length = 0; frames = [];
  const field = any({ view: {}, scenery: any({ fire: null }), shot: null, screen: () => null }), st = { active: false, company: null, lock: null, draw: 1, held: 9, followT: 0 }, stand = any({ state: st, pace: () => 1, enter: (_, c) => { st.active = true; st.company = c; st.lock = {}; return true; }, exit: () => { st.active = false; } });
  const show = makeShow(plan); await new Promise(r => setTimeout(r, 0));
  show.start({ b, D, field, stand, battery() {} });
  const { defend } = await import('../sim/french.js');
  let t = 0, acc = 0, low = 99, gold = b.gold, rich = false, still = 0, shots = new Map(), was = '';
  const dt = 1 / 20;
  while (!show.held && t < 1500) {
    t += dt; show.tick(dt);
    for (const f of frames.splice(0)) f(t * 1000);
    acc += dt * show.pace();
    if (b.phase === 'battle' && show.fighting) while (acc >= .05) { if (D.side) defend(b, .05); S.step(b, .05); acc -= .05; } else acc = 0;
    for (const e of b.events) show.event(e); b.events.length = 0;
    show.after({ width: 1920, height: 1080 });
    if (b.gold < -.001) rich = true;
    if (field.shot && show.fighting) { low = Math.min(low, field.shot.y); if (!Number.isFinite(field.shot.x + field.shot.y + field.shot.yaw + field.shot.pitch + field.shot.fov)) still++; const n = show.note().split(' ')[1]; if (n !== was) { was = n; shots.set(n, (shots.get(n) || 0) + 1); } }
    if (Math.round(t * 20) % 4 === 0) await new Promise(r => setImmediate(r));
  }
  const end = said.at(-1)?.event;
  ok(end === 'ended', `${id} ${at} (${ch.title}): ${(t / 60).toFixed(1)} min, said ${ch.secs} s, ended after ${t.toFixed(0)} s, ${b.result || 'unfinished'} at wave ${b.wave + 1}, ${S.summary(b).men} men | ${[...shots].map(([k, n]) => k + n).join(' ')}`);
  ok(said[0]?.event === 'ready' && said.filter(m => m.event === 'chapter').length === 1, '  says it is ready, and names the chapter');
  ok(low >= 1 && !still && !rich, `  the eye stays above the ground (${low.toFixed(2)} m), and no crowns are borrowed`);
}
ok(planFor('?play=1') === null && planFor('', 'watch') !== null && planFor('?watch=1&style=campaign&tv=1').shell, 'the address is understood');
for (const id of only ? [only] : IDS) for (let i = 1; i <= STYLES[id].chapters.length; i++) await play(id, i);
console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
