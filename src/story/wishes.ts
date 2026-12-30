/** What people wish for, and what they say when they get it. What each brings is in the rules, and the amounts here have to be the same. */
import type { WishId } from '@game/content';

/** Puts the companion's name where the words leave room for it. */
export const withName = (words: string, name: string): string => words.replaceAll('{name}', () => name);
export interface WishWords { readonly said: string; readonly asks: string; readonly brings: string; /** Where water is bought, if it is something else there. */ readonly bringsDry?: string; /** Where the good name cannot get any better, if that needs words of its own. */ readonly bringsFull?: string }
const UP = 'Reputation up';
/** What it brings, as it is now: where water is bought, and where the good name is as good as it gets. */
export function bringsOf(id: WishId, dry: boolean, full: boolean): string {
  const { brings, bringsDry, bringsFull = brings } = WISH_WORDS[id], now = dry ? bringsDry ?? brings : brings;
  return !full ? now : now === UP ? 'A good word. Your reputation is at its best already' : bringsFull;
}
export const WISH_WORDS: Readonly<Record<WishId, WishWords>> = {
  soil: { said: '“Three holes in one year. I will bring the jars.”', asks: 'Test the soil of three blocks in one year', brings: 'The soil of one more, for nothing' },
  roots: { said: '“I only ever get to see the leaves.”', asks: 'Test the roots of two blocks in one year', brings: 'The mating types of two more, for nothing' },
  bird: { said: '“There is a nail in the laboratory wall, and nothing on it.”', asks: 'A picture of any bird that comes by', brings: '$50' },
  noLoan: { said: '“One year in which you do not ask. I would frame it.”', asks: 'No new loan from spring to the end of winter', brings: 'Next summer’s weather. Reputation up if you know it already', bringsDry: UP, bringsFull: 'Next summer’s weather. A good word if you know it already' },
  savings: { said: '“I would like to see a comma in it.”', asks: '$5,000 in the bank once a winter’s bills are paid', brings: UP },
  lime: { said: '“Five’s a nice round number. In lime.”', asks: 'Lime for five blocks in one season', brings: 'Your next lime at half price' },
  town: { said: '“The depot is two hands short. You have two.”', asks: 'Work in town in two seasons of one year', brings: UP },
  jar: { said: '“I’ve said things about bees. I’d like to taste what I was wrong about.”', asks: 'A jar of honey from your hives', brings: '$50 for the jar' },
  both: { said: '“Hazel is in a hurry. Oak is not. I should like to watch them side by side.”', asks: 'Hazel and oak in the ground at the same time', brings: 'The mating types of one block of each, for nothing' },
  named: { said: '“I name a block every winter. Nobody writes it down.”', asks: 'Search the block that he names in winter', brings: 'Reputation up, if none that you search gives more', bringsFull: 'A good word, if none that you search gives more' },
  best: { said: '“One of the finest, only to smell. You shall have it back.”', asks: 'Find a truffle of extra grade', brings: '$50' },
  play: { said: '{name} has put the ball at your feet again. It is wet.', asks: 'Play in three seasons of one year', brings: 'More trust, if there is any left to win' },
  again: { said: '“I limed it, and then I asked it again. It is only polite.”', asks: 'Test the soil of a block after you have limed it', brings: 'A loose page of the notebook' },
  noRake: { said: '“I sold the rake. I should have done it sooner.”', asks: 'Hunt for a whole winter without the rake', brings: 'A loose page of the notebook' },
  three: { said: '“One hole is an anecdote. Three are a harvest.”', asks: 'Truffle from three blocks in one winter', brings: 'A loose page of the notebook' },
};
/** Loose pages of Mags's, in the order in which they turn up. What they say of the ground is so in the game. */
export const LOOSE_PAGES = [
  'A loose page: Lime wears off, a little every season. A block that was right once is worth asking again.',
  'A loose page: The block that was generous last winter has forgotten it by now. Go by the rings, and by the flies.',
  'A loose page: The rake finds as much that is too young as it finds that is ripe. I did not care for the likeness.',
] as const;
export const WISH_TALES = {
  wishSoil: 'Dr Pip has your three soil tests in a row on the bench. One more block has been tested for nothing.',
  wishRoots: 'Dr Pip has read both root tests twice. The mating types of two more blocks come with them, for nothing.',
  wishBird: 'Your bird hangs on the laboratory wall, above the kettle. Dr Pip pays $50 for it, and will not discuss it.',
  wishNoLoan: 'A whole year, and not one new loan. The bank pays for a long forecast, and Ms Okafor leaves you alone with it for a minute.',
  wishNoLoanKnown: 'A whole year, and not one new loan. You know next summer’s weather already, so Ms Okafor says a good word for you instead.',
  wishNoLoanWord: 'A whole year, and not one new loan. Ms Okafor has framed it, and says a good word for you all over the district.',
  wishSavings: 'Ms Okafor has read the balance out loud, comma and all. Word gets round that you are good with money.',
  wishLime: 'Five blocks limed in one season. Trevor is moved. Your next lime comes at half price.',
  wishTown: 'The depot has got through its busy weeks. Trevor tells everybody there who it was that helped.',
  wishJar: 'Trevor takes his jar and leaves $50. “I was wrong about bees,” he says. “Once.”',
  wishBoth: 'Hazel and oak, side by side. Ferris sends Dr Pip over at his own cost, and you learn the mating types of one block of each.',
  wishNamed: 'Ferris was right: of all that you searched, no block gave more than his. He tells everybody, and says a good word for you.',
  wishNamedWrong: 'You have searched the block that Ferris had named. “I was wrong,” he says, and that is new.',
  wishBest: 'Ferris has sat with your best truffle for an hour, with his eyes shut. He gives it back, and $50 with it.',
  wishPlay: 'Three seasons of play in one year, and {name} trusts you more for it.',
  wishPlayFull: 'Three seasons of play in one year. {name} could not trust you more.',
  wishAgain: 'You limed the ground, and asked it again. A loose page has turned up in Mags’s notebook.',
  wishNoRake: 'A whole winter without the rake. A loose page has turned up in Mags’s notebook.',
  wishThree: 'Truffle from three blocks in one winter. A loose page has turned up in Mags’s notebook.',
} as const;
