// The tutor: a second-in-command at your shoulder who says what to decide right now.
//
// Every tutor is a made-up person with a real job of the period. The game never puts invented
// words in the mouths of real people, so Henry and Edward never "say" anything here.
//
// ADVISORS: who stands beside you in each mode.
// ADVICE: rules the tutor checks twice a second. Each rule:
//   id        unique name
//   when(g,h) returns null when it has nothing to say, or { text, focus? } where focus is {x, y}
//             (the camera and a marker point there). h is a bag of helpers, see src/engine/advisor.js.
//   priority  higher wins when several rules fire at once
//   cooldown  seconds before the same rule may speak again (default 25)
//   once      true to say it only once per battle
//   side      'english' | 'french' | 'french-attack' to limit a rule to one side (default: any)
// Add, remove or reword freely. Turn the tutor off in the menu, or per mode with `tutor: false`.

export const ADVISORS = {
  centenar: {
    name: 'Wat Hayward', role: 'Centenar', portrait: null,
    about: 'A centenar led a hundred archers, under the captain of a retinue. Wat is made up; the job is real.',
  },
  masterBowman: {
    name: 'Robert Ashdown', role: 'Master bowman', portrait: null,
    about: 'A veteran archer who drilled the company and chose where it stood. Robert is made up; the job is real.',
  },
  sergeant: {
    name: 'Guillaume Roussel', role: 'Sergeant of the garrison', portrait: null,
    about: 'A paid soldier of the town garrison who kept the watch on the walls. Guillaume is made up; the job is real.',
  },
  squire: {
    name: 'Jean Vasseur', role: 'Squire', portrait: null,
    about: 'A young man of good family serving a French knight, learning war. Jean is made up; the job is real.',
  },
};

// which tutor in which mode (modes not listed get the centenar)
export const MODE_ADVISOR = {
  agincourt: 'centenar', march: 'centenar', endless: 'centenar', sandbox: 'centenar',
  crecy: 'masterBowman', poitiers: 'masterBowman',
  homildon: 'masterBowman', shrewsbury: 'masterBowman',
  verneuil: 'centenar', patay: 'centenar',
  harfleur: 'sergeant', french: 'squire',
};

const pct = (n) => Math.round(n * 100);
// "the Kent Archers" / "That company", for the start of a sentence
const Co = (s) => (s?.name ? `The ${s.name}` : 'That company');
const co = (s) => (s?.name ? `the ${s.name}` : 'that company');

export const ADVICE = [
  // ---------------------------------------------------------------- build phase
  { id: 'first-archers', priority: 90, once: true, phase: 'build', side: 'english',
    when: (g, h) => (h.count('archers') === 0 ? { text: 'Put the archers in first, sir. Pick ground where the French must walk past them; high ground shoots further.', focus: h.goalPoint() } : null) },
  { id: 'horse-coming', priority: 80, phase: 'build', side: 'english', cooldown: 60,
    when: (g, h) => (h.nextHas('knight') && h.count('stakes') < 2 ? { text: 'Horse in the next attack. Stakes in front of the archers, points toward them. A horse will not run onto a sharpened stake.', focus: h.frontOf('archers') } : null) },
  { id: 'flank-coming', priority: 70, phase: 'build', cooldown: 60, side: 'english',
    when: (g, h) => (h.nextHas('flankRider') || h.nextHas('raider') ? { text: 'Riders will come round the side. Keep billmen near the archers on the open wing, or they will be cut down.', focus: h.weakWing() } : null) },
  { id: 'silver-idle', priority: 30, phase: 'build', cooldown: 45,
    when: (g, h) => (g.silver >= 150 && h.waveNumber() > 0 ? { text: `We have ${g.silver} silver unspent. Hire more men, or train the ones we have. Tap a company to see its drills.` } : null) },
  { id: 'ransom-held', priority: 40, phase: 'build', cooldown: 90,
    when: (g, h) => (g.prisoners?.length ? { text: `We hold ${g.prisoners.length} prisoners. Their families pay a share of the ransom after each attack. More silver for the next.` } : null) },
  { id: 'dusk-coming', priority: 60, phase: 'build', cooldown: 90,
    when: (g, h) => (h.nextLight() < 0.7 && h.nextLight() < g.light - 0.05 ? { text: 'The light is going. In the dusk our arrows fall short, and theirs too. Bring the archers closer to the path.' } : null) },
  { id: 'french-adapt', priority: 75, phase: 'wave', cooldown: 999,
    when: (g, h) => {
      const n = g.frenchPlan?.notes || [];
      if (n.includes('dismount')) return { text: 'They saw our stakes. Their knights are getting down to fight on foot. Bodkins now, they pierce plate.' };
      if (n.includes('crossbows')) return { text: 'They have brought crossbowmen against our archers. Shoot them first, they cannot reload fast.' };
      const f = n.find((x) => x.startsWith('flank-'));
      if (f) return { text: `Their horse go for our ${f.slice(6)} wing. It is the weaker side.`, focus: h.weakWing() };
      return null;
    } },

  // ---------------------------------------------------------------- the fight
  { id: 'volley-now', priority: 65, phase: 'wave', cooldown: 20,
    when: (g, h) => { const c = h.bunch(6); return c && h.volleyReady() ? { text: 'They are bunched together there. Loose a volley now!', focus: c } : null; } },
  { id: 'crossbows', priority: 60, phase: 'wave', cooldown: 30, side: 'english',
    when: (g, h) => { const e = h.nearestEnemy((e) => e.def.ranged?.arrow === 'bolt'); return e && h.bowsInRange(e) ? { text: 'Crossbowmen are shooting at us. Kill them before they close in.', focus: e } : null; } },
  { id: 'bogged', priority: 55, phase: 'wave', cooldown: 40, side: 'english',
    when: (g, h) => { const n = g.enemies.filter((e) => e.bogged && !e.dead).length; return n >= 4 && h.anyArrow('broadhead') ? { text: 'Men in plate are stuck in the mud. Switch to bodkins, they punch through armour.' } : null; } },
  { id: 'fire-in-rain', priority: 45, phase: 'wave', cooldown: 60,
    when: (g, h) => (h.weather().rain && h.anyArrow('fire') ? { text: 'Fire arrows will not burn in this rain. Change them.' } : null) },
  { id: 'quiver-low', priority: 70, phase: 'wave', cooldown: 25,
    when: (g, h) => { const s = h.lowQuiver(); return s ? { text: `${Co(s)} are nearly out of arrows. Our pages are running sheaves to them. Keep the path from the carts clear.`, focus: s } : null; } },
  { id: 'reserve-low', priority: 75, phase: 'wave', cooldown: 40,
    when: (g, h) => (!g.infiniteArrows && g.arrows < 150 ? { text: `Only ${g.arrows} arrows left in the carts. Hold fire on stragglers; save them for the big rush.` } : null) },
  { id: 'tired', priority: 50, phase: 'wave', cooldown: 30,
    when: (g, h) => { const s = h.tired(); return s ? { text: `${Co(s)} are tiring, arms shaking. Hold fire for a moment and they will get their strength back.`, focus: s } : null; } },
  { id: 'wavering', priority: 85, phase: 'wave', cooldown: 15,
    when: (g, h) => { const s = h.shaken(); return s ? { text: `${Co(s)} are ${s.state === 'broken' ? 'breaking' : 'wavering'}! Bring our lord close to steady them, or pull them back.`, focus: s } : null; } },
  { id: 'flanked', priority: 88, phase: 'wave', cooldown: 15,
    when: (g, h) => { const s = g.structs.find((s) => s.flanked && !s.dead); return s ? { text: `They are round the side of ${co(s)}! Send billmen to cover them.`, focus: s } : null; } },
  { id: 'runner-lost', priority: 58, phase: 'wave', cooldown: 30,
    when: (g, h) => (h.recent('runner-lost', 4) ? { text: 'They cut down a page carrying arrows. Guard the ground behind the line.' } : null) },
  { id: 'hero-far', priority: 40, phase: 'wave', cooldown: 50,
    when: (g, h) => { const s = h.shaken(0.6); return s && g.hero && g.hero.down <= 0 && !h.inCommand(s) ? { text: 'The men fight harder with our lord close by. Tap him, then tap the ground near the weakest company.', focus: s } : null; } },
  { id: 'hero-down', priority: 80, phase: 'wave', cooldown: 30,
    when: (g, h) => (g.hero && g.hero.down > 0 ? { text: 'Our lord is down! Hold steady until he is on his feet again.' } : null) },
  { id: 'fallen', priority: 35, phase: 'wave', cooldown: 90, once: true,
    when: (g, h) => (h.maxFallen() >= 3 ? { text: 'The dead lie in heaps there. Those behind have to climb over them, and they are slower. Keep shooting that spot.', focus: h.fallenPeak() } : null) },
  { id: 'routing', priority: 30, phase: 'wave', cooldown: 60,
    when: (g, h) => (h.recent('rout', 3) ? { text: 'Some of them are running! Panic spreads. Keep shooting into the crowd and more will break.' } : null) },
  { id: 'captured', priority: 30, phase: 'wave', cooldown: 60, once: true,
    when: (g, h) => (h.recent('captured', 4) ? { text: 'A noble has surrendered to us. He is worth a ransom, and his family will pay us silver for him.' } : null) },
  { id: 'dark', priority: 45, phase: 'wave', cooldown: 90, once: true,
    when: (g, h) => (g.light < 0.55 ? { text: `It is getting dark. We can see only ${pct(h.lightRange())}% as far. Their crossbows are blind too.` } : null) },
  { id: 'promoted', priority: 25, phase: 'wave', cooldown: 20,
    when: (g, h) => { const s = h.recentData('promoted', 4); return s ? { text: `${Co(s)} are proving themselves. Veterans shoot faster and hold their nerve.`, focus: s } : null; } },

  // ---------------------------------------------------------------- the garrison at Harfleur
  { id: 'breach', priority: 85, phase: 'wave', cooldown: 20, side: 'french',
    when: (g, h) => { const w = g.structs.find((s) => s.def.tags?.includes('wall') && s.hp < s.s.hp * 0.35); return w ? { text: 'That wall is about to give way! Put masons beside it to patch it.', focus: w } : null; } },
  { id: 'miners', priority: 70, phase: 'wave', cooldown: 30, side: 'french',
    when: (g, h) => { const e = h.nearestEnemy((e) => e.behaviour === 'sap'); return e ? { text: 'Miners are digging under the wall. Shoot them first.', focus: e } : null; } },

  // ---------------------------------------------------------------- the march
  { id: 'pack', priority: 90, phase: 'pack', once: true,
    when: (g, h) => ({ text: 'Time to march. Each archer carries his own stake. Wagons carry the carts. Food is short, so do not linger.' }) },

  // ---------------------------------------------------------------- Homildon Hill
  { id: 'homildon-height', priority: 92, once: true, phase: 'build',
    when: (g, h) => (g.modeId === 'homildon' && h.count('archers') === 0 ? { text: 'Put the bows on the slope, sir. Height shoots further down this dale. The Scots will come down the winding floor, not the ridges.', focus: h.goalPoint() } : null) },
  { id: 'homildon-no-stakes', priority: 78, once: true, phase: 'build',
    when: (g, h) => (g.modeId === 'homildon' ? { text: 'No stakes on this field. When their horse come down the hill, the bows must break them on the slope. Keep billmen beside the companies.' } : null) },
  { id: 'homildon-scot-bows', priority: 72, phase: 'wave', cooldown: 35,
    when: (g, h) => { if (g.modeId !== 'homildon') return null; const e = h.nearestEnemy((e) => e.def.ranged); return e ? { text: 'Scottish archers are shooting back. Their bows are shorter work than ours. Kill them before the spearmen close.', focus: e } : null; } },

  // ---------------------------------------------------------------- Shrewsbury
  { id: 'shrewsbury-both-bows', priority: 92, once: true, phase: 'build',
    when: (g, h) => (g.modeId === 'shrewsbury' && h.count('archers') === 0 ? { text: 'They have Cheshire bows, and so do we. Place our companies where they can answer shot for shot, not in a heap on the open peas.', focus: h.goalPoint() } : null) },
  { id: 'shrewsbury-answer', priority: 76, phase: 'wave', cooldown: 28,
    when: (g, h) => { if (g.modeId !== 'shrewsbury') return null; const e = h.nearestEnemy((e) => e.type === 'cheshireArcher' || e.def.ranged); return e && h.bowsInRange(e) ? { text: 'Their archers are loosing at our companies. Shoot them first. An arrow storm from both sides is how this field was lost and won.', focus: e } : null; } },
  { id: 'shrewsbury-dusk', priority: 64, phase: 'build', cooldown: 80,
    when: (g, h) => (g.modeId === 'shrewsbury' && h.nextLight() < 0.7 ? { text: 'The light is going. Bring the bows closer to the path. We will not see as far across the peas.' } : null) },

  // ---------------------------------------------------------------- Verneuil
  { id: 'verneuil-stakes', priority: 90, once: true, phase: 'build',
    when: (g, h) => (g.modeId === 'verneuil' && h.count('stakes') < 3 ? { text: 'Plant stakes on the winding road, not out in the marsh. Heavy horse will keep to the firmer ground, and some of them will ride for the baggage.', focus: h.frontOf('archers') } : null) },
  { id: 'verneuil-baggage', priority: 74, phase: 'build', cooldown: 55,
    when: (g, h) => (g.modeId === 'verneuil' && (h.nextHas('lombardHorse') || h.nextHas('raider')) ? { text: 'Riders may go round for the carts. Leave billmen near the rear, or the pages will be cut down.', focus: h.weakWing() } : null) },
  { id: 'verneuil-scot-bows', priority: 70, phase: 'wave', cooldown: 32,
    when: (g, h) => { if (g.modeId !== 'verneuil') return null; const e = h.nearestEnemy((e) => e.type === 'scotArcher'); return e ? { text: 'Scottish archers are in range. Answer them before the foot come on.', focus: e } : null; } },

  // ---------------------------------------------------------------- Patay
  { id: 'patay-no-stakes', priority: 95, once: true, phase: 'build',
    when: (g, h) => (g.modeId === 'patay' ? { text: 'No time for stakes. The horse are already close. Put billmen on the bends of the hedge, and bows where they can shoot the lane.', focus: h.goalPoint() } : null) },
  { id: 'patay-horse', priority: 80, phase: 'wave', cooldown: 25,
    when: (g, h) => { if (g.modeId !== 'patay') return null; const e = h.nearestEnemy((e) => e.def.move === 'horse'); return e ? { text: 'Horse on the road! Loose now. If they reach the companies before the bills, this line will not hold.', focus: e } : null; } },
  { id: 'patay-rear', priority: 77, phase: 'wave', cooldown: 30,
    when: (g, h) => (g.modeId === 'patay' && h.live.some((e) => e.behaviour === 'hunt') ? { text: 'Riders behind us. The hedges do not cover the rear. Turn a company or send billmen back.' } : null) },
];
