/** What a place has of its own to say. All else in this folder is told everywhere. */
import type { PlaceId } from '@game/content';
import type { Ending } from '@game/state';
import { PLACE as QUERCY } from './quercy';
import { PLACE as MANJIMUP } from './manjimup';
import { TRAPPED } from './apart';
import type { Person } from './people';
import type { VoiceId } from './voices';

export interface PlaceWords {
  readonly name: string;
  /** What there is to deal with, in one line. */
  readonly problem: string;
  /** How its gate opens, where it does not stand open from the first. */
  readonly locked?: string;
  /** The letter that opens a run, and the recording that reads it, where there is one. */
  readonly opening: readonly string[]; readonly voice?: VoiceId;
  /** Mags Hale's page on it, from the notebook called Patient Ground. */
  readonly mags: readonly string[];
  readonly endings: Readonly<Record<Ending, { readonly title: string; readonly who: Person; readonly said: string; readonly told: string; readonly voice?: VoiceId; /** The same, for whoever owes the bank nothing and only had too few good winters. */ readonly clear?: { readonly said: string; readonly told: string } }>>;
}
const GISBORNE: PlaceWords = {
  name: 'Gisborne', problem: 'Bare ground and a loan',
  opening: ['Mags Hale has left you Trufflewick: one hectare near Gisborne, a debt, and a notebook with the word PATIENT on the front.', 'You get one year to prepare the soil, then ten orchard years.'],
  voice: 'letter',
  mags: ['Gisborne. Clay, sun, wind off the bay. The soil is polite and says yes to everything.', 'Do not trust a soil that agrees with you too quickly.', 'I limed it, then I hurried. I have always been good at the first part.', 'The unsolved bit: how do you wait for something without looking at it every day?'],
  endings: {
    won: { title: 'The gate stands straight', who: 'okafor', voice: 'won', said: '“Cleared. In full. I had to look up the form.”', told: 'Trufflewick pays its way. In the notebook, under Mags’s last line on Gisborne, there is room for one of yours.' },
    short: { title: 'Still here', who: 'okafor', voice: 'short', said: '“It’s a lovely orchard. It’s also still partly mine.”', told: 'Ten years, and the trees are only getting started. The loan or the harvest was not there in time, but nobody has taken the sign down.' },
    fallow: { title: 'Fallow', who: 'pip', voice: 'fallow', said: '“The ground doesn’t mind, you know. It’s very good at waiting.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. The next spring a bare ring appears beneath the gate sign.' },
  },
};
const SHUT = { title: 'Not open yet', who: 'pip', said: '“Not yet.”', told: 'Not open yet' } as const;
export const PLACE_WORDS: Readonly<Record<PlaceId, PlaceWords>> = {
  gisborne: GISBORNE,
  plenty: {
    name: 'Bay of Plenty', problem: 'Old trees that nobody looked after', locked: 'Win at Gisborne once to open this gate',
    opening: ['Nobody has ever found a truffle in this orchard in the Bay of Plenty. The trees are grown, and nobody wrote down what is on their roots.', 'Test them, block by block. Rescue what can be rescued, and leave the rest, or start a few again.'],
    voice: 'plenty-letter',
    mags: ['Bay of Plenty. Somebody planted this, and somebody stopped coming.', 'The trees did not mind. The roots may have.', 'I walked it twice and learned nothing. It all looks the same from above.', 'The unsolved bit: how do you tell what is lost from what is only waiting?'],
    endings: {
      won: { title: 'Paid for itself', who: 'okafor', voice: 'plenty-won', said: '“It earned it back. All of it. I checked twice.”', told: 'All that you put in has come back, and the loan is cleared. Nobody can say any more that there was never a truffle here.' },
      short: { title: 'Not paid for yet', who: 'okafor', voice: 'plenty-short', said: '“It does not add up yet. I have kept it in pencil, for your sake.”', told: 'The orchard has not earned back all you put in, or there is still a debt. The gate is still yours, and most of what was wrong here was wrong long before you came.' },
      fallow: { title: 'Fallow', who: 'pip', voice: 'plenty-fallow', said: '“It waited before you came. It can wait again.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. The grass grows long again.' },
    },
  },
  canterbury: {
    name: 'North Canterbury', problem: 'Good soil and an uncertain sky', locked: 'Win in the Bay of Plenty once to open this gate',
    opening: ['The soil in North Canterbury is right from the first day. The sky is not.', 'Mags laid pipes here, and never bought any water for them. Each spring you choose how much to buy for the summer, before anybody knows whether it will be dry.'],
    mags: ['North Canterbury. Good ground, and it knows it. I never had to ask it for anything.', 'Water is another matter. Everybody asks for that.', 'The unsolved bit: what do you pay for something that may fall from the sky?'],
    endings: {
      won: { title: 'Two good winters', who: 'okafor', said: '“You have bought rain. I have filed it under rain.”', told: 'Two winters of 30 kg or more, and the loan is cleared. The sky never did say what it was going to do.' },
      short: { title: 'Still looking up', who: 'okafor', said: '“It is a good orchard. It is also still partly mine.”', told: 'The two good winters or the last of the loan did not come in time. The gate is still yours, and so is the view of the clouds.', clear: { said: '“You owe me nothing. The sky still owes you.”', told: 'The loan is cleared, but the two good winters did not come in time. The gate is still yours, and so is the view of the clouds.' } },
      fallow: { title: 'Fallow', who: 'pip', said: '“It will rain. It always does, when nobody needs it.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. In autumn it rains for a week.' },
    },
  },
  manjimup: MANJIMUP,
  quercy: QUERCY,
  // Not open yet. Its words are there, and come in with it.
  teruel: TRAPPED?.PLACE ?? { name: 'Not open yet', problem: 'Not open yet', locked: 'Not open yet', opening: ['Not open yet'], mags: ['Not open yet'], endings: { won: SHUT, short: SHUT, fallow: SHUT } },
};
