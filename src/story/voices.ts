/** What the recorded voices say. It has to stand on the screen to the letter, without its quotation marks, so a changed word there needs a new recording as well. */
export const VOICES = {
  letter: 'Mags Hale has left you Trufflewick: one hectare near Gisborne, a debt, and a notebook with the word PATIENT on the front. You have ten orchard years, and a year before them to get the ground ready.',
  first: 'Black, lumpy, still cold. You hold it up to the light, although there is nothing to see through. It smells of earth and a little of trouble. All those years, it was under there, taking its time.',
  pigs: 'Don’t look now, but next door’s pigs are on the road.',
  wrong: 'Good news, it’s a truffle. Bad news, it’s the wrong one.',
  cabbage: 'Nobody panic. It’s cabbage.',
  lifeline: 'I have to call it in. Unless somebody walks through that door.',
  won: 'Cleared. In full. I had to look up the form.',
  short: 'It’s a lovely orchard. It’s also still partly mine.',
  fallow: 'The ground doesn’t mind, you know. It’s very good at waiting.',
} as const;
export type VoiceId = keyof typeof VOICES;
