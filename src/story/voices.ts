/** What the recorded voices say. It has to stand on the screen to the letter, without its quotation marks, so a changed word there needs a new recording as well. */
export const VOICES = {
  letter: 'Mags Hale has left you Trufflewick: one hectare near Gisborne, a debt, and a notebook with the word PATIENT on the front. You get one year to prepare the soil, then ten orchard years.',
  first: 'Black, lumpy, still cold. You hold it up to the light, although there is nothing to see through. It smells of earth and a little of trouble. All those years, it was under there, taking its time.',
  pigs: 'Don’t look now, but next door’s pigs are on the road.',
  wrong: 'Good news, it’s a truffle. Bad news, it’s the wrong one.',
  cabbage: 'Nobody panic. It’s cabbage.',
  lifeline: 'I have to call it in. Unless somebody walks through that door.',
  won: 'Cleared. In full. I had to look up the form.',
  short: 'It’s a lovely orchard. It’s also still partly mine.',
  fallow: 'The ground doesn’t mind, you know. It’s very good at waiting.',
  'plenty-letter': 'Nobody has ever found a truffle in this orchard in the Bay of Plenty. The trees are grown, and nobody wrote down what is on their roots. Test them, block by block. Rescue what can be rescued, and leave the rest, or start a few again.',
  'plenty-won': 'It earned it back. All of it. I checked twice.',
  'plenty-short': 'It does not add up yet. I have kept it in pencil, for your sake.',
  'plenty-fallow': 'It waited before you came. It can wait again.',
} as const;
export type VoiceId = keyof typeof VOICES;
