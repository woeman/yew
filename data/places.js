// Yew • what a tap on a town of the painted map tells you. Kept short enough for a phone, each with its source.
// The sources are gathered in docs/campaign-history.md. No invented speech: a saying is given as the chronicle reports it.
const BARKER = 'Barker, Agincourt, ch. 13', GESTA = 'Gesta Henrici Quinti, as told in Barker', WP = name => `Wikipedia, ${name}`;
export const TOWN_NOTES = {
  Harfleur: { text: 'One of the great ports of Normandy in 1415. Its harbour slowly filled with mud, and in 1517 a new port, Le Havre, was founded close by. Today Harfleur is a suburb of it.', source: WP('Harfleur; Le Havre') },
  Arques: { text: 'The castle shut its gates against the army. Henry threatened to burn the town. The people sent out bread and wine, and he went on his way.', source: BARKER },
  Eu: { text: 'French horsemen rode out at the English here. One of them, Lancelot Pières, charged an English knight with his lance, and both men were killed.', source: BARKER },
  Blanchetaque: { text: 'At low tide the Somme could be waded here. Edward III fought his way over in 1346, two days before Crécy. In 1415 Henry talked it over for about two hours, then turned away.', source: BARKER },
  Boves: { text: 'The town gave eight baskets of bread, but the men had found the new wine. Henry stopped the drinking. He is said to have complained that they were making bottles of their bellies.', source: BARKER },
  Corbie: { text: 'Henry had forbidden his men to rob churches. Near here a soldier was caught with a pyx, the small box that holds the communion bread. He was hanged for it.', source: GESTA },
  Nesle: { text: 'The people would not send out food, and hung red cloth over their walls. Henry gave orders to burn the villages round about.', source: BARKER },
  'Béthencourt': { text: 'There were two crossings here, less than two miles apart. The French had broken both causeways. The English mended them with doors, window frames and stairs taken from the houses nearby.', source: BARKER },
  Athies: { text: 'The army slept near here on 19 October, its first night on the far side of the Somme. It had been looking for a way over for six days.', source: BARKER },
  Albert: { text: 'In 1415 this town was called Ancre, like its river. It took the name Albert two centuries later, when it passed to Charles d’Albert, Duke of Luynes.', source: WP('Albert, Somme') },
  Blangy: { text: 'Scouts found nobody guarding the little river Ternoise. The English crossed here on 24 October. Agincourt was only a few miles further on.', source: BARKER },
  Agincourt: { text: 'Monstrelet says Henry asked the name of the castle he could see, and said the battle should be called after it. The French village is spelled Azincourt.', source: 'Monstrelet, Chronicles' },
  Calais: { text: 'English since 1347. Edward III took it after eleven months of siege, sent the townspeople away and settled it with his own. It stayed English until 1558.', source: WP('Siege of Calais (1346–1347)') },
  Rouen: { text: 'The chief city of Normandy. Henry came back for it. He closed it in during the summer of 1418, and it surrendered to him on 19 January 1419.', source: WP('Siege of Rouen (1418–1419)') },
  Amiens: { text: 'The great cathedral was already 150 years old. Since 1206 the city had held what was believed to be the head of John the Baptist. Henry’s army went round it on 15 October.', source: WP('Amiens Cathedral') + '; ' + BARKER },
  Abbeville: { text: 'The bridge here was strongly held. The English camped a few miles off, at Bailleul, and went on up the river to look for another way over.', source: BARKER },
  'Péronne': { text: 'The French rode out at the army here on 21 October. A mile further on the English found the road churned up by a great host. The French were just ahead of them.', source: BARKER },
  Boulogne: { text: 'A Roman lighthouse still stood on the cliff here in 1415. It was built in about AD 40, and it fell in 1644.', source: 'Structurae, Tour d’Ordre' },
  Dover: { text: 'Henry came home through Dover on 16 November 1415, after a stormy crossing from Calais.', source: 'Hutchinson, Henry V as Warlord' },
};
// The same towns seventy years before.
const CAMPAIGN = WP('Crécy campaign');
export const TOWN_NOTES_1346 = {
  Caen: { text: 'The English stormed the town on 26 July and plundered it for five days. Several thousand people were killed, soldiers and townsfolk alike. The Constable of France was among the prisoners.', source: CAMPAIGN },
  Rouen: { text: 'King Philip got here first and broke the bridge behind him. Edward reached the Seine twelve miles to the south and had to go on up the river, towards Paris.', source: CAMPAIGN },
  Poissy: { text: 'Twenty miles from Paris. Edward’s carpenters threw a bridge over the Seine here while his men held the far bank. The army crossed on 16 August, leaving the town on fire. Louis IX was baptised here in 1214.', source: CAMPAIGN + '; Paris Region tourist board' },
  Amiens: { text: 'King Philip gathered his army here and sent men to hold every bridge and ford from Amiens to the sea.', source: CAMPAIGN },
  Acheux: { text: 'The English camped north of here, short of food, with the French six miles away. That night Edward learned of a ford.', source: WP('Battle of Blanchetaque') },
  Abbeville: { text: 'King Philip was here, six miles from the English camp, on the night they slipped away to the ford. He had to march his army back through the town to cross the river after them.', source: WP('Battle of Blanchetaque') },
  Blanchetaque: { text: 'The archers waded in twelve abreast under the bolts of crossbows, and shot back as soon as the water was shallow enough. About 3,500 men held the far bank. They broke, and the army was over.', source: WP('Battle of Blanchetaque') },
  'Crécy': { text: 'Edward chose a long slope between Crécy and the village of Wadicourt, and had been in position since dawn when the French came up, late in the afternoon.', source: WP('Battle of Crécy') },
  Calais: { text: 'Edward went on to Calais and sat down before it on 4 September. The town held out for eleven months, and surrendered on 3 August 1347.', source: WP('Siege of Calais (1346–1347)') },
};
