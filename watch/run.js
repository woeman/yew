// Yew • "watch me play": the game plays itself and a camera goes about the field. The player inside is watch/bot.js, the
// shots are watch/shots.js, and what to play is watch/styles.js. play.js lends it the battle, the field and the clock.
import * as S from '../sim/battle.js';
import * as H from '../sim/choices.js';
import * as F from '../sim/french.js';
import * as C from '../campaign.js';
import { ROADS, CROSSING } from '../data/campaign.js';
import { MARCH_1346, ROUTE_1346, FRENCH_1346 } from '../data/march1346.js';
import { ROUTE, FRENCH } from '../road.js';
import { makeMap, smooth, LANDS } from '../render/map.js';
import { livingPicture } from '../render/living.js';
import { makeOpening } from '../opening.js';
import { drawUp, council, orders, marshal, hurry } from './bot.js';
import { makeShots, survey, clear, aim, seen, mix, ease } from './shots.js';
import { tell, listen } from './tell.js';

const { min, max, hypot, floor } = Math;
const el = (tag, id) => { const e = document.createElement(tag); if (id) e.id = id; return e; };
const scene = art => new URL(/^crecy-/.test(art) ? `../assets/loading/${art}.jpg` : `../assets/road/scenes/${art}.webp`, import.meta.url).href;

// The army that comes to a battle of the campaign: every earlier battle is really fought, unseen, by the same player.
// A battle that is lost is fought again with its stragglers, as in the game (campaign.js, regroup).
export function* armyFor(chapter, seed) {
  for (let life = 0; ; life++) {
    const c = C.newCampaign(seed + life * 977); let lost = false;
    while (!lost) {
      const road = C.roadOf(c);
      road.steps.forEach((s, i) => { c.step = i; C.arrive(c, s); if (s.choice) C.choose(c, s.choice, 0); });
      if (c.chapter >= chapter) { c.stage = 'battle'; return c; }
      const D = C.battleOf(c), b = S.createBattle(D, { seed: seed + c.chapter * 31 + (c.tries || 0) * 7 + life, deploy: true });
      S.muster(b, C.hostOf(c)); for (const s of drawUp(b, 'line')) s.go(); b.phase = 'between';
      while (b.phase !== 'over') { hurry(b, { most: 160 }); yield; }
      if (b.result === 'victory') C.settle(c, b); else if (!C.regroup(c)) lost = true;
    }
  }
}

export function makeShow(plan) {
  const root = el('div', 'watch'), art = el('div', 'w-art'), chart = el('div', 'w-map'), blend = el('canvas', 'w-blend'), dark = el('i', 'w-dark'), say = el('p', 'w-say');
  say.append(el('small'), el('b')); chart.hidden = true; root.append(chart, art, blend, dark, say); document.body.append(root); document.body.classList.add('watching');
  const chapter = plan.chapter, french = chapter.mode === 'french', tall = () => innerWidth / innerHeight < .9;
  let seedR = plan.seed * 7919 % 2147483647; const r = () => ((seedR = seedR * 48271 % 2147483647) - 1) / 2147483646;

  let tick = 0, held = false, covered = true, over = false, on = null;       // on: what play.js lent
  const waits = [];
  const until = fn => new Promise(ok => waits.push([fn, ok])), sleep = sec => { const t = tick + sec; return until(() => tick >= t); };
  // ---------------------------------------------------------------- words, dark and dissolves
  let sayT = 0, darkness = 1, darkTo = 1, darkBy = 2, mixing = 0, mixBy = 2, want = null;
  function speak(big, small = '', sec = 3.8) { say.children[0].textContent = small; say.children[1].textContent = big; say.classList.add('on'); sayT = sec; }
  const shade = (to, sec = .5) => { darkTo = to; darkBy = 1 / max(.05, sec); return until(() => darkness === to); };

  // ---------------------------------------------------------------- paintings and the map
  async function painting(name, move = !/^crecy-/.test(name)) {
    const box = el('div'), img = el('img'); img.alt = ''; box.append(img); box.classList.toggle('square', /^crecy-/.test(name)); img.src = scene(name);
    try { await img.decode(); } catch { return null; }
    art.append(box); void box.offsetWidth; box.classList.add('on');
    const live = move ? livingPicture(box, img) : null; live?.show(name, scene('moving/' + name));
    return { off() { box.classList.remove('on'); sleep(1).then(() => { live?.end(); box.remove(); }); } };
  }
  let firstArt = null;
  for (const pic of [...(chapter.map || []).map(m => m[2]), ...(chapter.rest || []).map(m => m?.[0])]) if (pic) new Image().src = scene(pic);
  const opened = painting(chapter.first, false).then(p => { firstArt = p; darkTo = 0; darkBy = 1.4; if (!on) step0(); });
  // Until the field is built there is no game clock, so the first painting is uncovered by a clock of its own.
  function step0() { if (on || over) return; const from = performance.now(); const go = now => { if (on || over) return; darkness = max(0, 1 - (now - from) / 700); dark.style.opacity = darkness; requestAnimationFrame(go); }; requestAnimationFrame(go); }
  opened.then(() => tell('ready', { game: 'yew', style: plan.id, seconds: plan.seconds }));

  async function journey() {
    const old = chapter.mode === 'crecy', land = LANDS[old ? 1346 : 1415], route = old ? ROUTE_1346 : ROUTE, foes = old ? FRENCH_1346 : FRENCH, places = land.places;
    const steps = old ? MARCH_1346 : [...ROADS[max(0, chapter.road - 1)].steps, ...ROADS[chapter.road].steps];
    chart.hidden = false;
    const way = smooth(route.map(p => (p.length === 1 ? places[p[0]] : p))), where = key => way.stops[route.findIndex(p => p[0] === key)], map = makeMap(chart, way, land);
    const prev = old ? 'caen' : chapter.road ? ROADS[chapter.road - 1].steps.at(-1).at : 'harfleur';
    map.state.pos = where(prev); map.state.chapter = chapter.road || 0;
    route.forEach((p, i) => { if (p.length === 1 && way.stops[i] <= map.state.pos) map.state.seen.add(places[p[0]][2]); });
    let here = map.state.pos;
    for (const [key, mood, pic] of chapter.map) {
      const flying = key !== 'crossing' && where(key);
      if (firstArt) await sleep(3);
      const sail = key === 'crossing' ? new Promise(ok => map.crossing(CROSSING.date.toUpperCase(), CROSSING.title, ok)) : map.go(flying, { french: foes[key], here: places[key][2], mood });
      firstArt?.off(); firstArt = null; chart.classList.add('on');
      if (key === 'crossing') { await Promise.race([sail, sleep(9)]); continue; }
      for (const s of steps) for (const v of s.at === key ? [...(s.via || []), key] : []) map.state.seen.add(places[v][2]);
      const step = steps.filter(s => s.at === key).at(-1);
      await sleep((Math.abs(flying - here) > 1 ? min(5.2, 2 + (flying - here) / 60) : 1.1) + 1.3); here = flying;
      if (!pic) continue;
      const p = await painting(pic); if (!p) continue;
      const tale = (old ? MARCH_1346 : ROADS.flatMap(o => o.steps)).find(s => s.art === pic) || step;
      if (tale) speak(tale.title, tale.date, 3.6);
      await sleep(5.4);
      if (pic === chapter.map.at(-1)[2]) { firstArt = p; return; }
      p.off();
    }
  }

  // ---------------------------------------------------------------- the camera
  let shots = null, shot = null, shotT = 0, s = null, seeT = 0, slow = 0, slowAt = -99, last = false, bow = null;
  // Changes shot. `soft`: seconds for one picture to melt into the next; 0 is a plain cut.
  function cut(make, soft = .55) { want = { make, soft }; }
  const turn = (name, ...more) => cut(() => shots.next(s, name, ...more));
  const scenes = (make, soft = .8) => cut(make, soft);
  // The picture just drawn, kept on a sheet of its own.
  function still(canvas) {
    const w = blend.width = min(1920, canvas.width), h = blend.height = Math.round(w * canvas.height / canvas.width);
    try { blend.getContext('2d').drawImage(canvas, 0, 0, w, h); return true; } catch { return false; }
  }
  function swap(canvas) {
    const { make, soft } = want; want = null;
    if (soft > 0 && shot) {
      mixing = still(canvas) ? 1 : 0; mixBy = 1 / soft;
    }
    const next = make(); if (!next) return; shot = next; shotT = 0;
    if (bow && next.name !== 'bow') { on.stand.exit(); bow = null; }
  }
  function pose(dt) {
    if (!shot || bow) { on.field.shot = bow ? null : on.field.shot; return; }
    const [e, a, fov, roll] = shot.pose(shotT, dt, s); clear(on.b, e);
    // The lift over an obstacle comes and goes gently.
    shot.y = shot.y === undefined ? e[1] : shot.y + (e[1] - shot.y) * (1 - Math.exp(-dt * 7)); e[1] = max(shot.y, 1);
    const q = on.field.shot = aim(e, a, fov, roll);
    Object.assign(on.field.view, { x: q.x - Math.sin(q.yaw) * 14, z: q.z - Math.cos(q.yaw) * 14, dist: 22 + q.y * 1.4 });      // where the ground shakes and the mist rises
  }

  // ---------------------------------------------------------------- the battle, as the camera follows it
  const fallen = [], fell = e => { if (e.type === 'death') { fallen.push({ x: e.x, z: e.z }); if (fallen.length > 90) fallen.shift(); } };
  let fighting = false, empty = 0, brain = 0, waveT = 0, lastMood = '';
  function direct(dt) {
    waveT += dt; const age = shotT, mood = shots.mood(s), T = shots.temper;
    if (on.b.t >= brain) { brain = on.b.t + 1; (french ? marshal : orders)(on.b); }
    if (bow) return archer(dt);
    if (want) return;
    const crash = mood === 'crash' && !['crash', 'stakes', 'escort'].includes(shot?.name), clash = mood === 'melee' && lastMood !== 'melee' && shot?.name !== 'duel';
    // A picture with no one left in it is not held.
    empty = shot && on.field.shot && seen(on.b, s.act, on.field.shot, innerWidth / innerHeight) < 4 ? empty + dt : 0;
    const lost = empty > .9 || shot?.hold && ((shot.name === 'stakes' || shot.name === 'crash' || shot.name === 'escort') && !s.riders && age > 2);
    if (!shot || age > shot.sec || ((crash || clash) && age > 2.6 && !shot.hold) || lost) {
      lastMood = mood;
      if (chapter.mode === 'agincourt' && plan.eye === 'bow' && age > 2 && !lastBow-- && takeBow()) return;
      cut(() => shots.next(s), crash || clash ? .16 : T.sec[0] < 5 ? .3 : .6);
    }
  }
  // How fast the battle runs for the eye: slower at a blow, quicker while they are still far off.
  function pace() {
    if (!fighting || !shot || !s) return 1;
    if (bow) return on.stand.pace() * 1.05;
    let k = shot.pace * shots.temper.pace * (slow > 0 ? .32 : 1);
    if (slow > 0) return k;
    if (s.act.length < 5 && !on.b.pending.length) k *= 2.4; else if (shot.far && s.near > 60) k *= 1.7; else if (s.near > 118) k *= 1.6;
    if (waveT > 62) k *= 1.5;
    return min(3, k);
  }

  // ---------------------------------------------------------------- one man's own bow (fps/stand.js)
  let lastBow = 1;
  function takeBow() {
    const { b, stand } = on; if (!s.lead || s.near > 128 || s.near < 26) { lastBow = 0; return false; }
    const c = b.companies.filter(c => c.unit === 'archers' && c.men > 6 && c.state === 'line').sort((p, q) => Math.abs(p.x - s.lead.x * .7) - Math.abs(q.x - s.lead.x * .7))[floor(r() * 2)];
    if (!c) { lastBow = 1; return false; }
    cut(() => { stand.enter(b, c); bow = { t: 0, for: 19 + r() * 9, aim: .1 + r() * .35, rest: .6, none: 0 }; return { name: 'bow' }; }, .45); return true;
  }
  function archer(dt) {
    const { b, stand } = on, st = stand.state; bow.t += dt; bow.rest -= dt;
    S.callLeader(b); S.watchLeader(b);
    if (st.company.men <= 0 || st.company.state !== 'line' || (bow.t > bow.for && !st.follow && st.followT <= 0 && !st.drawing) || bow.none > 3) {
      if (!want) cut(() => { lastBow = r() < .5 ? 1 : 2; return shots.next(s); }, .45);
      return;
    }
    if (st.follow || st.followT > 0) { bow.rest = .5; return; }
    bow.none = st.lock || st.drawing ? 0 : bow.none + dt;
    if (!st.drawing) { if (st.lock && bow.rest <= 0 && s.near > 9) { stand.press(); bow.aim = r() < .8 ? .12 + r() * .35 : .8 + r() * .5; } }
    else if (st.draw >= 1 && st.held > bow.aim) { stand.release(b); bow.rest = .5 + r() * .7; }
  }

  // ---------------------------------------------------------------- the story of a chapter
  let film = null, marching = null;
  async function opening() {
    const { b, D, field } = on;
    await new Promise(done => {
      film = makeOpening({ D, seed: plan.seed, host: on.camp && C.hostOf(on.camp), field, root, brief: false, tall, onStart() {}, onGuns: on.battery, done: () => { film = null; done(); } });
      if (!film) done();
    });
  }
  async function build() {
    const { b } = on; b.phase = 'deploy';
    if (on.camp) S.muster(b, C.hostOf(on.camp));
    const steps = drawUp(b, chapter.line), army = steps.filter(p => p.unit !== 'stakes'), stakes = steps.filter(p => p.unit === 'stakes'), d = r() < .5 ? 1 : -1;
    s = survey(b);
    scenes(() => ({ name: 'muster', sec: 99, pace: 1, pose: t => { const u = min(1, t / 9); return [[d * mix(46, 14, ease(u)), mix(12, 8.5, ease(u)), mix(-26, -29, u)], [d * mix(4, -6, u), 0, mix(2, 1, u)], tall() ? 62 : 42]; } }), 0);
    await shade(0, .7); await sleep(.4);
    for (const p of army) { p.go(); await sleep(.36); }
    await sleep(.8);
    if (stakes.length) {
      let x = stakes[0].x + 3, z = stakes[0].z;
      scenes(() => ({ name: 'stakes in', sec: 99, pace: 1, pose: (t, dt) => { const to = stakes.find(p => !p.done) || stakes.at(-1); const k = 1 - Math.exp(-dt * 1.9); x += (to.x - x) * k; z += (to.z - z) * k; return [[x - 7, 2.1, z - 7.5], [x + 5, 1, z + 1.5], tall() ? 58 : 40]; } }), .7);
      await sleep(.9);
      for (const p of stakes) { p.go(); p.done = true; await sleep(.3); }
      await sleep(.7);
    }
    b.phase = 'between';
  }
  // Before a wave: what was bought is looked at, once, and briefly.
  const told = new Set(), WORDS = { yeoman: 'Yeomen', warbow: 'Heavy bows', quick: 'Quick bows', archers: 'Fresh archers', menAtArms: 'Men-at-arms', stakes: 'More stakes', arrows: 'More arrows' };
  async function parley(i, quick) {
    const { b } = on; s = survey(b);
    if (french) { if (i > 0) { turn('valley'); await sleep(4); } return; }
    const did = council(b, chapter.taste, true).filter(d => !d.company || !told.has(d.what));
    if (b.march) {
      const line = b.standard.z; marching = 0;
      cut(() => ({ name: 'march', sec: 9, pace: 1, pose: t => { const u = min(1, t / 7); return [[-31 + u * 5, 1.9 + u * 1.6, line - 8 + u * 2], [-31 + u * 5 - 20, 1.6, line - 8 - 22], tall() ? 58 : 40]; } }), .7);
      speak('Forward', '', 3); await until(() => marching === null); await sleep(1.4); return;
    }
    if (quick) return;
    const look = did.filter(d => d.company && WORDS[d.what]).slice(0, 2), one = look[0];
    if (one) { turn('company', one.company); told.add(one.what); speak(WORDS[one.what], '', 3); await sleep(4.6); }
    else { turn(r() < .5 ? 'banner' : 'behind'); await sleep(4); }
  }
  const title = i => (on.D.endless ? `Wave ${i + 1}` : on.D.waves[i].name);
  async function wave(i, named) {
    const { b, field } = on; const go = french ? F.advance(b) : S.startWave(b); if (!go) return;
    fighting = true; waveT = 0; brain = 0; lastMood = ''; lastBow = 0;
    if (field.scenery.fire) { on.battery(); }
    if (named) speak(title(i), '', 3.4);
    s = survey(b); cut(() => shots.next(s, french ? 'valley' : r() < .5 ? 'crane' : null), .6);
    await until(() => b.phase !== 'battle' || waveT > 118);
    if (b.phase === 'battle') { await shade(1, .5); await rush(() => b.phase !== 'battle'); cut(() => shots.next(s, 'sun'), 0); shade(0, .7); }
    fighting = false; if (bow) turn('behind');
  }
  // Fights on behind the dark, a slice of it to each picture.
  async function rush(done) {
    const { b } = on, kept = [], bot = french ? marshal : orders; let end = false;
    fighting = false; rushing = () => {
      hurry(b, { bot, plan: chapter, most: 90, done: () => (end = done()), sofar: ev => { for (const e of ev) if (['death', 'englishDown', 'horseDown'].includes(e.type)) { kept.push(e); fell(e); } } });
      if (end || b.phase === 'over' || done()) { b.events = kept.slice(-260); rushing = null; }
    };
    await until(() => !rushing); s = survey(b);
  }
  let rushing = null, resting = 0;
  async function play() {
    const { b, D, field } = on;
    if (chapter.map && !plan.skipTo) await journey(); else { await opened; await sleep(3.2); }
    if (on.army) { while (!on.army.done) await sleep(.02); on.camp = on.army.value; }
    tell('chapter', { title: chapter.title });
    await shade(1, .6); firstArt?.off(); firstArt = null; covered = false; chart.hidden = true; art.hidden = true;
    shots = makeShots({ b, tall, r, eye: plan.eye, fallen }); s = survey(b);
    if (!plan.skipTo) { sleep(.4).then(() => speak(chapter.title, chapter.date, 4.4)); shade(0, .8); await opening(); shade(1, .01); darkness = 1; } else darkness = 1;
    if (french) { F.command(b); const d = H.decisionFor(b); if (d) F.choose(b, d, plan.seed % 2); b.phase = 'between'; cut(() => shots.next(s, 'valley'), 0); await sleep(.1); await shade(0, .7); await sleep(1.5); }
    else await build();
    const list = chapter.show.filter(i => i >= plan.skipTo), end = list.at(-1);
    while (b.phase !== 'over' && b.wave < end) {
      const i = b.wave + 1;
      if (!list.includes(i)) {
        await shade(1, .5);
        // Several waves go by behind a painting.
        const rest = chapter.rest?.[resting++], pic = rest && await painting(rest[0]);
        if (pic) { art.hidden = false; covered = true; await shade(0, .7); speak(rest[1], '', 3.4); }
        await Promise.all([rush(() => b.phase === 'between' && list.includes(b.wave + 1)), pic && sleep(4.6)]);
        if (pic) { await shade(1, .5); pic.off(); art.hidden = true; covered = false; }
        if (b.phase === 'over') { shade(0, .8); break; }
        cut(() => shots.next(s, 'calm'), 0); await sleep(.15); shade(0, .8);
        await parley(b.wave + 1); await wave(b.wave + 1, true); 
      } else { await parley(i, i === 0 && !!b.stakeTotal && r() < .4); await wave(i, true); }
      if (b.phase !== 'over' && b.wave < end) { turn(D.endless ? (r() < .5 ? 'banner' : 'calm') : r() < .65 ? 'sun' : 'calm'); await sleep(5); }
    }
    const won = b.phase !== 'over' || b.result === 'victory', ours = french ? b.result === 'defeat' : won;
    turn(D.endless ? 'calm' : 'sun'); await sleep(6);
    speak(french ? (ours ? 'The line is broken' : 'The line still stands') : won ? 'The line holds' : 'The line is broken', '', 5.5);
    cut(() => ({ ...shots.next(s, D.endless || french ? 'valley' : 'crane'), sec: 99 }), 1.2); await sleep(8.5);
    if (on.camp && won) { C.settle(on.camp, b); try { if (parent.yewWatch) parent.yewWatch.camp = JSON.stringify({ seed: plan.seed, camp: on.camp }); } catch { /* another site's page */ } }
    if (plan.inner && plan.at < plan.chapters.length) await shade(1, .9);
    last = true;
  }

  function end() {
    tell('ended');
    if (!plan.tv && !plan.inner) setTimeout(() => location.replace(`${location.pathname}?watch=1`), 9000);
  }

  // ---------------------------------------------------------------- what play.js calls
  listen(stop => { held = stop; document.body.classList.toggle('held', stop); });
  const api = {
    get held() { return held || over; }, get covered() { return covered; }, get stage() { return film?.stage || null; }, get fighting() { return fighting; }, pace,
    // The army is made ready while the map is read.
    army() {
      if (chapter.road === undefined) return null;
      try { const k = JSON.parse(parent.yewWatch?.camp || 'null'); if (k?.seed === plan.seed && k.camp.chapter === chapter.road && chapter.road) { const g = (function* () { const c = k.camp; ROADS[c.chapter].steps.forEach((st, i) => { c.step = i; C.arrive(c, st); if (st.choice) C.choose(c, st.choice, 0); }); c.stage = 'battle'; return c; })(); return g; } } catch { /* not ours */ }
      return armyFor(chapter.road, plan.seed);
    },
    start(lent) {
      on = { ...lent }; const g = api.army(); if (g) { on.army = { done: false }; on.gen = g; }
      play().catch(e => { console.error(e); api.fail(e.message); });
    },
    tick(dt) {
      tick += dt;
      if (on.gen) { const o = on.gen.next(); if (o.done) { on.army.value = o.value; on.army.done = true; on.gen = null; } }
      rushing?.();
      if (shots && !covered) {
        seeT -= dt; if (seeT <= 0) { seeT = .15; s = survey(on.b); }
        slow -= dt; shotT += dt;
        // At night the lens is opened a little, so that a screen in a bright room still shows the field.
        if (on.D.light) on.field.renderer.toneMappingExposure = 1.3 * (1 + .32 * (1 - on.field.look.live.day));
        if (marching !== null) { marching += dt; if (!H.march(on.b, marching > .7 ? dt : 0)) marching = null; }
        if (fighting) direct(dt);
        if (film) film.tick(dt); else pose(dt);
      }
      for (let i = waits.length - 1; i >= 0; i--) if (waits[i][0]()) waits.splice(i, 1)[0][1]();
      sayT -= dt; if (sayT <= 0) say.classList.remove('on');
      if (darkness !== darkTo) { darkness = darkness < darkTo ? min(darkTo, darkness + dt * darkBy) : max(darkTo, darkness - dt * darkBy); dark.style.opacity = darkness.toFixed(3); }
      mixing = max(0, mixing - dt * mixBy); blend.style.opacity = ease(mixing).toFixed(3); blend.style.display = mixing > 0 ? '' : 'none';
    },
    after(canvas) {
      if (want && !film) swap(canvas);
      if (last && !over) { still(canvas); mixing = 0; blend.style.display = ''; blend.style.opacity = 1; over = true; end(); }      // the last picture is kept, whatever becomes of the window
    },
    event(e) {
      fell(e);
      if (!fighting || slow > 0 || tick - slowAt < 9 || !shot) return;
      if ((e.type === 'impale' && ['stakes', 'crash', 'escort'].includes(shot.name)) || (e.type === 'contact' && ['crash', 'stakes', 'duel'].includes(shot.name))) { const c = on.field.shot; if (c && hypot(e.x === undefined ? 0 : e.x - c.x, e.z === undefined ? 0 : e.z - c.z) < 26) { slow = 1.5; slowAt = tick; } }
    },
    note: () => `${plan.id}/${plan.at} ${bow ? 'bow' : shot?.name || (film ? 'film' : 'art')} ${s ? shots.mood(s) : ''}`,
    fail(reason) { if (over) return; over = true; tell('failed', { reason: String(reason).slice(0, 160) }); },
  };
  window.addEventListener('webglcontextlost', () => api.fail('The picture was lost'), true);
  return api;
}
