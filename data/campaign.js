// Yew • the campaign of 1415: who marches, the road between the battles, and the choices on it.
// The places, dates and events are on record (docs/campaign-history.md). The company leaders are
// made-up men. Leading twenty archers was a real job, the vintenar’s.
export const ROLL = [
  { key: 'ashton', name: 'Hugh Ashton', shire: 'Cheshire', unit: 'archers' },
  { key: 'fenner', name: 'Wat Fenner', shire: 'Kent', unit: 'archers' },
  { key: 'rhys', name: 'Ieuan ap Rhys', shire: 'Brecon', unit: 'archers' },
  { key: 'sadler', name: 'Tom Sadler', shire: 'Lancashire', unit: 'archers' },
  { key: 'holt', name: 'Piers Holt', shire: 'Derbyshire', unit: 'archers' },
  { key: 'thorne', name: 'Roger Thorne', shire: 'Yorkshire', unit: 'archers' },
  { key: 'peck', name: 'Simon Peck', shire: 'Norfolk', unit: 'archers' },
  { key: 'merrow', name: 'Ralph Merrow', shire: 'Essex', unit: 'menAtArms' },
  { key: 'tarrant', name: 'John Tarrant', shire: 'Dorset', unit: 'menAtArms' },
];
export const FULL = { archers: 20, menAtArms: 12 };
export const START = { gold: 80, arrows: 10700 };

export const CARRY = {
  wounded: .6,           // of the men who fall, the share who are only hurt and march on
  sickness: [2, 4],      // men each company loses to dysentery at Harfleur
  fadeBelow: 4,          // a company this small is broken up
  shipArrows: 5500,      // arrows the ships add to what is left when the army leaves Harfleur
  stragglers: 2, tries: 3,   // men who rejoin each company after a lost battle, for so many defeats
  wages: 60,             // crowns paid to the army for each battle won
  killsPerSeason: 25,    // Frenchmen brought down that count for as much as a battle come through
};

// Places on the map, by longitude and latitude.
export const PLACES = {
  harfleur: [.2, 49.505, 'Harfleur'], arques: [1.13, 49.88, 'Arques'], eu: [1.42, 50.05, 'Eu'], blanchetaque: [1.74, 50.16, 'Blanchetaque'],
  boves: [2.39, 49.85, 'Boves'], corbie: [2.51, 49.905, 'Corbie'], nesle: [2.91, 49.757, 'Nesle'], bethencourt: [2.96, 49.795, 'Béthencourt'],
  athies: [2.98, 49.86, 'Athies'], albert: [2.65, 50.0, 'Albert'], blangy: [2.17, 50.42, 'Blangy'], agincourt: [2.13, 50.46, 'Agincourt'], calais: [1.86, 50.95, 'Calais'],
};

// The first sight of the map.
export const CROSSING = { date: '11 August 1415', title: 'The fleet sails from Southampton' };

// One road before each battle. Each step moves the army to `at`; `via` are places passed on the way.
// A choice changes the army through `do`; `after` says what was really done.
// `mood` is the light and weather on the map (render/map.js); `art` the painting over the story (assets/road/scenes).
export const ROADS = [
  { battle: 'harfleur', steps: [
    { at: 'harfleur', date: '14 August 1415', mood: 'summer', art: 'landing', title: 'The landing', text: 'Henry V lands near the mouth of the Seine with about 11,000 men, most of them archers. Before he can go anywhere he must take Harfleur, the port that guards the river.' },
    { at: 'harfleur', date: '15 September', mood: 'siege', art: 'guns', title: 'Four weeks of guns', text: 'Great guns have battered the walls day after day, and each night the garrison has filled the gaps. Your companies hold the trenches before the Leure gate. The gate is opening.' },
  ] },
  { battle: 'corbie', steps: [
    { at: 'harfleur', date: '22 September', mood: 'autumn', art: 'sick', title: 'Harfleur surrenders', sick: true, text: 'The town is won, but dysentery has been in the camp for weeks. More than 1,300 sick men are sent home by ship.' },
    { at: 'harfleur', date: '8 October', mood: 'autumn', art: 'horses', title: 'What goes on the horses?', text: 'Most of the council tell Henry to sail home. He will march to Calais instead, and there is only so much room on the pack-horses.',
      choice: { key: 'load', options: [
        { label: 'Bread for eight days', effect: 'Fed men keep their full strength, so they shoot longer before their arms tire', do: { vigour: 1 } },
        { label: 'Two thousand more arrows', effect: '+2,000 arrows, but hungry men have a fifth less strength in every battle from now on', do: { arrows: 2000, vigour: .8 } },
      ], after: 'Henry’s men carried food for eight days. The march took more than twice that.' } },
    { at: 'blanchetaque', via: ['arques', 'eu'], date: '13 October', mood: 'autumn', art: 'ford', title: 'The ford is held', text: 'Arques and Eu have given bread and wine to be left in peace. But the ford at Blanchetaque, which Edward III crossed in 1346, is full of sharpened stakes, and a prisoner says 6,000 men wait behind it. The army turns inland.' },
    { at: 'corbie', via: ['boves'], date: '17 October', mood: 'grey', art: 'wrong-bank', title: 'Along the wrong bank', text: 'Every bridge is broken or guarded, and a French army keeps pace on the far side. Food is running short. Outside Corbie, horsemen ride out at the column.' },
  ] },
  { battle: 'bethencourt', steps: [
    { at: 'corbie', date: '17 October', mood: 'grey', art: 'stakes', title: 'What the prisoners said', text: 'The French mean to ride down the archers with hundreds of armoured horses. You have just seen what horses do to archers in the open.',
      choice: { key: 'stakes', options: [
        { label: 'Every archer cuts a stake', effect: 'A full wall of stakes from now on', do: { stakes: 1 } },
        { label: 'Half cut stakes, half rest', effect: 'Half the stakes, and 2 men a company return', do: { stakes: .5, men: 2 } },
      ], after: 'Henry ordered every archer to cut a stake about six feet long, sharpened at both ends.' } },
    { at: 'nesle', date: '18 October', mood: 'grey', art: 'downs', title: 'Across the bend', text: 'The river bends north here. The French must march round it and the English cut straight across. Near Nesle someone tells Henry of two crossings left unguarded.' },
    { at: 'bethencourt', date: '19 October', mood: 'marsh', art: 'causeway', title: 'The broken causeway', text: 'The causeway over the marsh has been cut in the middle. The archers go first, wading in single file, and men-at-arms will follow on foot. The horses and the rest of the army must wait until it is mended.' },
  ] },
  { battle: 'agincourt', steps: [
    { at: 'athies', date: '20 October', mood: 'autumn', art: 'heralds', title: 'Three heralds', text: 'Three French heralds ride in. Their lords will fight Henry before he reaches Calais. He answers that he is going straight there, and will not hide.',
      choice: { key: 'heralds', options: [
        { label: 'Rest the day and make ready', effect: 'Up to 3 hurt men a company return', do: { men: 3 } },
        { label: 'March on at once', effect: 'Time to gather 1,500 spent arrows and cut 30 more stakes', do: { arrows: 1500, extraStakes: 30 } },
      ], after: 'The army stayed put that Sunday, and Henry told his men to be ready to fight next day. On the Monday they marched out armed for battle, but no attack came.' } },
    { at: 'blangy', via: ['albert'], date: '24 October', mood: 'dusk', art: 'valley', title: 'The road is closed', text: 'Scouts bring word of a great French army close by. The English hurry over the river at Blangy and climb the hill. From the top they see the French filling the valley, more men than anyone can count.' },
    { at: 'agincourt', date: '25 October', mood: 'dawn', art: 'dawn', title: 'Saint Crispin’s Day', text: 'Henry ordered silence in the camp all night. It has rained for most of the night on fresh ploughed land, and the French stand between two woods across the road to Calais.' },
  ] },
];
export const HOME = { at: 'calais', date: '29 October', mood: 'home', art: 'calais', title: 'Calais', text: 'Four days after the battle Henry rides into Calais. Most of his hungry men are kept outside the walls. The march was planned as eight days. With the battle it took three weeks.' };
