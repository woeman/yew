// Yew • the march to Crécy, July and August 1346, told on the painted map before the battle.
// The places and dates are on record (docs/crecy-history.md). Same shape as a road in data/campaign.js.
export const PLACES_1346 = {
  caen: [-.36, 49.18, 'Caen'], poissy: [2.04, 48.93, 'Poissy'], acheux: [1.68, 50.07, 'Acheux'], blanchetaque: [1.74, 50.16, 'Blanchetaque'], crecy: [1.88, 50.25, 'Crécy'],
};
export const ROUTE_1346 = [['caen'], [.23, 49.146], [.7, 49.2], [1.0, 49.27], [1.36, 49.08], [1.72, 48.95], ['poissy'], [2.13, 49.2], [2.05, 49.45], [1.98, 49.78], [1.9, 49.97], ['acheux'], ['blanchetaque'], ['crecy']];
export const FRENCH_1346 = { blanchetaque: [2.08, 50.27], crecy: [2.22, 50.2] };
export const MARCH_1346 = [
  { at: 'caen', date: '26 July 1346', mood: 'july', art: '1346-landing', title: 'Fire in Normandy',
    text: 'Edward III came ashore in Normandy on 12 July and has burned his way inland. Today his men storm Caen, and they will plunder it for five days. Then they turn east, towards the Seine and Paris.' },
  { at: 'blanchetaque', via: ['poissy', 'acheux'], date: '24 August', mood: 'sunrise', art: '1346-ford', title: 'The ford at low tide',
    text: 'Edward mended a bridge at Poissy and struck north, with King Philip’s army closing in. Every crossing of the Somme is held. At this ford the archers wade in first, and shoot as soon as the water lets them.' },
  { at: 'crecy', date: '26 August', mood: 'storm', art: '1346-ridge', title: 'The ridge',
    text: 'Edward has stopped running. He draws up his army on a slope between Crécy and Wadicourt, and his men dig pits for the horses. His son Edward, who is sixteen, will lead the front division. Now they wait.' },
];
