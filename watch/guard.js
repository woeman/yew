// Yew • first of all: when the page is only being watched, nothing may be written into the player's browser, and no
// key or tap may reach the game. This runs before any other script, so there is nothing to undo.
(() => {
  const q = new URLSearchParams(location.search);
  let next = location.hash.slice(1); try { next ||= sessionStorage.getItem('yew-next') || ''; } catch { /* closed */ }
  if (!q.get('watch') && next !== 'watch') return;
  try { sessionStorage.removeItem('yew-next'); } catch { /* closed */ }
  for (const k of ['setItem', 'removeItem', 'clear']) try { Storage.prototype[k] = () => {}; } catch { /* closed */ }
  document.documentElement.classList.add('watching');
  const tv = q.get('tv') === '1', kinds = ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'click', 'keydown', 'keyup', 'touchstart', 'contextmenu'];
  const leaves = new Set(['pointerdown', 'keydown', 'wheel']), quiet = new Set(['Shift', 'Control', 'Alt', 'Meta', 'F5', 'F11', 'F12', 'PrintScreen']);
  let gone = false;
  // Out to the title, from a chapter or from the page that holds the chapters.
  const leave = () => { if (gone || tv) return; gone = true; let w = window; try { if (parent !== window && parent.yewWatch) w = parent; } catch { /* another site's page */ } w.location.replace(w.location.pathname); };
  for (const kind of kinds) addEventListener(kind, e => {
    if (e.metaKey || e.ctrlKey || quiet.has(e.key)) return;      // the browser's own shortcuts
    e.stopImmediatePropagation(); if (!tv && kind !== 'keydown' && e.cancelable) e.preventDefault();
    if (leaves.has(kind) && performance.now() > 700) leave();
  }, { capture: true, passive: false });
  // A stick or button of a controller, once it has moved from where it lay.
  let rest = null;
  if (!tv) setInterval(() => {
    const pads = [...(navigator.getGamepads?.() || [])].filter(Boolean);
    if (!pads.length) { rest = null; return; }
    const now = pads.flatMap(p => [...p.buttons.map(o => o.value), ...p.axes]);
    if (rest?.length === now.length && now.some((v, i) => Math.abs(v - rest[i]) > .5)) leave();
    rest ??= now;
  }, 150);
  window.yewWatch = { leave };
})();
