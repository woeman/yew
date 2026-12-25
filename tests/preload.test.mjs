// play.html asks for its modules early. A name that no longer matches an import would be fetched twice or for nothing.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
function imports(file, seen = new Set()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  const [name] = file.split('?');
  for (const [, to] of fs.readFileSync(path.join(root, name), 'utf8').matchAll(/^(?:import|export)\b[^;'"]*?\bfrom\s*['"](\.[^'"]+)['"]/gm)) {
    const [f, q] = to.split('?');
    imports(path.posix.join(path.posix.dirname(name), f) + (q ? '?' + q : ''), seen);
  }
  return seen;
}
test('play.html preloads exactly what play.js imports', () => {
  const html = fs.readFileSync(path.join(root, 'play.html'), 'utf8');
  const listed = [...html.matchAll(/rel="modulepreload" href="\.\/([^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(listed, [...imports('play.js')].sort());
});
for (const page of ['play.js', 'main.js']) test(page + ' loads one version of each module', () => {
  const versions = {};
  for (const f of imports(page)) { const [n] = f.split('?'); (versions[n] ??= new Set()).add(f); }
  for (const [n, v] of Object.entries(versions)) assert.equal(v.size, 1, n + ': ' + [...v].join(' '));
});
