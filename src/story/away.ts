/** What is said of the island away from it: on its card, in Mags's notebook, and beside the picture of its bird. The words of the evening are in `island.ts`, and its page of the Almanac is with the others. */
import type { KindWords } from './visits';

/** On its card, among those of the places. */
export const CARD = {
  name: 'The Island That Smells of Cabbage', label: 'Tall tale', line: 'One evening, three fields, no use for a nose',
  /** The button under it, and the same while an evening is on, which the card says as well. */ go: 'To the island', back: 'Back to the island', on: 'An evening is under way',
  /** Where its piece of the program could not be had. */ failed: 'The island did not come', /** Where it did not come twice, and nothing can be saved. */ stuck: 'It may come only once this page is loaded again. What is not saved is lost then',
  locked: 'Win in North Canterbury once to go there', best: 'Your best: {best} of 9',
} as const;
/** Mags Hale's page on it, for whoever has been there, won or not, and what stands above it. */
export const MAGS_FROM = 'In Mags’s notebook';
export const MAGS = ['The island. I am not sure that I was ever there.', 'I had a very good nose in those days, and it was no use at all.', 'The unsolved bit: what were the birds looking at?'] as const;

/** For its picture in the Almanac. Nothing but this and the smell is true of the island. */
export const PUFFIN: KindWords = {
  name: 'Atlantic puffin', a: 'a puffin', doing: 'With grass for its burrow', on: 'ground',
  fact: 'It nests in a burrow, most often on a grassy slope, and many line it with grass, twigs and feathers. It lays a single egg. In winter it lives far out on the open sea.',
  source: { name: 'Hinterland Who’s Who, on the Atlantic puffin', url: 'https://www.hww.ca/wildlife/birds/atlantic-puffin/' },
};
