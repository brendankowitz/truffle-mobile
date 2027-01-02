/** What is new, told to players. Whoever changes something that a player will notice adds a note here, as the first of the list. */
import type { PlaceId } from '@game/content';

export interface Note {
  /** Never changed once it is live. */
  readonly id: string;
  /** The day it went live, by UTC, as `2027-01-31`. */
  readonly date: `${number}-${number}-${number}`;
  /** Up to 30 letters. */
  readonly title: string;
  /** One or two sentences: what can be done now. */
  readonly text: string;
  /** The name of a picture in `design/art` that comes with the game itself, and not with a place or the wild animals: the words never wait for it. The two notes on the animals have one of theirs all the same, and stand whole where it does not come. */
  readonly picture?: string;
  /** Where it is about one orchard. It is shown only once that orchard is open. */
  readonly place?: PlaceId;
}
/** The sheet, and the row in the settings that leads to it, with a line under it. */
export const NEWS_WORDS = { title: 'What’s new', close: 'Close', open: 'What’s new', line: 'What has been added, the newest first.' } as const;
/** The newest first. */
export const NEWS: readonly Note[] = [
  { id: 'spores', date: '2027-01-02', title: 'Spore traps, by another name', text: 'The job is now called “Add spores”. It does what it always did: it brings a block’s two mating types closer to even.', picture: 'icon-traps' },
  { id: 'propped', date: '2027-01-02', title: 'Quercy has its land back', text: 'After the old oaks were propped, the land could be missing in the next spring and summer. Now it is there again.', place: 'quercy' },
  { id: 'quercy', date: '2027-01-02', title: 'Quercy opens its old gate', text: 'Old oaks in France, and a market where nobody says the price aloud. Win at Manjimup once to go there.', place: 'quercy' },
  { id: 'moving', date: '2027-01-02', title: 'The animals move', text: 'The animals that come by now move, on the land and in front of your camera. Watch for the right moment.', picture: 'wild-fantail-face' },
  { id: 'basket', date: '2027-01-02', title: 'Your basket, always in sight', text: 'While there is truffle in your basket, it stands over the land with its weight. Tap it to sell, or keep it and hunt on.', picture: 'icon-basket' },
  { id: 'kitchen', date: '2026-12-31', title: 'Butter, honey and cheese', text: 'Once a winter, small and torn truffles can go to the kitchen when you sell your basket. Your stand sells what comes of them.', picture: 'kitchen-butter' },
  { id: 'manjimup', date: '2026-12-31', title: 'Manjimup opens its gate', text: 'Grow truffle beside a forest in Western Australia, and send it overseas by plane. Win in North Canterbury once to go there.', place: 'manjimup' },
  { id: 'island', date: '2026-12-31', title: 'An island that smells', text: 'Of cabbage, to be exact. Spend an evening digging against Ferris, once you have won in North Canterbury.', picture: 'face-ferris-look' },
  { id: 'wishes', date: '2026-12-30', title: 'Names, and small wishes', text: 'Give your dog or pig a name of your own. And people around the orchard now have small wishes, which you can grant when it suits you.', picture: 'icon-dog' },
  { id: 'daily', date: '2026-12-30', title: 'A hunt for every day', text: 'Three small fields a day, the same for everybody. You find them on the title once you have dug up your first truffle.', picture: 'truffle-good' },
  { id: 'canterbury', date: '2026-12-30', title: 'North Canterbury is open', text: 'The soil is right from the first day, but the water has to be bought. Win in the Bay of Plenty once to go there.', place: 'canterbury' },
  { id: 'farm', date: '2026-12-29', title: 'A small farm of your own', text: 'There is a stand beside the orchard now, with room for two more: hives, sheep or shelter trees. Which one will you leave out?', picture: 'farm-stand-goods' },
  { id: 'animals', date: '2026-12-29', title: 'Somebody is at the fence', text: 'Wild animals come by. Tap one to take its picture for the Almanac.', picture: 'wild-kereru-face' },
  { id: 'plenty', date: '2026-12-29', title: 'The Bay of Plenty is open', text: 'Twenty blocks of old trees that nobody looked after. Win at Gisborne once to go there.', place: 'plenty' },
];
