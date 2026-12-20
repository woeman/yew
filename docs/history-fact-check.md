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
