# Crécy: what is on record and what the game adds

Text is in `data/crecy.js`. Checked against the encyclopedia article on the battle, which rests on Jonathan Sumption, *Trial by Battle*, and Ayton and Preston, *The Battle of Crécy, 1346*. Those two books were not opened for this. Lines marked † rest on well-known chronicle stories and should be checked against an edition before the paid release.

| In the game | On record |
| --- | --- |
| A sudden storm; Genoese sent in without their great shields | Rain fell just before the fighting. The pavises were still with the baggage. |
| Pits instead of stakes | The English dug pits in front of their line to trip horses. Stakes at Crécy are doubtful, so there are none. |
| Small guns that mostly frighten | The English had several kinds of gunpowder weapon. How many and of what kind is argued over. |
| French knights ride over the crossbowmen | Told by several chroniclers. The Count of Alençon was among the dead. |
| John of Bohemia, blind, led in with his reins tied to his knights' † | Froissart's story. That he was blind and died in the charge is not in doubt. |
| Charges on into the dark | The attacks went on late and faded out near midnight. The number of charges is disputed. |
| Philip wounded in the face | He was hit in the jaw by an arrow. |
| "Let the boy win his spurs" † | Froissart says Edward refused help. Geoffrey le Baker says about twenty knights were sent and found the Prince's men resting. The game gives both. |
| 1,542 lords and knights; English losses of 40, or nearer 300 | The heralds' count, the English roll-call and a modern estimate. |

## Dress, arms and pictures

Drawn in `render/arms1346.js`. The arms were checked against published lists of arms for each house; the lists of the dead come from the same encyclopedia article and a collection of chronicle extracts.

| In the game | On record |
| --- | --- |
| Genoese under a banner of red and white lozenges, in padded coats, with no great shields | Carlo Grimaldi and Antonio Doria led them. The lozenges are Grimaldi's arms. That he flew them here is a guess. Genoa's own red cross is left out because it would look English. |
| Alençon's men lead the second attack: blue strewn with lilies, a red border with silver discs | His arms. He was among the dead. |
| King John: the silver lion of Bohemia quartered with the red lion of Luxembourg on blue and white bars | He used both lions. The order of the quarters is the usual one, not taken from his own seal. |
| His household all in Luxembourg's arms | A simplification, so that players can pick them out. |
| Reins from his horse to the two nearest knights † | Froissart. How they were tied is not known. |
| Flanders, Lorraine, Harcourt and Blois in the other attacks | All four lost their lord at Crécy. Which attack each man rode in is not known. |
| Small wooden shields, mail on arms and legs, coats and horse cloths in the lord's arms | Usual for the 1340s. |
| No armour on the horses | The article says the French horses had none. Cloth covers were common and are assumed here. |
| Royal arms strewn with lilies | The three-lily shield came later in the century. |

Helmets (`render/helms1346.js`). The snouted visor of the Agincourt model came in about 1380, so nobody wears it here. The encyclopedia article on the bascinet has it open-faced or with a fairly flat visor in the 1330s and 1340s, with mail hung from its edge on staples, and says that by the middle of the century the great helm was giving way to it. So most men wear the open bascinet, plainer men a kettle hat over a mail hood, and about three riders in ten a great helm. That share is a guess, and so is the gold circlet that marks King John. Visored bascinets existed by 1346 and are left out.

Still wrong for 1346: the plate at knee and elbow is heavier than most men had, and every man on foot or horseback has the same face.

The loading pictures are imagined scenes. `crecy-genoese`, `crecy-blind-king` and `crecy-windmill` were painted with an image model (Muse Image 2) for Yew, to match `crecy-the-slope`, which came from the ChatGPT art batches. In the windmill picture the tips of the bows curl more than a longbow's would. The facts beside them (`data/loading.js`) rest on the sources above; the books they name were not opened.

## The march to Crécy

Crécy opens with the march there when it is chosen from the list of battles. Text is in `data/march1346.js`, the town stories in `data/places.js`. Checked against the encyclopedia articles on the [Crécy campaign](https://en.wikipedia.org/wiki/Cr%C3%A9cy_campaign), the [Battle of Blanchetaque](https://en.wikipedia.org/wiki/Battle_of_Blanchetaque) and the [siege of Calais](https://en.wikipedia.org/wiki/Siege_of_Calais_(1346)); the baptism of Louis IX at Poissy is from the [Paris Region tourist board](https://www.visitparisregion.com/en/notre-dame-collegiate-church-in-poissy).

- On record: the landing on 12 July, Caen stormed on 26 July and plundered for five days, the broken bridge at Rouen, the bridge mended at Poissy and the march north on 16 August, the camp by Acheux on 24 August, and about 3,500 men holding the ford.
- Loose: the ford is dated 24 August. The article puts the camp at Acheux on that evening and the fight on the next morning; the day is given differently in different accounts. Edward landed at Saint-Vaast-la-Hougue, which lies off the left edge of the map, so the first stop is Caen.
- The road drawn between Caen, Poissy and Acheux is a guess through Lisieux and past Beauvais. Only the named stops are certain.
- The painting is the one made for October 1415, so some trees are already turning. The French banner on this map is strewn with lilies, as it was in 1346.

## What the game adds

- Six waves, their order after the first two, and every number of men.
- Foot attacks in waves three to six. Most of the French men-at-arms fought mounted.
- Each pit fills after two horses. The guns fire once in a wave, when the player asks.
- What each choice does. Going down among the fallen for arrows and spoils is made up; Edward is said to have forbidden his men to leave their ranks †.
- The shape of the ridge, the woods and the mill are a stand-in. Edward is said to have watched from a windmill.
- The Prince is called "Prince of Wales". "Black Prince" is a name from the 1500s.

The endless battles are invented from start to finish, and the game says so before and after each one.

The standing corn and the stooked sheaves on the slope are the game's. Late August is harvest time in Picardy, but no writer of the time that we know of says how the crops stood on this field.
