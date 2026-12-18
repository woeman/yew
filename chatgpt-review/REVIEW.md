# Yew · Playthrough review

**Keep the massed volleys. Make the route, ammunition and timing worthy of them.** The best moment came on a small screen at Agincourt. I held fire, let the column bunch, then sent 72 shafts into it. Much later I could order 204 at once, but I had spent almost the entire reserve. When the right wing fell, my remaining companies ran dry trying to cover it. That is a good reason to play again.

The least satisfying moment came 63 waves into The Long Afternoon. I had 19 archer companies, 19 carts, 78,805 silver and a single life left. A man emerged beside the exit and took it. Every life in that run went to the same corner.

[188 attempts and field tests](PLAYTHROUGH.md) · [Test conditions and screenshot index](NOTES.md) · [Build reviewed](https://github.com/woeman/yew/tree/5d24aacc72d7bf234447f017260f5b3313c2b8ac/game)

I played the repository build through scripted inputs and the simulation. Phone and desktop sizes refer to the game canvas and its controls in a test harness. Visual evidence below comes from the actual battlefield renderer. HTML layout and physical device performance still need a browser pass.

## Recommendations in priority order

### 1. Give the baggage raid a real approach and its own objective

**What happened.** In the March, all eight raiders reached the line in 0.27–0.53 seconds apiece despite rear archers and billmen. Spending 400 more silver on eight companies across the last buildable row still let four through. Switching sides made the problem even clearer. Nine, eleven and thirteen raiders won the three French attacks in **12.05 seconds of combat**. [M1 and M3](PLAYTHROUGH.md#harfleur-and-the-march-to-calais) · [F9](screenshots/18-french-advance.png) · [Last life](screenshots/23-last-life.png)

**Why it matters.** The two rear entry cells on [Agincourt’s map](../game/data/maps.js) are each boxed in by woods with a goal as the only legal first step. [The movement code](../game/src/engine/game.js) counts any advancing enemy on a goal, even one hunting units. This makes the decision about guarding prisoners feel arbitrary and gives the French a way to bypass every English formation.

**Change.** Put the rear entrances several rows above the line on passable ground. Show the entry and target before the wave, give a short horn warning, then let raiders steal reserve arrows, attack a cart or threaten prisoners. Give the baggage a fixed fallback target when there is no cart. Only troops arriving from the front should score a normal breakthrough. A player who stations billmen between the entrance and the baggage should see an interception before losing anything.

### 2. Fix the extra reach granted to crossbowmen

**What happened.** On Crécy’s ridge, Genoese bolts flew at 23.8 seconds. Two companies fell before the first return fire at 49.3. The tutor warned me at 55.8. In the French Advance repeats, crossbow-only armies sent **1,580 of 1,580 men through** over ten seeds. [C1](PLAYTHROUGH.md#crécy-and-poitiers) · [French repeat results](PLAYTHROUGH.md#french-advance-repeat-checks)

**Why it matters.** In [updateEnemies](../game/src/engine/game.js), bow targets get a 0.6 multiplier on squared distance before the range test. In full light this lets a 5.9-tile Genoese crossbow shoot a bow company from 7.62 tiles away. A ridge longbow reaches 6.7. Players choosing the advertised high ground can lose their best assets without ever seeing them answer.

**Change.** Check true distance against range first. Rank only eligible targets by preference. Keep the danger of a crossbow screen, signal it on the first bolt and show the extra 20% reach of a commanded volley. Rerun C1 and the ten crossbow musters before tuning health or damage.

### 3. Make both halves of Crécy’s winding route matter

**What happened.** Six companies on the first slope, upgraded between waves, killed **all 160 enemies within the top six rows**. No manual volley, no stakes, full lives, 126.9 seconds. The ridge win took 320.8 seconds, 16 volleys and a forward prince. That second battle had the best rhythm in the campaign. Horsemen rounded the turns. By the final charge the mist made it hard to gauge how long I could wait before firing.

| [C4 · Early interception](screenshots/09-crecy-entry.png) | [C5 · Ridge defence](screenshots/10-winding-valley.png) | [C5 · Final charge](screenshots/11-last-charge.png) |
|---|---|---|
| <img src="screenshots/09-crecy-entry.png" width="210" alt="Archers beside the entry and the unused winding route below"> | <img src="screenshots/10-winding-valley.png" width="210" alt="French cavalry following the bends toward the ridge"> | <img src="screenshots/11-last-charge.png" width="210" alt="The last charge filing through mist"> |

**Why it matters.** A strong opening should buy time. Here it can remove the need to think about every later bend. At Agincourt the opposite visual problem appears. A pale winding track suggests a fixed route, yet the first wave went down the right edge around my central stakes.

**Change.** Start by moving the nearest strong firing positions back from Crécy’s entry. Try a screened fold of ground at the first bend so one company cannot cover the entry and return leg at once. Keep a few forward sites. Show a faint trail of predicted movement during placement, recalculated for foot and horse. At Agincourt, make that a broad band of likely movement with separate flank markers. Test whether a player can explain where the next column will come from and why a second line is worth buying.

### 4. End a wave once the last threat has broken

**What happened.** At the March’s last stand, W2 lasted 121.1 seconds. Only one fleeing enemy remained for 42.87 seconds and no projectile flew for the last 42.53. On the smallest Agincourt layout, W5 spent roughly 57.6 of 137.2 seconds with only retreating men. A1’s W6 lasted 88.9 seconds with no increase in English arrows loosed.

**Why it matters.** Breaking an army through mud and morale is a distinctive victory. Watching one man walk all the way home turns that success into the slowest part of a phone session. Even at 3× the March example costs about 14 real seconds of waiting.

**Change.** After the last reinforcement and damaging event, check that every survivor is routing. Let outstanding shots land, show a two-second retreat, award normal flight credit once and advance. Keep the flee animation during live combat. Count men driven off on the wave report so the player understands how the line held.

### 5. Make an accidental placement reversible

**What happened.** On the 390 × 844 screen, a field tile was 24.69 CSS pixels wide. Pressing its centre and releasing 13 px to the right bought the next square. A 15 px slip cancelled instead. At 375 × 667 an 11 px slip did the same, and selling the mistaken 50-silver company returned 40. The 320 × 568 field gave me 15.27 px per tile. On desktop the centred 530 px game still had just 26.85 px tiles. [Opening grid](screenshots/01-deployment.png) · [Line camera](screenshots/04-line-view.png)

**Why it matters.** [The pointer handler](../game/src/main.js) accepts up to 14 px of movement and buys at release. That tolerance exceeds half a tile in every Field test. A slip can cost an entire stake before combat begins. Range appears after the purchase.

**Change.** Show the company, cost and range on press, offset above the finger. Let the ghost follow a deliberate drag and give the original cell a little tolerance at the boundary. Add one-tap Undo at full value during preparation. Keep repeated stake placement fast. Clear the gesture on pointer cancellation and separate camera panning from buying. Offer a close placement view that returns to Field after confirmation.

### 6. Let the player see who can answer “Loose!”

**What happened.** A3 started the final wave with 39 arrows in reserve and still fired a 204-arrow command from loaded quivers. At 108.45 seconds the game reported no archers in range. Five companies were in commanded range and empty. One had 192 arrows but sat 6.4 tiles from a target it could reach only to about 6.0. In C2, 26 supply runners died in 6.2 seconds, 22 on one tile. The tutor later said supplies were coming despite empty stores.

**Why it matters.** The big number reports baggage. The shot spends company ammunition. A failed order can mean range, exhaustion of the quiver, a broken formation or movement. The same answer for all four sends the player looking in the wrong place.

**Change.** While aiming, light the firing companies, show the predicted shaft count and shade the actual footprint, including all three Rolling barrage impacts. Put “Reserve” beside the shared count and add a small dry-quiver mark. Report the reason when no one can shoot. In [runnersTick](../game/src/engine/systems.js), delay a second dispatch into an occupied depot or choose a safer source. Only promise a delivery when a runner actually exists. The current [lowQuiver helper](../game/src/engine/advisor.js) specifically selects companies without one.

### 7. Give the first 50 silver a real trade-off

**What happened.** Veteran I adds two men and tighter aim. Another company buys six men, a new position and a full quiver for the same 50 silver. A fresh Veteran purchase in A3 showed 144/192 arrows. In the eight trials with a 200-silver ceiling, four extra companies won **8/8** and drilling the original companies won **0/8**. Seven Veteran runs lost a company before all four purchases. The one equal-spend pair still ended in a W8 defeat versus a 12-life win. [All 80 upgrade tests](PLAYTHROUGH.md#agincourt-upgrade-comparisons)

**Why it matters.** Recruiting is easy to value. The upgrade sheet asks a new player to infer what “further and harder” will buy. Filling spare ground offers more immediate power. The A2 win shows concentrated training can still work with active command.

**Change.** Preview the next values on each button. Faster draw I takes 2.0 s to 1.6 s. Heavier bows I adds 0.6 tile and 20% damage. Veteran I gives eight shafts instead of six and reduces spread by a quarter. Show ammunition demand alongside those benefits. Test supplying the extra men’s first sheaves when they join. Keep earned rank visibly separate from purchased Veteran company. Repeat the capped comparison before cutting prices.

### 8. Teach the next wave while the player can still prepare

**What happened.** At Poitiers, the sixth stake turned five of eight mounted knights into men-at-arms. The tutor recommended bodkins 0.4 seconds into combat with 30 silver left and a 60-silver unlock. Crécy warned about the right wing while all three flank riders in that test died at the left entrance. There is no flank entry on that map, so the spawn logic falls back to the main cells.

**Why it matters.** An enemy that reads the defences is worth keeping. A player who sees the change only after spending their silver can read it as a broken promise. The historical cards are useful context, but the first card does little to teach the two taps needed to fire.

**Change.** Add a short scouting line above Begin wave. Update it as the sixth stake goes down or the eighth bow company invites more crossbows. Show actual entry markers, forecast weather and explain “Bodkins · 60 · then equip on a company”. In W1, point to a legal square, show the line being protected and prompt one aimed volley on a moving group. Let returning players skip this. Honour History cards off on restart and at new stages. A2 still received its opening card.

### 9. Make inspection safe during a fight

**What happened.** In A3 I opened a company at 11.5 seconds and left it open for three seconds. Combat reached 14.5 while the sheet still showed the earlier status. The pause menu did freeze combat. In [main.js](../game/src/main.js) ordinary unit and Council sheets leave the simulation running, and the sheet refreshes on a purchase.

**Why it matters.** Checking fatigue, deciding on an arrowhead and working out whether to move all take attention away from the charge. At 3× a three-second read spends nine combat seconds.

**Change.** Pause on the unit and Council sheets by default in single-player. Restore the previous speed on close. If issuing a live order, keep a small live view of ammo, health and danger above the command strip. Keep the manual pause distinct. Resume a saved build phase after interruption, especially between March stages. The present save keys cover preferences, wins and records only.

### 10. Give each side a result screen it can trust

**What happened.** F9 carried 9/6 into a muster requiring eight and 11/8 into one requiring ten. Its only French casualty appeared as an enemy felled. S7 recorded a 42-arrow volley but zero arrows on the victory screen. The Endless result code would show 63 waves held and a new best of 64 for E3. Some losing simulations reached negative lives.

**Why it matters.** Players need to know what went wrong before changing strategy. A final count of 56 kills hides the real achievement on Endless W60, when **332 of 393 fled**, four surrendered and just one got through.

**Change.** Use the upcoming target and zero progress in French build, show attempts remaining, then report own losses, English positions destroyed and men through. Count projectiles independently of ammunition consumption. Use completed waves for both Endless numbers, clamp displayed lives at zero and show where the last breaches occurred. Give Sandbox a test summary and Reset group. Losing every defender and letting all 16 through still produced “Victory” in S6.

### 11. Keep long runs economically interesting

**What happened.** E3 ended with 169 prisoners, 39,218 cumulative ransom income, 19 carts and more than 126,000 reserve arrows. [payRansoms](../game/src/engine/systems.js) pays a quarter of the full value after every wave without reducing the balance. The same prisoner can pay indefinitely.

**Why it matters.** The first choice between ransoms and freeing up the guards changed how I defended the line. The long-run reward eventually removes the need to choose between ammunition, replacements and better bows. Every fourth wave then becomes a test of the same rear volley.

**Change.** Track the amount still owed, settle it in instalments and release the prisoner once paid. Preview the guard penalty and next payment. Spend the late-game budget on meaningful choices such as a relief company or an escorted resupply. Rotate clearly announced threats between the wings, baggage and a massed push, then retest E1 and E3 after the rear fix.

### 12. Explain what carries over and what can still be repaired

**What happened.** The March took six days and then five from eight days’ food. The tutor encouraged haste, yet both full marches reached Agincourt at zero rations regardless of preparation time. Hunger cut cooldown progress by 15%. Carts and upgrades travelled, the ditch stayed, and unplaced reserves could fall out of the next packing list. At Harfleur the final two walls and both gates were gone 18.6 seconds into W6. I still won with five lives. [Somme](screenshots/15-somme-fords.png) · [Harfleur after the breach](screenshots/14-breached-walls.png)

**Why it matters.** Carrying named veterans from one field to the next gives the March a reason to exist. The player needs to distinguish fixed attrition from a logistics decision. At Harfleur a mason can save a damaged wall but cannot restore rubble.

**Change.** Preview the next food balance, hunger effect, retained companies and anything left behind before March on. Either present hunger as inevitable or let a wagon carry rations instead of a cart. At Harfleur mark a mason’s repair radius, highlight salvageable wall sections and change the objective to defending the streets once a gate falls.

### 13. Keep the paintings and make the important movement easier to read

**What happened.** The warm light at [Harfleur’s gate](screenshots/13-harfleur-night.png) and the change from earth to mist at Crécy conveyed a lot with very little. In Field view, infantry and crossbows are easy to confuse. Several use the same billman silhouette with a different tint. The [540-arrow volley](screenshots/21-endless-wave-52.png) looked magnificent but almost hid the men running through it. Line and Commander zoom a top-down view. Line’s description promises a low view behind the archers.

**Why it matters.** On a small screen the shape of an incoming threat matters more than fine costume detail. A player needs to spot a crossbow screen, a route change or a break in morale before committing the shot.

**Change.** Keep the muddy palette, individual flights and grounded historical tone. Give crossbows a planted shield or unmistakable weapon profile, show routing men turning away and put a brief dust or mud kick under the first rank of a charge. Reserve high contrast for the leading threat and impact. Describe Line as a closer look at the front. On desktop, use some of the side space for scouting and selected-company information.

### 14. Let sound carry information the player cannot see

**What happened.** The repository build has no battle audio implementation. The difference between a mounted charge, a bombardment and the sudden appearance of a rear party comes almost entirely through the picture and text.

**Why it matters.** A player looking down at an upgrade needs to hear a threat arrive. The massed loose deserves a recognisable release, flight and impact.

**Change.** Start with one bow creak, a short staggered string release, air passing overhead and impacts that distinguish mud, timber and plate. Increase hoof weight as the first rank approaches. Reserve a distinct two-note horn for the rear. Mix a volley as a handful of layered groups with a cap on simultaneous voices, even at 540 arrows and 3× speed. Add a persistent mute and matching visual warnings.

---

**First retest.** Replay F9, C1, C4, M1 and A3 after the first six changes. I would want to intercept a raid, answer the first bolts, use the second bend, finish promptly after a rout, correct a slip for free and understand a failed shot without opening a second panel.
