/** What is said of the small farm beside the orchard. `{blocks}` is how many the sheep graze at the place. */
import type { Thing } from '@game/content';
import type { Ask } from '@game/farm';

export const THING_WORDS: Readonly<Record<Thing, { readonly name: string; readonly does: string; readonly more: string }>> = {
  hives: { name: 'Hives', does: 'Honey for the stand. They ask something in most seasons.', more: 'They do nothing for the truffle trees: wind carries the pollen of hazel. The hives are registered, as the law asks.' },
  sheep: { name: 'Sheep', does: 'They weed up to {blocks} blocks each spring, and tread on the roots a little.', more: 'The trees wear guards, or the sheep would eat them. They stay off the orchard for the rest of the year.' },
  shelter: { name: 'Shelter trees', does: 'After two years a storm costs half, and hives bring a quarter more.', more: 'Bees can fly behind them even in strong wind. Nothing comes back for them if they go.' },
};
/** Why the sheep graze fewer blocks where water is bought. */
export const SHORT_GRASS = 'Grass is short in dry country.';
/** One line above the jobs for each question, and who it is about. */
export const ASKS: Readonly<Record<Ask, { readonly about: string; readonly line: string }>> = {
  crowded: { about: 'The hives', line: 'The bees are short of room.' },
  graze: { about: 'The sheep', line: 'Where shall they graze this spring?' },
  honey: { about: 'The hives', line: 'There is honey to take.' },
  shelf: { about: 'The stand', line: 'Sell the honey now, or keep some for winter?' },
};
/** What a frame looks like, and so whether it is ripe. */
export const FRAME_WORDS = { ripe: 'Closed with wax nearly all over.', open: 'Half of it is still open.' } as const;
export const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'] as const;
