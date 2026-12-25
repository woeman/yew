// Yew • the plain men of both armies, no two quite alike. Each has a number, and from it come the dye of his jack
// and hose, what he wears on his head, his skin, his hair and beard, and the build of his face and body.
// It is all done with one set of four numbers a man and a few more heads, so a thousand men cost what they did.
import * as T from '../three.module.min.js';
import { modelOf } from '../line.js?v=6';
import { Head, on, angle, face, cup, aventail, kettle, helmMaterial, OPEN, BROW } from './helms1346.js';

const { sin, cos, PI, floor } = Math;
const pick = (id, k) => { const v = sin(id * 127.1 + k * 311.7) * 43758.5453; return v - floor(v); };
const vec = a => `vec3(${a.map(v => v.toFixed(3)).join(',')})`;

// Dyes in linear light. Undyed linen, fustian and russet were cheap and common; madder, woad and weld were the
// ordinary dyes of the time, and faded.
const JACK = [[.40, .33, .235], [.36, .27, .17], [.36, .27, .17], [.25, .135, .075], [.27, .255, .23], [.17, .068, .045], [.085, .115, .155], [.125, .135, .072], [.115, .075, .05], [.43, .37, .28]];
const HOSE = [[.045, .04, .038], [.13, .040, .028], [.042, .058, .092], [.055, .066, .035], [.11, .065, .04], [.21, .17, .12], [.09, .085, .08]];
const CAPS = [[.17, .032, .026], [.05, .078, .13], [.07, .10, .045], [.12, .065, .035], [.30, .21, .11], [.05, .045, .045], [.24, .23, .21]];
const HAIR = [[.028, .018, .012], [.07, .038, .018], [.13, .07, .03], [.22, .13, .055], [.15, .05, .018], [.16, .15, .14]];
const table = (name, list) => `const vec3 ${name}[${list.length}]=vec3[${list.length}](${list.map(vec).join(',')});`;
const from = (name, list, x) => `${name}[int(min(${(list.length - 1).toFixed(1)},floor(${x}*${list.length.toFixed(1)})))]`;

// Which joints are which part of the body, for the two rigs. The archer's bow has joints of its own.
const PARTS = { Longbow: { trunk: [2, 3, 4], arm: [6, 7, 31, 32], leg: [36, 37, 39, 40] }, Bill: { trunk: [1, 2, 3], arm: [5, 6, 10, 11], leg: [15, 16, 18, 19] } };
const any = list => list.map(j => `abs(jointId.x-${j}.)<.5`).join('||');

// The body: jack, hose and St George's cross, which Henry ordered every man to wear before and behind.
function clothe(material, file, cross) {
  const part = PARTS[file], before = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'yew-folk-v1' + file + cross;
  material.onBeforeCompile = s => {
    before(s);
    s.vertexShader = `attribute vec4 who; varying vec4 vPart; varying vec3 vJack,vHose,vRest; ${table('JACK', JACK)} ${table('HOSE', HOSE)}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest=position; vPart=vec4((${any(part.trunk)}||${any(part.arm)})?1.:0.,(${any(part.leg)})?1.:0.,(${any(part.trunk)})?1.:0.,fract(who.x*37.));
      vJack=${from('JACK', JACK, 'who.x')}*(.80+.36*fract(who.x*71.)); vHose=${from('HOSE', HOSE, 'who.y')}*(.78+.4*fract(who.y*53.));`);
    s.fragmentShader = `varying vec4 vPart; varying vec3 vJack,vHose,vRest;\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)), red=diffuseColor.r/max(.004,diffuseColor.g);
      float bag=step(.198,vRest.x)*step(vRest.y,.99);                       // the arrow bag stays plain
      float hose=vPart.y*step(.12,vRest.y), jack=vPart.x*(1.-bag)*(1.-hose);
      float sewn=step(4.2,red)*step(.05,diffuseColor.r)*vPart.z;            // the small cross in the paint, unpicked
      float strap=(1.-smoothstep(.022,.045,lum))*(1.-sewn);
      float weave=mix(clamp(lum/.165,.25,1.5),1.16+.10*sin(vRest.x*230.),sewn); vec3 worn=vJack*weave;
      diffuseColor.rgb=mix(diffuseColor.rgb,worn,jack*(1.-strap));
      diffuseColor.rgb=mix(diffuseColor.rgb,vHose*clamp(lum/.042,.35,1.6),hose);
      ${cross ? `vec2 c=abs(vRest.xy-vec2(0.,1.285)); float wide=.021+.007*vPart.w;
      float band=max(step(c.x,wide)*step(c.y,.125),step(c.y,wide)*step(c.x,.112))*vPart.z;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.016,.014)*(.45+.55*weave),band);` : ''}
      // Field dirt climbs the legs, more on some than on others.
      float dirt=smoothstep(.62,.04,vRest.y+.12*sin(vRest.x*61.+vPart.w*40.)*sin(vRest.y*47.+vRest.z*53.))*(.25+.55*vPart.w);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.062,.038),dirt);`);
  };
  return material;
}

// The French light men keep the paint and the tint of their coats. Their hose are dyed apart, and some coats are better kept.
function hosed(material) {
  const before = material.onBeforeCompile;
  material.customProgramCacheKey = () => 'yew-folk-hosed-v2';
  material.onBeforeCompile = s => {
    before(s);
    s.vertexShader = `attribute vec4 who; varying vec3 vHose,vRest; varying vec2 vWorn; ${table('HOSE', HOSE)}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vRest=position; vWorn=vec2(jointId.w>98.?2.:(${any(PARTS.Bill.leg)})?1.:0.,fract(who.x*37.)); vHose=${from('HOSE', HOSE, 'who.y')}*(.85+.4*fract(who.y*53.));`);
    s.fragmentShader = `varying vec3 vHose,vRest; varying vec2 vWorn;\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11)), hose=step(.5,vWorn.x)*step(.12,vRest.y)*max(step(1.5,vWorn.x),1.-smoothstep(.50,.53,vRest.y));
      diffuseColor.rgb*=.95+.75*vWorn.y;`).replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vHose*clamp(lum/.035,.55,1.5),hose);
      float dirt=smoothstep(.55,.04,vRest.y+.12*sin(vRest.x*61.+vWorn.y*40.)*sin(vRest.y*47.+vRest.z*53.))*(.25+.5*vWorn.y);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.095,.062,.038),dirt);`);
  };
  return material;
}

// The head: the archer's own face, made broader or longer, darker or fairer, bearded or shaved.
const FOLK = {
  head(s) {
    s.vertexShader = `attribute vec4 who; varying vec3 vCap,vHair; varying vec4 vFace; ${table('CAPS', CAPS)} ${table('HAIR', HAIR)}\n` + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vCap=${from('CAPS', CAPS, 'who.z')}*(.8+.4*fract(who.z*61.)); vHair=${from('HAIR', HAIR, 'fract(who.w*17.)')};
      vFace=vec4(fract(who.w*29.),fract(who.w*43.),fract(who.w*97.),0.);
      if(finish.x>.9){
        vec3 build=vec3(fract(who.w*59.),fract(who.w*73.),fract(who.w*131.))-.5; float low=smoothstep(1.66,1.55,position.y);
        transformed.x*=1.+.10*build.x+.24*build.y*low;                       // narrow or broad, and the width of the jaw
        transformed.y-=.020*build.z*low;                                     // a long chin or a short one
        float nose=smoothstep(.034,.0,abs(position.x))*smoothstep(.034,.0,abs(position.y-1.645)); transformed.z-=.020*(build.y+.35)*nose;
      }`);
    s.fragmentShader = 'varying vec3 vCap,vHair; varying vec4 vFace;\n' + s.fragmentShader;
  },
  fragment: `
        if(vFinish.x>.9){
          float l=dot(diffuseColor.rgb,vec3(.3,.59,.11)), front=smoothstep(.0,-.05,vRest.z);
          float jaw=smoothstep(1.634,1.612,vRest.y)*front, lip=smoothstep(.022,.010,abs(vRest.x))*smoothstep(.012,.004,abs(vRest.y-1.612));
          vec3 skin=mix(vec3(.50,.275,.185),vec3(.36,.175,.105),vFace.x);
          float hair=1.-smoothstep(.02,.07,l);
          diffuseColor.rgb=mix(diffuseColor.rgb,skin*clamp(l/.21,.10,1.55),.62);
          diffuseColor.rgb=mix(diffuseColor.rgb,vHair*clamp(l/.05,.5,2.2),hair*(1.-front*.5));
          // Shaved, a week's stubble, or a full beard.
          float beard=smoothstep(.45,.80,vFace.y);
          diffuseColor.rgb=mix(diffuseColor.rgb,skin*clamp(.45+l/.30,.5,1.1),jaw*(1.-smoothstep(.15,.45,vFace.y))*.75*(1.-lip));
          diffuseColor.rgb=mix(diffuseColor.rgb,vHair*(.7+l*3.),jaw*beard*.85*(1.-lip));
        } else if(vFinish.x>.3) diffuseColor.rgb*=vHair*(.95+.16*sin(atan(vRest.x,vRest.z)*31.+vRest.y*40.)*sin(vRest.y*90.+vRest.x*70.));
        else if(vFinish.x>.1) diffuseColor.rgb*=vCap;`,
};

const DYED = [.2, .9, 0, 0], HAIRY = [.4, .8, 0, 0], LINEN = [0, .92, 0, 0], ONE = [1, 1, 1];
// Hair that shows under a cap, from temple to temple round the back.
const hair = (h, low = 1.585, top = 1.735) => {
  const a = h.round().filter(t => angle(t) >= OPEN * .82 && t > 0);
  return h.sheet(a, h.fine ? 4 : 2, (t, j) => { const u = j / (h.fine ? 4 : 2), y = top + (low - top) * u, w = 1 - .10 * u * u + (h.fine ? .02 * sin(t * 13) * u : 0); return on(t, y, .088 * w, .104 * w, .004); }, ONE, HAIRY);
};
const KINDS = {
  kettle: (h, g) => kettle(hair(face(h, g), 1.60, 1.688), g),
  // A felt cap with its edge turned up.
  cap: (h, g) => {
    hair(face(h, g)); const n = h.fine ? 7 : 3;
    h.sheet(h.round(), n, (t, j) => { const u = j / n, r = sin(u * PI / 2) ** .8; return on(t, 1.812 - .092 * u ** 1.7, .100 * r, .117 * r, .012 * (1 - u)); }, ONE, DYED);
    return h.sheet(h.round(), h.fine ? 3 : 1, (t, j) => { const u = j / (h.fine ? 3 : 1), out = 1 + .07 * sin(u * PI); return on(t, 1.742 - .034 * u, .103 * out, .120 * out); }, [.86, .86, .86], DYED);
  },
  // A wool hood with a cape over the shoulders and its long tail hanging behind.
  hood: (h, g) => {
    face(h, g); const from = h.c.length; cup(h, true); aventail(h, ONE, DYED);
    for (let i = from; i < h.c.length; i++) h.c[i] = i % 9 < 3 ? .97 : 1;
    for (let i = from / 3 * 4; i < h.f.length; i += 4) { h.f[i] = .2 * 255; h.f[i + 1] = .9 * 255; h.f[i + 2] = 0; h.f[i + 3] = 0; }
    const n = h.fine ? 6 : 2;
    return h.sheet([-1, -.33, .33, 1].map(v => v * PI), n, (t, j) => { const u = j / n, r = .036 - .020 * u; return [sin(t) * r + .012 * sin(u * 5), 1.735 - .34 * u, .100 + .050 * sin(u * 2.4) + .03 * u - cos(t) * r]; }, [.9, .9, .9], DYED);
  },
  // A linen coif, tied under the chin: what a man wore beneath a helmet, or alone.
  coif: (h, g) => {
    face(h, g); const a = h.round(), n = h.fine ? 7 : 3, m = h.fine ? 3 : 1;
    return h.sheet(a, n + m, (t, j) => { if (j >= n) { const u = (j - n) / m; return on(t, BROW + .012 - .118 * u, .088 - .010 * u, .106 - .014 * u); } const u = j / n, r = sin(u * PI / 2) ** .85; return on(t, 1.792 - .08 * u ** 1.6, .088 * r, .106 * r, .010 * (1 - u)); }, [.55, .52, .45], LINEN, { keep: (t, j) => j < n || angle(t) > OPEN });
  },
  // An open iron cap with mail to the shoulders.
  bascinet: (h, g) => aventail(cup(face(h, g))),
};

// The heads, as things to carry in a crowd's kit.
export async function loadHeads() {
  const { near, far, map } = await modelOf('Longbow', true);
  return (file, kinds = Object.keys(KINDS)) => {
    const joints = file === 'Longbow' ? { 14: 35, 3: 4 } : null, at = (fine, kind, g) => KINDS[kind](new Head(fine), g).build(false, joints);
    return Object.fromEntries(kinds.map(k => ['helm ' + k, { helm: k, folk: true, material: texture => helmMaterial(map, texture, FOLK), geometry: at(true, k, near), small: at(false, k, far) }]));
  };
}

// A man's own numbers, and what he wears on his head.
const numbers = id => [pick(id, 11), pick(id, 12), pick(id, 13), pick(id, 14)];
const HEADS = { archer: [['kettle', .42], ['cap', .64], ['hood', .82], ['bascinet', .92], ['coif', 1]], foot: [['kettle', .40], ['bascinet', .62], ['hood', .80], ['cap', .93], ['coif', 1]] };
export const headOf = (id, kind) => { const n = pick(id, 15); return HEADS[kind].find(([, to]) => n < to)[0]; };
const wide = id => .95 + .12 * pick(id, 16);

export const folk = (file, cross) => ({ numbers, girth: wide, clothe: m => file ? clothe(m, file, cross) : hosed(m) });      // for loadCrowd
