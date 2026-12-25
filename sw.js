// Keeps a copy of the game on the phone so the installed app opens without a signal.
// The network always comes first, so a new version is played as soon as it is published
// and there is no version number to remember to change.
const CACHE = 'yew-offline';
const PAGE = './play.html';
// Pictures chosen at random, which a first visit may not have fetched.
const EXTRAS = ['the-draw', 'the-longbow', 'at-the-stakes', 'french-vanguard', 'crecy-genoese', 'crecy-blind-king', 'crecy-windmill', 'crecy-the-slope'].map(n => `./assets/loading/${n}.jpg`)
  .concat(['victory', 'defeat', 'tent', 'medals', 'seal', 'sprig', 'skin', 'card-crecy', 'card-french', 'card-endless', 'card-endless-crecy', 'card-stakes', 'card-day'].map(n => `./assets/ui/${n}.webp`));

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c =>
    Promise.all([PAGE, ...EXTRAS].map(url => c.add(url).catch(() => { /* fetched on a later visit */ })))));
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

// The first visit loads before this worker is in charge, so the page sends the list of what it used.
self.addEventListener('message', e => {
  if (!Array.isArray(e.data?.keep)) return;
  const urls = e.data.keep.filter(inScope);
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const url of urls) if (!await c.match(url)) await c.add(url).catch(() => { /* fetched on a later visit */ });
  })());
});

const inScope = url => url.startsWith(self.registration.scope);
self.addEventListener('fetch', e => {
  const { request } = e;
  if (request.method !== 'GET' || !inScope(request.url)) return;
  e.respondWith(answer(e));
});
async function answer(e) {
  const { request } = e, page = request.mode === 'navigate';
  try {
    const res = await fetch(request, { cache: 'no-cache' });   // ask the server, so a release shows at the next open
    if (res.status === 200) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(request, copy)).catch(() => { /* phone is full */ }));
    }
    return res;
  } catch (err) {
    const c = await caches.open(CACHE);
    const kept = await c.match(request, { ignoreSearch: page });
    if (kept) return kept;
    throw err;
  }
}
