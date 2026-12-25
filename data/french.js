// Yew • Agincourt from the French side: the same field, mud and men as data/agincourt.js, with the player
// choosing what goes in, where and when. Read by sim/french.js and french.js.
// The order of battle is simplified. What is on record and what the game adds is in docs/french-history.md.
import { AGINCOURT } from './agincourt.js';

// Troops the player can send. `from` is where on its track a troop enters, in metres, as in the English battle.
export const TROOPS = {
  riders:    { name: 'Riders', icon: 'horse', does: 'Fast. Break archers, but churn the track to mud', groups: [{ type: 'mountedMaa', count: 20 }] },
  squires:   { name: 'Squires', icon: 'horse', does: 'Fast and lightly armoured', groups: [{ type: 'varlet', count: 24 }] },
  nobles:    { name: 'Men-at-arms', icon: 'helm', does: 'Plate turns arrows. Mud wears them out', groups: [{ type: 'footMaa', count: 34, from: 95 }], banner: 1 },
  crossbows: { name: 'Crossbows', icon: 'bow', does: 'Shoot from far off and draw arrows', groups: [{ type: 'crossbow', count: 26, from: 55 }] },
  shields:   { name: 'Great shields', icon: 'shield', does: 'Go in front and soak up the arrows', groups: [{ type: 'pavisier', count: 24, from: 78 }] },
  knives:    { name: 'Coutiliers', icon: 'knife', does: 'Quick over mud, thin armour', groups: [{ type: 'coutilier', count: 26, from: 45 }] },
  raiders:   { name: 'Raiders', icon: 'torch', does: 'Go round the woods to burn the arrow carts', groups: [{ type: 'raider', count: 16, rear: true }], round: true },
  rallied:   { name: 'Rallied men', icon: 'helm', does: 'Men who fell back and will try again', groups: [{ type: 'footMaa', count: 20, from: 95 }] },
};
export const RULES = {
  lane: 13,                // seconds before the same track can take another troop
  form: 5,                 // seconds longer than that before another track can: it is quicker to reinforce than to start again elsewhere
  handover: 3,             // seconds a troop takes to come up once it is sent
  rally: { heart: .6, breath: 24 },   // what the trumpets give the men on the busiest track, once in each division
  call: { after: 35, men: 18 },   // seconds after the last troop goes in, and the men still fighting, before the rest may be called back
  gap: { under: .4, fill: .2, light: 1.33, anew: .8 },   // a part of the line left with fewer men than this gets only this share of the fresh men; the others get more
  close: { after: 2, men: 3, over: .05 },   // seconds of peace before Henry moves men to a thin part, men a second, and how much thinner it must be
  back: .4,                // share of the foot who fled that will come on again with the next division
  arrows: 1500,            // arrows in each English cart: Henry had been on the road since Harfleur
  spell: 110,              // seconds a division has to send its men before the next one pushes forward (the last rides away)
  english: { nerve: .75, fill: .75, train: 3 },   // how steady they are, the share of losses made good between divisions, companies trained
};
export const DIVISIONS = [
  { name: 'The vanguard', hand: ['riders', 'riders', 'nobles', 'nobles', 'nobles', 'knives'],
    word: 'The best names in France are in this division. The horsemen are to ride down the archers on the wings, and the rest will follow on foot.',
    history: 'Constable d’Albret and Marshal Boucicaut led the French. Too many great lords had crowded into the vanguard, and no one could give orders to all of them.' },
  { name: 'The main battle', hand: ['nobles', 'nobles', 'nobles', 'shields', 'crossbows', 'knives', 'raiders'],
    word: 'The second division moves up over the ground the first one churned. Local men know a way round the woods to the English baggage.',
    history: 'The Duke of Alençon was killed in the fighting near Henry. The Duke of Orléans was pulled out alive from under the dead and spent twenty-five years a prisoner in England.' },
  { name: 'The rearguard', hand: ['squires', 'squires', 'nobles', 'nobles', 'knives'],
    word: 'These are the last. Most are still on horseback, and many have seen enough. Throw in everything you have left.',
    history: 'Much of the real rearguard rode off without fighting. The Duke of Brabant came late, wearing a trumpeter’s banner as a surcoat, and was killed.' },
];

// The English as the French met them: fuller companies than the player commands on the other side.
const HOST = AGINCOURT.army.map(c => ({ ...c, men: c.unit === 'archers' ? 26 : 22 }));
export const FRENCH_DAY = {
  ...AGINCOURT, id: 'french', side: 'french', title: 'Break the English line', place: 'the French side of the field', king: 'The French', army: HOST, contactKills: 1.8, field: { ...AGINCOURT.field, ragged: true },
  hint: 'Choose a troop, then the track it should take.',
  won: 'On the real day the French attack failed. The mud, the narrow field and the arrows broke it up, and several thousand Frenchmen died, among them the dukes of Alençon, Bar and Brabant.',
  weather: ['drizzle', 'heavy', 'heavy'],
  waves: DIVISIONS.map(d => ({ name: d.name, herald: d.word, history: d.history, leaders: [], groups: [] })),
  choices: {
    0: {
      key: 'front', title: 'Who goes in front?',
      text: 'A battle plan drawn up before the day put the crossbowmen and archers in front, to shoot at the English before anyone charged. The great lords want the front rank for themselves.',
      options: [
        { label: 'Keep to the plan', effect: 'Crossbowmen and great shields join the vanguard, but one troop of nobles goes back to the rear', do: {}, hand: { add: { 0: ['crossbows', 'shields'], 2: ['nobles'] }, drop: { 0: 'nobles' } }, roll: 'You put the crossbowmen in front.' },
        { label: 'Let the lords lead', effect: 'One more troop of nobles in the vanguard, all eager to be first', henry: true, do: {}, hand: { add: { 0: ['nobles'] } }, roll: 'You let the lords have the front rank.' },
      ],
      after: 'What happened: the lords took the front. French writers say the crossbowmen and archers were left behind the men-at-arms, with no room to shoot, and were hardly used.',
      henry: 'The lords took the front, and the crossbowmen were hardly used.',
    },
  },
};
