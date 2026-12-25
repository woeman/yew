// Yew • what the company captains call out. The captains are invented (docs/campaign-history.md);
// no real person is ever given words here. Lines must hold in all four battles, so none speaks of
// stakes, mud or the weather, and none names a day or a place.
//   come: a wave opens · horse: a wave with horsemen · plate: a wave led by men in full armour
//   close: the enemy reaches the company · short: arrows running out · charge: archers go in by hand
//   broken: the company gives way · won: the wave is beaten
export const LINES = {
  ashton: {
    come: 'Here they come. Pick your man, and wait.', horse: 'Aim for the horse. The rider comes down with him.', plate: 'Full harness. Let them come close.',
    close: 'Stand! Stand, Cheshire!', short: 'Count your shafts, lads. Make them tell.', charge: 'Bows down! Into them!', broken: 'Back! Back to the banner!', won: 'They have had enough. Draw breath.',
  },
  fenner: {
    come: 'Good day, my lords! We have been waiting.', horse: 'Fine horses. A pity, that.', plate: 'All that steel, and they still have to walk.',
    close: 'Here they are! Stick together, Kent!', short: 'I am down to my last few. Who has a sheaf?', charge: 'Mallets out! Mind your fingers!', broken: 'Too many! Run, Kent, and live!', won: 'Is that all? I was just getting warm.',
  },
  rhys: {
    come: 'Quiet now. Hear them? Draw when I draw.', horse: 'Low, boys, low. Shoot at the horses.', plate: 'Wait for the joints. Every coat has a gap.',
    close: 'Shoulder to shoulder, Brecon!', short: 'The bags are near empty. Make each one count.', charge: 'Knives, boys! Go in with me!', broken: 'We are broken! Get clear!', won: 'There. My father will never believe it.',
  },
  sadler: {
    come: 'Eyes up. They are moving.', horse: 'Horsemen! Nobody runs. You will not outrun a horse.', plate: 'Knights. Near is good. Nearer is better.',
    close: 'Hold them! Lean in and hold them!', short: 'Arrows! Who is bringing the arrows?', charge: 'Right. Drop the bows. Come on!', broken: 'We cannot hold it! Fall back!', won: 'That is that. See to the hurt.',
  },
  holt: {
    come: 'Nock. Breathe. No man looses before me.', horse: 'Let the horses come on. Now, steady.', plate: 'Good armour. Find the visor.',
    close: 'Hold your ground. Look at me. Hold.', short: 'Few arrows left. Choose well.', charge: 'Leave the bows. Follow me.', broken: 'It is lost here. Go. Go!', won: 'Well shot. All of you, well shot.',
  },
  thorne: {
    come: 'Up, Yorkshire. There is work coming.', horse: 'Stand still. A horse shies from a man who stands.', plate: 'Lords and knights. They bleed the same.',
    close: 'Get in close! Give them nothing!', short: 'Nearly dry. Shoot slow, shoot sure.', charge: 'Hammers! Knock them flat!', broken: 'The line is gone! Get out!', won: 'Still here. That will do.',
  },
  peck: {
    come: 'There are a lot of them. That is all right. That is all right.', horse: 'Horses! Oh, they are big. Draw! Draw!', plate: 'Do arrows go through that? We shall find out.',
    close: 'They are on us! Stay with me, Norfolk!', short: 'I have six left. Has anyone more?', charge: 'Are we truly going in? We are going in!', broken: 'I am sorry! Run! Run!', won: 'We did it. Did you see? We did it.',
  },
  merrow: {
    come: 'Visors down. Close up on me.', horse: 'Lances low. Let the horses come to us.', plate: 'Men of name, coming on foot. Give them room to fall.',
    close: 'Essex, stand! Not one step back!', broken: 'We are overborne! Save yourselves!', won: 'Take the ones who yield. They are worth more living.',
  },
  tarrant: {
    come: 'On your feet, Dorset. Company is coming.', horse: 'Brace, now. Brace, and do not blink.', plate: 'Proper harness, that. Mind the axes.',
    close: 'Push! Push them back! Push!', broken: 'They are through us! Back!', won: 'Water. Somebody find me some water.',
  },
};
// How each man sounds, for whoever records him.
export const MANNER = {
  ashton: 'old soldier from Cheshire, steady and dry', fenner: 'cheerful Kentish man who jokes when he is afraid', rhys: 'Welshman from Brecon, soft and quick',
  sadler: 'blunt Lancashire man, loud', holt: 'quiet Derbyshire man, slow and sure', thorne: 'grim Yorkshireman, gravel in his voice',
  peck: 'young Norfolk man, breathless and nervous', merrow: 'Essex man-at-arms, clipped and formal', tarrant: 'gruff Dorset man-at-arms, tired, warm underneath',
};
// Recordings. Each file holds one captain's lines; `cuts` gives the start and end of each in seconds.
// { ashton: { file: 'ashton.mp3', cuts: { come: [0, 2.4], ... } } }. Until a man is recorded his words are only shown.
export const RECORDED = {};
// Music for the title, the road and each battle: a file in assets/music, or nothing yet.
export const MUSIC = {};
