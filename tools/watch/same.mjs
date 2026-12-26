// Is ordinary play the same as before, and are saves left alone? Plays the same minute on the live version and on this one.
import { chromium } from 'playwright-core';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [game, before] = process.argv.slice(2), here = process.cwd();
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const serve = (root, port) => http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'content-type': TYPES[f.split('.').pop()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(port);
serve(before, 8201); serve(here, 8202);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
fs.mkdirSync('shots', { recursive: true });
const store = p => p.evaluate(() => JSON.stringify(Object.fromEntries(Object.keys(localStorage).sort().map(k => [k, localStorage[k]]))));
const run = async (p, s) => { for (let left = s; left > 0; left -= 5) await p.evaluate(n => window.__run(n, 20), Math.min(5, left)); };
const until = async (p, what) => { for (let i = 0; i < 500; i++) { if (await p.evaluate(what).catch(() => false)) return true; await run(p, .1).catch(() => { }); await new Promise(r => setTimeout(r, 200)); } console.log('NEVER: ' + what); return false; };
async function open() {
  const p = await (await browser.newContext({ viewport: { width: 960, height: 540 }, serviceWorkers: 'block' })).newPage();
  p.on('pageerror', e => console.log('PAGE ERROR ' + e.message)); p.setDefaultTimeout(240000);
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; });
  await p.addInitScript({ path: path.join(here, 'tools/watch/clock.js') }); return p;
}
const picture = async (p, n) => { await p.evaluate(() => window.__draw()); await p.evaluate(() => window.__draw()); await p.screenshot({ path: `shots/${n}.jpg`, type: 'jpeg', quality: 80, timeout: 240000 }); };
const play = {
  minuit: async (p, at, n) => {
    await p.goto(at + '/index.html'); await until(p, () => !!window.minuit && !minuit.loading && !!minuit.level && minuit.mode === 'title'); await picture(p, n + '-title');
    await p.evaluate(() => document.querySelector('#bPlay').click()); await until(p, () => minuit.mode === 'play' || minuit.mode === 'cut'); await run(p, 3);
    for (let i = 0; i < 40 && await p.evaluate(() => minuit.mode === 'cut'); i++) { await p.evaluate(() => minuit.skipCut()); await run(p, 1); }
    await p.keyboard.down('w'); await run(p, 6); await p.keyboard.up('w'); await run(p, 20); await picture(p, n + '-play');
    return p.evaluate(() => `${minuit.levelId} ${minuit.mode} watch ${!!minuit.watch} auto ${!!minuit.autopilot} at ${minuit.player.pos.toArray().map(v => v.toFixed(1))}`);
  },
  yew: async (p, at, n) => {
    await p.goto(at + '/play.html'); await run(p, 3); await picture(p, n + '-title');
    await p.goto(at + '/play.html?play=1&seed=5'); await until(p, () => !!window.Yew?.b); await run(p, 3);
    await p.evaluate(() => { Yew.startDeploy(); }); await run(p, 1);
    await p.evaluate(() => { const { S, b } = Yew; for (const a of b.data.army) S.place(b, a.unit, a.x, a.z, a.face || 0); b.phase = 'between'; Yew.openCouncil(); }); await run(p, 1);
    await p.evaluate(() => { const { H, b } = Yew, d = H.decisionFor(b); if (d) H.decide(b, d, 1); Yew.openCouncil(); Yew.soundHorn(); }); await run(p, 90); await picture(p, n + '-play');
    return p.evaluate(() => { const s = Yew.S.summary(Yew.b); return `${document.body.dataset.screen} ${Yew.b.phase} t ${Yew.b.t.toFixed(1)} ${JSON.stringify(s)}`; });
  },
}[game];
const got = [];
let last;
for (const [n, at] of [['before', 'http://localhost:8201'], ['before-again', 'http://localhost:8201'], ['after', 'http://localhost:8202']]) { const p = await open(); const s = await play(p, at, n); got.push([s, await store(p)]); console.log(`${n}: ${s}\n  kept: ${got.at(-1)[1].slice(0, 900)}`); if (n === 'after') last = p; else await p.context().close(); }
const keys = s => Object.keys(JSON.parse(s)).join();
console.log('play the same as before: ' + (got[0][0] === got[2][0]) + '   (the old one twice: ' + (got[0][0] === got[1][0]) + ')');
console.log('the same things kept: ' + (keys(got[0][1]) === keys(got[2][1])) + ', word for word: ' + (got[0][1] === got[2][1]) + '   (the old one twice: ' + (got[0][1] === got[1][1]) + ')');
// Now watch, with those saves in place.
const was = await store(last), page = game === 'yew' ? '/play.html' : '/index.html', style = game === 'yew' ? 'ridge' : 'prowl';
for (const tv of ['', '&tv=1']) {
  await last.goto('http://localhost:8202' + page + '?watch=1&style=' + style + tv); await run(last, 2); await new Promise(r => setTimeout(r, 20000));
  for (let i = 0; i < 8; i++) { await run(last, 5); await new Promise(r => setTimeout(r, 1500)); }
  await picture(last, 'watch' + (tv ? '-tv' : '')); console.log(`saves untouched after watching${tv}: ` + (await store(last) === was));
}
await last.goto('http://localhost:8202' + page + '?watch=1&style=' + style); await run(last, 2); await new Promise(r => setTimeout(r, 15000)); await run(last, 5);
await last.keyboard.press('a').catch(() => { }); await new Promise(r => setTimeout(r, 6000)); await run(last, 8).catch(() => { }); await new Promise(r => setTimeout(r, 3000)); await run(last, 3).catch(() => { });
const now = await store(last); console.log('after a key takes over, saves the same: ' + (now === was) + (now === was ? '' : '\n  ' + was + '\n  ' + now)); await picture(last, 'left'); console.log('address now ' + last.url());
const pics = fs.readdirSync('shots').filter(f => f.endsWith('.jpg')), p2 = await browser.newPage(); await p2.setViewportSize({ width: 1440, height: Math.ceil(pics.length / 3) * 270 });
await p2.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(3,480px);background:#000">${pics.map(f => `<img style="width:480px;height:270px;display:block" src="data:image/jpeg;base64,${fs.readFileSync('shots/' + f).toString('base64')}">`).join('')}`);
await p2.waitForTimeout(500); const all = (await p2.screenshot({ type: 'jpeg', quality: 65 })).toString('base64'); console.log('pictures: ' + pics); console.log('SHEET same-0 BEGIN'); for (let i = 0; i < all.length; i += 4000) console.log('S|' + all.slice(i, i + 4000)); console.log('SHEET same-0 END');
await browser.close(); process.exit(0);
