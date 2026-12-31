/** The words of the kitchen: what 300 g of the small and torn truffles of a winter can become. What stands in braces is filled in by whoever shows it, with money and kilograms already written out. The rules are in “Goods from the kitchen, ready to build” in docs/plans/side-jobs.md. */
import type { Page } from './almanac';

export type Good = 'butter' | 'honey' | 'cheese';

/** The sheet where the winter's truffle is sold. */
export const KITCHEN = {
  /** The row in the table, or where there is no table, the line. */
  row: 'Small and torn', line: 'Small and torn: {kg}.',
  /** Over the tiles. The sum is what the sale loses without them. It is said like this because at one place they are sold at home and not on the scales. */
  sum: '300 g of them can go to the kitchen. Sold with the rest, they bring {money}.',
  /** The name of the tiles together, for whoever cannot see them. */
  tiles: 'For the kitchen',
  /** In place of the tiles, where there would be enough but for the promise. */
  promised: 'Once the restaurants have theirs, too little is left for the kitchen.',
  /** The same, where the box is about to fly. */
  flies: 'The box flies. Only what stays at home can go to the kitchen.',
  /** With a tile chosen, where a winter has to come to so many kilograms. */
  counts: 'What goes to the kitchen still counts towards this winter’s harvest.',
  sell: 'Sell', rest: 'Sell the rest',
} as const;
/** The tiles. Each says what it brings, when, and what else it takes. */
export const GOODS: Readonly<Record<Good, { readonly name: string; readonly does: string; /** In the books, and so on the evening it is sold. */ readonly book: string; /** On the sheet of the stand, while it waits. */ readonly waits: string }>> = {
  butter: { name: 'Butter and salt', does: '{money} at the stand, in spring', book: 'Truffle butter and salt', waits: 'Truffle butter and salt, sold as spring ends.' },
  honey: { name: 'Truffle honey', does: '{money} at the stand, in spring. Takes ten jars', book: 'Truffle honey', waits: 'Truffle honey, sold as spring ends.' },
  cheese: { name: 'Cheese', does: '{money} at the stand, next autumn. The dairy down the road makes it', book: 'Truffle cheese', waits: 'Truffle cheese, sold as autumn ends.' },
};
/** A tile that is not simply there to be chosen. */
export const TILE = {
  chosen: 'Chosen. Tap again to let it go',
  /** Under honey, with hives and too few jars. `have` is a word, from one to nine. */
  few: 'Needs ten jars, and you have {have}', none: 'Needs ten jars, and you have none',
} as const;
/** The stand and the shelf. */
export const STAND = {
  empty: 'The shelf is empty. It sells honey, postcards of the animals you photograph, and what comes out of your kitchen.',
  /** In autumn, where it is asked whether to keep honey, and only if ten jars or more could be kept. */
  keep: 'In winter ten jars can go into truffle honey, with 300 g of small or torn truffle.',
} as const;
/** Where the evening of a winter says what became of all that was dug. Without it the parts would not make up the sum. */
export const AFTER = { kitchen: 'To the kitchen {kg} kg.' } as const;

/** Each comes with the first batch of its kind. They are in no Almanac until the kitchen is in the rules: a page that nothing brings would stay closed for ever. */
export const PAGES = {
  salt: { title: 'Salt of the earth', text: ['In the eastern Bay of Plenty, a truffle grower sells salt with black truffle in it.'], source: { name: 'Ohiwa Black Diamonds', url: 'https://truffles-ohiwa.myshopify.com/products/pink-himalayan-truffle-salt' }, game: 'How much truffle goes into a batch here, and what it brings, is ours. So is the butter.' },
  jar: { title: 'Two harvests in a jar', text: ['A truffle farm in Tasmania puts black truffle into raw honey from its own beehives.'], source: { name: 'Truffledore', url: 'https://www.truffledore.com.au/product/truffle-honey' }, game: 'Ten jars to a batch, and what it brings, are ours.' },
  dairy: { title: 'The dairy down the road', text: ['A brie with black truffle, made by a dairy in New Zealand, was once named the best New Zealand cheese at a competition in Britain.'], source: { name: 'NZ Herald', url: 'https://nzherald.co.nz/eatwell/food-news/over-the-moon/XCPLFZWQINS5PPBHAHTSDEMK3A' }, game: 'The dairy down the road is made up, and so is its cheese. Our sheep are not milked.' },
} as const satisfies Record<string, Page>;
/** Which page the first batch of each brings. */
export const PAGE_OF = { butter: 'salt', honey: 'jar', cheese: 'dairy' } as const satisfies Record<Good, keyof typeof PAGES>;
