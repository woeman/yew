// Yew • mud, dust and sparks for the battlefield, and the soft shadows that seat men and horses
// on the ground. One draw call for the particles and one for the shadows.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';

const { sin, cos, random, PI, max, min } = Math;
const KIND = {
  //        colour             size  grow  life  up   out  fall alpha
  mud:    [[.20, .115, .075], .32, 1.1, .75, 3.2, 1.3, 9, .85],
  dust:   [[.4, .28, .23], .7, 2.6, 1.2, .9, 1.2, .5, .15],
  spark:  [[1.5, .74, .22], .075, -.1, .32, 2.6, 3.4, 9, 1],
  chip:   [[.62, .44, .27], .2, 0, .8, 4, 2.6, 10, 1],
  water:  [[.55, .5, .62], .22, .7, .6, 3.4, 1.2, 10, .7],
  fire:   [[2.6, .95, .18], .42, .8, .45, 2.6, 1.1, -3, .8],
  powder: [[.72, .68, .64], 1.8, 3.2, 3.4, 1.6, 2.6, -.25, .42],
  smoke:  [[.2, .18, .18], 2.2, 3, 7, 1.7, .5, -.12, .3],
  stone:  [[.34, .29, .22], .42, 0, 1.7, 6, 3.4, 10, 1],
};

export function makeFx(scene, renderer) {
  const N = 900, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N);
  const parts = Array.from({ length: N }, () => ({ life: 0 }));
  const geo = new T.BufferGeometry();
  const attr = (name, a, n) => { const x = new T.BufferAttribute(a, n).setUsage(T.DynamicDrawUsage); geo.setAttribute(name, x); return x; };
  const aPos = attr('position', pos, 3), aCol = attr('tone', col, 4), aSize = attr('size', size, 1);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { h: { value: 800 } },
    vertexShader: `attribute vec4 tone; attribute float size; varying vec4 c; uniform float h;${bend()}
      void main(){ c=tone; vec4 p=viewMatrix*vec4(position.x,position.y+ridge(position.z),position.z,1.); gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(size*h*projectionMatrix[1][1]*.5/max(.1,-p.z),1.5,h*.12); }`,
    fragmentShader: `varying vec4 c; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d)*c.a; if(a<.01)discard; gl_FragColor=vec4(c.rgb,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new T.Points(geo, mat);
  points.frustumCulled = false; points.renderOrder = 6; points.name = 'Mud and sparks';
  scene.add(points);
  let cursor = 0;
  function burst(kind, x, y, z, n, power = 1) {
    const K = KIND[kind];
    for (let i = 0; i < n; i++) {
      const p = parts[cursor]; cursor = (cursor + 1) % N;
      const a = random() * PI * 2, out = K[5] * power * (.3 + .7 * random());
      p.x = x + (random() - .5) * .3; p.y = max(.05, y); p.z = z + (random() - .5) * .3;
      p.vx = cos(a) * out; p.vz = sin(a) * out; p.vy = K[4] * power * (.35 + .65 * random());
      p.K = K; p.life = p.full = K[3] * (.6 + .6 * random()); p.size = K[1] * (.6 + .8 * random()) * (.7 + .3 * power);
      p.tone = .75 + random() * .5;
    }
  }
  function tick(dt) {
    let k = 0;
    for (const p of parts) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) continue;
      p.vy -= p.K[6] * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < .04) { p.y = .04; p.vx *= .6; p.vz *= .6; p.vy = 0; }
      const u = p.life / p.full, c = p.K[0];
      pos[3 * k] = p.x; pos[3 * k + 1] = p.y; pos[3 * k + 2] = p.z;
      col[4 * k] = c[0] * p.tone; col[4 * k + 1] = c[1] * p.tone; col[4 * k + 2] = c[2] * p.tone; col[4 * k + 3] = p.K[7] * min(1, u * 2);
      size[k++] = p.size * (1 + p.K[2] * (1 - u));
    }
    geo.setDrawRange(0, k);
    aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = true;
    mat.uniforms.h.value = renderer.domElement.height;
  }

  // Shadows: one soft dark blot per man or horse, stretched away from the low sun behind the French.
  const S = 900, c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(0,0,0,1)'); grad.addColorStop(.45, 'rgba(0,0,0,.65)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0x0b0610, transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), S);
  shadows.count = 0; shadows.frustumCulled = false; shadows.renderOrder = 1; shadows.name = 'Soft shadows';
  scene.add(shadows);
  const m = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), sc = new T.Vector3();
  let ns = 0;
  return {
    burst, tick,
    shadow(x, z, w, d, yaw = 0) {
      if (ns >= S) return;
      shadows.setMatrixAt(ns++, m.compose(at.set(x, .06, z), q.setFromAxisAngle(up, yaw), sc.set(w, 1, d)));
    },
    commitShadows() { shadows.count = ns; shadows.instanceMatrix.needsUpdate = true; ns = 0; },
  };
}
