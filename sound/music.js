// Yew • the music. One piece for the title and the road, and one for each battle. A piece runs over its
// own beginning, so it goes round without a gap, and it sinks under the pause card instead of stopping.

// Each piece is a file in assets/music. Until a battle has one it is played without music, and nothing is fetched.
export const MUSIC = {
  title: 'title.mp3', harfleur: 'harfleur.mp3', corbie: 'corbie.mp3', bethencourt: 'bethencourt.mp3', agincourt: 'agincourt.mp3',
};

const KEY = 'yew-music', FULL = .7;              // how loud it is until the player moves the slider
const FADE = 3;                                  // seconds the end of a piece overlaps its beginning
const clamp = x => Math.max(0, Math.min(1, x));

// Endless battles borrow the music of their field, and the French side hears Agincourt's.
export const pieceFor = (screen, D) => screen === 'menu' || screen === 'road' ? 'title' : D.side === 'french' ? 'agincourt' : D.base || D.id;

export function makeMusic(sound, D, where, pieces = MUSIC) {
  let vol = FULL, bus = null, piece = null;
  try { const v = parseFloat(localStorage.getItem(KEY)); if (v >= 0) vol = clamp(v); } catch { /* closed */ }

  async function start(name) {
    const mine = piece = { name, next: 0, clip: null, live: [] };
    try {
      const r = await fetch('./assets/music/' + pieces[name]);
      if (!r.ok) throw Error('No music');
      const clip = await sound.ctx.decodeAudioData(await r.arrayBuffer());
      if (piece === mine) mine.clip = clip;
    } catch { /* the battle goes on without music */ }
  }
  function stop() {
    if (!piece) return;
    const t = sound.ctx.currentTime;
    for (const { src, g } of piece.live) {
      if (g.gain.cancelAndHoldAtTime) g.gain.cancelAndHoldAtTime(t); else g.gain.cancelScheduledValues(t);
      g.gain.setTargetAtTime(0, t, .5); src.stop(t + 2.5);
    }
    piece = null;
  }
  // Lays the next time round over the end of this one.
  function round() {
    const p = piece, c = sound.ctx, t = c.currentTime;
    if (!p.clip || t < p.next - 1) return;
    const at = Math.max(t + .05, p.next), src = c.createBufferSource(), g = c.createGain(), len = p.clip.duration, fade = Math.min(FADE, len / 4);
    src.buffer = p.clip; src.connect(g); g.connect(bus);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(1, at + fade);
    g.gain.setValueAtTime(1, at + len - fade); g.gain.linearRampToValueAtTime(0, at + len);
    src.start(at); p.next = at + len - fade;
    const one = { src, g }; p.live.push(one);
    src.onended = () => { src.disconnect(); g.disconnect(); p.live = p.live.filter(l => l !== one); };
  }
  // The music keeps its own time, because the title has no battlefield and so no frames to ride on.
  if (Object.keys(pieces).length) setInterval(tick, 200);
  function tick() {
    const c = sound.ctx, screen = where();
    if (!c || sound.disposed) return;
    const want = pieceFor(screen, D), name = pieces[want] && vol > 0 ? want : null;
    if (!name) return stop();
    // audio.js silences its own master on the pause card, so the music hangs beside it.
    if (!bus) { bus = c.createGain(); bus.gain.value = 0; bus.connect(c.destination); }
    const level = sound.muted || sound.hidden ? 0 : vol * .6 * (sound.paused ? .45 : 1) * (screen === 'battle' ? .6 : 1) * (sound.talking ? .5 : 1);
    bus.gain.setTargetAtTime(level, c.currentTime, .3);
    if (sound.muted || sound.hidden) return;
    if (piece?.name !== name) { stop(); start(name); }
    round();
  }
  // The slider on the pause card, or nothing while there is no music to turn down.
  function slider() {
    if (!Object.keys(pieces).length) return '';
    const row = document.createElement('label'), input = document.createElement('input');
    row.className = 'volume'; row.textContent = 'Music';
    Object.assign(input, { type: 'range', min: 0, max: 100, step: 5, value: Math.round(vol * 100) });
    input.oninput = () => { vol = input.value / 100; try { localStorage.setItem(KEY, vol); } catch { /* private window */ } };
    row.append(input);
    return row;
  }
  return { slider, state: () => ({ piece: piece?.name || null, ready: !!piece?.clip, playing: piece?.live.length || 0, vol }) };
}
