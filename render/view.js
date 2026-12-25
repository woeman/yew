// Yew • what the camera can see this frame, and how large. Men and horses out of sight are not posed or
// drawn, and those only a few dozen pixels tall use a light model with far fewer corners.
import * as T from '../three.module.min.js';
import { lift } from './ridge.js';

export const UNSEEN = 0, FULL = 1, SMALL = 2;
export const SMALL_STEP = 30;          // the least time between two poses of a small figure, in milliseconds
const eye = new T.Vector3(), frustum = new T.Frustum(), m = new T.Matrix4(), ball = new T.Sphere();
let zoom = 0;                          // pixels to a metre, one metre from the eye. 0 until the first frame
export const view = { now: 0 };

export function see(camera, pixels) {
  eye.setFromMatrixPosition(camera.matrixWorld);
  frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  zoom = pixels * camera.projectionMatrix.elements[5] / 2;
  view.now = performance.now();
}
// A figure standing at x, y, z: tall metres high, reaching no further than reach from its middle.
// It is small below `small` pixels.
export function level(x, y, z, tall, reach, small) {
  if (!zoom) return FULL;
  ball.center.set(x, y + lift(z) + tall / 2, z); ball.radius = reach;
  if (!frustum.intersectsSphere(ball)) return UNSEEN;
  return zoom * tall < small * eye.distanceTo(ball.center) ? SMALL : FULL;
}
