// Installing Yew on a phone: the offline worker and the "Install on this phone" button on the title.
const installed = matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true;
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const phone = matchMedia('(pointer: coarse)').matches;
const btn = document.getElementById('install-btn'), how = document.getElementById('install-how');
let offer = null;                 // Chrome's own install prompt, once it allows one

// The browser menu works everywhere, so phones always get the button, prompt or not.
btn.hidden = installed || !phone;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; btn.hidden = installed; how.hidden = true; });
addEventListener('appinstalled', () => { offer = null; btn.hidden = true; how.hidden = true; });

btn.onclick = () => {
  if (offer) { offer.prompt(); offer = null; return; }   // a prompt can be used only once
  how.textContent = ios
    ? 'Tap the Share button, then Add to Home Screen.'
    : 'Open the browser menu (⋮), then tap Add to Home screen or Install app.';
  how.hidden = false;
};

if ('serviceWorker' in navigator) {
  const loaded = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r, { once: true }));
  loaded
    .then(() => navigator.serviceWorker.register('./sw.js'))
    .then(() => navigator.serviceWorker.ready)
    .then(reg => {
      const keep = () => reg.active.postMessage({ keep: performance.getEntriesByType('resource').map(r => r.name.split('#')[0]) });
      // The battlefield and the sounds go on loading after the page itself.
      keep(); setTimeout(keep, 20000); setTimeout(keep, 90000);
    })
    .catch(() => { /* the game plays without it */ });
}
