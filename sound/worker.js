// Yew • makes the battle sounds away from the page, so the battlefield never stutters while it does.
import { MAKES, needed } from './makes.js';
onmessage = e => { for (const k of needed(e.data)) { const x = MAKES[k](); postMessage([k, x], [x.buffer]); } postMessage(null); };
