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
    come: 'Nock. No man looses before me.', horse: 'Let the horses come on. Now, steady.', plate: 'Good armour. Find the visor.',
    close: 'Hold your ground. Look at me. Hold.', short: 'Few arrows left. Choose well.', charge: 'Leave the bows. Follow me.', broken: 'It is lost here. Go!', won: 'Well shot. All of you, well shot.',
  },
  thorne: {
    come: 'Yorkshire! There is work coming.', horse: 'Stand still. A horse shies from a man who stands.', plate: 'Lords and knights. They bleed the same.',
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
    close: 'Push! Push them back!', broken: 'They are through us! Back!', won: 'Water. Somebody find me some water.',
  },
};
// How each man sounds, for whoever records him.
export const MANNER = {
  ashton: 'old soldier from Cheshire, steady and dry', fenner: 'cheerful Kentish man who jokes when he is afraid', rhys: 'Welshman from Brecon, soft and quick',
  sadler: 'blunt Lancashire man, loud', holt: 'quiet Derbyshire man, slow and sure', thorne: 'grim Yorkshireman, gravel in his voice',
  peck: 'young Norfolk man, breathless and nervous', merrow: 'Essex man-at-arms, clipped and formal', tarrant: 'gruff Dorset man-at-arms, tired, warm underneath',
};
// Recordings in assets/voice. Each file holds one captain's lines, and `cuts` gives the start and end of each
// in seconds. A line without a recording is only shown. The words above are what is said on the recording.
export const RECORDED = {
  ashton: { file: 'ashton.mp3', cuts: { come: [0.10, 2.09], horse: [2.34, 5.15], plate: [5.40, 8.33], close: [8.58, 12.37], short: [12.62, 15.37], charge: [15.62, 17.42], broken: [17.67, 19.66], won: [19.91, 22.72] } },
  fenner: { file: 'fenner.mp3', cuts: { come: [0.10, 2.42], horse: [2.67, 4.27], plate: [4.52, 7.21], close: [7.46, 10.15], short: [10.40, 13.27], charge: [13.52, 16.36], broken: [16.61, 18.83], won: [19.08, 22.08] } },
  rhys: { file: 'rhys.mp3', cuts: { come: [0.10, 2.61], horse: [2.86, 5.50], plate: [5.75, 8.02], close: [8.27, 10.00], short: [10.25, 13.21], charge: [13.46, 15.35], broken: [15.60, 17.80], won: [18.05, 20.04] } },
  sadler: { file: 'sadler.mp3', cuts: { come: [0.10, 1.74], horse: [1.99, 5.11], plate: [5.36, 8.38], close: [8.63, 10.71], short: [10.96, 13.36], charge: [13.61, 15.49], broken: [15.74, 18.21], won: [18.46, 21.15] } },
  holt: { file: 'holt.mp3', cuts: { come: [0.10, 2.45], horse: [2.70, 4.91], plate: [5.16, 6.86], close: [7.11, 9.55], short: [9.80, 11.93], charge: [12.18, 13.88], broken: [14.13, 15.65], won: [15.90, 18.64] } },
  thorne: { file: 'thorne.mp3', cuts: { come: [0.10, 2.44], horse: [2.69, 5.82], plate: [6.07, 8.01], close: [8.26, 10.60], short: [10.85, 13.33], charge: [13.58, 15.29], broken: [15.54, 17.23], won: [17.48, 18.99] } },
  peck: { file: 'peck.mp3', cuts: { come: [0.10, 2.87], horse: [3.12, 6.13], plate: [6.38, 8.57], close: [8.82, 11.62], short: [11.87, 14.16], charge: [14.41, 16.65], broken: [16.90, 19.89], won: [20.14, 23.04] } },
  merrow: { file: 'merrow.mp3', cuts: { come: [0.10, 2.25], horse: [2.50, 5.25], plate: [5.50, 9.61], close: [9.86, 13.59], broken: [13.84, 16.83], won: [17.08, 20.95] } },
  tarrant: { file: 'tarrant.mp3', cuts: { come: [0.10, 2.68], horse: [2.93, 5.72], plate: [5.97, 9.06], close: [9.31, 11.14], broken: [11.39, 13.28], won: [13.53, 16.22] } },
};
