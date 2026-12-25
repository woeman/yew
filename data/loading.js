// The painting and fact shown while a battle loads, and the fact on the pause card. Crécy has its own; every other
// battle uses Agincourt's from history.js. docs/crecy-history.md says how Crécy's were checked.
import { LOADING_FACTS as AGINCOURT_FACTS, LOADING_ART as AGINCOURT_ART, pick } from './history.js';

const SUMPTION = 'Jonathan Sumption, Trial by Battle (1990)';
const AYTON = 'Ayton and Preston, The Battle of Crécy, 1346 (2005)';

// Keep each to 36 words or fewer, as in history.js.
export const CRECY_FACTS = [
  { id: 'crecy-genoese', title: 'The Genoese', text: 'The crossbowmen at the head of the French army were hired men from Genoa, led by Carlo Grimaldi and Antonio Doria. They were sent in without their great shields, which were still with the baggage.', source: AYTON },
  { id: 'crecy-storm', title: 'The storm', text: 'A sudden storm broke just before the fighting at Crécy. The ground turned to mud, and that made a crossbow slower still to load.', source: AYTON },
  { id: 'crecy-blind-king', title: 'The blind king', text: 'John, King of Bohemia, had been blind for some ten years. Froissart says his knights tied their reins to his so as not to lose him, and rode in. He was killed.', source: 'Froissart, Chronicles' },
  { id: 'crecy-pits', title: 'Pits, not stakes', text: 'The English at Crécy dug small pits in front of their line to bring down horses. Sharpened stakes became famous at Agincourt, sixty-nine years later.', source: SUMPTION },
  { id: 'crecy-lilies', title: 'The old lilies', text: 'In 1346 the French royal arms were strewn with many small gold lilies. The shield with just three came later, and was in use by Agincourt.', source: 'Royal seals of France' },
  { id: 'crecy-shields', title: 'Knights with shields', text: 'The knights of 1346 still carried small wooden shields and wore a good deal of mail. By 1415 plate covered a rich man so well that most left the shield behind.', source: AYTON },
  { id: 'crecy-horses', title: 'Horses without armour', text: 'The French horses at Crécy wore no armour. Arrows and pits brought many of them down before their riders could reach the English line.', source: AYTON },
  { id: 'crecy-dark', title: 'Into the dark', text: 'The French reached the field late in the day and attacked in the evening. Charge followed charge after dark, and the last faded out near midnight.', source: SUMPTION },
];
export const CRECY_ART = [
  { src: 'assets/loading/crecy-genoese.jpg', pos: '47% 50%', alt: 'Genoese crossbowmen in padded coats and kettle hats walking uphill through the rain' },
  { src: 'assets/loading/crecy-blind-king.jpg', pos: '50% 50%', alt: 'Blind King John of Bohemia riding between two knights whose reins are tied to his' },
  { src: 'assets/loading/crecy-windmill.jpg', pos: '40% 50%', alt: 'English archers waiting on the ridge at Crécy by a windmill, with pits dug in the slope' },
  { src: 'assets/loading/crecy-the-slope.jpg', pos: '34% 50%', alt: 'French knights under a banner of lilies looking up at the English line at sunset' },
];

// Read as the page loads, before play.js clears the note that covers hosts which drop the hash.
const atCrecy = (() => {
  if (typeof location === 'undefined') return false;
  let note = '';
  try { note = sessionStorage.getItem('yew-next') || ''; } catch { /* closed */ }
  return /^(endless-)?crecy$/.test(location.hash.slice(1) || note);
})();
export const LOADING_FACTS = atCrecy ? CRECY_FACTS : AGINCOURT_FACTS;
export const LOADING_ART = atCrecy ? CRECY_ART : AGINCOURT_ART;
export { pick };
