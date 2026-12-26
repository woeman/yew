// Takes pictures of the watch-me-plays in a real browser (GitHub's, see .github/workflows/watch.yml).
//   node tools/watch/shoot.mjs jobs.json name      each job: { url, size: [w, h], from, every, count, fps, mobile }
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const jobs = JSON.parse(fs.readFileSync(process.argv[2])), name = process.argv[3], J = jobs[name], root = process.cwd(), out = 'shots'; fs.mkdirSync(out, { recursive: true });
const TYPES = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8123);
const [w, h] = J.size || [1280, 720];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: J.scale || 1, hasTouch: !!J.mobile, isMobile: !!J.mobile, serviceWorkers: 'block' })).newPage();
const said = []; page.on('console', m => { if (['error', 'warning'].includes(m.type()) || /^\[watch\]/.test(m.text())) said.push(`${m.type()}: ${m.text().slice(0, 300)}`); }); page.on('pageerror', e => said.push('PAGE ERROR ' + e.message + ' ' + (e.stack || '').slice(0, 400)));
await page.addInitScript({ path: path.join(root, 'tools/watch/clock.js') }); if (fs.existsSync('tools/watch/hook.js')) await page.addInitScript({ path: path.join(root, 'tools/watch/hook.js') });
if (J.gentle) await page.addInitScript(() => { window.__gentle = true; });      // for what loads as it goes: the clock waits for it
await page.goto('http://localhost:8123/' + J.url);
const t0 = Date.now(), run = (s) => page.evaluate(([s, f]) => window.__run(s, f), [s, J.fps || 30]);
// wait for the first picture: keep the clock ticking while things load
for (let i = 0; i < 400; i++) { await run(.2); if (await page.evaluate(() => window.__ready ? window.__ready() : true)) break; await new Promise(r => setTimeout(r, 150)); }
console.log(`${name}: first picture after ${((Date.now() - t0) / 1000).toFixed(0)} s`);
for (let left = J.from || 1; left > 0; left -= 10) await run(Math.min(10, left));
for (let i = 0; i < (J.count || 6); i++) {
  await page.evaluate(() => window.__draw()); await page.evaluate(() => window.__draw());
  await page.screenshot({ path: `${out}/${name}-${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 78 });
  console.log(`${name} ${i} at ${await page.evaluate(() => window.__now().toFixed(0))} s, ${((Date.now() - t0) / 1000).toFixed(0)} s of work: ${await page.evaluate(() => window.__note ? window.__note() : '')}`);
  if (Date.now() - t0 > (J.most || 900) * 1000) { console.log('out of time'); break; }
  if (i < (J.count || 6) - 1) for (let left = J.every || 10; left > 0; left -= 10) await run(Math.min(10, left));
}
// The very end, with every frame drawn, as it is kept on the screen: last: seconds to play on.
if (J.last) { await page.evaluate(async ([s, f]) => { for (let i = 0; i < s * f; i++) await window.__draw(); }, [J.last, 30]); await page.screenshot({ path: `${out}/${name}-900.jpg`, type: 'jpeg', quality: 78 }); console.log(`${name} last: ${await page.evaluate(() => window.__note?.())}`); }
// One sheet of all the pictures, put in the log so that it can be read from there (tools/watch/fetch.sh).
const pics = fs.readdirSync(out).filter(f => f.startsWith(name + '-')).sort(), cols = J.cols || (w < h ? 6 : 3), cw = J.cell || (w < h ? 240 : 640), ch = Math.round(cw * h / w), per = cols * (J.rows || (w < h ? 2 : 4));
for (let s = 0; s * per < pics.length; s++) {
  const set = pics.slice(s * per, (s + 1) * per), p2 = await browser.newPage(); await p2.setViewportSize({ width: cols * cw, height: Math.ceil(set.length / cols) * ch });
  await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${cw}px);background:#000">${set.map(f => `<img style="width:${cw}px;height:${ch}px;display:block" src="data:image/jpeg;base64,${fs.readFileSync(`${out}/${f}`).toString('base64')}">`).join('')}`);
  await p2.waitForTimeout(400); const b = (await p2.screenshot({ type: 'jpeg', quality: J.q || 62 })).toString('base64'); await p2.close();
  console.log(`SHEET ${name}-${s} BEGIN`); for (let i = 0; i < b.length; i += 4000) console.log('S|' + b.slice(i, i + 4000)); console.log(`SHEET ${name}-${s} END`);
}
console.log([...new Set(said)].slice(0, 40).join('\n') || 'no complaints from the page'); await browser.close(); process.exit(0);
