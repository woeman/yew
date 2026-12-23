// WebGL 2 battlefield. Loads the Agincourt plates and quiver, then paints the live game.
import { vert, frag } from './shaders.js';
import { infantry } from './infantry.js';
import { cast16, frame16 } from './scene.js';
import { landscape16 } from './land.js';

const asset = (name) => new URL('../../../assets/relief/' + name, import.meta.url);

async function gunzip(buf) {
  if (typeof DecompressionStream === 'function') {
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Response(stream).arrayBuffer();
  }
  throw Error('This browser cannot unpack the archer mesh');
}

function photo(url) {
  const img = new Image();
  img.src = url;
  return img.decode().then(() => img);
}

function uploadMesh(gl, { v, ind }) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const handles = [];
  for (const [kind, bytes] of [[gl.ARRAY_BUFFER, v], [gl.ELEMENT_ARRAY_BUFFER, ind]]) {
    const b = gl.createBuffer();
    handles.push(b);
    gl.bindBuffer(kind, b);
    gl.bufferData(kind, bytes, gl.STATIC_DRAW);
  }
  for (const [index, size, offset] of [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 4, 40]]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 56, offset);
  }
  return { vao, handles, length: ind.length };
}

export async function battlefield16() {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, depth: true, powerPreference: 'high-performance' });
  if (!gl) throw Error('This field needs WebGL 2');
  const [quiver, sky, loam] = await Promise.all([
    fetch(asset('quiver.gz')).then((r) => { if (!r.ok) throw Error('quiver'); return r.arrayBuffer(); }).then(gunzip),
    photo(asset('sky.jpg')),
    photo(asset('loam.jpg')),
  ]);
  infantry(quiver); // fail early if the clip is wrong
  const model = cast16(quiver);
  const program = gl.createProgram();
  for (const [kind, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const sh = gl.createShader(kind);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program, sh);
    gl.deleteShader(sh);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const locations = {}, loc = (n) => locations[n] ?? (locations[n] = gl.getUniformLocation(program, n));
  const buffers = model.meshes.map((mesh) => uploadMesh(gl, mesh));
  const T = gl.TEXTURE_2D;
  for (const [id, slot, im] of [['clouds', 0, sky], ['dirt', 1, loam], ['joints', 2, null]]) {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(T, gl.createTexture());
    gl.uniform1i(loc(id), slot);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(T, k, slot === 1 ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(T, gl.TEXTURE_MIN_FILTER, im ? gl.LINEAR_MIPMAP_LINEAR : gl.NEAREST);
    gl.texParameteri(T, gl.TEXTURE_MAG_FILTER, im ? gl.LINEAR : gl.NEAREST);
    if (im) {
      gl.texImage2D(T, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(T);
    } else gl.texImage2D(T, 0, gl.RGBA32F, 256, 256, 0, gl.RGBA, gl.FLOAT, null);
  }
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const paint = paint16(canvas, gl, T, loc, model, buffers, (mesh) => uploadMesh(gl, mesh));
  return { canvas, gl, paint };
}

export function paint16(canvas, gl, T, loc, model, buffers, upload) {
  let map = null, key = '', memory = {}, resolution = 1, cost = 0, samples = 0, crowd = 1;
  const land = buffers.length;
  model.meshes.fill(null);
  return function paint(r, g, dt) {
    if (gl.isContextLost()) throw Error('3D context lost');
    const k = g.mapId + ':' + g.terrainVersion;
    if (map !== g || k !== key) {
      const old = buffers[land];
      if (old) { gl.deleteVertexArray(old.vao); old.handles.forEach((b) => gl.deleteBuffer(b)); }
      model.build(landscape16, g);
      buffers[land] = upload(model.meshes.pop());
      // Mud rebuilds the ground mesh. Keep the slowed-frame crowd and picture cut.
      // A new battle or the next stand of the March starts the picture sharp again.
      const fresh = map !== g || !key.startsWith(g.mapId + ':');
      memory = fresh ? {} : memory; map = g; key = k;
      if (fresh) { samples = cost = 0; resolution = 1; crowd = 1; }
    }
    if (!g.paused && dt > 0) {
      cost += dt;
      if (++samples >= 16) {
        const frame = cost / samples;
        // Thin the drawn crowd and soften the picture together. The fight keeps its numbers.
        if (frame > 1 / 12) {
          crowd = 0.02;
          resolution = 0.22;
        } else if (frame > 1 / 28) {
          if (crowd > 0.02) crowd = crowd > 0.55 ? 0.22 : crowd > 0.18 ? 0.1 : crowd > 0.08 ? 0.04 : 0.02;
          if (resolution > 0.22) resolution = Math.max(0.22, resolution - 0.26);
        } else if (frame < 1 / 40) {
          if (crowd < 1) crowd = Math.min(1, crowd + 0.15);
          else if (resolution < 1) resolution = Math.min(1, resolution + 0.12);
        }
        samples = cost = 0;
      }
      memory.crowd = crowd;
    }
    const d = resolution * Math.min(r.dpr, Math.sqrt(870000 / Math.max(1, r.w * r.h)));
    const w = Math.max(1, Math.round(r.w * d)), h = Math.max(1, Math.round(r.h * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const clock = r.atmosphere?.time ?? r.time ?? 0;
    const quiet = r.atmosphere?.motion?.matches;
    const { draws, poses, uniforms, rows } = frame16(model, land, g, r, clock, w, h, memory, quiet);
    gl.viewport(0, 0, w, h);
    gl.depthMask(true);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    if (rows) gl.texSubImage2D(T, 0, 0, 0, 256, rows, gl.RGBA, gl.FLOAT, poses.subarray(0, 1024 * rows));
    gl.texSubImage2D(T, 0, 0, 254, 256, 2, gl.RGBA, gl.FLOAT, poses.subarray(254 * 1024));
    for (const [name, a] of Object.entries(uniforms)) gl['uniform' + a.length + 'fv'](loc(name), a);
    gl.disable(gl.BLEND);
    let blended = false, last = -1;
    for (const draw of draws) {
      if (draw.alpha !== blended) {
        blended = draw.alpha;
        if (blended) gl.enable(gl.BLEND); else gl.disable(gl.BLEND);
        gl.depthMask(!blended);
      }
      const item = buffers[draw.id];
      if (!item) continue;
      if (last !== draw.id) { gl.bindVertexArray(item.vao); last = draw.id; }
      gl.uniform4fv(loc('origin'), draw.origin);
      gl.uniform4fv(loc('style'), draw.style);
      gl.drawElements(gl.TRIANGLES, item.length, gl.UNSIGNED_INT, 0);
    }
    r.crowd = crowd; r.fieldResolution = resolution;
    r.ctx.drawImage(canvas, 0, 0, r.w, r.h);
  };
}
