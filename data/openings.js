// Yew • how the camera first shows each battlefield. Read by opening.js; the rules of a battle never see it.
// A shot lasts `sec` seconds and says one thing the history in this game already rests on (docs/ has the sources).
// path: where the eye goes and what it looks at, [x, height, z,  x, height, z], in metres. Heights are above the
// ground at that place. The English stand near z = 0 and the French come from far -z.
// cast: the French drawn up for the film: `at` is the middle of the front rank, `cols` its width in men, `walk`
// its pace in metres a second. They are gone when the player takes command.
// The last shot carries the battle's title, and is all that is shown when a battle is fought again.
export const OPENINGS = {
  agincourt: {
    cast: [
      ...[-34, 0, 34].map(x => ({ type: 'footMaa', at: [x, -196], n: 60, cols: 15, banners: 2, wave: x ? 0 : 2 })),
      { type: 'mountedMaa', at: [-62, -186], n: 14, cols: 5 }, { type: 'mountedMaa', at: [62, -186], n: 14, cols: 5 },
      ...[-20, 20].map(x => ({ type: 'footMaa', at: [x, -216], n: 45, cols: 15, banners: 1 })),
      { type: 'crossbow', at: [0, -230], n: 40, cols: 20 },
    ],
    shots: [
      { sec: 5, say: 'Dawn, after a night of rain. The French army fills the field between two woods.',
        path: [[-66, 30, -262, -6, 0, -196], [-40, 21, -250, 10, 0, -180], [-8, 15, -240, 14, 2, -150]] },
      { sec: 4.6, say: 'Great lords crowd the front rank, on foot and in plate. Before them lies deep, wet ploughland.',
        path: [[42, 2.4, -184, 28, 1.8, -196], [14, 2.1, -186, 2, 2, -197], [-18, 2.6, -184, -31, 1.8, -196]] },
      { sec: 6, say: 'Henry’s men are far fewer, and at least four in five of them are archers.',
        path: [[-26, 6, -84, -6, 1, -6], [-12, 3.2, -38, 2, 1.6, 0], [12, 3.6, -21, 2, 1.8, 4], [26, 6.5, -15, -4, 1.4, 2]] },
    ],
  },
  french: {
    of: 'agincourt',
    shots: [
      { sec: 4.6, say: 'The lords of France want places in the front rank, and no one can give orders to them all.',
        path: [[42, 2.4, -184, 28, 1.8, -196], [14, 2.1, -186, 2, 2, -197], [-18, 2.6, -184, -31, 1.8, -196]] },
      { sec: 5, say: 'Ahead is wet ploughland. Every man who crosses it will churn it deeper.',
        path: [[34, 15, -250, 8, 0, -180], [18, 10, -228, 2, 0, -140], [6, 6, -200, 0, 1, -90]] },
      { sec: 5.6, say: 'Beyond it stand the English: stakes, archers and the royal standard.',
        path: [[-32, 4, -52, -10, 1.6, 0], [-8, 2.6, -28, 2, 1.8, 3], [14, 3.4, -24, 2, 2, 5], [26, 6, -30, 0, 2, 5]] },
    ],
  },
  harfleur: {
    cast: [{ type: 'torch', at: [0, -140], n: 20, cols: 5, walk: 1.6 }, { type: 'crossbow', at: [0, -152], n: 10, cols: 5, walk: 1.6 }],
    shots: [
      { sec: 5, say: 'Harfleur, at the mouth of the Seine. The English guns have battered its walls for weeks.',
        path: [[74, 40, -214, 6, 6, -158], [48, 30, -196, 0, 6, -150], [30, 21, -160, -6, 4, -120]] },
      { sec: 4.4, say: 'Today the garrison comes out by the Leure gate, with fire for the siege works.',
        path: [[15, 2.6, -108, 2, 3.4, -146], [8, 2.4, -112, 0, 3.4, -146], [1, 3, -115, -2, 3.6, -146]] },
      { sec: 6, guns: 2.6, say: 'Your companies stand between them and the guns.',
        path: [[-30, 4.5, 30, 0, 2, 12], [-20, 5, 35, 4, 2.4, 0], [2, 8, 42, 0, 2, -30]] },
    ],
  },
  corbie: {
    cast: [{ type: 'mountedMaa', at: [30, -198], n: 18, cols: 6, walk: 4.6, banners: 1 }, { type: 'coutilier', at: [-22, -186], n: 24, cols: 8, walk: 1.8 }],
    shots: [
      { sec: 4.8, say: 'Corbie, on the Somme. The English column has to pass close by the town.',
        path: [[-62, 38, -318, 8, 18, -276], [-62, 34, -270, 8, 17, -276], [-34, 30, -222, 6, 14, -272]] },
      { sec: 4.6, say: 'Its garrison rides out to meet them.',
        path: [[16, 2.4, -150, 27, 2.2, -176], [17, 2.4, -139, 28, 2.2, -165], [18, 2.8, -128, 29, 2, -154]] },
      { sec: 6, say: 'The archers have no stakes yet, and nothing to hide behind.',
        path: [[-34, 3.2, 14, -14, 1.6, -10], [-12, 3.6, 19, 2, 1.8, -16], [10, 8, 34, 10, 2, -40]] },
    ],
  },
  bethencourt: {
    cast: [{ type: 'varlet', at: [-40, -176], n: 16, cols: 6, walk: 4.2 }, { type: 'mountedMaa', at: [38, -180], n: 14, cols: 5, walk: 4.2, banners: 1 }],
    shots: [
      { sec: 5, say: 'The Somme at Béthencourt. The French have broken the causeways to keep the English out.',
        path: [[86, 9, 44, 0, 0, 44], [52, 6, 48, 0, .4, 43], [22, 4.4, 53, 0, .6, 42]] },
      { sec: 4.4, say: 'The archers cross first. The rest must wait while the way is mended.',
        path: [[10, 3.4, 92, -1, 1.4, 78], [8, 3.6, 80, 0, 1, 62], [5, 6, 64, 0, 1, 24]] },
      { sec: 6, say: 'French horsemen have seen them, and most of the army is still across the water.',
        path: [[34, 3.2, 14, 14, 1.6, -10], [14, 3.8, 21, 0, 1.8, -16], [-6, 9, 34, -8, 2, -40]] },
    ],
  },
  crecy: {
    cast: [
      { type: 'genoese', at: [0, -128], n: 66, cols: 22, walk: 1.5 }, { type: 'genoese', at: [-38, -134], n: 36, cols: 12, walk: 1.5 }, { type: 'genoese', at: [38, -134], n: 36, cols: 12, walk: 1.5 },
      { type: 'mountedMaa', at: [-11, -178], n: 20, cols: 7, wave: 1, centre: true }, { type: 'mountedMaa', at: [11, -178], n: 20, cols: 7, wave: 2, centre: true },
    ],
    shots: [
      { sec: 5, say: 'A ridge near Crécy, after a sudden storm. King Edward is said to have watched from the windmill.',
        path: [[52, 5, 92, 27, 8, 66], [48, 9, 80, 22, 8, 58], [38, 13, 62, 4, 5, 20]] },
      { sec: 4.8, say: 'The French are still arriving. Knights press up behind crossbowmen from Genoa.',
        path: [[-28, 2.8, -162, -14, 2.2, -180], [-10, 2.8, -163, -1, 2.2, -180], [10, 4.6, -157, 9, 2, -180]] },
      { sec: 4.6, say: 'The Genoese go in without their great shields, which are still with the baggage.',
        path: [[26, 2.6, -100, 8, 1.6, -122], [12, 2.4, -98, 0, 1.6, -118], [-2, 2.8, -94, -8, 1.6, -114]] },
      { sec: 6, say: 'On the crest, the sixteen-year-old Prince of Wales holds the front line.',
        path: [[-20, 4, -64, 2, 2, -4], [-10, 2.6, -30, 4, 2.2, 6], [6, 3, -17, 0, 2.4, 14], [20, 6, -15, -2, 2.4, 10]] },
    ],
  },
};
