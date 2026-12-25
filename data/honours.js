// Yew • medals and challenges: what they are called and how each is won. No storage and no page here.
// A challenge's `won` reads one finished battle: { b, s, own, victory, level, base, days, mode, camp }.
//   b, s: the battle and its summary (sim/battle.js). own: the player's own bow (fps/stand.js).
// House rule: nothing here may ask for, count or reward the killing of the prisoners.
import { FAIR } from './levels.js';

export const METALS = ['Pewter', 'Bronze', 'Silver', 'Gold'];      // one for each level in data/levels.js
export const MEDALS = [
  { id: 'harfleur', name: 'Harfleur', how: 'Guard the great guns' },
  { id: 'corbie', name: 'Corbie', how: 'Save the banners' },
  { id: 'bethencourt', name: 'Béthencourt', how: 'Hold the far bank' },
  { id: 'agincourt', name: 'Agincourt', how: 'Win on Saint Crispin’s Day' },
  { id: 'calais', name: 'Calais', how: 'Finish the whole march' },
  { id: 'crecy', name: 'Crécy', how: 'Hold the ridge until dark' },
  { id: 'french', name: 'The French side', how: 'Break the English line' },
  { id: 'endless-agincourt', name: 'Endless: the mud', how: 'Hold wave after wave', endless: true },
  { id: 'endless-crecy', name: 'Endless: the ridge', how: 'Hold wave after wave', endless: true },
];
export const ENDLESS = [5, 10, 15, 20];     // waves held for each metal; on Gentle there is only pewter
export const endlessMetal = (waves, level) => {
  const n = ENDLESS.filter(w => waves >= w).length - 1;
  return level < FAIR ? Math.min(0, n) : n;
};

export const CHALLENGES = [
  // The bow
  { id: 'golden', group: 'Your own bow', name: 'The perfect moment', text: 'Loose 10 arrows on the gold ring in one battle.', any: true, won: g => g.own.perfects >= 10 },
  { id: 'row', group: 'Your own bow', name: 'Six in a row', text: 'Hit six times running with your own bow.', any: true, won: g => g.own.best >= 6 },
  { id: 'leaders', group: 'Your own bow', name: 'Pick out the captains', text: 'Bring down 3 leaders with your own bow in one battle, and win it.', won: g => g.victory && (g.s.leaders || 0) >= 3 },
  { id: 'twenty', group: 'Your own bow', name: 'One archer’s work', text: 'Bring down 20 men or horses yourself in one battle.', won: g => g.own.kills >= 20 },
  // The campaign
  { id: 'guns', group: 'The road to Calais', name: 'Keep them off the guns', text: 'Win at Harfleur with 10 of the 14 men who guard the guns still standing.', won: g => g.victory && g.base === 'harfleur' && !g.daily && guardLeft(g.b) >= 10 },
  { id: 'corbie', group: 'The road to Calais', name: 'Nothing to hide behind', text: 'Win at Corbie, without stakes, and lose fewer than 30 men.', won: g => g.victory && g.base === 'corbie' && !g.daily && g.s.englishLost < 30 },
  { id: 'bank', group: 'The road to Calais', name: 'Stakes on the far bank', text: 'Win at Béthencourt with 12 horses stopped by the stakes.', won: g => g.victory && g.base === 'bethencourt' && g.s.impaled >= 12 },
  { id: 'nine', group: 'The road to Calais', name: 'Every company home', text: 'Reach Calais with all nine companies still on the roll.', won: g => home(g) && g.camp.companies.every(c => c.men > 0) },
  { id: 'veterans', group: 'The road to Calais', name: 'Old soldiers', text: 'Reach Calais with four veteran companies.', won: g => home(g) && g.camp.companies.filter(c => c.men > 0 && c.season >= 3).length >= 4 },
  // Agincourt
  { id: 'guard', group: 'Agincourt', name: 'The harder order', text: 'Refuse to kill the prisoners, set a guard over them, and still win.', won: g => g.victory && g.base === 'agincourt' && g.b.chosen?.prisoners === 1 },
  { id: 'bare', group: 'Agincourt', name: 'The stakes left behind', text: 'Win at Agincourt with no stakes in the ground.', won: g => g.victory && g.base === 'agincourt' && !g.b.staked },
  { id: 'thrift', group: 'Agincourt', name: 'Count the arrows', text: 'Win at Agincourt and loose fewer than 10,000 arrows.', won: g => g.victory && g.base === 'agincourt' && g.s.arrowsUsed < 10000 },
  { id: 'ransom', group: 'Agincourt', name: 'A lord’s ransom', text: 'Win at Agincourt with 240 living prisoners held for ransom.', won: g => g.victory && g.base === 'agincourt' && taken(g) >= 240 },
  // The other fields
  { id: 'spurs', group: 'Other fields', name: 'Let him win his spurs', text: 'Win at Crécy without sending the Prince any help.', won: g => g.victory && g.base === 'crecy' && g.b.chosen?.spurs === 0 },
  { id: 'pits', group: 'Other fields', name: 'The ground does the work', text: 'Bring down 30 horses in the pits at Crécy.', won: g => g.base === 'crecy' && g.s.impaled >= 30 },
  { id: 'two', group: 'Other fields', name: 'Before the rearguard', text: 'As the French, break the English line with only two divisions.', won: g => g.victory && g.base === 'french' && g.b.wave <= 1 },
  { id: 'both', group: 'Other fields', name: 'Mud and ridge', text: 'Hold 10 waves on both endless fields.', won: g => ['endless-agincourt', 'endless-crecy'].every(m => (g.state.medals[m] ?? -1) >= 1) },
  // Any battle
  { id: 'nerve', group: 'Any battle', name: 'Let them all come', text: 'Call the next wave early twice in one battle, and win.', won: g => g.victory && (g.s.early || 0) >= 2 },
  { id: 'days', group: 'Any battle', name: 'Three days’ fighting', text: 'Win the battle of the day on three different days.', any: true, won: g => g.days >= 3 },
  { id: 'hard', group: 'Any battle', name: 'Against the odds', text: 'Win any battle on Grim.', won: g => g.victory && g.level >= 3 },
];
const guardLeft = b => b.companies.filter(c => c.household).reduce((n, c) => n + c.men, 0);
const home = g => g.victory && g.camp?.stage === 'done';
// Only men still alive and held count.
const taken = g => g.b.captured;
