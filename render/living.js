// Yew • paintings that move. A painting and a mask go to the graphics chip, which draws the painting back with
// water running, surf breaking, wind going through leaves and grass, cloth stirring, and fire flickering.
// The masks are made by tools/living.py (the map) and tools/living-scenes.py (the pictures on the road).
// Without WebGL these return null and the painting stays still.
const VERT = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;v.y=1.-v.y;gl_Position=vec4(p,0.,1.);}';
const NOISE = `precision highp float;varying vec2 v;uniform sampler2D art,mask;uniform float t;uniform vec4 part;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float gust(vec2 p){return smoothstep(.42,.8,n(vec2(p.x*.9-t*.42,p.y*1.5+t*.05))*.72+n(vec2(p.x*2.6-t*1.1,p.y*3.1))*.28);}
`;
// Distances in the map shader are in 1/1440 of the painting's side.
const MAP = NOISE + `uniform float wind;
vec4 left(vec2 u){return texture2D(mask,vec2(clamp(u.x,.001,.999)*.5,u.y));}
vec4 right(vec2 u){return texture2D(mask,vec2(.5+clamp(u.x,.001,.999)*.5,u.y));}
void main(){
  vec2 u=part.xy+v*part.zw,p=u*1440.;vec4 a=left(u);
  float wet=smoothstep(.25,.75,a.r);vec3 c;
  if(wet>.01){
    vec4 b=right(u);vec2 run=b.rg*2.-1.;float river=smoothstep(.4,.6,a.g),shore=b.b*(1.-river);
    // slow swell under everything
    vec2 swell=vec2(sin(p.y*.09+t*.9+n(p*.03)*6.),cos(p.x*.07-t*1.1+n(p*.03+9.)*6.))*mix(1.5,.35,river);
    // the paint itself travels: two copies, each starting again while the other is in full view
    float far=mix(mix(15.,9.,shore),10.,river),pace=mix(.15,.3,river),q=t*pace+n(p*.02)*1.7,k1=fract(q),k2=fract(q+.5);
    vec2 o1=(run*(k1-.5)*far+swell)/1440.,o2=(run*(k2-.5)*far+swell)/1440.;
    o1*=smoothstep(.35,.8,left(u-o1).r);o2*=smoothstep(.35,.8,left(u-o2).r);
    c=mix(texture2D(art,u-o1).rgb,texture2D(art,u-o2).rgb,abs(k1*2.-1.));
    // long crests rolling down the Channel, lit on their backs and dark behind; ripples carried along by the rivers
    vec2 e=p+vec2(0.,n(p*vec2(.022,.03))*15.+n(p*.09)*4.);
    float w=n(vec2(e.x*.028-t*.2,e.y*.13-t*.5))*.6+n(vec2(e.x*.08+t*.15,e.y*.3-t*.9))*.4,torn=smoothstep(.35,.7,n(p*vec2(.22,.6)+vec2(-t*.8,0.)));
    float r=mix(n((p-run*(k1-.5)*far)*.33),n((p-run*(k2-.5)*far)*.33),abs(k1*2.-1.));
    float back=smoothstep(.6,.7,w)*(1.-smoothstep(.7,.8,w))*torn,open=(1.-river)*(1.-shore*.6);
    c*=1.+(w-.5)*.42*open+(r-.5)*.26*river;
    c+=(c*.35+vec3(.1,.12,.12))*back*open+vec3(.05,.07,.08)*smoothstep(.62,.85,r)*river;
    // surf: lines of foam that roll in and break up on the land
    float roll=fract(shore*1.55-t*.13+n(p*.018)*.8),line=smoothstep(.72,.93,roll)*(1.-smoothstep(.95,1.,roll));
    float lace=smoothstep(.36,.62,n(p*.16+run*-t*.7)*.55+n(p*.42+t*.2)*.45);
    c=mix(c,vec3(.95,.95,.9),line*lace*smoothstep(.16,.5,shore)*.85*(1.-river));
    // the sun caught here and there along the crests
    vec2 cell=floor(p/vec2(7.,3.)),in_=fract(p/vec2(7.,3.))-.5;float seed=h(cell);
    c+=vec3(1.,.85,.55)*step(.86,seed)*pow(max(0.,sin(t*(1.1+seed)+seed*90.)),6.)*smoothstep(.5,.0,length(in_*vec2(1.,1.3)))*smoothstep(.5,.66,w)*.7*open;
    if(wet<1.)c=mix(texture2D(art,u).rgb,c,wet);
  }else{
    // trees lean in the gusts, each crown in its own time; grass only shivers
    float g=gust(p*.006)*wind,leaf=smoothstep(.4,.8,a.b),own=n(p*.035)*6.28;
    float sway=(sin(t*1.9+own)*.55+sin(t*3.3+own*2.+p.y*.05)*.25)*(.35+g)+g*1.1;
    vec2 o=vec2(sway,abs(sway)*.18)*leaf*1.75;
    o+=vec2(sin(t*5.+p.x*.5+p.y*.31+own),cos(t*4.3+p.x*.37))*(.12+.4*g)*a.b*mix(.55,.4,leaf);
    c=texture2D(art,u-o/1440.).rgb;
    // the wind laid over the fields: the blades turn their pale side up as it passes
    float grass=smoothstep(.12,.3,a.b)*(1.-leaf);
    float blades=n(vec2(p.x*.3-t*2.6,p.y*.9))*.6+n(vec2(p.x*.09-t*1.3,p.y*.3))*.4;
    c*=1.+grass*g*(blades*.75-.24)+leaf*(g*.24-.06+.1*sin(t*2.6+own*3.+p.x*.2)*g);
    c+=vec3(.05,.048,.02)*grass*g*smoothstep(.5,.8,blades);
  }
  gl_FragColor=vec4(c,1.);
}`;
// The pictures on the road. Red: water. Green: what the wind moves. Blue: fire and hot light. Distances in 1/1000 of the width.
const SCENE = NOISE + `uniform float tall,fog,rain;
void main(){
  vec2 u=part.xy+v*part.zw,p=vec2(u.x,u.y*tall)*1000.;vec3 m=texture2D(mask,u).rgb;
  float g=gust(p*.004+3.),own=n(p*.02)*6.28;vec2 o=vec2(0.);
  o+=vec2(sin(p.y*.16-t*1.7+n(p*.03)*5.)*1.5+sin(p.y*.4+t*2.3)*.7,cos(p.x*.05+t*1.3+p.y*.13)*1.5)*m.r;
  o+=vec2(sin(t*2.1+own+p.x*.03)*(.8+1.6*g)+g*2.2,sin(t*2.7+own+p.x*.05)*(.5+1.1*g))*m.g;
  o+=vec2(sin(t*7.+p.y*.12)*1.3,sin(t*9.+p.x*.1)*2.2)*m.b;
  o*=1./1000.;vec3 c=texture2D(art,u-vec2(o.x,o.y/tall)).rgb;
  float w=n(vec2(p.x*.018+t*.25,p.y*.13-t*.85))*.6+n(vec2(p.x*.05-t*.3,p.y*.3-t*1.2))*.4;
  float pool=m.r*(.25+.75*smoothstep(-.03,.05,c.b-c.r));c*=1.+(w-.5)*.4*pool;c+=c*smoothstep(.6,.82,w)*.32*pool;     // the light stays off the men standing in it
  float f=.5+.3*sin(t*11.+sin(t*3.7)*2.)+.2*sin(t*23.+1.);c*=1.+m.b*(f-.4)*.55;c+=vec3(.3,.12,.02)*m.b*f*.5;
  if(fog>0.){float d=n(vec2(p.x*.004-t*.05,p.y*.013))*.6+n(vec2(p.x*.011-t*.09,p.y*.03+t*.02))*.4;c=mix(c,vec3(.68,.68,.7),smoothstep(.42,.85,d)*fog*smoothstep(1.,.35,abs(u.y-.42)*2.2));}
  if(rain>0.){for(float i=1.;i<3.;i++){vec2 q=vec2(p.x*.05*i+p.y*.009*i,p.y*.0065*i+i*3.);float col=floor(q.x);q.y-=t*(2.3+h(vec2(col,i))*1.2)*.9;float s=h(vec2(col,floor(q.y)+i*7.));
    c+=vec3(.55,.6,.68)*step(.72,s)*smoothstep(.09,.0,abs(fract(q.x)-.5))*smoothstep(0.,.3,fract(q.y))*smoothstep(.62,.3,fract(q.y))*.4*rain/i;}}
  gl_FragColor=vec4(c,1.);
}`;

// `tight` pictures (the map) are looked at from near and far, so they get the smaller copies the chip picks from.
function painter(frag, art, mask, names) {
  const cv = document.createElement('canvas'), how = { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'low-power' }, gl = cv.getContext('webgl2', how) || cv.getContext('webgl', how);
  if (!gl) return null;
  const big = Math.max(art.width, art.height); if (big > gl.getParameter(gl.MAX_TEXTURE_SIZE) || !gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) return null;
  const prog = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, frag]]) { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); }
  gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('living painting:', gl.getProgramInfoLog(prog)); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const place = Object.fromEntries(['art', 'mask', 't', 'part', ...names].map(n => [n, gl.getUniformLocation(prog, n)])), two = !!gl.texStorage2D || !(art.width & (art.width - 1)) && !(art.height & (art.height - 1));
  function load(unit, image, mips) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mips) gl.generateMipmap(gl.TEXTURE_2D);
  }
  load(0, art, two); load(1, mask); gl.uniform1i(place.art, 0); gl.uniform1i(place.mask, 1);
  let lost = false, soft = 1, slow = 0, drawn = 0; const put = (unit, image) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image); };
  cv.addEventListener('webglcontextlost', () => { lost = true; });
  return {
    canvas: cv,
    swap(a, m) { if (!lost) { put(0, a); put(1, m); } },     // another picture on the same canvas
    // part: which piece of the painting fills the canvas, [left, top, width, height] from 0 to 1. Returns false when it cannot draw.
    draw(w, h, part, t, more = {}) {
      if (lost) return false;
      const now = performance.now(), gap = now - drawn; drawn = now;     // a slow phone gets a softer picture rather than a jerky one
      slow = gap > 52 && gap < 400 ? slow + 1 : Math.max(0, slow - .5); if (slow > 14 && soft > .5) { soft *= .75; slow = 0; }
      w = Math.max(1, Math.round(w * soft)); h = Math.max(1, Math.round(h * soft)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h); gl.uniform4f(place.part, ...part); gl.uniform1f(place.t, t);
      for (const k of names) gl.uniform1f(place[k], more[k] || 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3); return true;
    },
    end() { lost = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); },     // gives the memory back before a battle
  };
}
const safely = make => { try { return make(); } catch (e) { console.warn('living painting:', e); return null; } };
export const livingMap = (art, mask) => safely(() => painter(MAP, art, mask, ['wind']));
export const livingScene = (art, mask) => safely(() => painter(SCENE, art, mask, ['tall', 'fog', 'rain']));

// The picture over the story: it lies on top of the still one, drifts slowly nearer, and stops with the page.
const AIR = { horses: { fog: .22 }, 'wrong-bank': { rain: 1 }, downs: { fog: .5 }, causeway: { fog: .28 }, valley: { rain: .7 }, dawn: { fog: .6 }, '1346-ford': { fog: .16 }, sick: { fog: .15 } };
export function livingPicture(box, img) {
  const quiet = { show() {}, hide() {}, end() {} };
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return quiet;
  let made = null, name = '', raf = 0, t0 = 0, last = 0, over = false;
  function tick(now) {
    if (over || !box.isConnected || box.closest('[hidden]')) { raf = 0; end(); return; }
    raf = requestAnimationFrame(tick);
    if (now - last < 31) return; last = now;
    const W = box.clientWidth, H = box.clientHeight, d = Math.min(devicePixelRatio || 1, 2), t = (now - t0) / 1000; if (!W || !H) return;
    // the same crop as object-fit: cover, and a slow push in and out
    const a = img.naturalHeight / img.naturalWidth, z = 1 / (1.03 + .03 * Math.sin(t * .13 - 1.5)), w = Math.min(1, W * a / H) * z, h = Math.min(1, H / W / a) * z;
    if (!made.draw(W * d, H * d, [(1 - w) * (.5 + .12 * Math.sin(t * .09)), (1 - h) * .46, w, h], t, { tall: a, ...AIR[name] })) { made.canvas.remove(); over = true; }
  }
  function show(art, src) {     // called once the still picture has loaded
    if (over) return;
    const mask = new Image(); name = art;
    mask.onload = () => {
      if (over || name !== art) return;
      if (made) made.swap(img, mask); else { made = livingScene(img, mask); if (!made) { over = true; return; } box.append(made.canvas); }
      made.canvas.hidden = false; t0 = performance.now(); if (!raf) raf = requestAnimationFrame(tick);
    };
    mask.src = src;
  }
  const hide = () => { if (made) made.canvas.hidden = true; name = ''; };     // while the next picture is on its way
  function end() { over = true; made?.end(); made?.canvas.remove(); made = null; }
  return { show, hide, end };
}
