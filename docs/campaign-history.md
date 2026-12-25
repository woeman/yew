# The campaign of 1415: what is on record and what the game adds

Text for the road and the three new battles is in `data/campaign.js` and `data/battles.js`. Main source: Juliet Barker, *Agincourt: The King, the Campaign, the Battle* (2005), checked for the siege and the march; dates and numbers also follow the Yew lore bible.

| In the game | On record |
| --- | --- |
| Harfleur, 15 September: the garrison sallies from the Leure gate with fire | The French sortied from the Leure gate, surprised the besiegers, set fire to the English works and were driven back. The bulwark was stormed next day with fire arrows. |
| Wooden screens that swing up before the guns | Carpenters built large screens to shield the guns, raised by pulley to fire. |
| Walls patched with timber and earth | The garrison shored up the walls each night with timber, bundles of sticks and tubs of earth. |
| Harfleur seen from the west: the flooded valley to the north, salt marsh and the Seine to the south, the English camp on the far hill, the burnt suburb before the gate | The defenders broke the sluices and flooded the Lézarde valley on the north. The Seine and tidal marsh lay to the south. The duke of Clarence camped on the hill to the east. The houses outside the walls were burnt. |
| Corbie, 17 October: horsemen, and a fight over the banners | The garrison made a sortie and was beaten back, and two men-at-arms were taken. The loss of the banner of Guienne and its rescue by John Bromley rest on a deed of 1417 that Holinshed printed in the 1500s. No chronicle of the march mentions them, Wylie thought the deed suspect, and Barker accepts it. The game calls it a later story. Prisoners did warn of the plan to ride down the archers, but the *Gesta* does not say they were these two. |
| No stakes until after Corbie | Henry gave the order for stakes at about this point of the march. |
| Béthencourt, 19 October: archers cross first and hold the far bank | Waurin says 200 archers crossed first, then 500 or 600 gentlemen. The *Gesta* names Cornwall and Umfraville as leaders of this first party, on foot. The main army began to cross at about one, once the causeway was mended with doors, window frames and stairs from houses nearby. |
| 20 October: three heralds | They came from the dukes of Orléans and Bourbon and Constable d'Albret. The army stayed put that Sunday and marched armed for battle on the Monday. |

## The painted map

`assets/road/map.webp` was painted over a plan drawn from the same longitudes and latitudes as `data/campaign.js`, so towns, coast and rivers fall where they should. If a place moves in the data, check it still sits on the painting.

- On record: the coast, the Somme's bend at Péronne, the towns, the marsh by the river, the chalk coast of Normandy. The fleet left Southampton on 11 August 1415.
- Added by the painter: the villages, woods, windmills, fields and small roads between the named towns, and the look of every town. The crossing shows 13 ships; the real fleet was far larger. The two armies are tokens, not to scale.
- Added by the game: the waves, wind, birds, chimney smoke and turning mills. The sails were painted out of the picture so that they can turn. `tools/living.py` and `tools/living-scenes.py` mark what may move; run them again if a painting changes.

## The paintings on the road

`assets/road/scenes/` holds one painting for each stop on the road to Calais and three for the march to Crécy. They are imagined scenes, painted with an image model (GPT Image 2.5) for Yew. Where they are loose: Henry wears a crown to meet the heralds, the broken causeway is shown as a stone bridge, and the two crossings of the Somme look wider than the river was. None of it is evidence for how a place looked.

## The town stories

A tap on a town of the map tells a short piece of its history. The words and the source of each are in `data/places.js`; the page does not show the source.

- The march of 1415: Juliet Barker, *Agincourt*, chapter 13, partly read through articles that quote it. The hanging at Corbie is in the *Gesta Henrici Quinti*, as Barker tells it. The naming of the battle is from Monstrelet and was not checked against an edition †.
- Harfleur's silted harbour and Le Havre, Ancre renamed Albert, the relic at Amiens, the siege of Rouen and the siege of Calais: the encyclopedia articles on each.
- [The Roman lighthouse at Boulogne](https://structurae.net/structures/tour-dordre) and [Henry's landing at Dover](https://erenow.org/biographies/henry-v-as-warlord/12.php).

Lines marked † should be checked before the paid release.

## What the game adds

- The company leaders are invented. A vintenar, who led twenty archers, is a real rank; these men are not real people, and the two who lead men-at-arms would not have held it.
- The size and waves of each fight. At Béthencourt the French horsemen came up and drew off when they met the vanguard; in the game they press the attack, and the victory card says what really happened.
- The guns fire as each wave opens. Great guns of the time were slow to load.
- At Béthencourt the archers stand alone for a whole wave. In 1415 the men-at-arms followed close behind them.
- At Agincourt, the opening attack by crossbowmen and coutiliers, the second horse charge, the pavise-bearers and the last mounted attack. On the day the crossbowmen shot once and drew back, and most of the mounted rearguard rode away. Monstrelet says some 600 men made a last charge.
- Each choice on the road offers one thing Henry did and one he did not. After the choice the page says what happened.
- Each soldier's face, build, beard, headgear and the colours of his clothes. On record is Henry's order that every man wear St George's cross before and behind; the mix of undyed cloth with madder, woad and weld is ordinary dress of the time, not a record of this army.
- The gardens behind Harfleur's burnt houses, and the bushes along the edges of the field strips.
- Where each tent, cart, tree, burnt house, field strip and ship stands. The strips follow the open fields common in the north of France; no plan of these fields in 1415 survives that we know of. Striped tents are drawn from paintings of the time, not from a record of this camp.
- The look of the walls, the town and the abbey church is a stand-in, not a reconstruction.

## The decisions at Agincourt

Text is in `data/choices.js`. Sources: Juliet Barker, *Agincourt* (2005), chapter 15; Jean Le Fèvre and Enguerrand de Monstrelet, who wrote in the decades after, Le Fèvre having been with the English army.

| In the game | On record |
| --- | --- |
| Walk forward with the stakes, or wait | Henry advanced into bowshot after hours of waiting. That the archers replanted their stakes is a modern inference: the *Gesta* has French horses hitting stakes later, but Pseudo-Elmham says they were left behind. The game says "probably". |
| Walking forward thins the French charge to about half | Barker: 800 to 1,200 riders should have gathered, and perhaps 420 did. Monstrelet gives far fewer. |
| The French lose breath as they wade in, and archers who charge too early are cut down | French writers describe men in plate sunk to the knees and worn out before they fought. The archers then threw down their bows and went in with swords, hatchets and mallets. |
| The prisoners | Henry ordered them killed when he feared a new attack. Le Fèvre says the captors were unwilling, so a squire and 200 archers were sent. The greatest lords were kept. The number killed is not known. No writer of the time that we found blamed Henry. Waurin and Le Fèvre call it pitiful and blame the French who rallied. |

What the game adds: that waiting would have let the French riders gather, that a guard of two companies would have held the prisoners, and that prisoners take up arms if the line gives way. Henry feared the last. It did not happen. The game does not show the killing, and it gives no crowns or praise for it.
