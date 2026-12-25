// Yew • the three battles on the road to Agincourt. Same shape as AGINCOURT in data/agincourt.js.
// What is on record and what the game adds is set down in docs/campaign-history.md.
import { AGINCOURT } from './agincourt.js';

const LINE = [
  { unit: 'archers', x: -54, z: -3, face: -.28 }, { unit: 'archers', x: -38, z: -1, face: -.18 }, { unit: 'archers', x: -21, z: 1, face: -.08 },
  { unit: 'menAtArms', x: -9, z: 0 }, { unit: 'archers', x: 0, z: 2 }, { unit: 'menAtArms', x: 9, z: 0 },
  { unit: 'archers', x: 21, z: 1, face: .08 }, { unit: 'archers', x: 38, z: -1, face: .18 }, { unit: 'archers', x: 54, z: -3, face: .28 },
];
const ZONES = { pool: { archers: 7, menAtArms: 2, cart: 2 }, zone: [-30, 40], stakeZone: [-60, 5], gap: 1.5, stakeSpacing: 1.1 };

// 15 September 1415. The garrison sallies from the Leure gate to burn the siege works.
export const HARFLEUR = {
  id: 'harfleur', name: 'Harfleur', title: 'The Great Guns', date: '15 September 1415', place: 'before the Leure gate',
  blurb: 'Henry’s guns have pounded Harfleur for weeks. Today the garrison comes out to burn them. Guard the guns.',
  start: 80, stakesPerMan: 0, shop: ['arrows', 'reinforce'],
  look: 'siege', gate: { x: 0, z: -158 },
  field: { depth: 146, behind: 70, halfWidthNear: 64, halfWidthFar: 74, wetBase: .06, wetNoise: .1, centreWet: .02, flood: false },
  weather: ['dry', 'dry', 'dry', 'dry'],
  army: LINE, carts: [{ x: -34, z: 28 }, { x: 34, z: 28 }],
  standard: { x: 0, z: 17, label: 'The great guns and their gunners', fell: 'The guns are burning.', guns: true, wounds: 14, household: 14 },
  baggage: { x: 0, z: 55 }, stakeGap: 5, deploy: { ...ZONES, stakeZone: [-30, 5] },
  routes: {
    centre: { width: 14, points: [[0, -156], [0, -140], [-8, -118], [6, -92], [-3, -64], [0, -36]] },
    left:   { width: 11, points: [[0, -156], [-4, -142], [-30, -124], [-48, -98], [-42, -68], [-50, -38]] },
    right:  { width: 11, points: [[0, -156], [4, -142], [30, -124], [50, -98], [42, -68], [50, -38]] },
  },
  hint: 'The French will come out of the gate and down three paths. They are after the guns behind your line.',
  waves: [
    { name: 'The gate opens', herald: 'Crossbowmen come out to shoot at us, with light men running ahead down the left. Broadheads cut down men without armour.',
      history: 'The garrison shot back every day with guns and crossbows. An English man-at-arms, Thomas Hostell, was struck in the head by a bolt here, and lived.',
      leaders: [{ type: 'crossbow', name: 'Captain of crossbows', why: 'Drop him and his men lose heart.' }],
      groups: [{ type: 'crossbow', count: 20, route: 'centre', delay: 0 }, { type: 'coutilier', count: 20, route: 'left', delay: 3 }] },
    { name: 'Fire for the siege works', herald: 'Men with torches and pitch, down both sides. They will run past anyone to reach the guns. Stop them in the open.',
      history: 'On 15 September the French sallied from the Leure gate, surprised the besiegers and set fire to the English works before they were driven back.',
      leaders: [{ type: 'torch', name: 'Torch-bearer', why: 'The rest light their fires from his.' }, { type: 'torch', name: 'Torch-bearer', why: 'The rest light their fires from his.' }],
      groups: [{ type: 'torch', count: 22, route: 'left', delay: 0 }, { type: 'torch', count: 22, route: 'right', delay: 5 }] },
    { name: 'The garrison sallies', herald: 'Men-at-arms on foot, in full plate, on dry ground. They will not tire here as men tire in mud. Bodkins, close in, and your own men-at-arms in the centre.',
      history: 'Raoul de Gaucourt had ridden into the town with 300 men-at-arms just before the English closed the last road. He led the defence.',
      leaders: [{ type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' }],
      groups: [{ type: 'footMaa', count: 28, route: 'centre', from: 30, delay: 0, aim: 'centre' }, { type: 'banner', count: 1, delay: 0, attach: 0 }, { type: 'crossbow', count: 14, route: 'right', delay: 6 }] },
    { name: 'The last sally', herald: 'Everyone who can still carry a weapon: men-at-arms in the centre, crossbows behind their great shields, and torches on the right.',
      history: 'The next day the English stormed the bulwark before the gate with fire arrows. Two days later the town agreed to surrender if no help came by the 22nd.',
      leaders: [{ type: 'torch', name: 'Torch-bearer', why: 'The rest light their fires from his.' }, { type: 'banner', name: 'Banner lord', why: 'The last lord still leading men out.' }],
      groups: [{ type: 'footMaa', count: 30, route: 'centre', from: 30, delay: 0, aim: 'centre' }, { type: 'banner', count: 1, delay: 0, attach: 0 },
               { type: 'torch', count: 22, route: 'right', delay: 4 }, { type: 'pavisier', count: 12, route: 'left', delay: 2 }, { type: 'crossbow', count: 14, route: 'left', delay: 5 }] },
  ],
  won: 'The guns are safe. Next day the English burned the bulwark before the gate, and on 22 September Harfleur opened its gates.',
};

// 17 October 1415. Horsemen out of Corbie, and no stakes yet.
export const CORBIE = {
  id: 'corbie', name: 'Corbie', title: 'Horsemen from Corbie', date: '17 October 1415', place: 'on the south bank of the Somme',
  blurb: 'The French ride out of Corbie at the marching column. Your archers have no stakes and nothing to hide behind.',
  start: 60, stakesPerMan: 0, shop: [],
  look: 'fields',
  field: { depth: 210, behind: 70, halfWidthNear: 70, halfWidthFar: 86, wetBase: .2, wetNoise: .16, centreWet: .04, flood: false },
  weather: ['drizzle', 'drizzle'],
  army: LINE, carts: [{ x: -20, z: 26 }, { x: 20, z: 26 }],
  standard: { x: 0, z: 16, label: 'The banners and the men who guard them', fell: 'The banners are lost.', wounds: 14, household: 14 },
  baggage: { x: 0, z: 55 }, stakeGap: 5, deploy: { ...ZONES, stakeZone: [-30, 5] },
  routes: {
    centre: { width: 16, points: [[0, -200], [14, -168], [-10, -130], [8, -90], [0, -40]] },
    left:   { width: 13, points: [[-40, -200], [-58, -165], [-40, -125], [-58, -82], [-48, -40]] },
    right:  { width: 13, points: [[40, -200], [58, -165], [42, -125], [58, -82], [48, -40]] },
  },
  hint: 'You have no stakes, and the first horsemen will come at your right. Put men-at-arms there, and keep the banners guarded: if they fall, the battle is lost.',
  waves: [
    { name: 'Out of the town', herald: 'Horsemen on the right, light foot on the left. Nothing stands between the horses and your archers. Volley early, and shoot at the horses.',
      history: 'The garrison of Corbie rode out and was beaten back. A later story says they seized the banner of Guienne and that John Bromley, a groom of the king’s chamber, won it back. No chronicle of the march mentions it.',
      leaders: [{ type: 'mountedMaa', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'mountedMaa', count: 10, route: 'right', delay: 0, aim: 'right' }, { type: 'coutilier', count: 14, route: 'left', from: 40, delay: 2 }] },
    { name: 'They ride for the banners', herald: 'Horsemen on both sides now, and men-at-arms on foot in the centre behind them. They want the banners.',
      history: 'Two French men-at-arms were taken here. Soon afterwards prisoners warned that the French meant to ride down Henry’s archers with hundreds of armoured horses.',
      leaders: [{ type: 'mountedMaa', route: 'left', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'mountedMaa', route: 'right', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'mountedMaa', count: 8, route: 'left', delay: 0, aim: 'left' }, { type: 'mountedMaa', count: 8, route: 'right', delay: 4, aim: 'right' }, { type: 'footMaa', count: 14, route: 'centre', from: 70, delay: 2, aim: 'centre' }] },
  ],
  won: 'The banners are saved and the horsemen are gone. The prisoners have something to tell the king.',
};

// 19 October 1415. Archers alone on the far bank of the Somme.
export const BETHENCOURT = {
  id: 'bethencourt', name: 'Béthencourt', title: 'The Far Bank', date: '19 October 1415', place: 'on the Somme',
  blurb: 'The archers have waded the Somme first. Until the men-at-arms can follow they are alone on the far bank, and the French have seen them.',
  start: 60, shop: [], arrivals: { menAtArms: 0 },
  look: 'river',
  field: { depth: 220, behind: 70, halfWidthNear: 60, halfWidthFar: 84, wetBase: .3, wetNoise: .2, centreWet: .06, flood: false },
  weather: ['drizzle', 'dry', 'dry'],
  army: LINE, carts: [{ x: 0, z: 22 }],
  standard: { x: 0, z: 12, label: 'The head of the causeway', fell: 'The causeway is lost.', wounds: 14, household: 14 },
  baggage: { x: 0, z: 55 }, stakeGap: 5, deploy: { ...ZONES, pool: { ...ZONES.pool, cart: 1 }, zone: [-30, 24] },
  routes: {
    centre: { width: 15, points: [[0, -205], [-16, -170], [10, -132], [-8, -94], [0, -40]] },
    left:   { width: 12, points: [[-46, -205], [-60, -168], [-42, -128], [-56, -86], [-46, -40]] },
    right:  { width: 12, points: [[46, -205], [60, -168], [42, -128], [56, -86], [46, -40]] },
  },
  hint: 'Now you have stakes, and the first horsemen will come down both sides. Plant them in front of your left and right.',
  waves: [
    { name: 'Alone on the bank', herald: 'French horsemen from the villages, down both sides. The men-at-arms are still across the water. Trust the stakes.',
      history: 'Archers waded over first. Men-at-arms followed on foot under Sir John Cornwall and Sir Gilbert Umfraville, to hold the far bank while the causeway was mended.',
      leaders: [{ type: 'varlet', name: 'Lead rider', why: 'Drop him and the riders scatter.' }],
      groups: [{ type: 'varlet', count: 16, route: 'left', delay: 0 }, { type: 'mountedMaa', count: 8, route: 'right', delay: 5, aim: 'right' }] },
    { name: 'The villages rise', herald: 'The first men-at-arms are over. French foot are coming down the middle with crossbows on the left.',
      history: 'The French had broken the causeways. The English mended them with doors, window frames and stairs pulled from the houses nearby.',
      leaders: [{ type: 'crossbow', name: 'Captain of crossbows', why: 'Drop him and his men lose heart.' }],
      groups: [{ type: 'coutilier', count: 20, route: 'centre', from: 40, delay: 0 }, { type: 'crossbow', count: 14, route: 'left', from: 40, delay: 2 }, { type: 'footMaa', count: 12, route: 'right', from: 80, delay: 5 }] },
    { name: 'Until nightfall', herald: 'Their last effort before dark: armoured horse on both wings and men-at-arms in the centre. Hold, and the whole army is across.',
      history: 'The main army began to cross about one in the afternoon. The last men were not over until about an hour after dark.',
      leaders: [{ type: 'mountedMaa', route: 'left', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'mountedMaa', route: 'right', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'mountedMaa', count: 11, route: 'left', delay: 0, aim: 'left' }, { type: 'mountedMaa', count: 11, route: 'right', delay: 3, aim: 'right' }, { type: 'footMaa', count: 18, route: 'centre', from: 90, delay: 2, aim: 'centre' }] },
  ],
  won: 'The whole army is across the Somme. On the real day the French horsemen came up, met the English vanguard and drew off.',
};

export const BATTLES = { harfleur: HARFLEUR, corbie: CORBIE, bethencourt: BETHENCOURT, agincourt: AGINCOURT };
