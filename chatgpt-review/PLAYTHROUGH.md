# Yew playthrough

**188 completed attempts and field tests across all eight modes.** I reached the end of every finite battle, played all three stands of the March, tried all six Sandbox fields and survived 63 complete waves in The Long Afternoon. The largest wave I cleared had 393 entrants. [Review](REVIEW.md) · [How the tests ran and screenshot index](NOTES.md)

This is a mix of scripted play through the game’s input handlers and accelerated play through its simulation, all from the repository build. The first six entries below used the game’s screen and input code with simulated controls. The remaining 182 used the engine directly. Device sizes describe the test canvas. I did not test on physical hardware. The counts exclude copies replayed to log events or take screenshots and the repository’s own tests.

Times are game seconds. Coordinates count right and down from (0,0) at the top left. “Life” is a point of defence. A man-at-arms or knight costs two, a banner lord three. A negative balance means the last breach cost more lives than remained.

## Playing through the controls

| Run | Field and size | Lives after each wave or men through | Result |
|---|---|---|---|
| A1 | Agincourt · 390 × 844 | 20, 20, 20, 20, 20, 12, 8, 0 | Lost W8 |
| A2 | Agincourt · 1440 × 900 | 20, 20, 20, 20, 20, 13, 13, 13 | Won W8 |
| A3 | Agincourt · 375 × 667 | 20, 20, 20, 20, 20, 12, 12, 0 | Lost W8 |
| A4 | Agincourt · 320 × 568 | 20, 20, 20, 20, 20, 13, 13, 13 | Won W8 |
| F9 | French Advance · 390 × 844 | 9/6, 11/8, 12/10 through | Won W3 |
| S7 | Sandbox · 390 × 844 | 989 after custom group, 961 after W1 | Victory screen |

### A1 · Trust the stakes, then leave the survivors alone

Seed 1415. I chose Agincourt from the campaign map, read the first history card and tried to place bows in the wood. The game refused and kept the 320 silver. A 13 px rightward slip landed the next purchase one square right. A 15 px slip cancelled. The [opening formation](screenshots/01-deployment.png) became four companies at (3,17), (5,17), (8,17) and (6,18), stakes across columns 3–8 of row 15 and billmen at (5,16).

I paused and resumed in W1. My one manual volley sent 24 arrows towards the middle, while most enemies were coming down the right. I lost the right company but killed all 15 attackers. In W2 I switched to 3× and gave the company at (5,17) Faster draw. I left the rest on automatic fire to see how far that took me. W5 took 180.2 seconds. I kept two prisoners in W6. Eight raiders slipped through, and there was no increase in arrows loosed over that entire wave. Two men-at-arms cost four more lives at the end of W7.

The last bow company fell 96.2 seconds into W8. Four men-at-arms crossed in the final 1.4 seconds. I lost at 152.6 seconds with 1,837 silver still unspent. **122 killed, 1,626 arrows, one commanded volley.**

### A2 · Concentrate upgrades, keep two companies back

Seed 1416. I turned off history cards, changed to 2×, placed six companies at x = 2, 4, 5, 6, 7 and 9 on row 18 and two stakes at (4,16) and (7,16). Henry went between the stakes. I panned Line, tried Commander and returned to Field. I aimed just ahead of the leaders. Commander’s volley and Faster draw came in W2, bodkins for the four central positions in W3, Rolling barrage in W4. I replaced losses and concentrated all five upgrade types on the centre.

| Wave | Entrants | Combat seconds | Volleys this wave | Result at the line |
|---|---:|---:|---:|---|
| 1 | 15 | 44.45 | 2 | Held |
| 2 | 18 | 29.40 | 3 | Held |
| 3 | 20 | 108.60 | 4 | Held, about 48.5 seconds with only fleeing troops left |
| 4 | 30 | 89.55 | 3 | Held, including an 84-arrow rolling volley |
| 5 | 23 | 122.30 | 0 | Held |
| 6 | 28 | 88.90 | 0 | Seven raiders through |
| 7 | 42 | 95.95 | 3 | Held |
| 8 | 71 | 130.00 | 4 | Held despite losing the bows at (4,18) and (2,18) |

For W6 I placed bows at (8,24) and (9,24), sent Henry to the other rear corner and kept six prisoners. The raid accounted for every lost life. The [last wave](screenshots/06-final-wave.png) ended with **13 lives, 144 killed, 2,500 arrows and 19 volleys**. I opened “What really happened” and chose Play again. The opening card returned even with automatic history disabled. I stopped that settings check before deployment.

### A3 · Put more men behind every bow

Seed 1420. A slip of 11 px bought a company at (5,19), one column to the right of (4,19). Selling it recovered 40 of 50 silver. I spent the remaining 310 on six companies in rows 14 and 15 and one stake. I moved one company from (5,15) to (2,15), attached another to Henry and watched it march to (5,12). I tried Commander, held fire, ordered a 72-arrow volley at 10.5 seconds and released Hold fire. Keeping a company sheet open for three seconds let combat run from 11.5 to 14.5.

I took Commander’s volley, then bodkins on the left, gave fresh companies Veteran I and filled row 16. I moved Henry to the left rear and kept five captives. Eight raiders made it through. After W7 I had only 39 reserve arrows for W8. At 18.45 seconds [204 arrows went up](screenshots/08-massed-bows.png). The right-hand four companies fell between 35.5 and 52.8 seconds.

At 108.45 seconds I got “No archers in range of that spot”. A replay showed five companies within commanded range, each with an empty quiver. The sixth still had 192 arrows but stood just outside reach. Six armoured men broke through on the right from 151.8 to 160 seconds. **117 killed, 6,485 arrows, 32 volleys.**

### A4 · Smallest field, central upgrades again

Seed 1425. I used A2’s six-company start, central upgrades, camera cycle, 2× speed and rear pair at W6. This time I disabled the tutor, left history on and allowed Henry longer to reach the left rear. I ordered the two prisoners killed to test the morale penalty and removal of guard duty. W5 lasted 137.2 seconds, about 57.6 with only fleeing enemies left. Seven W6 raiders broke through. I lost a central archer company in W8 but held all 71 attackers out. **13 lives, 136 killed, 2,215 arrows and 18 volleys.** I read the closing history card.

### F9 · Can raiders alone win on a phone?

Seed 1415. Sounding the advance empty gave the muster warning. Each wave I added and removed a knight, then bought just 9, 11 and 13 baggage raiders, respectively. The three attacks took 3.40, 3.90 and 4.75 seconds. The HUD carried 9/6 into the second build while Muster asked for eight. It carried 11/8 into the third while Muster asked for ten. [The last approach](screenshots/18-french-advance.png) began behind the whole English formation. I lost one French raider and the victory screen credited me with one enemy felled.

### S7 · Fire and pitch from the Spawn menu

Seed 1415. I selected clear weather, built archers at (4,15) and (7,15) and dug two ditches on row 12. I bought fire, pitch, Rolling barrage and Commander’s volley, then Faster draw II on the left and Heavier bows I on the right. Both switched to fire. I spawned five knights and five men-at-arms. A 42-arrow [volley into the pitch](screenshots/19-burning-pitch.png) at six seconds helped kill five. Five got through. I used Begin wave 1 and another 14 got through. The game declared victory at 961 lives, seven kills, one volley and **zero arrows**.

## Agincourt upgrade comparisons

I ran the same opening on seeds 1–8 with ten spending rules. Each table cell is one full run. The four companies were at x = 2, 4, 7 and 9 on row 19. I spent the rest of the 320 on six stakes from (3,17) to (8,17) and billmen at (5,18). Henry stayed home. Automatic fire only, five game seconds of preparation each wave, 20 updates per second, prisoners kept.

**W12** means victory on wave 8 with 12 lives. **L7** means defeat on wave 7. The label after a loss identifies the last attacker through.

| Seed | Save all | Faster draw | Heavier bows | Jacks | Veteran | Earthwork |
|---|---|---|---|---|---|---|
| 1 | L7 · armoured foot | L8 · foot | L8 · banner | L8 · foot | L8 · foot | L8 · crossbow |
| 2 | L7 · banner | L8 · crossbow | W4 | L7 · armoured foot | L8 · foot | L8 · crossbow |
| 3 | L8 · crossbow | W2 | L8 · armoured foot | W12 | W12 | L8 · armoured foot |
| 4 | L7 · armoured foot | L8 · foot | L8 · foot | L8 · foot | L7 · armoured foot | L8 · foot |
| 5 | L8 · foot | L8 · foot | L8 · foot | L8 · crossbow | L8 · foot | L8 · crossbow |
| 6 | L8 · foot | L8 · foot | L8 · foot | L8 · crossbow | L8 · foot | L8 · foot |
| 7 | L7 · banner | L8 · foot | L8 · armoured foot | L8 · foot | L8 · foot | L8 · foot |
| 8 | L8 · foot | L8 · foot | L8 · armoured foot | L8 · foot | L8 · foot | L8 · foot |

| Seed | Recruit freely | Equip bodkins | Veteran I only, up to four | Up to four recruits |
|---|---|---|---|---|
| 1 | W14 | L8 · foot | L8 · foot (3) | W2 |
| 2 | W14 | L8 · foot | L7 · banner (3) | W12 |
| 3 | W14 | L8 · crossbow | L8 · armoured foot (4) | W12 |
| 4 | W12 | L8 · foot | L8 · foot (3) | W6 |
| 5 | W14 | L8 · foot | L7 · banner (3) | W12 |
| 6 | W14 | L7 · banner | L7 · banner (3) | W8 |
| 7 | W12 | L7 · armoured foot | L8 · foot (3) | W12 |
| 8 | W9 | L8 · foot | L8 · foot (3) | W8 |

The single-upgrade columns bought only that upgrade, centre first, up to the maximum rank on surviving companies. Bodkins unlocked the doctrine and switched every survivor. Recruitment filled available slots from the centre out starting on row 20, then 21, 18 and 17. Unused money stayed in the purse. These are strategies with different spending opportunities.

The last two columns set the same additional **200 silver ceiling**. Numbers in brackets show Veteran I purchases. On seven seeds one original company fell before I could train it. I bought all four reinforcements in every recruit trial. On seed 3 both sides did spend 200. Veteran I fell on W8 and recruits won with 12. The test measures the cost of losing a company as well as the value of a drill. It does not establish a universal optimal build.

## Crécy and Poitiers

These are headless runs with the original engine, fixed 1/30 s updates and five simulated seconds of build time per wave. The run script used regular placement, movement, upgrade, order and volley actions. Volleys, where indicated, targeted groups of at least two, checking half a second apart while ready. Coordinates count right and down from the top left, starting at zero. Times below count combat only. The five passive runs deliberately kept their opening placements without further spending or manual fire, to isolate their effects.

| Run | Setup and play | Lives after each wave, stopping at defeat | Finish |
|---|---|---|---|
| C1 · Crécy, seed 1346 | Six archer companies on the ridge, x4–6 in rows 19–20. Edward at home. Lost three companies in each of the first two waves. | 15, 15, −3 | Lost W3. Two flank riders and eight knights crossed. 33 kills. |
| C2 · Crécy, seed 1346 | Same six on the slope nearest entry, x3–5 in rows 3–4. Only 11.7 s to clear W1. | 15, 15, 15, 15, 15, 15, −1 | Lost W7 in mist. Six knights and two men-at-arms got through. 143 kills. |
| C3 · Crécy, seed 1346 | Six on the inner bend, x4–6 in rows 7–8. Incoming bolts at 0.7 s. First archer fire at 27.1 s. Again no companies left after W2. | 15, 15, 0 | Lost W3. Three flank riders and six knights crossed. 33 kills. |
| C4 · Crécy, seed 1346 | C2 opening, then Faster draw, Heavier bows and Veteran company as funds allowed. Broadheads throughout. No stakes, hero orders or volleys. | 15 throughout | Won W7. 160 kills in 126.9 s. All 38 final attackers died in rows 0–5. |
| C5 · Crécy, seed 1346 | C1 with Edward advanced to (4.5,17.5). He cleared W1 alone. Heavier bows W2, pits (8–9,17), stakes (8–9,19) and Commander’s volley W3. Two companies switched to bodkins W5. Later Veteran and Faster draw. | 15 throughout | Won W7. 157 kills and three captives in 320.8 s, 16 volleys. |
| P1 · Poitiers, seed 1356 | Pairs in the hedges at x3 and x8 in rows 8, 13, 18. Three knights breached on W2. | 15, 9, 0 | Lost W3. Four men-at-arms and a crossbowman broke through. 39 kills. |
| P2 · Poitiers, seed 1356 | Six archer companies across all three open lanes on row 12. One company lost W1 and four more W2. | 15, 1, −1 | Lost W3 to a man-at-arms. 25 kills. |
| P3 · Poitiers, seed 1356 | Five archer companies at (3,10), (8,10), (4,13), (7,13), (3,15). All six lane tiles staked at row 12. Edward at (8.5,13.5). Hardened stakes, Commander’s volley, Heavier bows, bodkins from W3, then Veteran and Faster draw. Lost two companies on W3. | 15 throughout | Won W5. 120 kills in 153.9 s, 12 volleys. |
| P4 · Poitiers, seed 1356 | Six archer companies on hedges in rows 2, 4, 5 with stakes on the outer lanes in row 7. Edward at (5.5,5.5). Similar upgrades to P3, plus Earthwork on W5. Three companies survived. | 15 throughout | Won W5. 115 kills, five captives, 94.0 s, nine volleys. |

Negative lives are raw engine readings after overkill. The counter stops the run once it is zero or lower.

## Harfleur and the March to Calais

These were accelerated runs of the unchanged game engine. I used the normal placement checks, prices, packing limits and upgrades. Seed 1415, 30 simulation steps per second at 1×, 12 seconds of preparation time per wave. For active runs I checked for a shot once a second and aimed at clusters in range. Coordinates are zero-based from the top left. Times are battle time, excluding preparation.

**H1 · Harfleur, hold the rampart · Won wave 6/6 with 5/15 lives.** I spent 265 of the opening 280 on crossbows at columns 3, 4, 7 and 8 of row 17, with a mason at (5,17). A second mason and Stockpiled stones on wave 2, garrison behind both gates on 3, then a wider crossbow line and Cranequins. I lost four wall sections and a crossbow on wave 4 in the dark. I replaced the crossbow and lost four more wall sections on 5. The last two walls and both gates were gone 18.6 seconds into wave 6. The billman, miner and four men-at-arms who got through cost ten lives, all in the last 13 seconds. 128 kills, 14 commanded volleys, two prisoners. The town survived without a single intact wall.

**H2 · Harfleur, meet them outside · Lost wave 3/6.** Five crossbows beside the flooded ground at (5–9,9). Won wave 1 in 29.4 seconds at the cost of one company. Replaced it and added a sixth. All six fell by 40.7 seconds into wave 2. The gate lasted until 80.6 seconds, then six English archers broke through at 94 seconds. I could afford only three fresh companies. The bombardment began, the last company fell at 32.6 seconds and the seventh breach of wave 3 finished the town at 53.7 seconds. 36 kills, six volleys.

**M1 · March, defend the crossings · Won all 10 waves with 12/20 lives.**

| Stand | Tactics and events | Lives after each wave |
|---|---|---|
| Somme, 3/3 | Six companies on row 14 at columns 4, 5, 7, 9, 10 and 11. Sent Henry to the middle. Lost the leftmost archers, replaced them, staked both fords, then bought bodkins, a cart and a ditch. The six companies, four stakes and cart came with me. The ditch stayed. | 20, 20, 20 |
| Péronne, 3/3 | Rebuilt on both sides of the road at row 13. Used broadheads, Commander's volley and Heavier bows, then Veteran company on every bow. Wave 2 took just 15.2 seconds. Switched back to bodkins against plate. | 20, 20, 20 |
| Agincourt, 4/4 | No food left after the six-day and five-day marches. Raised Heavier bows to II, placed six stakes in front of row 16, then added two rear archer companies and two billmen. Invested in Faster draw. Chose to keep four prisoners under guard during the wave 3 raid. All eight raiders got through. Held the final attack without a further leak. | 20, 20, 12, 12 |

Final totals were 193 kills, 34 volleys, 4,366 arrows, 17 prisoners and 134 silver in ransom income.

**M2 · March, defend the back line on automatic fire · Lost at Péronne wave 3/3, the sixth wave overall.** Four archer companies at columns 2, 4, 7 and 9 of row 21, billmen in front and stakes across columns 4–7 of row 19. Bought Padded jacks and more archers. Kept Henry back and called no volleys. A crossbowman and then five knights slipped through at the Somme, leaving 19, 15 and 9 lives. I widened to nine companies at Péronne, kept them behind the stakes, and bought carts. I left the billmen in reserve after the road rejected their placement. Held two waves at nine lives. The last attack included ten crossbowmen after adaptation. Lost two companies on the right and five men-at-arms got through from 67.8 to 79.7 seconds. 100 kills, 11 leaks across both stands.

**M3 · March, prepare specifically for the raid · Won all 10 waves with 16/20 lives.** I replayed M1 through the first eight waves at full lives. For Agincourt wave 3 I spent 400 silver on eight extra companies across all of row 24 from columns 2 to 9, chose broadheads for the rear and sent Henry toward the left exit. I kept the prisoners. The first commanded volley sent 180 arrows. Four of eight raiders still got through. I switched back to bodkins on wave 4, lost one front company, and held. 210 kills, 34 volleys, 4,565 arrows.

**Timing check.** A repeat of M1 with event timing produced the same result. Agincourt wave 2 took 121.1 seconds, including 42.87 with just one fleeing enemy and 42.53 without a projectile. Wave 3 spent 33.57 of 86.9 seconds with only fleeing enemies. In that wave the eight baggage raiders went from their first observed position to a leak in 0.27–0.53 seconds each. In M3 the four leaks took 0.17–0.53 seconds. The only legal step out of each rear spawn is onto the line. The wood above blocks a diagonal through the corner.

## The French Advance

The simulation ran at 60 updates per second of game time with seed 1415 and one second in build per muster. I spent as much of each budget as the named plan allowed, using single-unit additions. The objective rose from 6 to 8 to 10. Entries show **men through** by wave. Commas separate repeated attempts.

| Run | Muster | W1 | W2 | W3 | End |
| --- | --- | ---: | ---: | ---: | --- |
| F1 | 15, 18, then 22 mounted knights | 12 | 14 | 0, 0, 0 | Lost at the full row of stakes. Even when the first assault broke stakes and a company, nobody made it out. |
| F2 | 52 then 65 foot soldiers | 27 | 0, 0, 0 | — | Lost. All 195 on the second field died. |
| F3 | 30, 37, 45 baggage raiders | 30 | 36 | 45 | Won. First man through in 0.25 s. All three waves totalled 39.17 s of action. |
| F4 | 42, 52, 64 crossbowmen | 42 | 52 | 64 | Won. Removed every English archer and bill company from range. No French casualties. |
| F5 | 19 then 23 men-at-arms | 16 | 0, 0, 0 | — | Lost. Even attempts with no deaths ended in rout on the sodden field. |
| F6 | 7 then 8 banner lords | 7 | 6, 0, 0 | — | Lost. Two deaths sank the first try at W2, then every banner died twice. |
| F7 | One banner, 8 crossbows, 4 knights, then 21, 33 or 48 foot | 24 | 19 | 0, 0, 0 | Lost. The three last assaults took 135, 132 and 127 seconds. |
| F8 | 7 banners, then 18 knights, then 45 raiders | 7 | 12 | 45 | Won. The raiders bypassed the strongest defence. |

### French Advance repeat checks

I repeated F1–F7 from scratch on seeds 1 to 10. Each cell is a complete run. Slashes advance the wave and commas mark retries. Reaching 10 on the third wave wins. Otherwise the third failed attack ends the run.

| Seed | F1 knights | F2 foot | F3 raiders | F4 crossbows | F5 men-at-arms | F6 banners | F7 mixed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 13 / 15 / 0,0,0 | 36 / 1,0,0 | 30 / 36 / 45 | 42 / 52 / 64 | 14 / 0,0,0 | 7 / 5,0,0 | 25 / 17 / 0,0,0 |
| 2 | 14 / 16 / 0,0,0 | 34 / 1,0,0 | 30 / 36 / 45 | 42 / 52 / 64 | 17 / 0,0,0 | 6 / 6,0,0 | 23 / 21 / 0,0,0 |
| 3 | 13 / 14 / 0,0,0 | 32 / 7,0,0 | 30 / 37 / 44 | 42 / 52 / 64 | 16 / 0,0,0 | 7 / 3,0,0 | 23 / 15 / 0,0,0 |
| 4 | 14 / 14 / 0,0,0 | 26 / 10 / 0,0,0 | 30 / 36 / 44 | 42 / 52 / 64 | 16 / 0,0,0 | 7 / 4,0,0 | 26 / 19 / 0,0,10 |
| 5 | 14 / 11 / 0,0,0 | 28 / 0,0,0 | 30 / 36 / 44 | 42 / 52 / 64 | 17 / 0,0,0 | 7 / 6,0,0 | 25 / 19 / 0,0,0 |
| 6 | 14 / 15 / 0,0,0 | 30 / 0,0,0 | 30 / 37 / 43 | 42 / 52 / 64 | 14 / 0,0,0 | 7 / 2,0,0 | 27 / 20 / 0,0,0 |
| 7 | 13 / 14 / 0,0,0 | 34 / 0,0,0 | 29 / 37 / 44 | 42 / 52 / 64 | 16 / 0,0,0 | 7 / 5,0,0 | 25 / 16 / 0,0,0 |
| 8 | 13 / 15 / 0,0,0 | 29 / 0,0,0 | 28 / 37 / 44 | 42 / 52 / 64 | 17 / 0,0,0 | 6 / 5,0,0 | 27 / 19 / 8,0,0 |
| 9 | 13 / 14 / 7,0,0 | 28 / 0,0,0 | 30 / 35 / 44 | 42 / 52 / 64 | 16 / 0,0,0 | 7 / 3,0,0 | 26 / 17 / 3,0,12 |
| 10 | 14 / 14 / 2,0,0 | 27 / 0,0,0 | 30 / 36 / 44 | 42 / 52 / 64 | 16 / 0,0,0 | 7 / 5,0,0 | 23 / 14 / 12 |

## Sandbox

One fresh test per field, seed 1415 at 60 Hz. For each custom group I reproduced the Spawn button’s five-at-a-time behaviour and map selection in memory as wired in `game/src/main.js`. I then played **Begin wave 1** with the surviving defence against ten men-at-arms and six knights. All six tests ended in **Victory** after that wave because lives stayed above zero. Coordinates count from (0,0) at the upper left. The two leak columns count people. A single armoured man can cost more than one life.

| Run | Field and weather | Setup and custom opponents | Custom leaks | W1 leaks | Lives left |
| --- | --- | --- | ---: | ---: | ---: |
| S1 | Agincourt, rain | Maxed all five upgrade paths and equipped bodkins at (4,18), plain bows at (7,18), hardened stakes, billmen and cart. Raiders and flanking horse all got through from the rear in 0.62 s. The main attack met a 48-arrow volley. | 10/10 | 0/16 | 989 |
| S2 | Crécy, mist | Three archers around the switchback, one on earthworks, one ditch, billmen below. Genoese and knights took out one company. Rolling barrage in W1, five captures. | 0/10 | 0/16 | 999 |
| S3 | Harfleur, overcast | Two crossbow units including one with both upgrades, drilled garrison and masons on row 17. Miners plus all three English troop types took a wall and crossbows. The next attack broke the gate. | 0/20 | 9/16 | 981 |
| S4 | Poitiers, clear | Fire archers on hedges (3,12) and (7,12), pitch ditches over all lanes in row 10. Banner lords and men-at-arms largely survived. | 7/10 | 10/16 | 961 |
| S5 | Somme, sudden shower | Four bows on row 13, stakes in the western ford. Stopped foot and crossbows, lost one bow company on W1. | 0/10 | 3/16 | 993 |
| S6 | Péronne, drizzle | Two bows and two bill companies either side of the road, two stakes across it. All 12 enemy types at once. A 42-arrow rolling command volley, two kills and one capture. Lost all six placements. | 57/60 | 16/16 | 886 |

## The Long Afternoon · four seeded engine attempts

These were separate Node runs of the unmodified game modules. Each used `createGame(DATA, "endless", {seed: 1415})`, 0.05-second steps at 1×, ten simulated seconds in build before each wave, and normal paid actions. Coordinates count from (0,0) at the top left. I kept prisoners whenever asked. Outside the timed ambushes the volley routine targeted the densest group of advancing troops, checking once a second in the first two trials, every quarter-second in the second pair. This timing is a simulation benchmark, especially the rear volley.

### E1 · Upgrade the original line

Four archer companies on row 19 at x = 2, 4, 7, 9. Six stakes across row 17 from x = 3 to 8. Billmen at (5,18). I upgraded the surviving archers from the centre out, starting with Faster draw, Heavier bows and Veteran company. I left Henry at home and bought no replacements. Every life lost came from raiders.

Defeat on wave 16 at 8 seconds. 526 kills, 8,130 arrows, 30 volleys, 20 enemies through. Peak of 78 enemies on the field. I still had 4,985 silver at defeat.

<details>
<summary>Wave log</summary>

| Wave | Weather | Spawned | Killed | Through | Lives left | Seconds |
|---:|---|---:|---:|---:|---:|---:|
| 1 | drizzle | 6 | 6 | 0 | 20 | 19.7 |
| 2 | rain | 14 | 14 | 0 | 20 | 47.2 |
| 3 | overcast | 19 | 19 | 0 | 20 | 53.9 |
| 4 | rain | 28 | 24 | 4 | 16 | 59.5 |
| 5 | fog | 24 | 24 | 0 | 16 | 52.2 |
| 6 | clear | 43 | 42 | 0 | 16 | 63.7 |
| 7 | drizzle | 33 | 33 | 0 | 16 | 44.5 |
| 8 | rain | 52 | 44 | 6 | 10 | 115.9 |
| 9 | overcast | 51 | 41 | 0 | 10 | 82.9 |
| 10 | rain | 57 | 48 | 0 | 10 | 102.8 |
| 11 | fog | 51 | 38 | 0 | 10 | 133.7 |
| 12 | clear | 84 | 41 | 7 | 3 | 112.2 |
| 13 | drizzle | 60 | 55 | 0 | 3 | 158 |
| 14 | rain | 78 | 32 | 0 | 3 | 126.3 |
| 15 | overcast | 80 | 65 | 0 | 3 | 124.7 |
| 16 | rain | 33 | 0 | 3 | 0 | 8 |

</details>

### E2 · Forward rush

I sent Henry to (6,2.5) and concentrated six bow companies across row 1 at x = 5, 6, 3, 8, 2, 9. Replaced losses, added billmen at both back corners and bought jacks where possible. Wave 1 lasted 3.9 s but wave 4 destroyed four companies. Four raiders, two knights, five foot soldiers and three men-at-arms got through that wave.

Defeat on wave 4 at 61.6 seconds. 48 kills, 865 arrows, 3 volleys, 15 enemies through. Peak of 18 enemies on the field. The last breach put the engine’s lives counter at −1.

<details>
<summary>Wave log</summary>

| Wave | Weather | Spawned | Killed | Through | Lives left | Seconds |
|---:|---|---:|---:|---:|---:|---:|
| 1 | drizzle | 6 | 6 | 0 | 20 | 3.9 |
| 2 | rain | 14 | 13 | 1 | 18 | 17.6 |
| 3 | overcast | 19 | 19 | 0 | 18 | 22.8 |
| 4 | rain | 28 | 10 | 14 | -1 | 61.6 |

</details>

### E3 · Rear guard with broadheads

Four archer companies on row 19 at x = 2, 4, 7, 9. Six stakes across row 17 from x = 3 to 8. Billmen at (5,18). From wave 4 Henry covered the left rear at (1.65,25.5). Two more bow companies guarded the right at (9,24) and (8,24). Every fourth wave I aimed Loose! at (10.35,25.5) near the 6-second mark, just as raiders began to enter. I replaced and upgraded the front four, buying draw, jacks, veteran ranks, heavier bows and earthworks. From wave 7 I also budgeted for Baggage train, Commander’s volley, bodkins for the central pair, carts, then extra upgraded archers packed behind the line. The rear companies stayed on broadheads.

Defeat on wave 64 at 18.3 seconds. 2,509 kills, 58,253 arrows, 69 volleys, 20 enemies through. Every leak was a raider on the right. Wave 60 was the largest I finished, with 393 entrants in 173.2 seconds and 221 enemies on the field at once. Of the 393, 332 fled, 56 died, four surrendered and one broke through. I survived waves 61–63 on my last life. Another right-side raider took it while I still had 78,805 silver and 126,959 arrows in reserve.

<details>
<summary>Wave log</summary>

| Wave | Weather | Spawned | Killed | Through | Lives left | Seconds |
|---:|---|---:|---:|---:|---:|---:|
| 1 | drizzle | 6 | 6 | 0 | 20 | 21.6 |
| 2 | rain | 14 | 14 | 0 | 20 | 45 |
| 3 | overcast | 19 | 19 | 0 | 20 | 56 |
| 4 | rain | 28 | 26 | 1 | 19 | 64.9 |
| 5 | fog | 24 | 22 | 0 | 19 | 141.7 |
| 6 | clear | 43 | 42 | 0 | 19 | 75 |
| 7 | drizzle | 33 | 31 | 0 | 19 | 46.8 |
| 8 | rain | 52 | 45 | 2 | 17 | 110.6 |
| 9 | overcast | 51 | 49 | 0 | 17 | 69.4 |
| 10 | rain | 57 | 47 | 0 | 17 | 138.1 |
| 11 | fog | 51 | 32 | 0 | 17 | 174.7 |
| 12 | clear | 88 | 60 | 2 | 15 | 92.2 |
| 13 | drizzle | 65 | 53 | 0 | 15 | 108.2 |
| 14 | rain | 83 | 24 | 0 | 15 | 125.1 |
| 15 | overcast | 86 | 24 | 0 | 15 | 105.4 |
| 16 | rain | 104 | 71 | 3 | 12 | 130.9 |
| 17 | fog | 86 | 11 | 0 | 12 | 127.7 |
| 18 | clear | 121 | 55 | 0 | 12 | 122.7 |
| 19 | drizzle | 96 | 37 | 0 | 12 | 136 |
| 20 | rain | 129 | 78 | 1 | 11 | 153.9 |
| 21 | overcast | 119 | 26 | 0 | 11 | 105.6 |
| 22 | rain | 129 | 54 | 0 | 11 | 133.8 |
| 23 | fog | 113 | 21 | 0 | 11 | 178 |
| 24 | clear | 167 | 36 | 1 | 10 | 102.1 |
| 25 | drizzle | 123 | 27 | 0 | 10 | 124.6 |
| 26 | rain | 151 | 33 | 0 | 10 | 108.8 |
| 27 | overcast | 149 | 81 | 0 | 10 | 172.9 |
| 28 | rain | 175 | 76 | 1 | 9 | 129.5 |
| 29 | fog | 142 | 13 | 0 | 9 | 121.5 |
| 30 | clear | 191 | 37 | 0 | 9 | 108.2 |
| 31 | drizzle | 150 | 22 | 0 | 9 | 142.7 |
| 32 | rain | 197 | 36 | 1 | 8 | 117.2 |
| 33 | overcast | 179 | 20 | 0 | 8 | 103.4 |
| 34 | rain | 193 | 50 | 0 | 8 | 128.8 |
| 35 | fog | 168 | 14 | 0 | 8 | 123.1 |
| 36 | clear | 243 | 46 | 0 | 8 | 96.8 |
| 37 | drizzle | 178 | 51 | 0 | 8 | 176.6 |
| 38 | rain | 215 | 42 | 0 | 8 | 167.1 |
| 39 | overcast | 210 | 43 | 0 | 8 | 157.1 |
| 40 | rain | 244 | 86 | 1 | 7 | 146.5 |
| 41 | fog | 196 | 17 | 0 | 7 | 133.5 |
| 42 | clear | 261 | 36 | 0 | 7 | 132.5 |
| 43 | drizzle | 204 | 33 | 0 | 7 | 146.6 |
| 44 | rain | 266 | 55 | 1 | 6 | 160 |
| 45 | overcast | 240 | 33 | 0 | 6 | 121.7 |
| 46 | rain | 258 | 45 | 0 | 6 | 120.4 |
| 47 | fog | 223 | 20 | 0 | 6 | 151.5 |
| 48 | clear | 318 | 94 | 1 | 5 | 177.4 |
| 49 | drizzle | 233 | 31 | 0 | 5 | 137.3 |
| 50 | rain | 279 | 47 | 0 | 5 | 160.8 |
| 51 | overcast | 270 | 22 | 0 | 5 | 143.7 |
| 52 | rain | 312 | 77 | 2 | 3 | 145.5 |
| 53 | fog | 250 | 12 | 0 | 3 | 165.7 |
| 54 | clear | 331 | 38 | 0 | 3 | 137.4 |
| 55 | drizzle | 259 | 23 | 0 | 3 | 132.8 |
| 56 | rain | 336 | 54 | 1 | 2 | 158 |
| 57 | overcast | 301 | 20 | 0 | 2 | 142.6 |
| 58 | rain | 322 | 65 | 0 | 2 | 180.8 |
| 59 | fog | 278 | 18 | 0 | 2 | 153.4 |
| 60 | clear | 393 | 56 | 1 | 1 | 173.2 |
| 61 | drizzle | 287 | 42 | 0 | 1 | 155 |
| 62 | rain | 343 | 50 | 0 | 1 | 158.4 |
| 63 | overcast | 330 | 41 | 0 | 1 | 146.1 |
| 64 | rain | 98 | 20 | 1 | 0 | 18.3 |

</details>

### E4 · Rear guard with fire arrows

Four archer companies on row 19 at x = 2, 4, 7, 9. Six stakes across row 17 from x = 3 to 8. Billmen at (5,18). From wave 4 Henry covered the left rear at (1.65,25.5). Two more bow companies guarded the right at (9,24) and (8,24). Every fourth wave I aimed Loose! at (10.35,25.5) near the 6-second mark, just as raiders began to enter. I replaced and upgraded the front four, buying draw, jacks, veteran ranks, heavier bows and earthworks. From wave 7 I also budgeted for Baggage train, Commander’s volley, bodkins for the central pair, carts, then extra upgraded archers packed behind the line. The rear companies used fire arrows as soon as I could unlock them.

Defeat on wave 48 at 12.8 seconds. 1,820 kills, 39,414 arrows, 68 volleys, 18 enemies through. Peak of 212 enemies on the field. A banner lord cost three lives on wave 6. The other 17 losses came from right-side raiders, including the last one.

<details>
<summary>Wave log</summary>

| Wave | Weather | Spawned | Killed | Through | Lives left | Seconds |
|---:|---|---:|---:|---:|---:|---:|
| 1 | drizzle | 6 | 6 | 0 | 20 | 21.6 |
| 2 | rain | 14 | 14 | 0 | 20 | 45 |
| 3 | overcast | 19 | 19 | 0 | 20 | 56 |
| 4 | rain | 28 | 27 | 1 | 19 | 62.7 |
| 5 | fog | 24 | 20 | 0 | 19 | 135.3 |
| 6 | clear | 43 | 41 | 1 | 16 | 72.9 |
| 7 | drizzle | 33 | 30 | 0 | 16 | 107.1 |
| 8 | rain | 52 | 43 | 4 | 12 | 114.7 |
| 9 | overcast | 51 | 44 | 0 | 12 | 86 |
| 10 | rain | 57 | 35 | 0 | 12 | 90.3 |
| 11 | fog | 51 | 38 | 0 | 12 | 103.3 |
| 12 | clear | 84 | 62 | 1 | 11 | 103.7 |
| 13 | drizzle | 64 | 47 | 0 | 11 | 165 |
| 14 | rain | 83 | 41 | 0 | 11 | 144.1 |
| 15 | overcast | 86 | 44 | 0 | 11 | 108.8 |
| 16 | rain | 104 | 80 | 2 | 9 | 180.5 |
| 17 | fog | 86 | 34 | 0 | 9 | 117.1 |
| 18 | clear | 121 | 74 | 0 | 9 | 144.3 |
| 19 | drizzle | 96 | 56 | 0 | 9 | 133 |
| 20 | rain | 129 | 44 | 1 | 8 | 119.5 |
| 21 | overcast | 119 | 21 | 0 | 8 | 102.5 |
| 22 | rain | 129 | 40 | 0 | 8 | 129.2 |
| 23 | fog | 113 | 11 | 0 | 8 | 119.1 |
| 24 | clear | 167 | 75 | 1 | 7 | 166.2 |
| 25 | drizzle | 123 | 31 | 0 | 7 | 145.8 |
| 26 | rain | 151 | 38 | 0 | 7 | 115.5 |
| 27 | overcast | 149 | 28 | 0 | 7 | 116.7 |
| 28 | rain | 175 | 73 | 1 | 6 | 127.5 |
| 29 | fog | 142 | 12 | 0 | 6 | 117.6 |
| 30 | clear | 191 | 51 | 0 | 6 | 108.7 |
| 31 | drizzle | 150 | 29 | 0 | 6 | 131.1 |
| 32 | rain | 197 | 49 | 1 | 5 | 124.4 |
| 33 | overcast | 179 | 23 | 0 | 5 | 103.1 |
| 34 | rain | 193 | 45 | 0 | 5 | 124.7 |
| 35 | fog | 168 | 18 | 0 | 5 | 136.3 |
| 36 | clear | 243 | 66 | 1 | 4 | 127.9 |
| 37 | drizzle | 178 | 67 | 0 | 4 | 177.7 |
| 38 | rain | 215 | 34 | 0 | 4 | 115.4 |
| 39 | overcast | 210 | 21 | 0 | 4 | 108.7 |
| 40 | rain | 244 | 63 | 1 | 3 | 126.1 |
| 41 | fog | 196 | 12 | 0 | 3 | 137.8 |
| 42 | clear | 261 | 31 | 0 | 3 | 135.4 |
| 43 | drizzle | 204 | 37 | 0 | 3 | 153.6 |
| 44 | rain | 266 | 52 | 2 | 1 | 139.4 |
| 45 | overcast | 240 | 19 | 0 | 1 | 123.1 |
| 46 | rain | 258 | 52 | 0 | 1 | 147.4 |
| 47 | fog | 223 | 15 | 0 | 1 | 145.9 |
| 48 | clear | 75 | 8 | 1 | 0 | 12.8 |

</details>

Spawned counts actual entrants, including reinforcements. Captives and enemies that fled do not count as kills. A wave that ended in defeat may still have had troops waiting to enter.
