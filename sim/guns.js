// Yew • the small guns at Crécy. One round for each wave: a few men hurt, and a great many frightened.
import { blast, volleyTarget } from './battle.js';

export const gunsReady = b => !!b.data.guns && b.phase === 'battle' && b.gunWave !== b.wave;
export function fireGuns(b) {
  if (!gunsReady(b)) return null;
  const G = b.data.guns, p = volleyTarget(b, a => a.z > -G.range);
  if (!p) return null;
  b.gunWave = b.wave;
  const shots = G.at.map(([x, z], i) => {
    const s = { from: [x, z], x: p.x + (b.r() - .5) * 12, z: p.z + (b.r() - .5) * 14, wait: i * .45 };
    s.hit = blast(b, s.x, s.z, { radius: 2.6, wounds: 2, fear: .26, reach: 18 });
    return s;
  });
  b.events.push({ type: 'guns', shots });
  return shots;
}
