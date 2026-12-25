// Yew • everything the fighting throws up: mud, dust, smoke, sparks, spray and flame, the marks it leaves on
// the ground, and the shadows that seat men and horses there. One draw call for each of the three.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';

const { sin, cos, random, PI, max, min, hypot, floor, abs, exp } = Math;
const sat = x => max(0, min(1, x)), soft = x => x * x * (3 - 2 * x), any = (a, b) => a + (b - a) * random();

// ---------------------------------------------------------------- painted by code, once
// Smooth noise that repeats every `n` cells.
function noise(seed) {
  const g = new Float32Array(4096); let s = seed;
  for (let i = 0; i < 4096; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = s / 4294967296; }
  const at = (x, y) => g[((y & 63) << 6) + (x & 63)];
  const one = (x, y) => { const i = floor(x), j = floor(y), u = soft(x - i), v = soft(y - j); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
  return (x, y) => one(x, y) * .53 + one(x * 2.1 + 9, y * 2.1) * .27 + one(x * 4.3, y * 4.3 + 5) * .14 + one(x * 8.7 + 3, y * 8.7) * .06;
}
// Cells side by side. paint gets x to the right and y upwards, both -1 to 1, and returns [red, green].
function sheet(across, down, size, paint) {
  const w = across * size, h = down * size, d = new Uint8Array(w * h * 4);
  for (let c = 0; c < across * down; c++) for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const [a, b] = paint(c, (i + .5) / size * 2 - 1, (j + .5) / size * 2 - 1), k = 4 * ((floor(c / across) * size + j) * w + (c % across) * size + i);
    d[k] = 255 * sat(a); d[k + 1] = 255 * sat(b); d[k + 3] = 255;
  }
  const t = new T.DataTexture(d, w, h); t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
const PUFF = 0, CLOD = 2, STREAK = 3, SPRAY = 4, STAR = 5, RING = 6, FLAME = 7;
// Red: how solid. Green: how much light falls there, from above.
function sprites() {
  const n = noise(1415), rim = (x, y) => sat((1 - max(abs(x), abs(y))) * 9);
  return sheet(4, 2, 128, (c, x, y) => {
    const r = hypot(x, y), a = Math.atan2(y, x);
    if (c < 2) {      // two billows of smoke
      const f = n(x * 2.6 + 20 + c * 17, y * 2.6 + 20), up = n(x * 2.6 + 20 + c * 17, y * 2.6 + 20.5), edge = r + (f - .5) * 1.25;
      return [soft(sat((.86 - edge) / .62)) * soft(sat((1 - r) * 2.4)), .46 + y * .34 + (f - up) * 2.1];
    }
    if (c === CLOD) { const e = r + (n(cos(a) * 1.6 + 8, sin(a) * 1.6 + 8) - .5) * .9; return [sat((.7 - e) * 7), .4 + y * .6 + (n(x * 5 + 30, y * 5 + 30) - .5) * .8]; }
    if (c === STREAK) return [exp(-x * x * 26) * sat((1 - abs(y)) * 1.6), 1];
    if (c === SPRAY) { const s = n(x * 7 + 12, y * 3 + 9), e = r + (n(x * 2 + 40, y * 2 + 40) - .5) * .6; return [sat((s - .47) * 7) * sat((.9 - e) * 2.2), .6 + y * .4]; }
    if (c === STAR) { const ray = .5 + .5 * sin(a * 7 + sin(a * 3) * 2); return [sat(exp(-r * r * 9) * 1.3 + exp(-r * 4.2) * ray * .8) * sat((1 - r) * 3), 1]; }
    if (c === RING) return [exp(-(((r - .74) / .09) ** 2)) * rim(x, y), 1];
    const w = (1 - y) * .5, lick = abs(x + (n(y * 2 + 7, 3) - .5) * .7) / max(.05, .62 * Math.sqrt(sat(w)) * sat((y + 1) * 2.4));
    return [soft(sat(1.15 - lick)) * rim(x, y), .5 + w * .5];
  });
}
const CHURN = 0, HOOF = 1, SCORCH = 2, SOAK = 3;
function marks() {
  const n = noise(1346);
  return sheet(4, 1, 128, (c, x, y) => {
    const r = hypot(x, y), f = n(x * 3 + 20, y * 3 + 20 + c * 9), fine = n(x * 9 + 20, y * 9 + 20);
    if (c === HOOF) {      // two deep crescents and the earth they broke
      let h = 0;
      for (const [hx, hy] of [[-.32, .36], [.3, -.34]]) { const q = hypot((x - hx) * 1.1, y - hy), arc = exp(-(((q - .2) / .08) ** 2)) * sat((y - hy + .13) * 9); h = max(h, arc, .45 * sat((.3 - q) * 6)); }
      return [h * (.6 + fine * .7), 0];
    }
    if (c === SCORCH) return [soft(sat((.95 - r - (f - .5) * .9) * 1.5)) * (.65 + .6 * fine), 0];
    if (c === SOAK) return [soft(sat((.72 - r - (f - .5) * 1.3) * 3.4)), 0];
    return [soft(sat((.84 - r - (f - .5) * 1.4) * 2.2)) * sat((fine - .32) * 3.4), sat((fine - .55) * 5) * sat((.8 - r) * 3)];
  });
}
// A long shadow, feet at the bottom of the cell: a man, a horse and rider seen head on, and a body on the ground.
export const MAN = 0, HORSE = 1, LYING = 2;
function shadowShapes() {
  const blob = (x, y, cx, cy, w, h, k) => sat((1 - hypot((x - cx) / w, (y - cy) / h)) * k);
  return sheet(3, 1, 96, (c, x, y) => {
    if (c === LYING) return [.95 * soft(sat(1 - hypot(x / .95, y / .95))), 0];
    const u = (y + .8) / 1.7, k = 6 - 3.6 * sat(u), foot = .8 * soft(sat(1 - hypot(x / (c ? .8 : .62), (y + .78) / .2)));
    let s;
    if (c === MAN) s = max(blob(x, y, -.17, -.45, .13, .42, k), blob(x, y, .17, -.45, .13, .42, k), blob(x, y, 0, .1, .33, .44, k), blob(x, y, 0, .62, .15, .19, k), blob(x, y, .34, .12, .12, .36, k));
    else s = max(blob(x, y, -.3, -.55, .13, .4, k), blob(x, y, .3, -.55, .13, .4, k), blob(x, y, 0, -.12, .52, .44, k), blob(x, y, 0, .32, .34, .34, k), blob(x, y, 0, .7, .14, .18, k));
    return [max(foot, s * (1 - .45 * sat(u))), 0];
  });
}

// ---------------------------------------------------------------- the kinds of thing that fly
// cell, colour, size, grow, life, up, out, fall, drag, alpha, glow (0 lit by the day, 1 its own light), stretch along its flight
const K = (cell, colour, size, grow, life, up, out, fall, drag, alpha, glow = 0, stretch = 0, wind = 0) => ({ cell, colour, size, grow, life, up, out, fall, drag, alpha, glow, stretch, wind });
const KIND = {
  mud:    K(CLOD, [.115, .072, .045], .17, -.1, .95, 4.4, 1.7, 11, .2, 1, 0, .05),
  slop:   K(SPRAY, [.17, .112, .074], .62, 1.5, .5, 2.6, .8, 7, 1, .9),
  dust:   K(PUFF, [.30, .225, .145], .8, 2.5, 1.7, .9, 1.3, -.1, 1.8, .24, 0, 0, .7),
  haze:   K(PUFF, [.40, .34, .27], 2.6, 1.6, 4.5, .35, .8, -.03, .7, .13, 0, 0, 1),
  spark:  K(STREAK, [5, 2.5, .8], .035, -.6, .42, 3.4, 4.6, 10, .4, 1, 1, .075),
  glint:  K(STAR, [3.4, 3, 2.4], .5, .5, .13, 0, 0, 0, 0, 1, 1),
  chip:   K(STREAK, [.62, .42, .24], .075, 0, .95, 5, 3, 11, .2, 1, 0, .03),
  water:  K(SPRAY, [.60, .62, .64], .5, 1.5, .55, 3.4, .5, 9, .3, .8),
  drop:   K(CLOD, [.62, .66, .70], .06, 0, .7, 4.2, 1.6, 11, .1, .7, 0, .05),
  ripple: K(RING, [.62, .64, .66], .3, 3.4, .8, 0, 0, 0, 0, .5),
  flash:  K(STAR, [2.6, .95, .16], 3.6, .6, .2, 0, 0, 0, 0, .85, 1),
  fire:   K(FLAME, [1.7, .52, .07], .5, .5, .5, 2.4, .7, -2, 1, .9, 1),
  ember:  K(STREAK, [6, 2, .4], .04, -.4, 1.2, 3.6, 3, 3, 1, 1, 1, .04, .6),
  powder: K(PUFF, [.52, .50, .47], 1.5, 3.4, 5.4, 1, 1.9, -.22, 1.5, .5, 0, 0, 1),
  smoke:  K(PUFF, [.10, .09, .088], 1.8, 3.4, 8, 1.7, .5, -.14, .4, .42, 0, 0, 1),
  stone:  K(CLOD, [.40, .36, .30], .34, 0, 1.8, 6, 3.6, 11, .1, 1),
  leaf:   K(CLOD, [.40, .22, .07], .09, 0, 2.2, 2.4, 1.6, 1.6, 1.4, 1, 0, 0, 1.4),
  mist:   K(PUFF, [.60, .62, .65], 8, .7, 11, .1, .4, -.01, .5, .1, 0, 0, 1.3),
  steam:  K(PUFF, [.68, .70, .73], .3, 3, 1.5, .5, .15, -.1, 1.2, .16, 0, 0, .5),
};
const WIND = [.85, .35];        // metres a second, over the field and towards the English

// live: the light of the day (mood.js). ground: how high the earth lies. dry: 0 in deep mud, 1 on hard ground.
export function makeFx(scene, renderer, { live = null, ground = () => 0, dry = 0, tint = null } = {}) {
  const N = 1500, parts = Array.from({ length: N }, () => ({ life: 0 }));
  const quad = (corners, up) => { const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(corners.flatMap(([x, y]) => up ? [x, y, 0] : [x, 0, -y]), 3)); g.setIndex([0, 1, 2, 2, 1, 3]); return g; };
  const FOUR = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
  const slot = (g, name, n, count) => { const a = new T.InstancedBufferAttribute(new Float32Array(n * count), n).setUsage(T.DynamicDrawUsage); g.setAttribute(name, a); return a; };
  const day = live ? { value: live.day } : { value: 1 }, white = new T.Vector3(1, 1, 1);
  const light = { key: { value: live?.key || white }, shade: { value: live?.shade || white }, day, fogTint: { value: scene.fog?.color || new T.Color(0) }, fogNear: { value: 1e4 }, fogFar: { value: 2e4 } };
  const NIGHT = 'vec3 night=mix(vec3(.2,.27,.44),vec3(1.),day);';

  // ---- particles: upright cards that face the eye, or lie along their flight
  const geo = quad(FOUR, true), aAt = slot(geo, 'at', 4, N), aTone = slot(geo, 'tone', 4, N), aWay = slot(geo, 'way', 4, N), aKind = slot(geo, 'kind', 3, N);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    uniforms: { art: { value: sprites() }, ...light },
    // at: place and size. way: flight and stretch. kind: picture, turn, own light.
    vertexShader: `attribute vec4 at,tone,way; attribute vec3 kind; varying vec4 c; varying vec2 v; varying float own,high,mist; uniform float fogNear,fogFar;${bend()}
      void main(){
        vec3 p=vec3(at.x,at.y+ridge(at.z),at.z), eye=cameraPosition-p; float far=length(eye);
        vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), up=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
        vec2 q=position.xy; float s=sin(kind.y), k=cos(kind.y);
        vec3 off;
        if(kind.x==${RING}.) off=vec3(q.x,0.,q.y)*at.w;
        else if(way.w>0.){ vec3 along=way.xyz*way.w; float len=length(along); vec3 u=along/max(len,.001);
          vec3 side=normalize(cross(u,eye)+vec3(.0001)); off=side*q.x*at.w+u*q.y*(at.w+len); }
        else off=(right*(q.x*k-q.y*s)+up*(q.x*s+q.y*k))*at.w;
        c=tone; own=kind.z;
        v=(vec2(mod(kind.x,4.),floor(kind.x/4.))+position.xy*.49+.5)*vec2(.25,.5);
        // Smoke melts into the ground it lies on, and thins before the eye instead of filling the screen.
        high=kind.x<1.5||kind.x==${STAR}.?(at.y+off.y-.02)/(at.w*.55):1.;
        if(kind.x<1.5) c.a*=smoothstep(at.w*.7,at.w*2.2+1.,far);
        mist=smoothstep(fogNear,fogFar,far);
        gl_Position=projectionMatrix*viewMatrix*vec4(p+off,1.); }`,
    fragmentShader: `varying vec4 c; varying vec2 v; varying float own,high,mist; uniform sampler2D art; uniform vec3 key,shade,fogTint; uniform float day;
      void main(){ vec2 t=texture2D(art,v).rg; float a=t.r*c.a*clamp(high,0.,1.); if(a<.004)discard; ${NIGHT}
        vec3 lit=c.rgb*(shade*.62+key*t.g*t.g*1.15)*night;
        vec3 burn=c.rgb*mix(vec3(.9,.36,.14),vec3(1.5,1.5,1.5),t.r*t.r)*(1.-.6*mist);      // yellow at the heart, red at the rim
        gl_FragColor=vec4(mix(mix(lit,fogTint,mist),burn,own),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-.45*own)); }`,
  });
  const cards = new T.Mesh(geo, mat); cards.frustumCulled = false; cards.renderOrder = 6; cards.name = 'Mud, smoke and sparks'; scene.add(cards);
  let cursor = 0;
  function add(kind, x, y, z, vx, vy, vz, size = 1, life = 1, wait = 0) {
    const p = parts[cursor], k = KIND[kind]; cursor = (cursor + 1) % N;
    p.K = k; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.wait = wait;
    p.life = p.full = k.life * life * any(.7, 1.25); p.size = k.size * size * any(.7, 1.3); p.tone = any(.78, 1.22);
    p.turn = k.cell === FLAME ? any(-.3, .3) : random() * 6.28; p.spin = k.cell < 2 ? any(-.35, .35) : k.cell === CLOD ? any(-9, 9) : 0; p.cell = k.cell === PUFF ? floor(random() * 2) : k.cell;
    return p;
  }
  function burst(kind, x, y, z, n, power = 1) {
    const k = KIND[kind];
    for (let i = 0; i < n; i++) {
      const a = random() * 6.28, out = k.out * power * any(.2, 1), e = k.cell < 2 ? k.size * .5 : .15;
      add(kind, x + any(-e, e), max(.05, y), z + any(-e, e), cos(a) * out, k.up * power * any(.3, 1), sin(a) * out, (.7 + .3 * power) * api.scale);
    }
  }
  const bright = [];
  function put(p, k) {
    const K = p.K, u = 1 - p.life / p.full, c = K.colour, born = K.glow ? 1 : min(1, u * 9 + .25);
    const heat = K.cell === FLAME ? 1 - u * .6 : 1;
    const s = p.size * max(.05, 1 + K.grow * (K.cell < 2 ? 1 - (1 - u) * (1 - u) : u));
    aAt.array.set([p.x, p.y, p.z, s], 4 * k);
    aTone.array.set([c[0] * p.tone * heat, c[1] * p.tone * heat * heat, c[2] * p.tone * heat, K.alpha * born * min(1, (1 - u) * (K.cell < 2 ? 1.5 : 3))], 4 * k);
    aWay.array.set([p.vx, p.vy, p.vz, K.stretch], 4 * k);
    aKind.array.set([p.cell, p.turn, K.glow], 3 * k);
  }
  function tick(dt) {
    // What burns is drawn after what is lit, so that flame shows through its own smoke.
    let k = 0; bright.length = 0;
    for (const p of parts) {
      if (p.life <= 0) continue;
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.life -= dt;
      if (p.life <= 0) continue;
      const K = p.K, drag = exp(-K.drag * dt);
      p.vy = p.vy * drag - K.fall * dt; p.vx *= drag; p.vz *= drag;
      p.x += (p.vx + WIND[0] * K.wind) * dt; p.y += p.vy * dt; p.z += (p.vz + WIND[1] * K.wind) * dt; p.turn += p.spin * dt;
      if (p.y < .03) { p.y = .03; if (K.cell === CLOD) { p.vx *= .5; p.vz *= .5; p.spin = 0; p.life = min(p.life, .5); } p.vy = 0; }
      if (K.glow) bright.push(p); else put(p, k++);
    }
    for (const p of bright) put(p, k++);
    geo.instanceCount = k; cards.visible = k > 0;
    for (const a of [aAt, aTone, aWay, aKind]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * a.itemSize); a.needsUpdate = k > 0; }
    if (live) day.value = live.day;
    if (scene.fog) { light.fogNear.value = scene.fog.near; light.fogFar.value = scene.fog.far; }
    if (fresh) { fresh = false; mAt.needsUpdate = mInk.needsUpdate = true; }
  }

  // ---- marks: what stays on the ground. The oldest give way to the newest.
  const D = 760, flatGeo = quad(FOUR, false), mAt = slot(flatGeo, 'at', 4, D), mInk = slot(flatGeo, 'ink', 4, D);
  const LIE = `vec2 lie(vec2 q,float a){ float s=sin(a),c=cos(a); return vec2(q.x*c+q.y*s,q.y*c-q.x*s); }`;
  const flat = new T.Mesh(flatGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, uniforms: { art: { value: marks() }, ...light },
    // at: x, height, z, half its width. ink: picture, turn, strength, redness.
    vertexShader: `attribute vec4 at,ink; varying vec2 v; varying vec2 how; varying float mist; uniform float fogNear,fogFar;${bend()}${LIE}
      void main(){ vec2 q=lie(position.xz,ink.y)*at.w; vec3 p=vec3(at.x+q.x,at.y+.035,at.z+q.y); p.y+=ridge(p.z);
        v=(vec2(ink.x,0.)+vec2(position.x,-position.z)*.49+.5)*vec2(.25,1.); how=ink.zw; mist=smoothstep(fogNear,fogFar,distance(cameraPosition,p));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v,how; varying float mist; uniform sampler2D art; uniform vec3 key,shade; uniform float day;
      void main(){ vec2 t=texture2D(art,v).rg; float a=t.r*how.x*(1.-mist); if(a<.01)discard; ${NIGHT}
        vec3 earth=mix(vec3(.030,.019,.012),vec3(.058,.012,.008),how.y)+vec3(.075,.05,.032)*t.g;
        gl_FragColor=vec4(earth*(shade+key*.5)*night,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  flat.frustumCulled = false; flat.renderOrder = 1; flat.name = 'Churned ground'; scene.add(flat); flatGeo.instanceCount = 0;
  let laid = 0, fresh = false;
  function mark(cell, x, z, size, strength = .7, red = 0, turn = random() * 6.28) {
    const k = laid++ % D;
    mAt.array.set([x, ground(x, z), z, size], 4 * k); mInk.array.set([cell, turn, strength, red], 4 * k);
    flatGeo.instanceCount = min(D, laid); fresh = true;
  }

  // ---- shadows, thrown towards the English by the low sun behind the French
  const S = 1300, shGeo = quad([[-1, 0], [1, 0], [-1, 1], [1, 1]], false), sAt = slot(shGeo, 'at', 4, S), sWay = slot(shGeo, 'shape', 3, S);
  const dark = { value: .6 }, reach = { value: 1.9 };
  const shadows = new T.Mesh(shGeo, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { art: { value: shadowShapes() }, dark, reach, ...light },
    // at: x, height, z, size. shape: picture, turn, strength.
    vertexShader: `attribute vec4 at; attribute vec3 shape; varying vec2 v; varying float how; uniform float dark,reach,fogNear,fogFar;${bend()}${LIE}
      void main(){ vec2 q=vec2(position.x,-position.z), o; bool down=shape.x>1.5;
        if(down) o=lie(vec2(q.x,q.y*2.-1.)*vec2(.62,1.15),shape.y);
        else { vec2 size=shape.x>.5?vec2(1.15,2.5*reach+1.6):vec2(.82,1.8*reach+.3); vec2 u=normalize(vec2(.25,1.)); o=vec2(u.y,-u.x)*q.x*size.x+u*(q.y-.11)*size.y; if(shape.x>.5) o-=u*.9; }
        o*=at.w; vec3 p=vec3(at.x+o.x,at.y+.05,at.z+o.y); p.y+=ridge(p.z);
        v=(vec2(shape.x,0.)+vec2(q.x*.49+.5,q.y))*vec2(1./3.,1.); how=shape.z*(down?1.:dark)*(1.-smoothstep(fogNear,fogFar,distance(cameraPosition,p)));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec2 v; varying float how; uniform sampler2D art; void main(){ float a=texture2D(art,v).r*how; if(a<.01)discard; gl_FragColor=vec4(.012,.011,.018,a); }`,
  }));
  shadows.frustumCulled = false; shadows.renderOrder = 2; shadows.name = 'Long shadows'; scene.add(shadows);
  let ns = 0;

  // ---- what happens in a battle, made of the pieces above
  const api = {
    burst, tick, mark, add, scale: 1, dry,
    shadow(x, z, size, shape = MAN, turn = 0, strength = 1) {
      if (ns >= S) return;
      sAt.array.set([x, z > 0 ? ground(x, z) : 0, z, size], 4 * ns); sWay.array.set([shape, turn, strength], 3 * ns++);
    },
    commitShadows(rain = 0) {
      shGeo.instanceCount = ns;
      for (const a of [sAt, sWay]) { a.clearUpdateRanges(); a.addUpdateRange(0, ns * a.itemSize); a.needsUpdate = true; }
      // Cloud and rain take the edge off the sun; so does the night.
      const sun = live ? sat((live.sunI - .6) / 2.6) : 1; dark.value = (.3 + .42 * sun) * (1 - .35 * rain); ns = 0;
    },
    // A hoof comes down at speed: clods behind, spray in the wet, dust on hard ground.
    hoof(x, z, yaw, speed, wet) {
      const bx = -sin(yaw), bz = -cos(yaw), s = api.scale, d = api.dry * (1 - wet);
      const px = x + any(-.5, .5) + bx, pz = z + any(-.5, .5) + bz;
      for (let i = 0; i < 3; i++) add('mud', px, .1, pz, bx * speed * any(.1, .5) + any(-1.2, 1.2), any(1.8, 5.2), bz * speed * any(.1, .5) + any(-1.2, 1.2), s * any(.7, 1.3));
      if (d < .6) add(wet > .6 ? 'water' : 'slop', px, .25, pz, bx * 1.4, any(1.2, 2.6), bz * 1.4, s);
      if (random() < .3 + d) add('dust', px, .4, pz, bx * 1.5, any(.4, 1.1), bz * 1.5, s * (.8 + .7 * d), .8 + .5 * d);
      if (random() < .5) mark(HOOF, px, pz, .55 * s, .75, 0, -yaw);
    },
    // One arrow strikes the ground.
    arrow(x, z, wet) {
      if (wet) { add('water', x, .2, z, 0, 2, 0, .7 * api.scale); add('ripple', x, .06, z, 0, 0, 0, api.scale); return; }
      add('mud', x, .08, z, any(-.7, .7), any(1.5, 3.4), any(-.9, .3), .7 * api.scale);
      add(api.dry > .5 ? 'dust' : 'slop', x, .15, z, 0, 1, 0, .5 * api.scale, .8);
    },
    // An arrow, a sword or an axe on plate.
    steel(x, y, z, n = 5, power = 1) { add('glint', x, y, z, 0, 0, 0, api.scale * power); burst('spark', x, y, z, n, .8 * power); },
    // A horse goes down, or a charge meets the line.
    crash(x, z, yaw = 0, power = 1) {
      const s = api.scale, fx = sin(yaw), fz = cos(yaw);
      for (let i = 0; i < 16 * power; i++) { const q = any(1, 4) * power; add('mud', x + any(-.8, .8), .15, z + any(-.8, .8), fx * q + any(-2.2, 2.2), any(2, 6.5) * power, fz * q + any(-2.2, 2.2), s * any(.7, 1.7)); }
      for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(api.dry > .5 ? 'dust' : 'slop', x, .35, z, cos(a) * 2 + fx * 2, any(1, 2.6), sin(a) * 2 + fz * 2, s * 1.7 * power, 1.2); }
      for (let i = 0; i < 3; i++) add('dust', x + any(-1, 1), .6, z + any(-1, 1), fx * 1.6 + any(-1, 1), any(.3, 1.2), fz * 1.6 + any(-1, 1), s * 1.5 * power, 1.3);
      mark(CHURN, x + fx, z + fz, 2.1 * s * power, .85);
    },
    // A gun fires towards -z: flame, a rolling bank of white smoke, burning wads, and the ground jumping under it.
    gun(x, y, z, power = 1) {
      for (let i = 0; i < 2; i++) add('flash', x, y, z - i * 1.6 * power, 0, 0, -3, power * (1.2 - i * .45));
      for (let i = 0; i < 9; i++) add('fire', x + any(-.2, .2), y, z - any(0, 2.4) * power, any(-1, 1), any(-.3, 1.2), -any(4, 15) * power, 1.7 * power, .6);
      for (let i = 0; i < 26; i++) { const u = i / 26; add('powder', x + any(-.4, .4), y + any(-.2, .3), z - u * 3 * power, any(-1.6, 1.6) * (1 + u), any(.1, 1.5), -any(1, 15) * power * (1 - u * .4), power * any(.7, 1.35), any(.7, 1.4), u * .12); }
      for (let i = 0; i < 20; i++) add('ember', x, y, z, any(-2.6, 2.6), any(0, 4), -any(5, 18) * power);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; add('dust', x + cos(a), .3, z + 1 + sin(a), cos(a) * 4.5 * power, .4, sin(a) * 4.5 * power, 1.3 * power, 1.1); }
      mark(SCORCH, x, z - 1.6 * power, 2.3 * power, .8);
    },
    // Where the ball comes down in a field.
    ball(x, z, power = 1) {
      for (let i = 0; i < 26; i++) add(i % 4 ? 'mud' : 'stone', x + any(-.5, .5), .1, z + any(-.5, .5), any(-3, 3), any(4, 10) * power, any(-5, 1.5), any(.9, 2) * power);
      for (let i = 0; i < 9; i++) add('dust', x + any(-.7, .7), .5 + i * .22, z + any(-.7, .7), any(-1.4, 1.4), any(1, 4.6), any(-1.6, 1), 1.7 * power, 1.5);
      mark(SCORCH, x, z, 1.9 * power, .9);
    },
    // A stone ball breaks a town wall.
    wall(x, y, z, power = 1) {
      add('flash', x, y, z + .5, 0, 0, 0, .5 * power);
      for (let i = 0; i < 34; i++) add('stone', x + any(-1, 1) * power, y + any(-1, 1), z, any(-4, 4), any(-1, 8), any(1, 9), any(.6, 1.9) * power);
      for (let i = 0; i < 24; i++) add('dust', x + any(-2, 2) * power, y - i * .28, z + any(.2, 1.4), any(-1.8, 1.8), any(-.8, 1.6), any(.5, 3.4), any(2, 3.8) * power, any(1.4, 2.4), i * .03);
      for (let i = 0; i < 6; i++) add('water', x + any(-3, 3), .3, z + any(2, 5), 0, any(3, 6), 0, 2, 1.3, any(.5, .9));
    },
    fallen(x, z, red) { burst(api.dry > .5 ? 'dust' : 'slop', x, .2, z, 2, .8); burst('mud', x, .15, z, 5, .7); mark(SOAK, x + any(-.4, .4), z + any(-.4, .4), .85 * api.scale, .6, red); mark(CHURN, x, z, 1.3 * api.scale, .55); },
  };
  return api;
}
export { CHURN, HOOF, SCORCH, SOAK };
