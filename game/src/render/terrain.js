// Landscape is composited once per terrain change. A single atlas supplies the
// brushwork; all banks, paths, roofs and defences follow the live tile data.
const T = 48;
export async function loadTerrain(A, load) {
  A.landscape = await load('assets/art/landscape.webp');
  if (!A.landscape) return;
  // Cut out the tower flags and parapets once, before the first battle.
  const gate = document.createElement('canvas');
  gate.width = 410; gate.height = 397;
  const ctx = gate.getContext('2d');
  ctx.translate(-839, -837);
  ctx.clip(new Path2D('M839 945 H868 V924 Q869 894 924 884 V838 L966 848 L1002 888 L967 884 L948 882 V889 Q983 896 985 919 H1103 Q1112 895 1160 884 V838 L1201 849 L1237 888 L1203 884 L1185 881 V890 Q1223 900 1221 946 H1249 V1234 H839 Z'));
  ctx.drawImage(A.landscape, 0, 0);
  A.gate = gate;
}

function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Trace boundaries of like terrain clockwise, including holes. Turn right at
// diagonal contacts. Round bends and roughen straight runs within a tile edge.
function contour(g, chars, roughness, rand) {
  const edges = new Map(), stride = g.W + 1;
  const at = (x, y) => x >= 0 && x < g.W && y >= 0 && y < g.H && chars.includes(g.tiles[y * g.W + x]);
  const add = (a, b) => {
    if (!edges.has(a)) edges.set(a, []);
    edges.get(a).push(b);
  };
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) {
    if (!at(x, y)) continue;
    const a = y * stride + x, b = a + 1, c = b + stride, d = a + stride;
    if (!at(x, y - 1)) add(a, b);
    if (!at(x + 1, y)) add(b, c);
    if (!at(x, y + 1)) add(c, d);
    if (!at(x - 1, y)) add(d, a);
  }
  if (!edges.size) return null;
  const path = new Path2D(), strands = [];
  const right = { 1: stride, [stride]: -1, '-1': -stride, [-stride]: 1 };
  const X = i => (i === 0 ? -0.6 : i === g.W ? i + 0.6 : i) * T;
  const Y = i => (i === 0 ? -0.6 : i === g.H ? i + 0.6 : i) * T;
  const curve = chars === 'w~' ? .35 : chars === 'r' ? .04 : .19;
  while (edges.size) {
    const first = edges.keys().next().value, pts = [];
    let a = first, prev = null;
    do {
      const list = edges.get(a);
      const j = list.length === 2 && prev !== null ? list.indexOf(a + right[a - prev]) : 0;
      const b = list.splice(j, 1)[0];
      if (!list.length) edges.delete(a);
      pts.push([X(a % stride), Y(Math.floor(a / stride))]);
      prev = a; a = b;
    } while (a !== first);
    // Smooth the angular tile corners before adding small organic offsets.
    const smooth = pts.map((p, i) => {
      const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
      return p.map((v, k) => v + curve * (a[k] + b[k] - 2 * v));
    });
    path.moveTo(...smooth[0]);
    for (let i = 0; i < smooth.length; i++) {
      const [x, y] = smooth[i], [xx, yy] = smooth[(i+1) % smooth.length];
      const dx = xx - x, dy = yy - y;
      if (['w~', '/', '^', 'H', 'T'].includes(chars)) strands.push({ x, y, dx, dy });
      for (let j = 0; j < 4; j++) {
        const d = (j + .5) / 4, f = (j + 1) / 4;
        const k = (rand() - .5) * roughness;
        path.quadraticCurveTo(x + d * dx + k * dy, y + d * dy - k * dx, x + f * dx, y + f * dy);
      }
    }
    path.closePath();
  }
  return { path, strands };
}

// Mirrored washes keep light and dark marks continuous at the joins.
function wash(ctx, image, cell, size, opacity = 1) {
  if (!image) return;
  const w = size * T;
  ctx.save();
  ctx.globalAlpha = opacity;
  for (let y = 0; y * w < ctx.canvas.height; y++) {
    for (let x = 0; x * w < ctx.canvas.width; x++) {
      ctx.save();
      ctx.translate((x + (x & 1)) * w, (y + (y & 1)) * w);
      ctx.scale(x & 1 ? -1 : 1, y & 1 ? -1 : 1);
      ctx.drawImage(image, 418 * (cell % 3) + 5, 418 * Math.floor(cell / 3) + 5, 408, 408, 0, 0, w, w);
      ctx.restore();
    }
  }
  ctx.restore();
}

function stroke(ctx, path, ink, width) {
  ctx.strokeStyle = ink; ctx.lineWidth = width; ctx.stroke(path);
}

function paintLand(ctx, g, A, rand) {
  const w = ctx.canvas.width, h = ctx.canvas.height, atlas = A.landscape;
  const glaze = ink => { ctx.fillStyle = ink; ctx.fillRect(0, 0, w, h); };
  // Fallow fields, or the packed earth at the foot of the Crécy ridge.
  glaze('#6c553e');
  if (A.art.ground) {
    ctx.fillStyle = ctx.createPattern(A.art.ground, 'repeat');
    ctx.fillRect(0, 0, w, h);
  }
  wash(ctx, atlas, 1, 8.7, g.mapId === 'crecy' ? 0.47 : 0.31);
  if (g.mapId !== 'crecy') wash(ctx, atlas, 0, 9.6, 0.23);
  glaze('#16233436');

  // Cut each feature from its own painted ground. Recess banks into the
  // earth and cast a shaded lip downhill from raised ground.
  function layer(chars, cell, size, tint, lift = 0, jitter = 0.25, opacity = 1) {
    const shape = contour(g, chars, jitter, rand);
    if (!shape) return;
    const { path, strands } = shape;
    if (lift > 0) {
      ctx.save(); ctx.translate(3 * lift, 5 * lift);
      ctx.fillStyle = '#17150f88'; ctx.fill(path);
      stroke(ctx, path, '#17110e41', 12 * lift);
      stroke(ctx, path, '#18130e47', 5 * lift);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = g.D.TILES[chars[0]].color; ctx.fill(path);
    wash(ctx, atlas, cell, size, opacity);
    if (cell === 0) wash(ctx, atlas, 3, 5.6, .16);
    if (cell === 3) wash(ctx, atlas, 4, 5.2, .43);
    if (chars === '~') wash(ctx, atlas, 5, 3.8, .50);
    glaze(tint);
    if (lift < 0) {
      stroke(ctx, path, '#1a140d30', 21);
      stroke(ctx, path, '#1a140d75', 7);
    } else if (lift > 0) {
      stroke(ctx, path, '#21160863', 11);
      stroke(ctx, path, '#fff2bf33', 2);
    }
    ctx.restore();
    stroke(ctx, path, '#19120d21', 6);
    if (strands.length) edgeMarks(ctx, strands, chars, rand);
  }
  layer(',', 0, 7.7, '#16232c66', 0, .44);
  layer('=', 1, 5.3, '#2c253644', -1, .21);
  layer('/', 0, 7.2, '#1b363c55', 1, .24);
  layer('^', 0, 8.4, '#61321b2a', 1.6, .26);
  layer('x', 3, 3.4, '#35464376', 0, .38, .55);
  layer('w~', 2, 9.1, '#23485455', -1, .22);
  layer('~', 2, 5.5, '#a2c1be47', 0, .46, .8);
  layer('H', 3, 4.7, '#1b2d2e50', 1, .51);
  layer('T', 4, 3.2, '#14252855', 1, .58);
  layer(g.mapId === 'harfleur' ? '_h#GErR' : '_h#GrR', 5, 4, '#1417226b', 0, .06);
  layer('r', 5, 4.8, '#31273644', .46, .05);
  // Late sunlight broken by clouds.
  const light = ctx.createLinearGradient(0, 0, w * .53, h);
  light.addColorStop(0, '#34415c66');
  light.addColorStop(.22, '#ffd78916');
  light.addColorStop(.42, '#14243138');
  light.addColorStop(.60, '#ffca6e21');
  light.addColorStop(.79, '#12243636');
  light.addColorStop(1, '#d6a7611a');
  glaze(light);
  margins(ctx, g, rand);
}

// Fine glints of chalk at cut banks, reeds in the marsh, stones and foam at
// the edges of the river. Keep the ford itself clear enough to spot at a glance.
function margins(ctx, g, rand) {
  for (let i = 0; i < g.tiles.length; i++) {
    const ch = g.tiles[i], x = (i % g.W + .5) * T, y = (Math.floor(i / g.W) + .5) * T;
    if ('~,.'.includes(ch)) {
      const ford = ch === '~';
      ctx.fillStyle = ford ? '#ffffff87' : '#decba453';
      for (let k = 0; k < (ford ? 9 : 4); k++) {
        const X = x + (rand() - .5) * T, Y = y + (rand() - .5) * T;
        ctx.fillRect(X, Y, 1 + rand() * (ford ? 9 : 3), .6 + rand());
      }
    }
    if (ch === 'x') {
      ctx.beginPath();
      for (let k = 0; k < 32; k++) {
        const X = x + (rand() - .5) * T, Y = y + (rand() - .5) * T;
        ctx.moveTo(X,Y); ctx.lineTo(X-2-rand()*3, Y-3-rand()*9);
      }
      ctx.lineWidth=1.25; ctx.strokeStyle='#b9975c9e'; ctx.stroke();
    }
  }
}

// Batch small strokes rather than switching paint for every leaf and pebble.
function edgeMarks(ctx, strands, chars, rand) {
  const leaf = 'HT'.includes(chars), water = chars === 'w~';
  const shade = new Path2D(), warm = new Path2D(), light = new Path2D();
  for (const { x, y, dx, dy } of strands) {
    for (let k = 0; k < (water ? 29 : 14); k++) {
      const a = rand(), b = (rand() - .5) * .33;
      const X = x + dx * a - dy * b, Y = y + dy * a + dx * b;
      const size = 1 + rand() * (leaf ? 4 : 5);
      shade.rect(X + 1, Y + 1, size, size * .7);
      warm.rect(X, Y, size, size * .65);
      light.rect(X, Y, size * .73, .9);
      if (water) light.rect(X - .18 * dy, Y + .18 * dx, rand() * 7 + 1, .5 + rand());
    }
  }
  ctx.fillStyle = '#2419098a'; ctx.fill(shade);
  ctx.fillStyle = leaf ? '#82723091' : '#84694bc9'; ctx.fill(warm);
  ctx.fillStyle = water ? '#c5e1dbaf' : '#e8b96388'; ctx.fill(light);
}

function rubble(ctx, x, y, rand, atlas) {
  for (let k = 0; k < 46; k++) {
    const w = 3 + rand() * 10, h = 3 + rand() * 7;
    ctx.save();
    ctx.translate(x + (rand() - .5) * T, y + (rand() - .5) * T);
    ctx.rotate(rand() * 3);
    ctx.fillStyle = '#261f18ac'; ctx.fillRect(-w / 2, -h / 2, w + 1, h + 2);
    if (atlas) {
      ctx.drawImage(atlas, 476 + rand() * 219, 1018 + rand() * 112, 49, 29, -w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = '#837664'; ctx.fillRect(-w / 2, -h / 2, w, h);
    }
    ctx.fillStyle = '#e1c6928c'; ctx.fillRect(-w / 2, -h / 2, w, 1);
    ctx.restore();
  }
}

export function buildTerrain(renderer, g) {
  const c = renderer.terrain || document.createElement('canvas');
  // During a siege, repaint just the breached sections. The surrounding
  // street and town roofs are unchanged, even after several simultaneous hits.
  if (renderer.terrain && renderer.terrainTiles === g.tiles && !g.map.art && g.tiles.every((ch, i) =>
    ch === renderer.terrainCopy[i] || (ch === 'R' && '#G'.includes(renderer.terrainCopy[i])))) {
    const ctx = c.getContext('2d');
    for (let i = 0; i < g.tiles.length; i++) if (g.tiles[i] !== renderer.terrainCopy[i]) {
      rubble(ctx, (i % g.W + .5) * T, (Math.floor(i / g.W) + .5) * T, random(i), renderer.A.landscape);
      renderer.terrainCopy[i] = 'R';
    }
    return;
  }
  renderer.terrainTiles = g.tiles; renderer.terrainCopy = g.tiles.slice();
  c.width = g.W * T; c.height = g.H * T;
  const ctx = c.getContext('2d'), A = renderer.A;
  const rand = random(g.mapId.length * 977 + g.W * 31);
  const art = g.map.art && A.art[g.map.art];
  if (art) ctx.drawImage(art, 0, 0, c.width, c.height);
  else paintLand(ctx, g, A, rand);

  for (let i = 0; i < g.tiles.length; i++) {
    const ch = g.tiles[i], x = (i % g.W + .5) * T, y = (Math.floor(i / g.W) + .5) * T;
    if (ch === 'R') rubble(ctx, x, y, random(i), A.landscape);
    if (ch === 'h') house(ctx, x, y, A.landscape, random(i * 769));
    if (ch === '#' || ch === 'G') {
      ctx.fillStyle = '#1613127a';
      ctx.fillRect(x - T / 2, y + 0.2 * T, T, .43 * T);
    }
  }
  renderer.terrain = c; renderer.T = T;
}

function house(ctx, x, y, image, rand) {
  const roofs = [[4, 837, 114, 208], [130, 841, 141, 190], [284, 842, 125, 186],
    [5, 1056, 96, 195], [112, 1038, 133, 213], [260, 1040, 145, 211]];
  const roof = roofs[Math.floor(rand() * roofs.length)];
  ctx.save(); ctx.translate(x, y);
  ctx.rotate((rand() - .5) * .12);
  ctx.fillStyle = '#171310ab';
  ctx.fillRect(-T * .41, -T * .68, T, 1.4 * T);
  const h = T * (1.16 + rand() * .23);
  if (image) ctx.drawImage(image, ...roof, -T * .5, T * .51 - h, T, h);
  ctx.restore();
}

// Keep the gate in two independently destructible halves. Each occupied tile
// keeps its own HP indicator and the terrain below it becomes rubble on breach.
export function drawWallTop(ctx, st, g, A) {
  const image = A.landscape, gate = st.unit === 'gate';
  const hp = Math.max(0, st.hp / st.s.hp);
  const x = st.x - .5, y = st.y - .5;
  const left = x > 0 && g.tiles[st.i - 1] === 'R', right = x < g.W - 1 && g.tiles[st.i + 1] === 'R';
  if (left || right) {
    ctx.save();
    // Chip the newly exposed stone without changing the live tile bounds.
    ctx.beginPath();
    for (const side of [0, 1]) {
      const broken = side ? right : left, sign = side ? -1 : 1;
      for (let i = 0; i <= 25; i++) {
        const dy = (side ? 25 - i : i) / 12;
        const chip = broken ? ((i * 17 + 7) % 13) * .009 * (1.5 - .5 * dy) : 0;
        ctx.lineTo(x + side + chip * sign, y + dy - 1);
      }
    }
    ctx.closePath(); ctx.clip();
  }
  if (image && gate) {
    const side = g.map.rows[Math.floor(st.y)][Math.floor(st.x) - 1] === 'G' ? 1 : 0;
    ctx.drawImage(A.gate, 205 * side, 0, 205, 397, x, y - 1, 1.005, 2.04);
  } else if (image) {
    ctx.drawImage(image, 436, 895, 312, 303, x, y - .36, 1.01, 1.38);
  } else {
    ctx.fillStyle = gate ? '#755436' : '#9b937e'; ctx.fillRect(x, y - .35, 1, 1.35);
  }
  if (left || right) ctx.restore();
  if (hp < .999) {
    if (hp < .7) {
      ctx.save(); ctx.translate(x, y);
      const soot = ctx.createRadialGradient(.44, .27, .03, .44, .27, .49);
      soot.addColorStop(0, '#1f110cf4'); soot.addColorStop(.3, '#261709aa'); soot.addColorStop(1, '#180c0000');
      ctx.fillStyle = soot; ctx.fillRect(0, -.22, 1, .98);
      ctx.beginPath();
      ctx.moveTo(.32, -.22); ctx.lineTo(.37, -.07); ctx.lineTo(.35, -.01);
      ctx.lineTo(.48, .12); ctx.lineTo(.45, .21); ctx.lineTo(.39, .27);
      ctx.lineTo(.47, .37); ctx.lineTo(.45, .48); ctx.lineTo(.56, .51);
      ctx.lineTo(.54, .62); ctx.lineTo(.62, .67);
      if (hp < .33) {
        ctx.lineTo(.51, .83); ctx.lineTo(.55, .94);
        ctx.moveTo(.45, .21); ctx.lineTo(.62, .25); ctx.lineTo(.66, .15); ctx.lineTo(.78, .13);
      }
      ctx.lineWidth = .023; ctx.strokeStyle = '#150e09c5'; ctx.stroke(); ctx.restore();
    }
    const barY = gate ? y - 1.1 : y - .47;
    ctx.fillStyle = '#180e0c'; ctx.fillRect(x + .08, barY, .84, .10);
    ctx.fillStyle = hp < .35 ? '#eb7953' : '#edd58e';
    ctx.fillRect(x + .1, barY + .02, hp * .8, .06);
  }
}
