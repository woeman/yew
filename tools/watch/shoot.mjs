// Takes pictures of the watch-me-plays in a real browser (GitHub's, see .github/workflows/watch.yml).
//   node tools/watch/shoot.mjs jobs.json name      each job: { url, size: [w, h], from, every, count, fps, mobile }
import { chromium } from 'playwright';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const jobs = JSON.parse(fs.readFileSync(process.argv[2])), name = process.argv[3], J = jobs[name], root = process.cwd(), out = 'shots'; fs.mkdirSync(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8123);
const [w, h] = J.size || [1280, 720];
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: J.scale || 1, hasTouch: !!J.mobile, isMobile: !!J.mobile, serviceWorkers: 'block' })).newPage();
const said = []; page.on('console', m => { if (['error', 'warning'].includes(m.type()) || /^\[watch\]/.test(m.text())) said.push(`${m.type()}: ${m.text().slice(0, 300)}`); }); page.on('pageerror', e => said.push('PAGE ERROR ' + e.message + ' ' + (e.stack || '').slice(0, 400)));
await page.addInitScript({ path: path.join(root, 'tools/watch/clock.js') }); if (fs.existsSync('tools/watch/hook.js')) await page.addInitScript({ path: path.join(root, 'tools/watch/hook.js') });
await page.goto('http://localhost:8123/' + J.url);
const t0 = Date.now(), run = (s) => page.evaluate(([s, f]) => window.__run(s, f), [s, J.fps || 30]);
// wait for the first picture: keep the clock ticking while things load
for (let i = 0; i < 400; i++) { await run(.2); if (await page.evaluate(() => window.__ready ? window.__ready() : true)) break; await new Promise(r => setTimeout(r, 150)); }
console.log(`${name}: first picture after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
await run(J.from || 1);
for (let i = 0; i < (J.count || 6); i++) {
  await page.evaluate(() => window.__draw()); await page.evaluate(() => window.__draw());
  await page.screenshot({ path: `${out}/${name}-${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 78 });
  console.log(`${name} ${i} at ${await page.evaluate(() => window.__now().toFixed(0))} s, ${((Date.now() - t0) / 1000).toFixed(0)} s of work: ${await page.evaluate(() => window.__note ? window.__note() : '')}`);
  if (Date.now() - t0 > (J.most || 900) * 1000) { console.log('out of time'); break; }
  if (i < (J.count || 6) - 1) await run(J.every || 10);
}
console.log([...new Set(said)].slice(0, 40).join('\n') || 'no complaints from the page'); await browser.close(); process.exit(0);
