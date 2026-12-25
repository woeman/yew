// Loading screen for play.html: a painting from the art batches and one checked history fact.
// A separate module so it shows at once, before three.js and the battlefield have downloaded.
import { LOADING_FACTS, LOADING_ART, pick } from './data/loading.js';

const $ = id => document.getElementById(id);
const art = pick(LOADING_ART), img = $('load-art'), fact = pick(LOADING_FACTS);
img.onload = () => img.classList.add('on');
img.style.objectPosition = art.pos; img.alt = art.alt; img.src = art.src;
$('fact-text').textContent = fact.text;
$('fact-source').textContent = fact.source;
$('fact').hidden = false;
