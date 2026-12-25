// Yew • Crécy, 26 August 1346: Hold the Ridge. Same shape as AGINCOURT in data/agincourt.js.
// What is on record and what the game adds is set down in docs/crecy-history.md.
// The English stand along the top of a ridge; the ground falls away in front of them (`hill`).
export const CRECY = {
  id: 'crecy', name: 'Crécy', title: 'Hold the Ridge', date: '26 August 1346', place: 'between Crécy and Wadicourt',
  king: 'Edward', start: 140,
  look: 'ridge', arms: 'ancient',
  hint: 'The French must come uphill. Dig pits where their horses will gallop.',
  how: `<p>Edward III holds the top of a ridge. <b>The slope</b> slows every charge and tires men on foot.</p>
     <p><b>Pits</b> take the place of stakes. A horse that puts a foot in one at a gallop goes down, but each pit fills after two horses, so dig more between waves.</p>
     <p><b>The guns</b> fire once in each wave. They kill few, but the noise frightens men and horses.</p>`,
  goal: '<p>Keep the Prince’s line standing until the charges stop, some time after dark.</p>',
  won: 'On the real day the fighting faded out around midnight. English heralds counted 1,542 French lords and knights among the dead. The English lost perhaps 40 men, or perhaps nearer 300.',
  // drop: how far the valley lies below the ridge, in metres. speed: what is left of a man's or horse's pace going up.
  hill: { top: -12, foot: -186, drop: 17, speed: { horse: .84, plate: .8, light: .9 }, breath: .1 },
  pits: { trip: .85, fills: 2 },
  contactKills: 3.2,            // picked riders with the whole slope to gather on: what gets past the pits goes deep
  toTheLast: true,              // the last of a wave ride on instead of turning back: the charges at Crécy did not stop for losses
  rideDown: .3,                 // the chance that a horse going over a man on foot hurts him
  guns: { at: [[-16, 6], [16, 6], [34, 4]], range: 170 },
  field: { depth: 250, behind: 80, halfWidthNear: 72, halfWidthFar: 92, wetBase: .16, wetNoise: .16, centreWet: .05, flood: false },
  weather: ['dry', 'dry', 'dry', 'dry', 'dry', 'dry'],
  light: [1, .9, .74, .54, .38, .26],     // how much of the day is left as each wave comes
  army: [
    { unit: 'archers', x: -58, z: -4, face: -.28 }, { unit: 'archers', x: -42, z: -2, face: -.18 }, { unit: 'archers', x: -26, z: 0, face: -.08 },
    { unit: 'menAtArms', x: -13, z: 0 }, { unit: 'archers', x: -2, z: 2 }, { unit: 'menAtArms', x: 11, z: 0 },
    { unit: 'archers', x: 25, z: 0, face: .08 }, { unit: 'archers', x: 41, z: -2, face: .18 }, { unit: 'archers', x: 57, z: -4, face: .28 },
  ],
  carts: [{ x: -30, z: 30 }, { x: 30, z: 30 }],
  standard: { x: 0, z: 18, label: 'The banner of the Prince of Wales and his household', fell: 'The Prince’s banner has fallen.', wounds: 10, household: 12 },
  baggage: { x: 0, z: 58 }, stakeGap: 9,
  deploy: { pool: { archers: 7, menAtArms: 2, cart: 2 }, zone: [-30, 50], stakeZone: [-60, 0], gap: 1.5, stakeSpacing: 1.3 },
  routes: {
    centre: { width: 18, points: [[0, -215], [-10, -180], [6, -140], [-6, -96], [0, -42]] },
    left:   { width: 14, points: [[-44, -215], [-58, -176], [-44, -134], [-56, -90], [-50, -42]] },
    right:  { width: 14, points: [[46, -215], [60, -176], [44, -134], [58, -90], [50, -42]] },
  },
  waves: [
    { name: 'The Genoese', herald: 'Crossbowmen from Genoa come up the slope in the wet, without the great shields they shelter behind. Broadheads will do. Break them before they are close enough to shoot.',
      history: 'A sudden storm soaked both armies just before the fighting. The Genoese were sent straight in from the march, with their big shields still back in the baggage.',
      leaders: [{ type: 'genoese', name: 'Captain of the Genoese', why: 'Drop him and his men lose heart.' }],
      groups: [{ type: 'genoese', count: 34, route: 'centre', from: 30, delay: 0 }, { type: 'genoese', count: 18, route: 'left', from: 30, delay: 4 }, { type: 'genoese', count: 18, route: 'right', from: 30, delay: 6 }] },
    { name: 'Over their own men', herald: 'The Count of Alençon has lost patience. His knights are riding up behind the last of the Genoese, and they will not go round.',
      history: 'French knights rode down their own crossbowmen to reach the English. Charles of Alençon, the king’s brother, was among those killed.',
      leaders: [{ type: 'mountedMaa', route: 'centre', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'genoese', count: 24, route: 'centre', from: 105, delay: 0 }, { type: 'mountedMaa', count: 26, route: 'centre', from: 0, delay: 5, aim: 'centre' },
               { type: 'mountedMaa', count: 12, route: 'right', delay: 12, aim: 'right' }] },
    { name: 'The blind king', herald: 'John of Bohemia is blind, and he has asked to be led in. His knights ride close about him, with men on foot coming up behind.',
      history: 'King John’s knights tied their horses’ reins to his so that they would not lose him in the press. They were found dead together the next day.',
      leaders: [{ type: 'mountedMaa', route: 'centre', name: 'John of Bohemia', why: 'If he falls, his knights will lose heart.' }],
      groups: [{ type: 'mountedMaa', count: 20, route: 'centre', delay: 0, aim: 'centre' }, { type: 'mountedMaa', count: 16, route: 'left', delay: 9, aim: 'left' },
               { type: 'footMaa', count: 34, route: 'right', from: 80, delay: 2 }] },
    { name: 'Charge after charge', herald: 'They come as they arrive, one lord’s men after another, on every side. The light is going. Save your volleys for the horses.',
      history: 'One English account counts fifteen charges, though the number is disputed. Each lord attacked as he reached the field, so the French never struck all together.',
      leaders: [{ type: 'mountedMaa', route: 'left', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'mountedMaa', route: 'right', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'mountedMaa', count: 20, route: 'left', delay: 0, aim: 'left', grit: 1.5 }, { type: 'mountedMaa', count: 20, route: 'right', delay: 6, aim: 'right', grit: 1.5 },
               { type: 'coutilier', count: 32, route: 'centre', from: 40, delay: 6 }, { type: 'mountedMaa', count: 22, route: 'centre', delay: 16, aim: 'centre', grit: 1.5 }] },
    { name: 'The Prince hard pressed', herald: 'Men-at-arms on foot are coming for the Prince’s banner, with riders on both wings. Bodkins, and hold the centre whatever happens.',
      history: 'Edward, Prince of Wales, was sixteen and led the front division. No one called him the Black Prince until the 1500s.',
      leaders: [{ type: 'banner', name: 'Banner lord', why: 'While his banner flies, his men will not break.' }, { type: 'mountedMaa', route: 'right', name: 'Lead rider', why: 'Drop him and the charge falters.' }],
      groups: [{ type: 'footMaa', count: 84, route: 'centre', from: 110, delay: 0, aim: 'centre', grit: 1.2 }, { type: 'banner', count: 2, delay: 0, attach: 0 },
               { type: 'mountedMaa', count: 18, route: 'right', delay: 8, aim: 'right' }, { type: 'mountedMaa', count: 18, route: 'left', delay: 16, aim: 'left' }] },
    { name: 'In the dark', herald: 'It is night. They are riding at the noise, and you will hardly see them before they are on the slope. This is the last of them.',
      history: 'The attacks went on after dark and stopped around midnight. King Philip was wounded in the face by an arrow and had to be led away.',
      leaders: [{ type: 'mountedMaa', route: 'centre', name: 'Lead rider', why: 'Drop him and the charge falters.' }, { type: 'banner', name: 'Banner lord', why: 'The last lord still leading men forward.' }],
      groups: [{ type: 'mountedMaa', count: 26, route: 'centre', delay: 0, aim: 'centre', grit: 1.6 }, { type: 'varlet', count: 26, route: 'left', delay: 5, grit: 1.6 }, { type: 'varlet', count: 26, route: 'right', delay: 8, grit: 1.6 },
               { type: 'footMaa', count: 84, route: 'centre', from: 110, delay: 8, aim: 'centre', grit: 1.5 }, { type: 'banner', count: 2, delay: 8, attach: 3 }] },
  ],
  // The decisions of the day, read by sim/choices.js. `henry` marks what the king did.
  choices: {
    4: {
      key: 'spurs', title: 'A message from the Prince',
      text: 'A knight comes up to the windmill. The Prince’s men are hard pressed and ask for help. King Edward holds the only reserve on the field.',
      options: [
        { label: 'Let the boy win his spurs', effect: 'No help comes. The men take heart from it and are slower to break', henry: true, do: { heart: .6 },
          roll: 'You kept the reserve at the windmill.' },
        { label: 'Send the reserve down', effect: 'Two companies of men-at-arms to place now, but fewer men are left around the banner', do: { pool: { menAtArms: 2 }, household: 5 },
          roll: 'You sent the reserve down to the Prince.' },
      ],
      after: 'What happened: the chroniclers disagree. Froissart, writing years later, says Edward refused, so that the boy could win his spurs. Another says he sent some twenty knights, who found the Prince’s men sitting down to rest among the dead.',
      henry: 'Froissart says Edward refused to send help. Another chronicler says he sent a few knights.',
    },
    5: {
      key: 'ranks', title: 'Lanterns on the slope',
      text: 'It is almost dark. There are arrows to pull out of the ground and rich men lying hurt on the slope. The archers want to go down to them.',
      options: [
        { label: 'No one leaves the ranks', effect: 'Fresh archers, all in their places', henry: true, do: {}, roll: 'You kept every man in his place.' },
        { label: 'Let them go down', effect: '+1,500 arrows and +80 crowns, but the archers start winded', do: { arrows: 1500, gain: 80, tire: .35 }, roll: 'You let the archers go down among the fallen.' },
      ],
      after: 'What happened: Edward kept his army in its ranks all night. In the morning mist more French troops arrived, not knowing the battle was lost, and were scattered.',
      henry: 'Edward kept the army in its ranks until morning.',
    },
  },
};
