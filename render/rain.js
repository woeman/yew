// Yew • rain, worked out wholly on the graphics chip: long bright streaks at three depths, and the small crowns
// they strike from the mud.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';

export function makeRain(scene, clock, live) {
  const N = 1500, R = 420, seeds = n => { const a = new Float32Array(n * 4); let s = 1415; for (let i = 0; i < a.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; a[i] = s / 4294967296; } return new T.InstancedBufferAttribute(a, 4); };
  const make = (n, vertexShader, fragmentShader, uniforms, name) => {
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3]); g.setAttribute('seed', seeds(n));
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { t: clock, ...uniforms }, vertexShader, fragmentShader }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 7; m.name = name; scene.add(m); return m;
  };
  const tone = { value: new T.Vector3() }, middle = { value: new T.Vector3() }, box = { value: 30 }, thin = { value: .01 };
  const streaks = make(N, `attribute vec4 seed; uniform float t,box,thin; uniform vec3 middle; varying float a; varying vec2 v;
    void main(){ vec3 s=vec3(box,box*.8,box), fall=normalize(vec3(.16,-1.,.07));
      vec3 p=vec3(seed.x*s.x+t*5.,seed.y*s.y-t*(26.+8.*seed.w),seed.z*s.z+t*2.);
      p=middle+mod(p-middle,s)-s*.5;
      vec3 eye=cameraPosition-p; float d=length(eye); vec3 side=normalize(cross(fall,eye));
      float len=(.5+.7*seed.w)*box/30.;
      a=(.07+.13*seed.w)*smoothstep(1.,box*.16,d)*smoothstep(-.3,.6,p.y); v=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+side*position.x*max(thin,d*.0011)+fall*position.y*len,1.); }`,
    `uniform vec3 tone; varying float a; varying vec2 v; void main(){ gl_FragColor=vec4(tone,a*(1.-v.x*v.x)*(1.-v.y*v.y));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { box, thin, middle, tone }, 'Rain');
  const crowns = make(R, `attribute vec4 seed; uniform float t,box; uniform vec3 middle; varying float a; varying vec2 v;${bend()}
    void main(){ float life=t*2.3+seed.w*7., u=fract(life), n=floor(life); vec2 s=vec2(box*1.5);
      vec2 g=fract(seed.xy+vec2(sin(n*12.9+seed.z*78.),cos(n*39.3+seed.w*41.))*.5+.5)*s; g=middle.xz+mod(g-middle.xz,s)-s*.5;
      vec3 p=vec3(g.x,.07,g.y); p.y+=ridge(p.z); float r=(.05+.24*u)*(1.+box*.012);
      a=(1.-u)*(1.-u)*.42; v=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p+vec3(position.x,0.,position.y)*r,1.); }`,
    `uniform vec3 tone; varying float a; varying vec2 v; void main(){ float r=length(v); gl_FragColor=vec4(tone,a*exp(-pow((r-.72)/.17,2.)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { box, middle, tone }, 'Rain striking the mud');
  const ahead = new T.Vector3();
  return function tick(amount, camera) {
    streaks.visible = crowns.visible = amount > .02;
    if (!streaks.visible) return;
    streaks.geometry.instanceCount = N * amount | 0; crowns.geometry.instanceCount = R * amount | 0;
    // The falling box hangs before the eye, wider the higher it looks from.
    camera.getWorldDirection(ahead);
    const high = Math.max(2, camera.position.y); box.value = Math.min(90, 20 + high * .9); thin.value = .006;
    middle.value.copy(camera.position).addScaledVector(ahead, box.value * .55);
    tone.value.copy(live.mist).multiplyScalar(2.1).addScalar(.12 * live.day);
  };
}
