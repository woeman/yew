// Checked history for Yew's loading screen, pause card and history cards.
// Every line here has been checked against the sources named beside it (Dec 2026).
// Rules: no fantasy, no characters from Shakespeare or Cornwell, no invented speech for real people.
// Henry V's Shrewsbury scar is on the LEFT side of his face (Bradmore's account).
// docs/history-fact-check.md lists what changed from the draft text and why.

const GESTA = 'Gesta Henrici Quinti (c. 1417)';
const CURRY = 'Anne Curry, Agincourt: A New History (2005)';
const WARBOW = 'Strickland and Hardy, The Great Warbow (2005)';

// One is shown while the field loads and one on the pause card. Keep each under about 35 words.
export const LOADING_FACTS = [
  { text: 'Each English archer cut a stake about six feet long, sharpened at both ends, and drove it into the ground before him, sloping towards the enemy horse.', source: GESTA },
  { text: 'Rain fell all night before the battle on newly sown ploughland between the woods of Agincourt and Tramecourt. By morning the field was deep, sticky mud.', source: CURRY },
  { text: 'A skilled archer could loose about ten to twelve aimed arrows a minute, but not for long. Arms tired, and a sheaf held only twenty-four arrows.', source: WARBOW },
  { text: 'The longbow’s edge over the crossbow was speed, not power. An archer could shoot several times while a crossbowman wound his bow once.', source: WARBOW },
  { text: 'The French planned to fight on foot from the start. Only the mounted wings were meant to ride down the archers, and fewer horsemen turned up than planned.', source: CURRY },
  { text: 'Longbows raised from the Mary Rose, sunk in 1545, needed a pull of roughly 100 to 170 pounds. Men trained at the butts from boyhood to draw them.', source: 'Mary Rose Trust; Hardy, Longbow' },
  { text: 'The story that an archer could keep three or four arrows in the air at once has no good evidence behind it.', source: WARBOW },
  { text: 'When the lines met, the archers left their bows and fought with swords, axes and the mallets they had used to drive in the stakes.', source: `${GESTA}; Monstrelet` },
  { text: 'About five in every six men in Henry’s army at Agincourt were archers. The men-at-arms held the centre of the line.', source: CURRY },
  { text: 'Dysentery cut Henry’s army at Harfleur. More than 1,300 sick men were licensed to go home before the march began.', source: 'The National Archives, Agincourt sick roll' },
  { text: 'The march from Harfleur to Calais was planned to take about eight days. It took seventeen and ended on the field at Agincourt.', source: GESTA },
  { text: 'A French man-at-arms in plate could run, climb and get up from the ground. What wore him out was the long walk through mud and the crush at the front.', source: 'Askew, Formenti and Minetti, Proc. R. Soc. B (2012)' },
  { text: 'At Shrewsbury in 1403 the sixteen-year-old Prince Henry was hit in the face by an arrow. The surgeon John Bradmore drew out the head, leaving a scar on his left cheek.', source: 'John Bradmore, Philomena' },
  { text: 'A captured lord was worth a fortune in ransom. That is why the order to kill prisoners late in the day shocked chroniclers on both sides.', source: CURRY },
];

// Longer cards, first drafted by Grok (grok/history-cards-1) and corrected here.
export const HISTORY_CARDS = [
  { id: 'tennis-balls', title: 'The Tennis Balls',
    body: 'English chroniclers wrote that the Dauphin sent Henry a gift of tennis balls, mocking him as a youth fit only for games. The story is told by John Strecche and by Thomas Elmham, a royal chaplain on the campaign. No French writer of the time records it. It may have grown from a rude joke among envoys. It makes a good tale but is not reliable history.',
    source: 'Thomas Elmham, Liber Metricus; John Strecche' },
  { id: 'henry-youth', title: 'Henry’s Youth',
    body: 'Henry was made Prince of Wales in 1399, aged about thirteen, and spent his teens on campaign against the Welsh rising. At Shrewsbury in 1403, aged sixteen, an arrow struck him in the face beside his nose. The surgeon John Bradmore drew out the head over several days, leaving a scar on his left cheek. Tales of a wild youth come mostly from writers after his death.',
    source: 'Christopher Allmand, Henry V; John Bradmore, Philomena' },
  { id: 'french-claim', title: 'The Claim to France',
    body: 'Henry revived the claim to the French crown that Edward III had made through his mother Isabella, daughter of Philip IV. French lawyers answered that the crown could not pass through a woman. Henry demanded the crown, then offered to settle for the old Angevin lands and a royal marriage with a huge dowry. When talks failed he invaded in 1415. Victory and French civil war later brought the Treaty of Troyes in 1420.',
    source: CURRY },
  { id: 'southampton-plot', title: 'The Southampton Plot',
    body: 'In July 1415, as the fleet gathered, a plot came to light to put Edmund Mortimer, Earl of March, on the throne. Mortimer descended from Lionel, Duke of Clarence, an older son of Edward III than Henry’s ancestor John of Gaunt. Mortimer told the king himself on 31 July. Sir Thomas Grey was beheaded on 2 August, the Earl of Cambridge and Lord Scrope on 5 August. Henry sailed on 11 August.',
    source: 'T. B. Pugh, Henry V and the Southampton Plot of 1415' },
  { id: 'harfleur-siege', title: 'The Siege of Harfleur',
    body: 'Henry landed near the mouth of the Seine on 13 August 1415 and laid siege to Harfleur. His guns battered the walls for five weeks. Dysentery spread through the camp, killing the Earl of Suffolk and the Bishop of Norwich among others, and more than 1,300 sick men were sent home. The town surrendered on 22 September. Henry put in an English garrison and turned out many of the townspeople.',
    source: `${GESTA}; ${CURRY}` },
  { id: 'march-calais', title: 'The March to Calais',
    body: 'After Harfleur, many of Henry’s council advised him to go home. He chose to march his smaller army to English-held Calais, carrying food for about eight days. The French guarded the ford at Blanchetaque, so Henry turned up the Somme and crossed far upstream on 19 October. The French army finally blocked his road near Agincourt, and the battle was fought on 25 October.',
    source: CURRY },
];

// Paintings from ChatGPT's art batches 12 and 13 (rendered in the game's painted oil look).
// pos is the CSS focus point, so a portrait phone keeps the subject in frame.
export const LOADING_ART = [
  { src: 'assets/loading/the-draw.jpg', pos: '42% 50%', alt: 'English archers in padded jacks at full draw behind their stakes' },
  { src: 'assets/loading/the-longbow.jpg', pos: '70% 50%', alt: 'A longbowman in a kettle hat drawing beside the stake line' },
  { src: 'assets/loading/at-the-stakes.jpg', pos: '50% 50%', alt: 'French riders reaching the English stakes in the rain' },
  { src: 'assets/loading/french-vanguard.jpg', pos: '45% 50%', alt: 'A French rider in a blue caparison advancing past the stakes' },
];

export const pick = (list, r = Math.random()) => list[Math.floor(r * list.length) % list.length];
