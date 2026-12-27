/** The words on the Season Cards. What they do is in src/game/cards.ts, and the second line has to say it truly. */
import type { CardId } from '@game/cards';
import type { Companion } from '@game/content';
import { CALLED } from './companions';

export interface CardWords { readonly title: string; readonly line: string; readonly does: string }
/** The two that speak of whoever lives in the Kennel. */
const OF_THEIRS = {
  rest: (who) => ({ title: 'A day at the river', line: `${CALLED[who].The} finds a stick. Then a better stick.`, does: `${CALLED[who].The} trusts you more` }),
  oldDog: (who) => ({ title: 'An old hand', line: `A retired truffle dog visits. ${CALLED[who].The} copies everything, limp included.`, does: `Half a season’s schooling for ${CALLED[who].the}` }),
} as const satisfies Partial<Record<CardId, (who: Companion) => CardWords>>;
export const CARD_WORDS: Readonly<Record<CardId, CardWords>> = {
  bore: { title: 'A cheap bore', line: 'The driller is in the district, and bored.', does: 'Irrigation at half price: $2,500' },
  puppy: { title: 'A box by the road', line: 'Something inside has an opinion of you already.', does: 'Choose who comes home, for $800' },
  limeTruck: { title: 'Trevor’s truck', line: '“I was passing. With nine tonnes.”', does: 'Lime at half price next season' },
  shells: { title: 'Oyster shells', line: 'The fish shop has a mountain of them, and a deadline.', does: 'Every block a little sweeter. One less labour next season' },
  sheep: { title: 'Somebody’s sheep', line: 'They mow for nothing, and tread where they like.', does: '$400 now. Every block’s roots suffer a little' },
  volunteers: { title: 'Willing hands', line: 'The garden club would love to see it. They have brought spades.', does: 'Two more labour next season' },
  tractor: { title: 'Lend the tractor', line: 'Next door’s has died in the maize.', does: '$300 now. One less labour next season' },
  tank: { title: 'A rain tank', line: 'Dented, green, free to whoever can move it.', does: 'More water for the trees next summer' },
  almanac: { title: 'An old forecaster', line: 'She has been right about eleven summers, and will tell you which.', does: 'Know next summer’s weather' },
  nursery: { title: 'Nursery open day', line: 'Balloons on the gate. A sausage in a slice of bread.', does: 'Trees 15% off next season' },
  students: { title: 'Dr Pip’s students', line: 'Four of them, one microscope, no idea about gumboots.', does: 'Free root tests on up to four blocks' },
  walk: { title: 'A walk at dusk', line: 'You go slowly, and look at the ground instead of the bills.', does: 'Learn about the two best blocks without a ring' },
  spores: { title: 'Mags’s jam jar', line: 'The label says SPORES, NOT JAM. The jar has been licked.', does: 'Every block’s mating balance moves towards even' },
  school: { title: 'The school visit', line: 'Thirty children and one question: “When does it do something?”', does: 'Reputation up. One less labour next season' },
  paper: { title: 'Page seven', line: 'LOCAL ORCHARD STILL THERE, says the Herald.', does: 'Tours pay $100 more for a year' },
  butter: { title: 'Truffle butter', line: 'The broken ones, some salt, and a borrowed churn.', does: 'Cash from the kitchen, more with a good name' },
  chef: { title: 'A chef at the gate', line: 'She smells the soil, nods, and leaves a card.', does: 'Restaurants pay 10% more until winter is out' },
  holiday: { title: 'Ms Okafor’s memo', line: '“An error in your favour. It will not happen again.”', does: 'No interest next season' },
  grant: { title: 'The Long Furrow Fund', line: 'Forty-one pages, and a box for your hopes.', does: '$1,500 now. Two less labour next season' },
  rest: OF_THEIRS.rest('mudge'),
  oldDog: OF_THEIRS.oldDog('mudge'),
  honey: { title: 'Honey at the gate', line: 'An honesty box, and mostly honest people.', does: '$160 now' },
  sleep: { title: 'An early night', line: 'Nothing happened, and it was lovely.', does: 'One more labour next season' },
};
/** The same, by the name of the player's own companion. */
export const cardWordsFor = (id: CardId, who: Companion): CardWords => (id === 'rest' || id === 'oldDog' ? OF_THEIRS[id](who) : CARD_WORDS[id]);
