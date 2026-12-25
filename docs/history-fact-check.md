# History fact-check of Grok's Yew text (20 Dec 2026)

The checked text now lives in `data/history.js`. The game shows one fact on the loading screen and one on the pause card. `tests/history.test.mjs` guards against the known myths coming back.

Grok's branches are left untouched. This file records what was wrong in them and what replaced it.

## Loading facts (`grok/yew-text`, `grok/text/loading-facts.md`)

A later commit on that branch (9debd3d) had already fixed four lines, including "24 arrows in under a minute". What was still wrong or weak:

| Grok's line | Problem | Now |
| --- | --- | --- |
| English bills and mauls finished what the arrows began once the lines closed. | Bills were few at Agincourt. Chroniclers describe archers going in with swords, axes and the mallets used for the stakes. | Archers left their bows and fought with swords, axes and the stake mallets. |
| A war bow of yew could cast a bodkin-pointed arrow more than two hundred yards. | Fair, but vague. | Mary Rose bows needed roughly 100 to 170 lb; range claim dropped. |
| English archers carried a sheaf of twenty-four arrows; a skilled man loosed about ten to twelve a minute. | Right, but implies the rate could be kept up. | Ten to twelve a minute, but not for long. |
| The victory at Agincourt was won as much by the ground and the stakes as by the bows themselves. | Opinion, not a fact. | Dropped. Replaced by sourced facts on the rain, the plan to fight on foot, the archer ratio, Harfleur sickness, the march and ransom. |

## History cards (`grok/history-cards-1`, `content/history-cards/batch-01.json`)

| Card | Problem | Fix |
| --- | --- | --- |
| Henry's Youth | "He ordered captives executed at fourteen": no source for this. "Near-contemporary accounts speak of youthful excess": the wild-youth tales come mostly from after his death. No side given for the scar. | Removed the execution claim. Said the tales are later. Added Bradmore's surgery and the scar on the left cheek. |
| The Siege of Harfleur | "Thousands fell sick or died": Curry's count from the records is about 1,330 invalided home and a few dozen recorded deaths in the siege. | More than 1,300 sick men sent home; deaths named (Earl of Suffolk, Bishop of Norwich). Added the landing date, 13 August. |
| The Southampton Plot | Mortimer's descent was "from Edward III's second son". Lionel was the second son to survive, and the point is that he was older than John of Gaunt. | Lionel, Duke of Clarence, an older son than Henry's ancestor John of Gaunt. Exact dates added: 31 July, 2 and 5 August, sailed 11 August. |
| The Tennis Balls | Mostly right. Named Holinshed and Shakespeare. | Names the early English chroniclers (Strecche, Elmham) and leaves Shakespeare out. |
| The Claim to France | "Then the lands of the Treaty of Brétigny" undersells the offer. | Angevin lands plus a royal marriage and a huge dowry. |
| The March to Calais | "The French had broken the Somme fords": the French held the ford at Blanchetaque and broke bridges. | Blanchetaque guarded; Henry crossed far upstream on 19 October. |

## In the game already

The per-wave history notes in `data/agincourt.js` were checked and are sound. One shop line was changed: heavy bowmen now "punch through mail and poorer plate at close range", not "pierce plate". Modern tests show bodkins rarely beat good plate.

## Not used yet

- `grok/text/upgrades.md` uses game names such as "Blessed String" and "Double Draw" and claims hardened tips "do not glance from curved plate". Not wired in.
- `grok/wave-lines` (30 waves) and `grok/text/waves.md` (20 lines) do not map onto the game's six waves. Not wired in.
- The graphic-novel bible (`grok/gn-bible`) still puts Henry's scar on the right cheek. It is not used by the game; fix it if that branch is revived.

## Sources

- Anne Curry, *Agincourt: A New History* (2005)
- *Gesta Henrici Quinti*, ed. Taylor and Roskell (1975)
- Matthew Strickland and Robert Hardy, *The Great Warbow* (2005)
- The National Archives, [Agincourt sick roll](https://www.nationalarchives.gov.uk/agincourt/campaign-and-battle/sick-roll/)
- [Siege of Harfleur](https://en.wikipedia.org/wiki/Siege_of_Harfleur) and [Southampton Plot](https://en.wikipedia.org/wiki/Southampton_Plot) (dates checked against Curry)
- Kenilworth History and Archaeology Society, [Anyone for Tennis?](https://www.khas.co.uk/from-the-archives-anyone-for-tennis/) (Strecche and Elmham on the tennis balls)
- Askew, Formenti and Minetti, "Limitations imposed by wearing armour on Medieval soldiers' locomotor performance", *Proc. R. Soc. B* (2012)

# Second check: every fact in the game (25 Dec 2026)

Two checkers went through all the text in `data/` separately. A third settled the points where they differed, going back to the printed chronicles. This check overrides the one above where they disagree.

| Was | Problem | Now |
| --- | --- | --- |
| Killing the prisoners "shocked chroniclers on both sides", "late in the day" | No writer of the time that we found blamed Henry. Waurin and Le Fèvre call it pitiful and blame the French who rallied. | Mourned, but Henry not blamed. "Late in the battle". |
| Landed 13 August | The fleet anchored on the 13th. The *Gesta* has Henry land on Wednesday the 14th. | 14 August |
| Archers pulled up their stakes and drove them in again | No chronicle we read says so. It is a modern inference. Pseudo-Elmham says the stakes were left behind. | Said as probable, with the doubt |
| Henry drew up for battle on Sunday 20 October | The *Gesta* has him make ready to fight the next day | Rested Sunday, marched armed on Monday |
| Two hundred archers, waist deep, alone at the Somme | Only Waurin gives 200, with men-at-arms close behind. "Waist deep" has no source. | Archers first, then Cornwall and Umfraville's men on foot |
| The banner of Guienne lost and won back at Corbie | Rests on a deed known only through Holinshed and family papers | Told as a later story |
| Harfleur agreed "to talk" two days after 16 September | Talks failed on the 17th. Terms were sworn on the 18th. | Agreed to surrender if no help came by the 22nd |
| Twelve great guns | The number of guns is not known | No number |
| Four days of rain before Agincourt; rain all night | Only rain "that week", and rain through most of the last night | Most of the night |
| The army walks into Calais | Most of the men were kept outside | Henry rides in, most men stay outside |
| Five in six archers, credited to Curry | That is the *Gesta*'s estimate. Pay records give a little over four in five. | At least four in five |
| Ten to twelve arrows a minute | A burst. About six with the heaviest bows. | Both figures |
| Mary Rose bows, 100 to 170 lb | The Trust says 65 to 175, with a peak at 110 | The Trust's figures |
| The mallets were the ones used on the stakes | No chronicle links them | Mallets only |
| Plate armour, credited to Askew | That study tested walking and running, not climbing | Jaquet added for movement |
| "Leaving a scar on his left cheek" | Bradmore puts the wound on the left but mentions no scar. Livingston argues for the right. | Wound beside the nose on the left. The art keeps its scar. |
| Elmham "a royal chaplain on the campaign"; Strecche telling the same story | Elmham was prior of Lenton. Strecche says only that the French said they would send balls. | Corrected |
| Three or four arrows in the air has "no good evidence" | We could not check it in the book it cited | Dropped. Replaced by the *Gesta* on the French crossbowmen. |

Checked and kept: "several thousand" French dead (chronicles run from about 3,000 to over 10,000), and the last men over the Somme about an hour after dark (the Latin of the *Gesta*; the 1833 translation reads it the other way).

Not opened: Curry's 2005 book, *The Great Warbow*, Pugh and Allmand. What they say comes from other writers quoting them. The card on the claim to France is the standard account but was not checked against a text.

Main texts: the *Gesta* ([Latin](https://archive.org/details/henriciquintiang00bord), [English in Nicolas, 1833](https://archive.org/details/historyofbattl00nico)), [Waurin](https://archive.org/details/collectionofchro02wavr), [Monstrelet](https://deremilitari.org/2013/02/battle-of-agincourt-1415/), [Wylie](https://archive.org/details/reignofhenryfift02wyliuoft), Barker, *Agincourt* (2005), Mortimer, *1415* (2009), the [Mary Rose Trust](https://maryrose.org/discover/collections/the-weaponry-of-the-mary-rose/longbows-and-arrows/) and [Bradmore](https://www.medievalists.net/2023/08/prince-hal-head-wound/).

# The claim to France (25 Dec 2026)

The card left open above was checked for the history collection.

| Was | Problem | Now |
| --- | --- | --- |
| French lawyers answered that the crown could not pass through a woman | No such reply to Henry's envoys was found. Women were passed over from 1316 and Edward's line in 1328; Salic law was argued by royal writers only later. | The French had passed over women, and their sons, since the early 1300s |
| Demanded the crown, then the Angevin lands and a dowry | Right order, thin detail | Crown, then Normandy, Anjou and other lands, with Catherine and a dowry |
| The French offer was missing | | They offered less land and less money. No figure is given: sources differ between 800,000 and 840,000 crowns. |
| Troyes named without saying what it did | | Heir and regent, not king. Charles VI kept the crown. |

Read: [Tyler vol. 2](https://gutenberg.org/files/20489/20489-h/20489-h.htm), Guizot [vol. 2](https://www.gutenberg.org/files/11952/11952-h/11952-h.htm) and [vol. 3](https://www.gutenberg.org/files/11953/11953-h/11953-h.htm), [Velde on the Salic law](https://www.heraldica.org/topics/france/salic.htm). Tyler and Guizot are old works. The *Gesta*, Rymer, Curry and a full text of Troyes were not opened for this.
