// Yew • the country beyond the field, out to the skyline, and the water that lies in it.
// No man ever stands here. It is a few thousand triangles, coloured in the shader as a patchwork of fields.
import * as T from '../three.module.min.js';
import { bend } from './ridge.js';
import { RIVER, SUN } from './ground.js';
import { AIR } from './wind.js';

const { sin, cos, abs, max, min, PI, hypot, atan2 } = Math;
const sat = x => max(0, min(1, x)), smooth = x => x * x * (3 - 2 * x), step = (a, b, x) => smooth(sat((x - a) / (b - a)));

// Height of the land outside the painted field. It meets the field's own edge at its rim.
export function makeLand(b, look, bank, n) {
  const f = b.field, W = f.half + 60 + (look.wide || 0), z0 = -f.def.depth - 90, z1 = f.def.behind + 60;
  const roll = (x, z) => n(40 + x * .0052, 90 + z * .0047) * .7 + n(11 + x * .013, 70 - z * .012) * .3;
  const shape = {
    // Harfleur from the west: the drowned valley of the Lézarde to the left, salt marsh and the Seine to the right,
    // and the hill behind the town where Clarence lay.
    siege: (x, z) => {
      const east = step(-300, -470, z) * (46 + 34 * roll(x, z)), north = step(-330, -560, x) * (40 + 46 * roll(x, z)), west = step(130, 330, z) * (16 + 22 * roll(x, z)) * step(420, 160, x);
      const wet = -2.2 * max(step(-60, -90, x) * step(-600, -300, x), step(74, 100, x)) * step(230, 120, z);
      return x > 100 && z < 230 ? -2.2 + east * step(420, 60, x) + step(1000, 1150, hypot(x, z)) * 40 : max(north, east, west) + (north + east + west < 1 ? wet : 0);
    },
    river: (x, z) => { const wet = step(RIVER.from - 14, RIVER.from, z) * step(RIVER.to + 14, RIVER.to, z); return (3 + 30 * roll(x, z) * step(60, 420, abs(z - 40))) * (1 - wet) - 1.6 * wet; },
    fields: (x, z) => 4 + 34 * roll(x, z) * step(120, 520, hypot(x, z + 70)),
    agincourt: (x, z) => 5 + 22 * roll(x, z) * step(150, 560, hypot(x, z + 100)),
    ridge: (x, z) => 3 + 40 * roll(x, z) * step(150, 520, hypot(x, z + 70)) * (z > 60 ? .3 : 1),
  }[look.name];
  return { W, z0, z1, at: (x, z) => {
    const out = max(abs(x) - W, z0 - z, z - z1);
    if (out <= 0) return bank(x, z);
    const e = smooth(sat(out / 60)), edge = bank(max(-W, min(W, x)), max(z0, min(z1, z)));
    return edge * (1 - e) + shape(x, z) * e;
  } };
}

export function makeFarLand(scene, land, look, ground) {
  const { W, z0, z1, at } = land, cz = (z0 + z1) / 2, round = 128, rings = 22, pos = [], ix = [], hw = W - 3, hd = (z1 - z0) / 2 - 3;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= round; i++) {
    const a = i / round * 2 * PI, c = cos(a), s = sin(a), box = 1 / max(abs(c) / hw, abs(s) / hd), u = (j / rings) ** 1.9, d = box + (1250 - box) * u, x = c * d, z = cz + s * d;
    // The rim is tucked under the edge of the field.
    pos.push(x, j ? at(x, z) : at(x, z) - .5, z);
    if (j < rings && i < round) { const k = j * (round + 1) + i; ix.push(k, k + 1, k + round + 2, k, k + round + 2, k + round + 1); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  const p = look.ground, v = a => new T.Vector3(...a);
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { ...ground.uniforms, green1: { value: v(p.green1) }, green2: { value: v(p.green2) }, straw: { value: v(p.straw) }, soil: { value: v(p.soil1) }, wood: { value: v(p.wood || [.05, .07, .025]) }, woods: { value: p.woods ?? .56 } },
    vertexShader: `varying vec3 p,N;${bend()} void main(){ p=vec3(position.x,position.y+ridge(position.z),position.z); N=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 p,N; uniform vec3 green1,green2,straw,soil,wood,key,shade,fogTint,sun; uniform float woods,day,fogNear,fogFar,t; uniform sampler2D grainL;${AIR}
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec2 q=mat2(.94,-.34,.34,.94)*(p.xz+900.); q+=vec2(n(q*.011),n(q*.011+30.))*46.;
        vec2 size=vec2(58.,96.), c=floor(q/size), f=q-c*size; float r=h(c), cloth=texture2D(grainL,p.xz*.021).r;
        vec3 col=r<.3?green1:r<.55?mix(green1,straw,.75):r<.75?green2*1.2:mix(soil,straw,.2);
        col*=.72+.6*cloth; col*=1.+.06*sin(f.x*1.7);
        float d=min(min(f.x,size.x-f.x),min(f.y,size.y-f.y)); col=mix(col,wood,(1.-smoothstep(1.6,3.4,d+cloth*1.6))*step(.3,h(c+4.))*.85);
        float forest=smoothstep(woods,woods+.05,n(p.xz*.0085+7.)*.72+n(p.xz*.035)*.28); col=mix(col,wood*(.55+1.0*texture2D(grainL,p.xz*.045).r),forest);
        col=mix(col,vec3(.13,.12,.08)*(.7+.6*cloth),smoothstep(.6,-.5,p.y));      // salt marsh and mud at the water's edge
        float light=max(0.,dot(normalize(N),sun)), cloud=cloudAt(p.xz);
        col*=shade+key*light*1.12*cloud; col*=mix(vec3(.2,.27,.44),vec3(1.),day)*(1.+.18*smoothstep(10.,50.,cameraPosition.y))*.82;
        // Haze never quite closes over the skyline.
        gl_FragColor=vec4(mix(col,fogTint,min(.90,smoothstep(fogNear,fogFar*1.12,distance(cameraPosition,p)))),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(g, mat); m.name = 'The country beyond'; m.frustumCulled = false; scene.add(m);
}

// Water that knows how deep it lies: clear over the shallows, holding the sky further out.
export function makeWater(scene, land, ground, clock, [x0, x1, z0, z1], y, { tint = [.040, .046, .036], calm = 1, grain = 4 } = {}) {
  const line = (a, b) => { const out = [a]; for (let v = a; v < b;) { const far = max(0, abs(v) - land.W); v = min(b, v + grain + far * .28); out.push(v); } return out; };
  const xs = line(x0, x1), zs = line(z0, z1), pos = [], deep = [], ix = [], w = xs.length;
  zs.forEach((z, i) => xs.forEach((x, j) => { pos.push(x, y, z); deep.push(y - land.at(x, z)); }));
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < w - 1; j++) { const k = i * w + j; if (max(deep[k], deep[k + 1], deep[k + w], deep[k + w + 1]) < -.05) continue; ix.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
  if (!ix.length) return;
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('deep', new T.Float32BufferAttribute(deep, 1)); g.setIndex(ix);
  const mat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...ground.uniforms, tint: { value: new T.Vector3(...tint) }, calm: { value: calm } },
    vertexShader: `attribute float deep; varying vec3 p; varying float d;${bend()} void main(){ p=vec3(position.x,position.y+ridge(position.z),position.z); d=deep; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `varying vec3 p; varying float d; uniform float t,fogNear,fogFar,day,calm; uniform vec3 tint,key,shade,skyLow,skyHigh,fogTint,sun; uniform vec4 area; uniform sampler2D paintB;${AIR}
      float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      vec2 wave(vec2 q,vec2 k,float s){ float a=dot(q,k)+t*s; return k*cos(a+sin(a*.37)*1.6)/length(k); }
      void main(){
        vec2 q=p.xz; float slow=n(q*.045+t*.03+700.)*.6+n(q*.13-t*.05+300.)*.4, fine=n(q*.8+500.); q+=(slow-.5)*7.;
        float far=distance(cameraPosition,p), near_=1./(1.+far*.012);
        vec2 w=wave(q,vec2(.9,.35),1.1)*.30+wave(q,vec2(-.5,1.25),.9)*.26+wave(q,vec2(2.3,1.1),1.9)*.20*near_+wave(q,vec2(-1.7,2.9),2.3)*.16*near_+wave(q,vec2(5.1,-3.3),3.1)*.12*near_;
        float gust=gustAt(p.xz), cloud=cloudAt(p.xz); w*=calm*(.25+1.5*slow*slow+1.1*gust); vec3 N=normalize(vec3(-w.x*.085,1.,-w.y*.085)), V=normalize(cameraPosition-p), R=reflect(-V,N);
        float f=.03+.97*pow(1.-max(0.,dot(V,N)),4.2), depth=d+(fine-.5)*.22;
        vec3 sky=mix(skyLow,skyHigh,smoothstep(.0,.42,R.y)); // Torn cloud slides through it, and it is brighter than it should be, as painters have it.
        vec2 up=R.xz/(R.y+.3)*3.4+p.xz*.035+vec2(t*.07,t*.03)+w*.35; float torn=smoothstep(.34,.70,n(up)*.62+n(up*2.3+9.)*.38);
        sky=mix(sky,mix(skyHigh,skyLow,.6),torn*smoothstep(.1,.5,R.y))*mix(.56,1.,smoothstep(.0,.45,R.y))*(.84+.26*sin(R.x*7.+R.z*3.+slow*5.));
        vec2 uv=(p.xz-area.xy)/area.zw; float shadow=(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.)?texture2D(paintB,uv).b:0.;
        vec3 under=mix(tint*2.6+vec3(.03,.024,.012),tint,smoothstep(.0,1.1,depth))*(shade+key*.5*(1.-.7*shadow));
        vec3 c=mix(under+sky*.05,sky*(1.-.45*shadow),min(.94,.22+.12*torn+f*.9-.12*gust));
        float glint=n(q*vec2(1.1,2.6)+vec2(t*.5,-t*.8));       // the hidden sun comes back as sparks, not as a disc
        c+=pow(max(0.,dot(R,sun)),70.)*smoothstep(.62,.95,glint)*key*(.34*near_+.5)*cloud*(1.-shadow)+pow(max(0.,dot(R,sun)),14.)*key*.05*cloud*(1.-shadow);
        // It laps: two thin lines of foam ride in and draw back along the shore.
        float lap=.10+.07*sin(t*.9+n(q*.25)*7.), edge_=smoothstep(.045,.0,abs(depth-lap))+.55*smoothstep(.04,.0,abs(depth-lap-.17-.05*sin(t*.7+q.x*.3)));
        c+=edge_*smoothstep(.35,.7,n(q*2.1+t*.2))*.22*(shade+key*.4);
        c*=mix(vec3(.30,.36,.5),vec3(1.),day);
        gl_FragColor=vec4(mix(c,fogTint,min(.92,smoothstep(fogNear,fogFar,far))),smoothstep(-.02,.30,depth)*.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new T.Mesh(g, mat); m.renderOrder = 1; m.name = 'Water'; scene.add(m);
}
