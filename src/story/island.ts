/** The words of the evening on the island that smells of cabbage. The rules are in `src/game/island.ts`, and what is said of a sign here has to be so there. Only the build with the island in it has them. */
import type { Hole, Side, wonBy } from '@game/island';
import type { Page } from './almanac';
import type { KindWords } from './visits';

/** At the title. `failed` is said when its piece of the program could not be had, and `stuck` when it could not be had again and nothing can be saved. */
export const GATE = { go: 'An evening away', failed: 'The evening away did not come', stuck: 'It may come only once this page is loaded again. What is not saved is lost then' } as const;
/** On its card, among those of the places. */
export const CARD = {
  name: 'The Island That Smells of Cabbage', label: 'Tall tale', line: 'One evening, three fields, no use for a nose',
  locked: 'Win in North Canterbury once to go there', best: 'Your best: {best} of 9',
} as const;
/** The one page before the first field. {name} is whoever lives at the orchard that is open, and Biscotti where nobody does. */
export const ARRIVAL = [
  'This island is not on any map. Somebody here is boiling cabbage, in a pot the size of a shed, and nobody will say why.',
  'Cabbage and truffle share a smell. So every nose on the island is quite sure of itself, and none is of any use.',
  '{name} smells truffle here. And here. And there. So {name} lies down beside the pot and leaves it to you.',
] as const;
/** What it is about, on the first field and above what is new there. Nobody should have to look behind the question mark for it. */
export const GOAL = 'You and Ferris dig in turn, up to six times each. Whoever has more truffles after three fields has won.';
/** What is new on each field, said as it begins. */
export const FIELDS = [
  'A bare ring means that a truffle is, or was, in that patch or in one that shares an edge with it. The wind blows flies up and to the right, so their truffle is one patch down and to the left.',
  'Three puffins have come to sit on the wall. They look left, right or straight ahead, to where the most truffles still lie. If no side has the most, they look straight ahead.',
  'The wind has got up. Flies are one patch away from their truffle now, or two.',
] as const;
/** Behind the question mark. `field` is the one from which on it is so, from 0, and `until` the last one. */
export const HOW: readonly { readonly title: string; readonly text: string; readonly field?: number; readonly until?: number }[] = [
  { title: 'The evening', text: 'There are three fields, with three truffles in each. You dig, and then Ferris does. A field is over when all three are out, or when you have both dug six times. Whoever has more truffles after the third field has won.' },
  { title: 'Only on this island', text: 'In your orchards a ring and flies stand on the very block they speak of. Here they may stand next to it.' },
  { title: 'A bare ring', text: 'Every truffle has one, in its own patch or in one that shares an edge with it. Two can share a ring. It stays in the grass when its truffle is out.' },
  { title: 'Flies', text: 'The wind blows up and to the right. So their truffle is one patch down and to the left of them. They leave when it is out. Some are blown out over the sea, and then nobody sees them.', until: 1 },
  { title: 'Flies in a gust', text: 'The wind blows up and to the right. So their truffle is down and to the left of them, one patch away or two. They leave when it is out. Two truffles can share the same flies, and those stay until both are out. Some are blown out over the sea, and then nobody sees them.', field: 2 },
  { title: 'The puffins', text: 'They look left or right if that side has the most truffles still in the ground. They look straight ahead if the middle has the most, or if no side has more than each of the others, or if none is left. They look again after every dig.', field: 1 },
  { title: 'Holes', text: 'Nobody digs in the same patch twice. A truffle that was found lies beside its hole. A hole without one never had any, whoever dug it.' },
  { title: 'A truffle in pieces', text: 'Pull too hard, and it breaks. It counts like any other. But if you both have as many at the end, and one of yours is in pieces, the evening is Ferris’s. A scratch does not matter.' },
  { title: 'No hurry', text: 'Ferris waits until you have dug. He digs anywhere, and nothing he says is a clue.' },
];

/** Where a patch is, for the bar and for whoever has it read out. The first row is the one at the back, and the first patch the one on the left. */
export const ROWS = ['First row', 'Second row', 'Third row', 'Fourth row', 'Fifth row'] as const;
export const PATCHES = ['first patch', 'second patch', 'third patch', 'fourth patch'] as const;
/** What is to be seen on a patch. */
export const SIGNS = { ring: 'A bare ring.', flies: 'Flies.', both: 'A bare ring, and flies.', none: 'No ring and no flies.' } as const;
/** What each of them says, under it. */
export const MEANS = {
  ring: 'A truffle is, or was, here or in a patch that shares an edge.',
  flies: 'Their truffle is one patch down and to the left.',
  gust: 'Their truffle is down and to the left, one patch away or two.',
} as const;
export const HOLES = { you: { cabbage: 'You dug here: a cabbage.', truffle: 'You found a truffle here.', torn: 'You found a truffle here, and it broke.' }, ferris: { cabbage: 'Ferris dug here: a cabbage.', truffle: 'Ferris found a truffle here.' } } as const satisfies Record<Hole['by'], object>;
/** What lay where nobody has dug, once the field is over and the picture shows it. */
export const LAY = { truffle: 'A truffle was left here.', nothing: 'Nothing lay here.' } as const;
/** Always on the screen from the second field on, as well as in the picture. */
export const LOOKS = { left: 'The puffins look left', middle: 'The puffins look straight ahead', right: 'The puffins look right' } as const satisfies Record<Side, string>;

/** What came of a dig of the player's. `torn` is one that broke into pieces, and not one with a scratch. */
export const DUG = { cabbage: 'A cabbage.', truffle: 'A truffle, and in one piece.', torn: 'In pieces. It counts, but a level evening now goes to Ferris.' } as const;
/** What came of his, with the place after it. */
export const HIS = { cabbage: 'Ferris has dug: a cabbage.', truffle: 'Ferris has found a truffle.' } as const;
/** What Ferris says. None of it is a clue. */
export const FERRIS = {
  start: '“At last! A place that smells of nothing else. Take a spade. Try to keep up.”',
  fields: ['“Everywhere, my dear. It is simply everywhere.”', '“Birds. What would they know?”', '“A breeze. It only brings out the finer notes.”'],
  turn: 'Ferris looks up, sniffs and points.',
  cabbage: ['“A cabbage. I said it would be round.”', '“I dug that one for the exercise.”', '“Somebody has put a cabbage in front of it.”', '“A very truffly cabbage. You would not notice.”'],
  /** The same every time. */
  truffle: '“Naturally.”',
  /** When the player finds one. */
  yours: ['“I was about to say so.”', '“Yes, yes. I had left that one for you.”', '“You looked at the ground. How very odd.”'],
  torn: '“I heard that from here.”',
} as const;

/** When a field is over, by how many are left in the ground. */
export const LEFT = ['All three are out.', 'One was left in the ground.', 'Two were left in the ground.', 'All three were left in the ground.'] as const;
/** Of the lines that are drawn then. A ring on the very patch has none, and flies out over the sea have one that goes there. */
export const LINES = 'Thick lines lead to a ring next door, thin ones to the flies.';

/** How it ends. `pieces` is a level one that a torn truffle gives to Ferris. */
export const ENDS = {
  you: { title: 'Your evening', said: '“You looked. I call that reading over the island’s shoulder.”', told: 'You have more truffles than Ferris. He carries both baskets back to the pot, and holds yours a little lower.' },
  level: { title: 'A level evening', said: '“Even. One of us was trying.”', told: 'You have as many as Ferris, and none of yours is in pieces.' },
  pieces: { title: 'Ferris’s evening', said: '“Even, until one counts the pieces. I have counted the pieces.”', told: 'You have as many as Ferris, but not all of yours are whole.' },
  ferris: { title: 'Ferris’s evening', said: '“I shall not mention it again. I shall have it printed.”', told: 'Ferris has more truffles than you. {name} never left the pot, and thinks no less of you.' },
} as const satisfies Record<NonNullable<ReturnType<typeof wonBy>> | 'pieces', object>;
/** Also said where the player has found all nine. */
export const ALL = 'Nine of nine. The puffins are looking at you now.';
/** Mags Hale's page on it, for whoever has been there, won or not, and what stands above it. */
export const MAGS_FROM = 'In Mags’s notebook';
export const MAGS = ['The island. I am not sure that I was ever there.', 'I had a very good nose in those days, and it was no use at all.', 'The unsolved bit: what were the birds looking at?'] as const;

export const BUTTONS = { arrive: 'Look around', /** From the page of a field, and from the one behind the question mark. */ begin: 'To the field', back: 'Back to the field', dig: 'Dig here', /** On a patch with a hole, where it cannot be pressed. */ dug: 'Already dug', /** Past the second in which Ferris digs. */ skip: 'Skip', how: 'How to read the ground', next: 'On to the next field', end: 'See how it ended', again: 'Another evening', resume: 'Go on with the evening', leave: 'Back to the gates' } as const;
export const TOP = { field: 'Field {field} of 3', done: 'This field is done', you: 'You', ferris: 'Ferris' } as const;
/** What is left to the player on a field, and what is left in it. Once either is nothing the field is over, and `LEFT` says the rest. */
export const STILL = { digs: { one: '1 dig left', more: '{count} digs left' }, truffles: { one: '1 truffle left', more: '{count} truffles left' } } as const;
/** In the bar while no patch is chosen. */
export const CHOOSE = 'Tap a patch to see what is there.';
/** Where the pictures could not be had. */
export const MISSING = { said: 'The pictures of the island did not come.', todo: 'Try again.' } as const;

/** For its picture in the Almanac. Nothing but this and the smell is true of the island. */
export const PUFFIN: KindWords = {
  name: 'Atlantic puffin', a: 'a puffin', doing: 'With grass for its burrow', on: 'ground',
  fact: 'It nests in a burrow, most often on a grassy slope, and many line it with grass, twigs and feathers. It lays a single egg. In winter it lives far out on the open sea.',
  source: { name: 'Hinterland Who’s Who, on the Atlantic puffin', url: 'https://www.hww.ca/wildlife/birds/atlantic-puffin/' },
};
export const SMELL: Page = {
  title: 'Truffle and cabbage', text: ['Dimethyl sulphide gives cooked cabbage its smell. It is also in the scent of black truffle, and dogs and pigs can find truffles by it.'],
  source: { name: 'University of Bristol, on dimethyl sulphide', url: 'https://www.chm.bris.ac.uk/motm/dimethylsulphide/dmsh.htm' },
  game: 'The island is made up. So are its truffles, the rings and flies that speak for the patch next door, and the puffins that know.',
};
