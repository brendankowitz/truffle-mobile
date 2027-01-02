import type { EventId } from '@game/state';
import type { Speaker } from './speakers';
import { STORY_WORDS } from './stories';
import type { VoiceId } from './voices';

export interface EventWords {
  readonly title: string; readonly who: Speaker; readonly told: readonly string[];
  /** The recording of its first line, where there is one. */
  readonly voice?: VoiceId;
  /** The first answer to the pigs depends on whether there is a fence. */
  readonly choices: readonly { readonly label: string; readonly does: string; readonly fenced?: { readonly label: string; readonly does: string } }[];
  readonly outcomes: Readonly<Record<string, string>>;
  readonly truth: string;
}
export const EVENT_WORDS: Readonly<Record<EventId, EventWords>> = {
  pigs: {
    title: 'The neighbour’s pigs', who: 'trevor', voice: 'pigs',
    told: ['“Don’t look now, but next door’s pigs are on the road.”', 'They have their noses up. There is truffle ripening here, and they knew before you did.'],
    choices: [
      { label: 'Fence, today', does: 'A whole fence in a hurry: $6,000', fenced: { label: 'Walk the fence', does: 'One labour. Nothing gets through' } },
      { label: 'Stand guard', does: 'Two labour, a torch and a saucepan. Something may slip past' },
      { label: 'Hope', does: 'Costs nothing today' },
    ],
    outcomes: {
      walked: 'Two loose staples and a gap the size of a pig. Not any more.', fenced: 'The last post goes in as the first pig arrives. It looks at the post. It looks at you.',
      guarded: 'Three nights, one saucepan. They go home hungry.', guardedSome: 'You nod off at four in the morning. They do not. Three blocks are turned over.',
      held: 'The fence holds. The pigs lean on it and think.', gap: 'They find the one loose staple. Three blocks are turned over.', eaten: 'They come through in a line, like guests. Nine blocks are turned over before breakfast.',
    },
    truth: 'It happened in Gisborne in 1993. New Zealand’s first black truffles were found there, and pigs threatened the rest.',
  },
  wrong: {
    title: 'The wrong truffle', who: 'pip', voice: 'wrong',
    told: ['“Good news, it’s a truffle. Bad news, it’s the wrong one.”', 'It is black, it is lumpy, and it smells of not very much. Winter truffle has been living on some of your roots all along.'],
    choices: [
      { label: 'Sell it as what it is', does: 'A quarter of the price. Reputation up' },
      { label: 'Pull those blocks out', does: 'The worst of them are cleared. Reputation up' },
      { label: 'Say nothing', does: 'Full price, if nobody looks closely' },
    ],
    outcomes: {
      honest: 'The broker raises an eyebrow, and then a hat. Word of it gets round.', pulled: 'It takes a weekend and most of your pride. The ground is clean, and empty.',
      caught: 'A chef cuts one open at the table. The truffle goes in the bin, $1,500 goes back with an apology, and the word goes round.', away: 'Nobody looks closely. You do, every night, for a week.',
    },
    truth: 'The story is made up, but the problem is not. Winter truffle, Tuber brumale, does get into black truffle orchards, most likely on seedlings from the nursery, and a laboratory can tell them apart.',
  },
  cabbage: {
    title: 'Cabbage day', who: 'ferris', voice: 'cabbage',
    told: ['“Nobody panic. It’s cabbage.”', 'Next door is boiling a great deal of it. The whole district smells of sulphur, and every dog in it has sat down.'],
    choices: [
      { label: 'Wait for it to blow over', does: 'One labour' },
      { label: 'Bribe the cook', does: '$150 for a roast instead' },
      { label: 'Trust Ferris', does: '“I can smell past cabbage.” It will change what you find' },
    ],
    outcomes: {
      waited: 'By noon the wind turns, and so do the dogs.', bribed: 'The pot goes off the stove. The lamb goes in. Everybody wins, except the lamb.',
      ferrisRight: 'He walks straight to it. Nobody is more surprised than Ferris, who hides it well.', ferrisWrong: 'He walks straight to the neighbour’s kitchen. A good part of the harvest stays in the ground.',
    },
    truth: 'We made this one up. There is something in it, though: a sulphur compound found in truffles also gives cooked cabbage its smell.',
  },
  neighbour: {
    title: 'The dry year', who: 'pip',
    told: ['“The farmer next door is at the gate. It’s about your water.”', 'Last summer was dry, and this one looks no better. The sheep over the fence stand round an empty trough. One of your lots would do.'],
    choices: [
      { label: 'Give a lot', does: 'You have one lot less this summer. Reputation up' },
      { label: 'Sell a lot', does: 'You have one lot less this summer, and get what a lot usually costs this year' },
      { label: 'Keep it', does: 'Costs nothing today' },
    ],
    outcomes: {
      gave: 'The trough fills. Nobody says much. There is a jar of plums on the step in the morning.', sold: 'You shake on it over the fence. It is a fair price, and you both look at the sky.',
      kept: 'A nod, and a long walk back to the ute. You would have asked, too.',
    },
    truth: 'The visit is made up. But farmers in Canterbury have traded water that they did not use, and from 2007 a website auctioned it. A yearly auction among neighbours is the game’s.',
  },
  weeks: {
    title: 'Truffle Weeks', who: 'okafor',
    told: ['“There are people at the gate. They would like to pay you to watch a dog.”', 'The truffle festival is on, and visitors have come from all over to see a truffle leave the ground.'],
    choices: [
      { label: 'Open the gate', does: 'One labour. The visitors pay, and reputation goes up' },
      { label: 'Hunt in peace', does: 'Costs nothing today' },
    ],
    outcomes: { opened: 'Forty pairs of clean boots, and one dog that knows it is being watched. Everybody goes home smelling faintly of truffle.', peace: 'You wave from a long way off. They wave back, and go to see the neighbours.' },
    truth: 'Canterbury has had a truffle festival each July. Growers there, some of them in North Canterbury, take visitors along on a hunt.',
  },
  ...STORY_WORDS,
};
export const LABEL_WORDS = { true: 'It happened', inspired: 'Half and half', tall: 'Tall tale' } as const;
