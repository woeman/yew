# Stage 4 — waves with a shape

Each defensive battle now runs 11 or 12 waves. The March to Calais is three stands, 4, 4 and 5 waves. The French reverse mode stays at three musters.

## Shape

The early waves ask one question at a time: a rush of foot, then crossbows or bows, then armour, then horse. Later waves put two roads on the board at once, then a raid from behind, then a finale that fills the road with men and horses.

Before each wave the scout line names who is coming and whether they use the main road, the flank, or the baggage road. Maps that had only one approach now have a flank tile, and Homildon and Shrewsbury have a rear tile, so those waves can actually arrive on a second road.

## Between waves

After each cleared wave, except the last, the player must take one of three things:

- silver, and no extra arrows or free ground
- arrows, and no silver or free ground
- two stakes or ditches placed without silver, and no extra silver or arrows

The next wave will not start until that choice is made.

## History

Wave cards are only ids already in `game/data/history.js`. Heralds stay inside what those cards say. Enemy counts are game numbers, not chronicle totals. Where a chronicle disagrees with another, the card already says so, and the wave does not pick a false certainty.

## Choices

- Endless and sandbox do not use the between-wave choice. Sandbox is free play. Endless already changes its own waves.
- The French attack mode has no camp choice. The player is mustering, not holding a line.
- A pace figure stretches spawn times on the shorter maps. Those maps also send a second pulse of every other arrival a little later, so the road fills and the wave lasts. Homildon is already slow on the slope, so its last waves are a little smaller.
- Reading the card, choosing silver, arrows or ground, and placing companies sit on top of the combat clock.

## Measured combat time

Headless sim, seed 7, the existing random bot, 1× speed. This bot starts each wave at once, so the clock is combat, not a full sitting.

- Agincourt, 12 waves, victory, 747 s, about 12.4 min
- Crécy, 12 waves, victory, 689 s, about 11.5 min
- Homildon, 11 waves, victory, 835 s, about 13.9 min
- Shrewsbury, 11 waves, victory, 686 s, about 11.4 min
- Verneuil, 11 waves, victory, 652 s, about 10.9 min
- Patay, 11 waves, victory, 613 s, about 10.2 min
- Poitiers, 11 waves, victory, 600 s, 10.0 min
- Harfleur, defeat on wave 5 for this bot
- March, defeat on the Somme for this bot

The random bot is not the careful bot. Stage 5 measures win rates.
