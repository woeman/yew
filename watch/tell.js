// Yew • talking to the page that shows this one (the TV channel). See `Talking to the channel page` in docs/watch.md.
const HOME = 'https://woeman.github.io', allowed = new Set([HOME, location.origin]);
// Whose page is this one inside? Only the game's own site and the channel are ever spoken to.
const target = (() => { if (parent === window) return null; try { return parent.location.origin === location.origin ? location.origin : HOME; } catch { return HOME; } })();
export function tell(event, more = {}) { if (target) parent.postMessage({ app: 'watch', event, ...more }, target); }
export function listen(on) { addEventListener('message', e => { if (allowed.has(e.origin) && e.source === parent && e.data?.app === 'watch' && (e.data.do === 'play' || e.data.do === 'pause')) on(e.data.do === 'pause'); }); }
