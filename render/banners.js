// Yew • banners over the companies: painted cloth that streams from a pole in the wind, always turned so that
// its arms can be read. The paintings are ChatGPT's heraldry (assets/heraldry).
import * as T from '../three.module.min.js';
import { isActive } from '../sim/battle.js';
import { lift } from './ridge.js';

const { max } = Math;
const share = { t: { value: 0 }, day: { value: 1 } };
// The arms on plain cloth, for when a picture is missing.
function bannerTexture(colours, cross) {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 96;
  const x = c.getContext('2d');
  x.fillStyle = colours[0]; x.fillRect(0, 0, 64, 96);
  x.fillStyle = colours[1];
  if (cross) { x.fillRect(26, 0, 12, 96); x.fillRect(0, 30, 64, 12); }
  else for (const [px, py] of [[16, 20], [44, 20], [30, 52], [16, 80], [44, 80]]) { x.beginPath(); x.arc(px, py, 6, 0, 7); x.fill(); }
  x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 88, 64, 8);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}

// Folds run down the cloth from the pole, growing towards the fly.
export function armsMaterial(tex, colours, cross) {
  if (tex) { tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; }
  const map = tex || bannerTexture(colours, cross);
  const m = new T.MeshBasicMaterial({ map, side: T.DoubleSide });
  m.customProgramCacheKey = () => 'yew-banner';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, share);
    s.vertexShader = 'uniform float t; varying float fold;\n' + s.vertexShader.replace('#include <begin_vertex>', `
      float u=position.x, slow=t*4.6+modelMatrix[3].x*1.7, a=u*8.-slow+position.y*1.6;
      vec3 transformed=position; float loose=u*(1.15-.35*u);
      transformed.y+=(.055*sin(a+.6)-.10*u+.03*sin(slow*.37))*loose; transformed.x-=.05*loose*(1.+sin(a*.5)); transformed.z+=.16*sin(a)*loose;
      fold=cos(a)*min(1.,u*2.5);`);
    s.fragmentShader = 'uniform float day; varying float fold;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb*=(.80+.30*fold)*mix(vec3(.24,.30,.46),vec3(1.),day);');
  };
  m.userData.aspect = tex && tex.image ? tex.image.width / tex.image.height : 64 / 96;
  return m;
}
// The vanguard flies the arms of Charles d'Albret, Constable of France, who led it; the rest fly the royal
// arms of France. own: gives a group a banner of its own, or null.
export function makeBanners(scene, clock, live, arms = {}, agincourt = true, own = null) {
  share.t = clock;
  const french = armsMaterial(arms.france, ['#1d2f6b', '#c9a33b']);
  const albret = arms.albret ? armsMaterial(arms.albret) : french;
  const royal = armsMaterial(arms.royal, ['#a3221c', '#d8b247']);
  const VANGUARD = agincourt ? 2 : -1;   // wave index of the vanguard on foot
  const cloth = new T.PlaneGeometry(1, 1, 14, 3).translate(.5, -.5, 0);
  const stick = new T.CylinderGeometry(.045, .055, 1, 5).translate(0, .5, 0), ash = new T.MeshLambertMaterial({ color: 0x5a4330 }), gilt = new T.MeshLambertMaterial({ color: 0xc79a45 });
  const knob = new T.OctahedronGeometry(.16).scale(.6, 1.7, .6), pool = [];
  function get(i) {
    if (!pool[i]) {
      const f = { cloth: new T.Mesh(cloth, french), pole: new T.Mesh(stick, ash), top: new T.Mesh(knob, gilt) };
      f.cloth.frustumCulled = f.pole.frustumCulled = false; scene.add(f.cloth, f.pole, f.top); pool[i] = f;
    }
    return pool[i];
  }
  function fly(f, material, x, z, base, w, cam) {
    const h = w / material.userData.aspect, high = base + h * 1.25;
    f.cloth.material = material; f.cloth.visible = f.pole.visible = f.top.visible = true;
    f.cloth.position.set(x, high - .1, z); f.cloth.quaternion.copy(cam.quaternion); f.cloth.scale.set(w, h, w);
    const thick = max(1, w * .42);
    f.pole.position.set(x, 0, z); f.pole.scale.set(thick, high, thick); f.top.position.set(x, high + .1, z); f.top.scale.setScalar(thick);
  }
  let k = 0;
  return function update(b, cam) {
    share.day.value = live.day; k = 0;
    const size = max(2, (cam.position.y - lift(cam.position.z)) * .045);
    for (const g of b.groups) {
      if (g.alive <= 0 || g.broken) continue;
      let x = 0, z = 0, n = 0;
      for (const a of g.agents) if (isActive(a) && a.state !== 'rout') { x += a.x; z += a.z; n++; }
      if (n) fly(get(k++), own?.(g, b) || (g.wave === VANGUARD ? albret : french), x / n, z / n, 3.6, size * .9, cam);
    }
    if (b.standard.alive) fly(get(k++), royal, b.standard.x, b.standard.z, 3.6, max(1.8, size * .8), cam);
    for (let i = k; i < pool.length; i++) pool[i].cloth.visible = pool[i].pole.visible = pool[i].top.visible = false;
  };
}
