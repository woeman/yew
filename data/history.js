// Checked history for Yew's loading screen, pause card and history cards.
// Every line here has been checked (Dec 2026). docs/history-fact-check.md says how, and which books were not opened.
// Rules: no fantasy, no characters from Shakespeare or Cornwell, no invented speech for real people.
// Henry V's Shrewsbury wound was beside the nose on the LEFT (Bradmore). Our art gives him a scar there; no one at the time describes one.
// docs/history-fact-check.md lists what changed from the draft text and why.

const GESTA = 'Gesta Henrici Quinti (c. 1417)';
const BARKER = 'Juliet Barker, Agincourt (2005)';
const MORTIMER = 'Ian Mortimer, 1415 (2009)';
const WARBOW = 'Strickland and Hardy, The Great Warbow (2005)';

// One is shown while the field loads and one on the pause card. Keep each under about 35 words.
export const LOADING_FACTS = [
  { id: 'stake', title: 'The Stake', text: 'Each English archer cut a stake about six feet long, sharpened at both ends, and drove it into the ground before him, sloping towards the enemy horse.', source: GESTA },
  { id: 'rain', title: 'The Night of Rain', text: 'Rain fell for most of the night before the battle on newly sown ploughland between the woods of Agincourt and Tramecourt. By morning the field was deep, sticky mud.', source: GESTA },
  { id: 'rate', title: 'How Fast They Shot', text: 'A trained archer could loose perhaps ten arrows a minute in a short burst, but only about six with the heaviest bows. A sheaf held just twenty-four arrows.', source: `${BARKER}; ${WARBOW}` },
  { id: 'crossbow', title: 'Bow and Crossbow', text: 'The longbow’s edge over the crossbow was speed, not power. An archer could shoot several times while a crossbowman wound his bow once.', source: BARKER },
  { id: 'plan', title: 'A Plan to Fight on Foot', text: 'The French planned to fight on foot from the start. Only the mounted wings were meant to ride down the archers, and fewer horsemen turned up than planned.', source: BARKER },
  { id: 'bow', title: 'The Weight of the Bow', text: 'Longbows raised from the Mary Rose, sunk in 1545, are thought to have needed a pull of 65 to 175 pounds, most often about 110. Men trained from boyhood to draw them.', source: 'Mary Rose Trust' },
  { id: 'french-bows', title: 'The French Crossbows', text: 'The French had crossbowmen at Agincourt but made little use of them. The king’s chaplain says they shot once from behind and beside the men-at-arms, hurt very few, and drew back.', source: GESTA },
  { id: 'melee', title: 'Swords, Axes and Mallets', text: 'When the lines met, the archers left their bows and fought hand to hand with swords, axes and heavy mallets.', source: 'Monstrelet; Waurin' },
  { id: 'ratio', title: 'Four in Every Five', text: 'At least four in every five men in Henry’s army at Agincourt were archers. The men-at-arms held the centre of the line.', source: `${GESTA}; ${MORTIMER}` },
  { id: 'sick', title: 'The Sick at Harfleur', text: 'Dysentery cut Henry’s army at Harfleur. More than 1,300 sick men were licensed to go home before the march began.', source: `Sick lists in The National Archives; ${MORTIMER}` },
  { id: 'eight-days', title: 'Eight Days’ March', text: 'The march from Harfleur to Calais was planned to take about eight days. After two and a half weeks the army was still on the road, facing the French at Agincourt.', source: GESTA },
  { id: 'plate', title: 'Walking in Plate', text: 'A man-at-arms in plate could move freely and get up from the ground. But walking in armour took about twice the effort, and at Agincourt he walked through deep mud.', source: 'Jaquet and others, Historical Methods (2016); Askew and others, Proc. R. Soc. B (2012)' },
  { id: 'shrewsbury', title: 'The Arrow at Shrewsbury', text: 'At Shrewsbury in 1403 the sixteen-year-old Prince Henry was hit in the face by an arrow. John Bradmore, the surgeon who drew out the head, wrote that it struck beside his nose on the left.', source: 'John Bradmore, Philomena' },
  { id: 'ransom', title: 'Ransom', text: 'A captured lord was worth a fortune in ransom. Yet late in the battle, fearing a new attack, Henry ordered most prisoners killed. French writers mourned it but did not blame him.', source: `${BARKER}; Waurin` },
];

// Longer cards, first drafted by Grok (grok/history-cards-1) and corrected here.
export const HISTORY_CARDS = [
  { id: 'tennis-balls', title: 'The Tennis Balls',
    body: 'Thomas Elmham, prior of Lenton, wrote that the Dauphin sent Henry a gift of tennis balls, mocking him as a youth fit only for games. John Strecche says only that the French told English envoys they would send some. The tale may have grown from that rude joke. It makes a good story but is not reliable history.',
    source: 'Thomas Elmham, Liber Metricus; John Strecche' },
  { id: 'henry-youth', title: 'Henry’s Youth',
    body: 'Henry was made Prince of Wales in 1399, aged about thirteen, and spent his teens on campaign against the Welsh rising. At Shrewsbury in 1403, aged sixteen, an arrow struck him in the face beside his nose. The surgeon John Bradmore widened the wound over several days, drew out the head with a tool he made for it, and nursed him for weeks. Tales of a wild youth come mostly from writers after his death.',
    source: 'Christopher Allmand, Henry V; John Bradmore, Philomena' },
  { id: 'french-claim', title: 'The Claim to France',
    body: 'Henry revived Edward III’s claim to the French crown, made through his mother Isabella, daughter of Philip IV. The French had passed over women, and the sons of women, since the early 1300s. Henry’s envoys asked for the crown, then for Normandy, Anjou and other lands, with the French princess Catherine and a huge dowry. The French offered less land and less money. Talks failed and he invaded in 1415. The Treaty of Troyes in 1420 made him heir and regent of France, not king.',
    source: 'J. Endell Tyler, Henry of Monmouth (1838); F. Guizot, History of France' },
  { id: 'southampton-plot', title: 'The Southampton Plot',
    body: 'In July 1415, as the fleet gathered, a plot was reported to put Edmund Mortimer, Earl of March, on the throne. Mortimer descended from Lionel, Duke of Clarence, an older son of Edward III than Henry’s ancestor John of Gaunt. Mortimer told the king himself on 31 July. Sir Thomas Grey was beheaded on 2 August, the Earl of Cambridge and Lord Scrope on 5 August. The historian T. B. Pugh argued that the charge of planning to murder Henry was false. Henry sailed on 11 August.',
    source: 'T. B. Pugh, Henry V and the Southampton Plot of 1415' },
  { id: 'harfleur-siege', title: 'The Siege of Harfleur',
    body: 'Henry anchored off the mouth of the Seine on 13 August 1415, landed the next day and laid siege to Harfleur. The siege lasted about five weeks, with great guns battering the walls. Dysentery spread through the camp, killing the Earl of Suffolk and the Bishop of Norwich among others, and more than 1,300 sick men were sent home. The town surrendered on 22 September. Henry put in an English garrison and turned out many of the townspeople.',
    source: `${GESTA}; ${BARKER}` },
  { id: 'march-calais', title: 'The March to Calais',
    body: 'After Harfleur, many of Henry’s council advised him to go home. He chose to march his smaller army to English-held Calais, carrying food for about eight days. The French guarded the ford at Blanchetaque, so Henry turned up the Somme and crossed far upstream on 19 October. The French army finally blocked his road near Agincourt, and the battle was fought on 25 October.',
    source: BARKER },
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
