# Stage 5 — fair and smooth

## Win rates

`node tests/bots.mjs`, seeds 3, 7, 11, 19, 23 and 29, nine battles, 54 games each plan. A first plan means the bot places once and does not rebuild after seeing the fight.

| Plan | Wins | Rate |
| --- | --- | --- |
| Careful | 34/54 | 63% |
| Careless | 0/54 | 0% |
| Archers, heavy bows | 12/54 | 22.2% |
| Archers, quick bows | 12/54 | 22.2% |
| Billmen, braced | 0/54 | 0% |
| Billmen, hooked | 0/54 | 0% |

Careful by battle: Agincourt 4/6, Crécy 5/6, Harfleur 3/6, March 3/6, Poitiers 3/6, Homildon 4/6, Shrewsbury 5/6, Verneuil 5/6, Patay 2/6.

Choices that moved the rates:

- Campaign hit points are scaled per battle so a careful first plan is neither automatic nor hopeless. After the longer winding roads, Patay is the hardest careful battle and Crécy, Shrewsbury and Verneuil are the easiest.
- Broadhead damage is 9. Archers do 0.82 against horse unless a drill form changes that.
- Mounted knights, flanking horse, Lombard horse and the French vanguard stay a little harder and a little quicker than the stage 4 numbers.

A single company type does not clear 70%. Billmen alone do not win these battles. Archers alone win Homildon and Shrewsbury, and lose the other battles.

`node tests/sim.test.mjs`, `node tests/drill.test.mjs` and `node tests/art.test.mjs` all passed after the map and look changes.

## Play

Headless Chrome, WebGL 2, at 390×844 and 1280×800. Watch played every mode through, at 16× so a slow headless frame would still finish the sitting. A battle counts as played through when the sitting ends in victory or defeat.

Wave numbers below are the in-game wave count, starting at 1.

| Mode | 390×844 | 1280×800 |
| --- | --- | --- |
| Agincourt | Victory after wave 12, 20 lives | Victory after wave 12, 20 lives |
| Crécy | Victory after wave 12, 15 lives | Victory after wave 12, 15 lives |
| Harfleur | Defeat on wave 5 | Defeat on wave 5 |
| The March | Victory, all three stands | Victory, all three stands |
| Poitiers | Victory after wave 11, 7 lives | Victory after wave 11, 3 lives |
| Homildon | Defeat on wave 8 | Defeat on wave 8 |
| Shrewsbury | Victory after wave 11, 11 lives | Victory after wave 11, 16 lives |
| Verneuil | Victory after wave 11, 3 lives | Victory after wave 11, 2 lives |
| Patay | Defeat on wave 11 | Defeat on wave 11 |
| French advance | Defeat, morale spent | Defeat, morale spent |
| Endless | Still holding at wave 59 after 8 minutes | Still holding at wave 61 after 8 minutes |

French advance is in the game. Watch mustered companies and sent them. The English line held, morale ran out, and the sitting ended in defeat at both sizes.

Endless is in the game. It has no last wave and no victory. Watch kept the line for eight minutes, reaching wave 59 at 390×844 and wave 61 at 1280×800, with 20 lives left. The sitting was stopped there because the mode does not end.

The March now places the packed companies again on Péronne and Agincourt, even when silver is nearly gone.

I, J, K and L pan the camera. Undo stays on the preparing bar.

## Frame rate

A full Agincourt final wave, Chrome CPU slowed 4×, SwiftShader. The sample started with more than 50 men still on the road.

- 390×844: 7.29 frames a second, 54 men at the start of the sample and 51 at the end
- 1280×800: 4.67 frames a second, 55 men at the start of the sample and 52 at the end

The 3D field now drops drawn crowd detail first, down to a few men in each company, and softens the picture. The fight keeps its numbers. That is still short of 30 frames a second on this machine.

A late frame is caught up in short simulation steps, so a slow picture does not stretch a twelve-minute battle into a much longer sitting.

## Look

`shots/watch-agincourt.png` is the Line view after Watch has placed the companies. The men are the study's 3D soldiers, standing on the muddy winding road. They are small on a phone. They are not stacked blocks.

## What is still short

- Frame rate under a 4× CPU slowdown stays well below 30 frames a second.
- Careful Watch lost Harfleur, Homildon and Patay at both sizes, and lost French advance.
- Endless cannot be finished, because the mode has no last wave.
- At phone size the soldiers read as small figures. The painted-history look is closer than the old stacked blocks, and still coarse when the crowd is thinned for speed.

## Screenshots

- `shots/title-watch.png`
- `shots/watch-agincourt.png`
- `shots/play-agincourt-390.png`
- `shots/play-patay-1280.png`
- `shots/road-agincourt-390.png`
- `shots/road-crecy-390.png`
- `shots/road-harfleur-390.png`
- `shots/road-march-390.png`
- `shots/road-peronne-390.png`
- `shots/road-poitiers-390.png`
- `shots/road-homildon-390.png`
- `shots/road-shrewsbury-390.png`
- `shots/road-verneuil-390.png`
- `shots/road-patay-390.png`
- `shots/road-patay-1280.png`
