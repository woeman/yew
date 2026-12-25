// Yew • the lie of the land. Every battle is fought on a flat field as far as the rules know, and most
// are drawn that way. At Crécy the field falls away from the English line: this bends everything that is
// drawn, in the vertex shaders, so men, horses, arrows and ground all follow one slope and no rule changes.
import * as T from '../three.module.min.js';

let H = null;
// Steepest below the crest and easing out into the valley. A slope that starts gently would hide the men
// coming up it from an archer's eye.
const FALL = 1.4;
const { min, max } = Math;
// How far the ground at z lies above (or, down the slope, below) the English line.
export function lift(z) {
  if (!H) return 0;
  const u = max(0, min(1, (H.top - z) / (H.top - H.foot)));
  return -H.drop * (1 - (1 - u) ** FALL);
}
// The slope at z, as an angle: negative looking downhill from the English line.
export const slope = z => (H ? Math.atan((lift(z - 2) - lift(z + 2)) / 4) : 0);

// The same curve for the shaders that write their own position.
export const bend = () => (H ? `
  float ridge(float z){ float u=clamp((${H.top.toFixed(1)}-z)/${(H.top - H.foot).toFixed(1)},0.,1.); return -${H.drop.toFixed(2)}*(1.-pow(1.-u,${FALL.toFixed(2)})); }`
  : ' float ridge(float z){ return 0.; }');

// Call before any material is compiled. Without a hill nothing is touched.
export function setHill(hill) {
  H = hill || null;
  if (!H) return;
  const C = T.ShaderChunk;
  C.common += `\n#ifndef YEW_RIDGE\n#define YEW_RIDGE\n${bend()}\n#endif\n`;
  C.project_vertex = C.project_vertex.replace('mvPosition = modelViewMatrix * mvPosition;',
    'mvPosition = modelMatrix * mvPosition; mvPosition.y += ridge( mvPosition.z ); mvPosition = viewMatrix * mvPosition;');
}
