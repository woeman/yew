# Extending Yew

Yew is built so that most changes are **data edits**. You (or ChatGPT, or Grok) can add a unit, an enemy,
a wave, a whole battle or a history card without touching the engine.

Run it: from the repo root, `cd game && python3 -m http.server 8000`, then open `http://localhost:8000` on a
phone-sized browser window. Jump straight into a mode with `?mode=agincourt` (or `crecy`, `harfleur`,
`march`, `poitiers`, `endless`, `french`, `sandbox`). Check nothing broke with `node tests/sim.test.mjs`.

## Where things live

| File | What it holds |
|---|---|
| `game/data/modes.js` | Every mode: map, units allowed, starting silver and arrows, hero, weather, waves, history cards |
| `game/data/maps.js` | Maps as rows of characters, 12 wide and 26 tall, enemies enter at the top |
| `game/data/tiles.js` | What each map character means (walkable, buildable, speed, height, mud) |
| `game/data/units.js` | Things the player places: archers, stakes, billmen, ditches, carts, the Harfleur garrison |
| `game/data/enemies.js` | Everything that attacks: French foot, crossbowmen, men-at-arms, knights, English besiegers |
| `game/data/arrows.js` | Broadhead, bodkin, fire arrow, crossbow bolt, gunstone |
| `game/data/upgrades.js` | Per-unit upgrades and army-wide Council of War orders (doctrine) |
| `game/data/weather.js` | Rain, drizzle, showers, mist. Wet weather turns ploughland to mud |
| `game/data/heroes.js` | King Henry and Edward, Prince of Wales |
| `game/data/events.js` | Timed things inside a wave: bombardment, weather change, flux, extra spawns |
| `game/data/history.js` | The history cards. Short, sourced, honest about doubt |
| `game/data/rules.js` | Tuning numbers for morale, fatigue, quivers, the fallen, the adaptive French, light, prisoners |
| `game/data/cameras.js` | The three camera views every battle gets (field, line, commander) |
| `game/data/advisors.js` | The tutor in each mode and every line he can say, as small rules |
| `game/src/engine/` | The rules (no DOM). `game.js` is the core simulation, `systems.js` the deeper layers, `advisor.js` the tutor, `camera.js` where each view looks |
| `game/src/render/canvas.js` | Draws the field. Could be swapped for a 3D renderer using the GLBs |
| `game/src/main.js` | Screens, HUD, panels, input |

## Recipes

**A new wave.** In `modes.js`, add to a mode's `waves` list:

```js
W('the-press', 'They come on shoulder to shoulder!', [
  ['manAtArms', 20, 0.6, 0],          // [enemy, count, seconds between, start time, spawn]
  ['raider', 6, 0.8, 5, 'rear'],      // spawn: 'main' (top), 'flank' (L tiles), 'rear' (B tiles)
], { weather: 'rain', hpMul: 1.2, events: [{ type: 'weather', at: 20, to: 'clear' }] }),
```

**A new enemy.** Add an entry to `enemies.js`. Key fields: `hp`, `armour` (0 to 0.9), `speed`,
`move` (`'foot'` or `'horse'`: stakes block horses), `behaviour` (`'advance'`, `'hunt'` your units, `'sap'` walls),
`ranged` (stops to shoot), `heavy` (gets bogged in mud), `sprite` and optional `tint`.

**A new unit.** Add it to `units.js`, then put its id in a mode's `units` list. `attack.kind` is `'bow'`
(every man looses his own arrow, so `men` is arrows per loose) or `'melee'`. `solid` decides who must
fight through it; `slow` and `pathCost` shape where enemies choose to walk.

**A new battle.** Draw a map in `maps.js` (S = enemy entry, E = your line, see `tiles.js` for the rest),
then add a mode. Give it `main: true` and a `pin: { x, y }` (fractions of the campaign map image) to put it
on the campaign map. Use `stages: [...]` instead of `map` + `waves` for a multi-battle campaign like the march.

**A new history card.** Add to `history.js` with `date`, `title`, `body`, `source` and an `image` from
`game/assets/art/`. Reference it from a wave's `card`, a unit's `card` or a mode's `outro`.
Project rules: no fantasy, no invented speech for real people, no Shakespeare or Cornwell characters,
padded jacks and kettle hats for archers, Henry's scar on his left cheek.

**A new wave event.** Add a function to `events.js`; it gets `(g, ev, api)` and can change anything on the game object.

## Live tinkering

Everything is on `window.Yew` in the browser console:

```js
Yew.start('sandbox')
Yew.spawnEnemy(Yew.game, 'knight', 'main')
Yew.setWeather(Yew.game, 'rain')
Yew.game.silver += 1000
Yew.DATA.ENEMIES.knight.speed = 3   // takes effect for new spawns
```

## The complexity layers

- **Sea of arrows.** Each archer company looses one arrow per man; arrows fly as real projectiles, land with
  spread and wind drift, and hit whoever is there. Misses stay stuck in the field.
- **Loose!** A commanded volley at any point: every company in range looses two arrows a man (three with
  the Commander's volley order). The Rolling barrage order walks it toward the enemy.
- **Arrow supply.** Arrows are a resource. Pages resupply between waves and recover some misses; carts
  trickle more in. Out of arrows, archers fight with mallets. Hold fire saves arrows and recharges the volley faster.
- **Arrowheads.** Broadhead (horses, unarmoured men), bodkin (armour), fire (burns, embers, lights pitch ditches, fizzles in rain).
- **Mud and weather.** Rain soaks the ploughland; feet churn it. Heavy men and horses slow and get bogged,
  which halves their armour. Mist shortens range. A shower wets crossbow strings.
- **Terrain.** Height gives range. Climbs slow attackers. Woods, rivers and hedges shape the field.
- **Stakes, ditches, pits.** Horses will not pass stakes and are impaled charging into them; foot are slowed.
- **Enemies with ideas.** Crossbowmen outrange your archers and stand behind pavises. Flanking horse and
  baggage raiders hunt your units, not your line. Banner lords speed up the men around them. Men crowd and slow in the press.
- **Upgrades and orders.** Faster draw, heavier bows, padded jacks, veteran companies, earthworks;
  Council of War orders for the whole army.
- **Hero and retinue.** Henry (or Edward at Crécy and Poitiers) walks where you tap and makes nearby archers
  loose faster. Edward carries a bow. Tap a company and choose Follow: it joins his retinue, with billmen
  forming in front of him and archers on his flanks, and marches wherever he goes.
- **Movable companies.** Archers, billmen and the Harfleur garrison can be ordered to a new spot (tap, Move,
  tap the ground). They are slow in mud and cannot shoot while marching.
- **Morale.** Every enemy has nerve. Arrow hits, comrades falling beside them and horses impaled on stakes
  shake them; below 20% they break and run back, spreading panic through the ranks. Banners rally them.
  Your companies have nerve too: damage, being flanked, a nearby company destroyed or the hero falling
  shake them. Wavering companies shoot slower; broken ones stop shooting. The hero steadies everyone inside
  his command radius.
- **Tiring archers.** A war bow is a heavy pull. Every loose tires the company; tired men shoot slower.
  Hold fire and they recover.
- **Quivers and pages.** Each company carries its own arrows (24 a man). When a quiver runs low a page runs a
  sheaf from the nearest cart (or the baggage at the rear). Enemies who reach the pages cut them down.
- **The fallen.** Every kill leaves bodies on that tile. Heaps slow those who follow, horses most, and the
  enemy paths around them, so a good killing ground shapes the next wave.
- **The French adapt.** Before each wave the French look at your line: with many stakes their knights dismount,
  against massed archers they bring crossbowmen (who aim at your bowmen first), their horse lean toward your
  weaker wing, and their foot path around your strongest killing grounds. Turn off per mode with `adaptive: false`.
- **Veterans.** Companies get county names and earn ranks from kills (Blooded, Seasoned, Veteran): faster
  reload, steadier nerve. On the March they carry their name, rank and wounds to the next battle.
- **Light.** Waves can set `light` (1 = day, 0.3 = near dark). Range falls for both sides as light fails.
  Crécy runs into the night, Harfleur has a night assault.
- **Prisoners and ransom.** Nobles beaten down near your men, bogged, or running may yield. Their families pay
  a quarter of the ransom after each wave. Guarding them slows your melee companies. When raiders hit the
  baggage while you hold prisoners, you face the choice Henry faced at Agincourt.
- **The tutor.** A made-up second-in-command with a real job of the time (a centenar, a master bowman, a
  French sergeant, a squire) tells you what to decide right now. Add lines in `data/advisors.js`:
  `{ id, priority, phase, cooldown, when: (g, h) => cond ? { text, focus: {x, y} } : null }`.
- **Cameras.** Field (whole map), Line (low behind your archers), Commander (follows the hero). The engine
  only says where each looks (`cameraTarget`), with pitch, height and yaw ready for a 3D renderer.
- **Packing up.** On the March to Calais, archers carry their own stakes, wagons carry carts, ditches stay behind, and food runs out.
