// Yew • the tutors and what they teach. Every tutor is a made-up person with a real job of the time,
// and no invented words are given to anyone who lived. The engine is tutor.js; `g` is what play.js lets it see.
//
//   id      kept once learnt, so nothing is taught twice
//   on      where it can be said: deploy, council, battle or bow (your own bow)
//   when    (g) => true when the moment for it has come
//   say     the words, or (g) => words
//   at      the button to light up, or (g) => a spot on the field {x, z}
//   done    (g, from) => true when the player has done it. `from` is what the count was when it was first said.
//   count   (g) => a number that `done` compares with `from`
//   Without `done` a lesson is only something to know: a tap or a few seconds sends it away.
export const TUTORS = {
  hayward: { name: 'Adam Hayward', job: 'Centenar', face: './assets/title/hayward.webp', about: 'A centenar led a hundred archers. Adam is made up; the job is real.' },
  ashdown: { name: 'Robert Ashdown', job: 'Master bowman', face: './assets/title/ashdown.webp', about: 'An old archer who drills the younger ones. Robert is made up.' },
  vasseur: { name: 'Jean Vasseur', job: 'Squire', face: './assets/heraldry/france-shield.jpg', about: 'A squire served a knight while he learned war. Jean is made up; the job is real.' },
};
const act = (...keys) => g => keys.some(k => g.acts().includes(k));
const did = (...keys) => (g, from) => keys.reduce((n, k) => n + (g.did[k] || 0), 0) > from;
const times = (...keys) => g => keys.reduce((n, k) => n + (g.did[k] || 0), 0);
const order = (id, keys, say, more = {}) => ({ id, on: 'battle', when: act(...keys), say, at: keys.map(k => `[data-act=${k}]`).join(), count: times(...keys), done: did(...keys), ...more });

const CHARGE = order('charge', ['charge'], 'They are worn out. Tap Charge, and the archers will go in with mallets and swords.');
const BODKIN = order('bodkin', ['bodkin'], 'Men in plate. Broadheads slide off them. Tap Bodkins: narrow points, made for armour.');
const PLACE = { id: 'place', on: 'deploy', when: g => !g.placed(), say: 'This time you set out the line. Historical layout does it for you, or tap Archers and then the ground.', at: '#historical', done: g => g.placed() || g.tool() };
const STAKES = { id: 'stakes', on: 'deploy', when: g => g.placed() && g.stakes() > 0, say: g => `Now you have ${g.pits ? 'pits to dig. Tap Pits' : 'stakes. Tap Stakes'}, then drag a line in front of the archers. Horses that gallop into it go down.`, at: '[data-tool=stakes]', done: g => g.tool() === 'stakes' || !g.stakes() };

export const LESSONS = {
  // The first battle. Nothing is asked twice, and each order is taught when the field calls for it.
  harfleur: { who: 'hayward', first: true, lessons: [
    { id: 'ready', on: 'deploy', say: 'I’m Adam Hayward. I lead your archers. The guns behind us must not burn. I have set out the line, so tap Ready.', at: '#ready', done: () => false },
    { id: 'watch', on: 'battle', when: g => g.loosed(), say: 'The archers shoot by themselves. Up here are your crowns, your arrows and your men.', at: '#stats' },
    order('volley', ['volley', 'volleyFoot'], 'Now give an order. Tap Volley, and every company shoots at one spot together.', { when: g => g.near() < 125 && act('volley', 'volleyFoot')(g) }),
    { id: 'bow', on: 'battle', when: g => g.enemies() >= 5 && g.near() > 30 && g.near() < 125, say: 'You can shoot too. Tap the bow and step into the line.', at: '#bow-btn', done: g => g.place() === 'bow' },
    { id: 'draw', on: 'bow', say: 'Hold a finger down to draw, and slide it to aim. Let go when the ring turns gold. Try three arrows.', count: g => g.shots(), done: (g, from) => g.shots() >= from + 3 },
    { id: 'back', on: 'bow', say: 'Good. Stay as long as you like. Command takes you back to the whole field.', at: '#fp-out', done: () => false, for: 7 },
    { id: 'train', on: 'council', when: g => g.enabled('#upgrades button'), say: 'Ransom and plunder pay in crowns. Spend them on training: yeomen shoot faster, hit harder and carry more arrows, for the whole march.', at: '#upgrades button', count: g => g.did.trained || 0, done: (g, from) => (g.did.trained || 0) > from },
    { id: 'refill', on: 'council', when: g => g.enabled('[data-buy=refill]'), say: 'Fill every rank puts fresh men where others fell. Fewer men means fewer arrows, so do it whenever you can.', at: '[data-buy=refill]', count: g => g.did.refill || 0, done: (g, from) => (g.did.refill || 0) > from },
    { id: 'horn', on: 'council', say: 'When you are ready, sound the horn and they will come.', at: '#ready', done: () => false },
    { id: 'pick', on: 'battle', when: g => g.wave() >= 1 && g.near() < 130, say: 'Tap this company. Your next orders go to those men alone. Tap open ground to speak to everyone again.', at: g => g.company(), done: g => !!g.selected() },
    order('rapid', ['rapid'], 'They are close. Rapid shoots faster, but it tires the men and empties their quivers.'),
    BODKIN, CHARGE,
    { id: 'alone', on: 'council', when: g => g.wave() >= 2, say: 'You have the way of it now. The last sally is yours to command.' },
  ] },
  corbie: { who: 'hayward', lessons: [PLACE,
    { id: 'horses', on: 'battle', when: act('volley'), say: 'Horsemen, and nothing to stop them but arrows. Tap Volley as often as it is offered.', at: '[data-act=volley]', count: times('volley'), done: did('volley') }, BODKIN, CHARGE] },
  bethencourt: { who: 'hayward', lessons: [PLACE, STAKES, BODKIN, CHARGE] },
  agincourt: { who: 'hayward', lessons: [PLACE, STAKES,
    { id: 'breath', on: 'battle', when: g => g.shown('#breath'), say: 'That bar is their breath. The mud drains it. Charge when it is nearly gone: men that tired can hardly lift a sword.', at: '#breath' }, BODKIN, CHARGE] },
  crecy: { who: 'ashdown', lessons: [
    { ...PLACE, id: 'ridge', say: 'I’m Robert Ashdown, master bowman. Historical layout sets the line as the Prince had it. Or tap Archers, then the ground.' },
    { id: 'pits', on: 'deploy', when: g => g.placed() && g.stakes() > 0, say: 'No stakes today: we dig pits. Tap Pits and drag a line across the slope.', at: '[data-tool=stakes]', done: g => g.tool() === 'stakes' || !g.stakes() },
    order('guns', ['guns'], 'We have a few small guns. One firing in each wave, so wait until they are thick in front, then tap.'), BODKIN, CHARGE] },
  endless: { who: 'hayward', lessons: [PLACE, STAKES,
    { id: 'last', on: 'council', when: g => g.wave() >= 0, say: 'No help is coming, and each wave is stronger. Fill the ranks first, then train. Training pays back the longer you stand.', at: '[data-buy=refill]' }, BODKIN, CHARGE] },
  french: { who: 'vasseur', lessons: [
    { id: 'troop', on: 'battle', when: g => g.hand() > 0, say: 'I’m Jean Vasseur, a squire of your household. Choose who goes first. Riders fall on the stakes; men-at-arms on foot walk past them.', at: '#hand [data-troop=nobles]', done: g => g.shown('#hand button.on') },
    { id: 'track', on: 'battle', when: g => g.shown('#hand button.on'), say: 'Now choose their track. Firm ground brings them in with breath left to fight.', at: '#lanes button:not(:disabled)', count: g => g.hand(), done: (g, from) => g.hand() < from },
    { id: 'press', on: 'battle', when: g => g.hand() > 0 && g.enemies() > 5, say: 'Send more down the same track. Leave it in peace and Henry moves men there. Break two parts and the day is ours.' },
    { id: 'trumpets', on: 'battle', when: g => g.enabled('#rally') && g.breath() < 45, say: 'They are tired. The trumpets give heart to the men on the busiest track, but only once in each attack.', at: '#rally', done: g => !g.enabled('#rally') },
  ] },
};
