// Yew • the title screen: the painting, what its main button says, and the quiet fetching of the first
// battlefield while the player looks at it. The buttons themselves are bound in play.js.
const $ = id => document.getElementById(id);

// Everything the first battle draws. Fetched behind the title so that Play is quick, and so that the
// offline worker has a whole game to keep. tests/title.test.mjs checks that each file is there.
export const FIRST_FIELD = `road/map.webp GroundGrain.webp Bill.bytes BillFar.bytes BillPaint.webp Billman.bytes BillmanFar.bytes BillmanFarPaint.png
BillmanMini.bytes BillmanNormal.jpg BillmanPaint.webp Longbow.bytes LongbowFar.bytes
LongbowPaint.webp ManAtArms.bytes ManAtArmsFar.bytes ManAtArmsFarPaint.png ManAtArmsMini.bytes ManAtArmsNormal.jpg
ManAtArmsPaint.webp MountFar.bytes MountGear.webp MountRig.bytes Stake.bytes
StakeFar.bytes StakeNormal.jpg StakePaint.webp StormBay.webp StormBayFace.webp StormBayN.webp
StormBlaze.webp StormBlazeN.webp StormGrey.webp StormGreyFace.webp TownWall.jpg heraldry/albret-surcoat.jpg
heraldry/france-shield.jpg heraldry/royal-shield.jpg sound/line.bin road/english.webp road/french.webp
road/cog.webp road/seal-red.webp road/seal-blue.webp road/rose.webp road/living.webp
road/scenes/landing.webp road/scenes/guns.webp`.split(/\s+/);

export function showTitle({ fresh, label, note }) {
  $('menu').hidden = false; $('menu').classList.toggle('fresh', fresh);
  $('play-label').textContent = label; $('menu-note').textContent = note;
  $('play').disabled = false;
  if (!navigator.connection?.saveData) setTimeout(fetchAhead, 600);
}
let begun = false;
async function fetchAhead() {
  if (begun) return;
  begun = true;
  const left = [...FIRST_FIELD], next = async () => {
    for (let url; (url = left.shift());) await fetch('./assets/' + url, { priority: 'low' }).then(r => r.arrayBuffer()).catch(() => { /* asked for again by the battle */ });
  };
  await Promise.all([next(), next(), next()]);
}
