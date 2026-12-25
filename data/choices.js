// The decisions Henry faced at Agincourt, put to the player in the council before a wave.
// Keyed by battle, then by the number of the wave that follows (0 is the first).
// `henry` marks what he did. `do` is read by sim/choices.js. Sources: docs/campaign-history.md.
export const CHOICES = {
  agincourt: {
    0: {
      key: 'advance', title: 'Hours of waiting',
      text: 'Both armies have stood since dawn, out of bowshot. The French can wait. Your men have little left to eat.',
      options: [
        { label: 'Pull up the stakes and walk forward', effect: 'The French riders are caught unready. Your archers start winded, and some stakes are lost', henry: true,
          do: { forward: 8, riders: .55, wind: .45, stakes: .9 },
          roll: 'You walked the line forward and drove the stakes in again.' },
        { label: 'Keep the ground you have', effect: 'Fresh archers behind firm stakes, but every French rider will be in his saddle', do: {},
          roll: 'You kept your ground and let the French riders gather.' },
      ],
      after: 'What happened: Henry moved first. The line walked into bowshot. The archers probably carried some of their stakes, though one chronicler says they left them behind. Many French riders were away from their places, and perhaps half of them charged.',
      henry: 'Henry walked his line forward, probably with some of the stakes.',
    },
    5: {
      key: 'prisoners', title: 'The prisoners', solemn: true, needs: 'captured',
      text: n => `${n} men who yielded to you stand unarmed behind the line, with few to watch them. The baggage has been raided, and the French rearguard is forming up again.`,
      options: [
        { label: 'Order them killed', effect: 'Every bow stays in the line. The ransoms are lost, all but the greatest lords’', henry: true,
          do: { kill: .9, crowns: 2 },
          roll: 'You ordered the prisoners killed.' },
        { label: 'Refuse, and set a guard', effect: 'Two archer companies leave the line to watch them. If the line gives way, the prisoners may take up arms', do: { guard: 2 },
          roll: 'You refused the order and set a guard over the prisoners.' },
      ],
      after: 'What happened: Henry gave the order. One chronicler says the captors were unwilling, so a squire and two hundred archers were sent. How many died is not known. French writers called it pitiful, but blamed the Frenchmen who had rallied, not Henry.',
      henry: 'Henry ordered the prisoners killed, fearing a new attack.',
    },
  },
};

// How much breath the French men-at-arms have left, by their stamina, and what a charge would meet.
export const BREATH = {
  near: 80,                   // metres from the line at which the archers may run out to them
  words: [[44, 'Fresh'], [28, 'Tiring'], [0, 'Spent']],
};
