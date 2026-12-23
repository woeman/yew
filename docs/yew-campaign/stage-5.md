# Stage 5 — fair and smooth

## Win rates

`node tests/bots.mjs`, seeds 3, 7, 11, 19, 23 and 29, nine battles, 54 games each plan. A first plan means the bot places once and does not rebuild after seeing the fight.

| Plan | Wins | Rate |
| --- | --- | --- |
| Careful | 32/54 | 59.3% |
| Careless | 0/54 | 0% |
| Archers, heavy bows | 17/54 | 31.5% |
| Archers, quick bows | 17/54 | 31.5% |
| Billmen, braced | 0/54 | 0% |
| Billmen, hooked | 0/54 | 0% |

Careful by battle: Agincourt 3/6, Crécy 5/6, Harfleur 3/6, March 1/6, Poitiers 3/6, Homildon 6/6, Shrewsbury 4/6, Verneuil 5/6, Patay 2/6.

Choices that moved the rates:

- Campaign hit points are scaled per battle so a careful first plan is neither automatic nor hopeless. Homildon is still the easiest careful win. The March is the hardest.
- Broadhead damage is 9. Archers do 0.82 against horse unless a drill form changes that.
- Mounted knights, flanking horse, Lombard horse and the French vanguard are a little harder and a little quicker than the stage 4 numbers.

A single company type does not clear 70%. Billmen alone do not win these battles. Archers alone win Homildon, Shrewsbury and most of Patay, and lose the other battles.

## Play

Headless Chrome, WebGL 2, at 390×844 and 1280×800. Each of the nine battles was opened, a company placed, the placement undone, and the first wave begun. Enemies arrived on every battle at both sizes. Buttons measured at least 44 px and text at least 13 px.

Watch a battle is on the title screen and at `?watch=1`. It places a careful plan, starts each wave, takes the between-wave choice, and writes a short caption. At both sizes every battle was watched through to victory or defeat. Watch was run faster than the player speed control so a slow headless frame would still finish the sitting. Game time for the battles Watch won stayed between about 10 and 14 minutes.

I, J, K and L pan the camera. Undo stays on the preparing bar.

## Frame rate

A full Agincourt final wave, Chrome CPU slowed 4×, SwiftShader:

- 390×844: 7.6 frames a second, with about 48 men on the road at the start of the sample
- 1280×800: 5.7 frames a second, with the road filling to about 49 men

The 3D field now drops drawn crowd detail first, then softens the picture. The fight keeps its numbers. That is short of 30 frames a second on this machine. The painted fallback, same wave and the same 4× slowdown, measured 9.6 frames a second at 390×844.

A late frame is caught up in short simulation steps, so a slow picture does not stretch a twelve-minute battle into a much longer sitting.

## Screenshots

- `shots/title-watch.png`
- `shots/watch-agincourt.png`
- `shots/play-agincourt-390.png`
- `shots/play-patay-1280.png`
