// For shoot.mjs: when Yew has its first picture, and what is going on in it.
const inner = () => document.querySelector('#chapters iframe')?.contentWindow || window;
window.__ready = () => { try { const w = inner(); return w.location.search.includes('watch') ? !!w.Yew?.show : !!w.Yew; } catch { return false; } };
window.__note = () => { const Y = inner().Yew, b = Y?.b; return b ? `${b.phase} wave ${b.wave} t ${b.t.toFixed(0)} men ${b.companies.reduce((n, c) => n + c.men, 0)} | ${Y.show?.note()}` : ''; };
addEventListener('message', e => { if (e.data?.app === 'watch') console.log('[watch] told: ' + JSON.stringify(e.data)); });
