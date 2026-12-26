// Yew • the long cut: one battle after another. Every battlefield is a fresh page (see play.js), so each chapter runs in
// a frame of its own and is thrown away when it is over. Nothing piles up, however long it runs.
import { tell, listen } from './tell.js';

export function runShell(plan) {
  const box = document.createElement('div'); box.id = 'chapters'; document.body.append(box); document.body.classList.add('chapters');
  let at = 0, frame = null, held = false, begun = false, wait = 0;
  Object.assign(window.yewWatch, { camp: null });       // the army, handed on from battle to battle by the chapters themselves
  const post = to => frame?.contentWindow?.postMessage({ app: 'watch', do: to }, location.origin);
  function next() {
    clearTimeout(wait); frame?.remove(); frame = null;
    if (at >= plan.chapters.length) return;
    at++;
    const q = new URLSearchParams({ watch: 1, style: plan.id, chapter: at, seed: plan.seed, in: 1 }); if (plan.tv) q.set('tv', 1);
    frame = document.createElement('iframe'); frame.title = plan.chapters[at - 1].title; frame.src = `${location.pathname}?${q}`;
    box.append(frame); frame.focus();
    wait = setTimeout(() => lost('A chapter did not open'), 90000);
  }
  // A chapter that cannot run is passed over; if none can, the channel is told.
  function lost(why) { if (at >= plan.chapters.length) { clearTimeout(wait); return tell(begun ? 'ended' : 'failed', begun ? {} : { reason: why }); } next(); }
  addEventListener('message', e => {
    if (e.source !== frame?.contentWindow || e.origin !== location.origin || e.data?.app !== 'watch') return;
    const { event } = e.data;
    if (event === 'ready') { clearTimeout(wait); if (!begun) { begun = true; tell('ready', { game: 'yew', style: plan.id, seconds: plan.seconds }); } if (held) post('pause'); }
    else if (event === 'chapter') tell('chapter', { title: e.data.title });
    else if (event === 'failed') lost(e.data.reason);
    else if (event === 'ended') { if (at < plan.chapters.length) return next(); tell('ended'); if (!plan.tv) setTimeout(() => location.replace(`${location.pathname}?watch=1`), 9000); }
  });
  listen(on => { held = on; post(on ? 'pause' : 'play'); });
  next();
}
