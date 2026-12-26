import type { Cause } from '@game/replay';
import type { Lifeline } from '@game/content';
import type { Ending } from '@game/state';
import type { Person } from './people';

export const ENDINGS: Readonly<Record<Ending, { readonly title: string; readonly who: Person; readonly said: string; readonly told: string }>> = {
  won: { title: 'The gate stands straight', who: 'okafor', said: '“Cleared. In full. I had to look up the form.”', told: 'Trufflewick pays its way. In the notebook, under Mags’s last line on Gisborne, there is room for one of yours.' },
  short: { title: 'Still here', who: 'okafor', said: '“It’s a lovely orchard. It’s also still partly mine.”', told: 'Ten years, and the trees are only getting started. The loan or the harvest was not there in time, but nobody has taken the sign down.' },
  fallow: { title: 'Fallow', who: 'pip', said: '“The ground doesn’t mind, you know. It’s very good at waiting.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. The next spring a bare ring appears beneath the old gate sign.' },
};
export const LIFELINE_WORDS: Readonly<Record<Lifeline, { readonly title: string; readonly line: string; readonly does: string }>> = {
  share: { title: 'Sell a quarter', line: 'Aurum Ground Holdings. Glossy folder. “You wait for trees. I buy waiting.”', does: '$20,000 now. A quarter of all truffle money goes to them' },
  coop: { title: 'Join the co-op', line: 'Eleven growers, one kettle, a great deal of advice.', does: '$13,000 now. They keep 10% of what you sell' },
  caravan: { title: 'Ferris’s caravan', line: '“It’s only a home. I can smell that you’re good for it.”', does: '$9,000 now, without interest. It has to be paid back before you can win' },
};
/** What each cause looked like from below, and how it could have been seen. */
export const CAUSES: Readonly<Record<Cause, { readonly was: string; readonly could: string }>> = {
  sour: { was: 'The ground was too sour, and the fungus shrank back from it.', could: 'A $25 soil test shows it. Heavy lime has to go in before the trees do, and only top-ups can follow.' },
  thin: { was: 'There was never much truffle on these roots.', could: 'A root test in the first years tells you. So does the price of the trees.' },
  rival: { was: 'Another truffle had the roots first, and kept them.', could: 'A root test finds winter truffle long before the first harvest does.' },
  mating: { was: 'One mating type had the place to itself, so nothing could fruit well.', could: 'A root test shows the balance, and spore traps nudge it towards even.' },
  dry: { was: 'The summer was too dry. What should have swollen, shrivelled.', could: 'Irrigation holds the water where it has to be. So does a tank, for one summer.' },
  hurt: { was: 'The roots were torn, by rakes or by pigs.', could: 'A dog does no harm, and a fence keeps pigs out.' },
  limed: { was: 'The ground was too sweet. Past pH 8.3 the fungus gives less.', could: 'A $25 soil test before each top-up shows it. From pH 8.0 on, leave the lime in the shed.' },
  late: { was: 'Nothing much was wrong. This ground is simply slow.', could: 'No test shows that. Late rings do: when they are late, so is the fruit.' },
  young: { was: 'The trees were too young.', could: 'The only cure was planting sooner. Not much sooner, though: the lime had to come first.' },
  fine: { was: 'Nothing much was wrong. This was the worst of a good lot.', could: 'You did not miss much here.' },
  empty: { was: 'Nothing was planted here.', could: '' },
  left: { was: 'There was truffle down here, and it never came up.', could: 'It was there in winter, for a dog to find. Even a rake would have found some.' },
};
export const TALES: Readonly<Record<string, string>> = {
  bigStorm: 'The storm takes the shed roof, two gates and a good part of the bank balance.', storm: 'A gale. Branches down, a gate off, $500 gone.', firstRing: 'There is a bare ring under one of the trees. The grass has simply given up. Dr Pip is delighted.', rings: 'More bare rings have come up overnight.',
  thirst: 'The trees went thirsty this summer. You will hear about it in winter.', unharvested: 'Truffle was left in the ground, and the restaurant was left waiting.', barren: 'There was nothing to dig this winter, and the restaurant was left waiting.',
};
export const SKY_WORDS = {
  spring: { fair: 'A mild spring', wet: 'A wet spring', storm: 'A stormy spring', dry: 'A dry spring', frost: 'A cold spring', still: 'A still spring' },
  summer: { fair: 'A kind summer', wet: 'A wet summer', dry: 'A long dry summer', storm: 'A stormy summer', frost: 'A cool summer', still: 'A still summer' },
  autumn: { fair: 'A golden autumn', wet: 'A wet autumn', storm: 'A stormy autumn', dry: 'A dry autumn', frost: 'An early frost', still: 'A still autumn' },
  winter: { still: 'A still winter', frost: 'A hard winter', wet: 'A wet winter', storm: 'A stormy winter', fair: 'A bright winter', dry: 'A dry winter' },
} as const;
