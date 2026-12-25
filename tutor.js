// Yew • the tutor at your shoulder. Says one thing at a time, lights up the button it is about, slows the
// battle while it waits, and never says it again. What is taught, and by whom, is in data/tutor.js.
import { TUTORS, LESSONS } from './data/tutor.js';

const KEY = 'yew-taught-1';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = t => { try { localStorage.setItem(KEY, JSON.stringify(t)); } catch { /* private window */ } };
export const teachAgain = () => write({});
// The battle of the day has a twist of its own, so no one teaches there.
export const lessonsFor = D => D.daily ? null : LESSONS[D.side === 'french' ? 'french' : D.endless ? 'endless' : D.base || D.id];
// Whether the first battle should be set out and led by the hand.
export const firstLesson = D => { const t = read(), set = lessonsFor(D); return !!set?.first && !t.off && !t.ready; };

const WAIT = { slow: .15, slowFor: 9, giveUp: 26, read: 8, gap: 1.2 };     // seconds

export function makeTutor(D, g, root) {
  const set = lessonsFor(D), learnt = read();
  const idle = { tick() {}, pace: () => 1, speaking: () => false, now: () => null, end() {} };
  if (!set || learnt.off || set.lessons.every(l => learnt[l.id])) return idle;
  const who = TUTORS[set.who];
  let now = null, t = 0, from = 0, rest = .8, lit = [], over = false;

  const box = document.createElement('div');
  box.id = 'tutor'; box.hidden = true; box.setAttribute('role', 'status');
  box.innerHTML = `<img alt="" src="${who.face}"><div><small><b></b> · <span></span></small><p></p><em>Tap to go on</em></div><button aria-label="Stop the lessons"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
  box.querySelector('b').textContent = who.name; box.querySelector('span').textContent = who.job;
  const mark = document.createElement('div'); mark.id = 'tutor-mark'; mark.hidden = true;
  root.append(mark, box);
  box.onclick = () => { if (now && !now.done) learn(); };
  box.querySelector('button').onclick = e => { e.stopPropagation(); write({ ...read(), off: 1 }); hide(); over = true; };

  function hide() { box.hidden = mark.hidden = true; light([]); now = null; document.body.classList.remove('tutoring'); }
  function learn() { learnt[now.id] = 1; write({ ...read(), [now.id]: 1 }); hide(); rest = WAIT.gap; }
  function light(list) {
    for (const el of lit) if (!list.includes(el)) el.classList.remove('lit');
    for (const el of list) el.classList.add('lit');
    lit = list;
  }
  function say(l) {
    g.hush(); now = l; t = 0; from = l.count ? l.count(g) : 0;
    box.querySelector('p').textContent = typeof l.say === 'function' ? l.say(g) : l.say;
    box.querySelector('em').hidden = !!l.done;
    box.hidden = false; box.style.animation = 'none'; void box.offsetWidth; box.style.animation = '';
    document.body.classList.add('tutoring');
  }
  function point() {
    if (typeof now.at === 'string') { mark.hidden = true; return light([...document.querySelectorAll(now.at)].filter(el => el.offsetParent && !el.disabled).slice(0, 1)); }
    light([]);
    const p = now.at && now.at(g), q = p && g.screen(p.x, 1, p.z);
    mark.hidden = !q;
    if (q) mark.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;
  }
  return {
    now: () => now?.id || null,
    speaking: () => !!now,
    // The battle waits for a player who has been asked to do something, but not for ever.
    pace: () => (now?.done && t < WAIT.slowFor && now.on === 'battle' ? WAIT.slow : 1),
    end: () => { if (now) hide(); },
    tick(dt) {
      if (over) return;
      const place = g.place();
      if (now) {
        t += dt;
        // Moving on, by the button or not, is an answer too.
        if (now.on !== place) { if (t > .4) learn(); else hide(); }
        else if (now.done ? now.done(g, from) : t > (now.for || WAIT.read)) return learn();
        else if (now.done && t > (now.for || WAIT.giveUp) && place !== 'deploy' && place !== 'council') return learn();
        else return point();
      }
      rest -= dt;
      if (rest > 0 || !place) return;
      const next = set.lessons.find(l => !learnt[l.id] && l.on === place && (!l.when || l.when(g)));
      if (next) { say(next); point(); }
    },
  };
}
