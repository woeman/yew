// Yew • one wind over the whole field. Gusts travel as long uneven fronts, so the same gust lies on the grass, bows
// the corn, shakes the trees and darkens the water as it passes. Cloud shadow drifts the same way, more slowly.
// Also here: what the wind carries, and where the strips of the open fields lie, so that crops can stand in them.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';

// gustAt: 0 calm to 1 the height of a gust. cloudAt: how much sun comes through, from .5 under cloud to 1.3 in the open.
// Both are worked out once a frame into one small picture of the whole field, which every shader then reads.
export const AIR = `
  uniform sampler2D air; uniform vec4 airOver;
  float gustAt(vec2 p){ return texture2D(air,(p-airOver.xy)/airOver.zw).r; }
  float cloudAt(vec2 p){ return texture2D(air,(p-airOver.xy)/airOver.zw).g*1.4; }`;
export function makeAir(renderer, clock, area) {
  // Beyond its edge the picture repeats as in a mirror, so the far hills have weather too.
  const to = new T.WebGLRenderTarget(128, 128, { depthBuffer: false, wrapS: T.MirroredRepeatWrapping, wrapT: T.MirroredRepeatWrapping });
  const mat = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: clock, over: { value: area } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: `varying vec2 v; uniform float t; uniform vec4 over;
      void main(){ vec2 p=over.xy+v*over.zw; float a=dot(p,vec2(.92,.39)), c=dot(p,vec2(-.39,.92));
        float f=sin(a*.21-t*1.5+sin(c*.09+t*.17)*2.1)+.65*sin(a*.47-t*3.1+sin(c*.21-t*.1)*1.7+2.);
        float gust=smoothstep(-.5,1.5,f)*(.725+.275*sin(a*.035-t*.31+c*.02));
        float s=sin(p.x*.031+t*.085+sin(p.y*.027+1.)*1.7)*sin(p.y*.034-t*.055+sin(p.x*.019)*2.1)+.35*sin(p.x*.071-p.y*.052+t*.13+sin(p.y*.06)*1.3);
        gl_FragColor=vec4(gust,mix(.50,1.32,smoothstep(-.55,.50,s))/1.4,0.,1.); }` });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat), flat = new T.Scene(), eye = new T.Camera(); quad.frustumCulled = false; flat.add(quad);
  return {
    uniforms: { air: { value: to.texture }, airOver: { value: area } },
    draw() { const tone = renderer.toneMapping, was = renderer.getRenderTarget(); renderer.toneMapping = T.NoToneMapping; renderer.setRenderTarget(to); renderer.render(flat, eye); renderer.setRenderTarget(was); renderer.toneMapping = tone; },
  };
}

// ---------------------------------------------------------------- the open fields
// The same sums as the painter in ground.js does (NOISE and `strips` there), so what stands up agrees with what is painted.
const fr = x => x - Math.floor(x), mix = (a, b, u) => a + (b - a) * u;
function h1(x, y) { let a = fr(x * .1031), b = fr(y * .1031), c = fr(x * .1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fr((a + b) * c); }
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); return mix(mix(h1(i, j), h1(i + 1, j), u), mix(h1(i, j + 1), h1(i + 1, j + 1), u), v); }
function fbm(x, y) { let s = 0, a = .5; for (let i = 0; i < 5; i++) { s += a * vn(x, y); [x, y] = [1.6 * x - 1.2 * y + 7.3, 1.2 * x + 1.6 * y + 7.3]; a *= .5; } return s / .97; }
// { crop: 0 to 1 as in the painter, u: 0 to 1 across the strip, along: metres down it, head: metres to the end of the furlong }
export function stripAt(x, z) {
  const ox = x + 500, oz = z + 500;
  const wx = (fbm(ox * .013, oz * .013) - .5) * 26, wz = (fbm(ox * .013 + 40, oz * .013 + 40) - .5) * 26;
  const qx = .985 * ox + .174 * oz + wx, qz = -.174 * ox + .985 * oz + wz, bx = Math.floor(qx / 84), bz = Math.floor(qz / 104), ix = qx - bx * 84, iz = qz - bz * 104;
  const across = h1(bx + 3, bz + 3) < .34; let s = across ? iz : ix; const along = across ? ix : iz, long = across ? 84 : 104;
  s += Math.sin(along / long * 3.14159) * 3.4;
  const id = Math.floor(s / 7.4);
  return { crop: h1(id, bx * 7 + bz * 13), u: s / 7.4 - id, along, head: Math.min(ix, 84 - ix, iz, 104 - iz), turn: (across ? Math.PI / 2 : 0) + .175 };
}

// ---------------------------------------------------------------- what the wind carries
// Fallen leaves, chaff off the stubble, or ash from the burnt suburb. Moved wholly on the graphics chip.
const CARRIED = {
  leaves: { n: 190, size: .12, tones: [[.27, .10, .02], [.30, .17, .03], [.15, .06, .02]], sink: 1.1, glow: 0 },
  chaff: { n: 150, size: .085, tones: [[.30, .19, .06], [.25, .17, .07], [.34, .24, .10]], sink: .35, glow: 0 },
  ash: { n: 130, size: .085, tones: [[.20, .19, .18], [.10, .095, .09], [.34, .32, .30]], sink: .3, glow: 0 },
};
export function makeDrift(scene, ground, kind) {
  const { n, size, tones, sink, glow } = CARRIED[kind], g = new T.InstancedBufferGeometry(), a = new Float32Array(n * 4);
  let s = 1346; for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s / 4294967296; }
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -.55, 0, 1, -.55, 0, 1, .55, 0, -1, .55, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('seed', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
  const middle = { value: new T.Vector3() }, box = { value: 40 }, big = { value: 1 }, v = tones.map(c => `vec3(${c.map(x => x.toFixed(3)).join(',')})`);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { ...ground.uniforms, middle, box, big },
    vertexShader: `attribute vec4 seed; uniform float t,box,big; uniform vec3 middle; varying vec2 q; varying vec3 tone; varying float turn;${bend()}${AIR}
      void main(){ float life=t*(.75+.5*seed.w), high=box*.32;
        vec3 s=vec3(box,high,box), p=vec3(seed.x*s.x+life*4.6,0.,seed.z*s.z+life*1.9);
        p.xz=middle.xz+mod(p.xz-middle.xz,s.xz)-s.xz*.5;
        float gust=gustAt(p.xz); p.y=mod(seed.y*high-life*${sink.toFixed(2)},high)*(.25+.75*seed.w); p.y=p.y*(.75+.5*gust)+.06;
        p.x+=sin(life*1.7+seed.y*40.)*.9; p.z+=cos(life*1.3+seed.x*40.)*.7;
        float a=life*(2.+3.*seed.w)+seed.y*30., b=life*(1.4+2.*seed.x)+seed.z*30.; vec3 o=position*${size.toFixed(3)}*(.6+.8*seed.w)*big;
        o.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*o.yz; o.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*o.xz; turn=abs(cos(a));
        p.y+=ridge(p.z); o*=smoothstep(.45,.9,distance(cameraPosition,p)/max(9.,cameraPosition.y)); q=position.xy; tone=seed.y<.4?${v[0]}:seed.y<.75?${v[1]}:${v[2]};
        gl_Position=projectionMatrix*viewMatrix*vec4(p+o,1.); }`,
    fragmentShader: `varying vec2 q; varying vec3 tone; varying float turn; uniform vec3 key,shade; uniform float day;
      void main(){ if(abs(q.y)>.55*(1.-q.x*q.x)) discard; gl_FragColor=vec4(tone*(shade+key*(.35+.65*turn+${glow.toFixed(2)}))*mix(vec3(.2,.27,.44),vec3(1.),day),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(g, mat); m.name = 'Carried on the wind'; m.frustumCulled = false; m.userData.casts = false; scene.add(m);
  const ahead = new T.Vector3();
  return camera => {
    camera.getWorldDirection(ahead); const y = Math.max(2, camera.position.y), far = Math.min(90, y / Math.max(.12, -ahead.y));
    box.value = Math.min(120, 26 + y * 1.1); big.value = 1 + y * .014; middle.value.copy(camera.position).addScaledVector(ahead, Math.min(far, box.value * .5 + y * .6));
  };
}
