// For shoot.mjs: when Yew has its first picture, and what is going on in it.
window.__ready = () => !!window.Yew?.field && document.getElementById('load').hidden;
window.__note = () => { const b = window.Yew?.b; return b ? `${b.phase} wave ${b.wave} t ${b.t.toFixed(0)}` : ''; };
