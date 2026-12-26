// Yew • the ways "watch me play" can play. Each style is a list of chapters, and each chapter is one battle that also
// stands alone (&chapter=1, 2, ...). No page and no drawing here.
//   mode     which battle (modes.js), or `road` for a battle of the campaign
//   line     how the army is drawn up, taste: how crowns are spent (watch/bot.js)
//   show     the waves that are seen; the others are fought behind a dark screen
//   eye      the temper of the camera (watch/shots.js)
//   first    the painting seen while the field is built. map: stops on the painted map. rest: a painting and a few words
//            for each stretch of waves that is passed over
//   secs     about how long it runs
const ROAD = [
  { title: 'Harfleur', date: 'September 1415', road: 0, line: 'line', taste: 'steady', show: [0, 1, 2, 3], secs: 305, first: 'landing', map: [['crossing'], ['harfleur', 'siege', 'guns']] },
  { title: 'Corbie', date: '17 October 1415', road: 1, line: 'line', taste: 'steady', show: [0, 1], secs: 205, first: 'horses', map: [['blanchetaque', 'autumn', 'ford'], ['corbie', 'grey', 'wrong-bank']] },
  { title: 'The Somme', date: '19 October 1415', road: 2, line: 'line', taste: 'steady', show: [0, 1, 2], secs: 295, first: 'stakes', map: [['nesle', 'grey', 'downs'], ['bethencourt', 'marsh', 'causeway']] },
  { title: 'Agincourt', date: '25 October 1415', road: 3, line: 'line', taste: 'steady', show: [0, 1, 2, 4, 5], secs: 530, first: 'heralds', map: [['blangy', 'dusk', 'valley'], ['agincourt', 'dawn', 'dawn']] },
];
export const STYLES = {
  campaign: { name: 'The road to Agincourt', eye: 'steady', chapters: ROAD },
  ridge: { name: 'The ridge at dusk', eye: 'dream', chapters: [{ title: 'Crécy', date: '26 August 1346', mode: 'crecy', line: 'crown', taste: 'masters', show: [0, 1, 2, 5], secs: 465, first: '1346-landing', rest: [['crecy-blind-king', 'Charge after charge']], map: [['blanchetaque', 'sunrise', '1346-ford'], ['crecy', 'storm', '1346-ridge']] }] },
  storm: { name: 'Arrow storm', eye: 'quick', chapters: [{ title: 'The long night', date: '', mode: 'endless-crecy', line: 'jaws', taste: 'horde', show: [4, 6, 9, 12], secs: 375, first: 'crecy-windmill', rest: [['crecy-the-slope', 'Night falls'], ['crecy-genoese', 'Morning'], ['1346-ridge', 'The second day'], ['crecy-blind-king', 'Night again']] }] },
  bowman: { name: 'One bowman', eye: 'bow', chapters: [{ title: 'In the line', date: '25 October 1415', mode: 'agincourt', line: 'jaws', taste: 'horde', show: [0, 1, 4, 5], secs: 390, first: 'dawn', rest: [['stakes', 'Hours later']] }] },
  lords: { name: 'With the French', eye: 'french', chapters: [{ title: 'The French side', date: '25 October 1415', mode: 'french', show: [0, 1, 2], secs: 390, first: 'valley' }] },
};
export const IDS = Object.keys(STYLES);

// What the address asks for, or null when no one asked to watch.
//   shell: the page only holds the chapters, one after another, each in a frame of its own (watch/shell.js).
export function planFor(search, hash = '', chance = Math.random) {
  const q = new URLSearchParams(search);
  if (!q.get('watch') && hash !== 'watch') return null;
  const id = STYLES[q.get('style')] ? q.get('style') : IDS[Math.floor(chance() * IDS.length) % IDS.length];
  const style = STYLES[id], n = style.chapters.length, asked = +q.get('chapter') || 0;
  const at = Math.min(n, Math.max(0, Math.floor(asked)));
  const seed = +q.get('seed') || 1 + Math.floor(chance() * 99999);
  return { id, eye: style.eye, name: style.name, tv: q.get('tv') === '1', seed, chapters: style.chapters, shell: !at && n > 1, chapter: style.chapters[Math.max(1, at) - 1], at: Math.max(1, at), inner: q.get('in') === '1', skipTo: +q.get('from') || 0,
    seconds: at || n === 1 ? style.chapters[Math.max(1, at) - 1].secs : style.chapters.reduce((s, c) => s + c.secs, 0) };
}
