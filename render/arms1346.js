// Yew • the arms of 1346. Until about 1376 the French royal shield was strewn with many small lilies, not
// three, and Edward III quartered that older coat with the lions of England from 1340. Both are made here
// from the painted shields used at Agincourt, by repeating one lily and swapping the quarters.
import * as T from '../three.module.min.js';

const S = 256;
function strewn(x, img, ox, oy, size, n, high = size) {
  // A patch of the painted blue cloth, then small lilies in staggered rows, cut off at the edges.
  const w = img.width, step = size / n;
  x.save(); x.beginPath(); x.rect(ox, oy, size, high); x.clip();
  x.drawImage(img, 0, w * .8, w, w * .19, ox, oy, size, high);
  x.globalCompositeOperation = 'lighten';
  for (let r = -1; r <= n * 1.2; r++) for (let c = -1; c <= n; c++) {
    x.drawImage(img, w * .345, w * .43, w * .31, w * .39, ox + (c + (r % 2 ? .5 : 0)) * step, oy + (r * .86 - .1) * step, step * .74, step * .93);
  }
  x.restore();
}
export function ancientArms(france, royal) {
  if (!france || !royal) return { france, royal };
  const make = paint => { const c = document.createElement('canvas'); c.width = c.height = S; paint(c.getContext('2d')); return new T.CanvasTexture(c); };
  return {
    france: make(x => strewn(x, france.image, 0, 0, S, 4)),
    royal: make(x => { x.drawImage(royal.image, 0, 0, S, S); strewn(x, france.image, 0, 0, S * .5, 3, S * .44); strewn(x, france.image, S * .5, S * .44, S * .5, 3, S * .56); }),
  };
}
