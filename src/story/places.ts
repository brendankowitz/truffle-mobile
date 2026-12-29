/** What a place has of its own to say. All else in this folder is told everywhere. */
import type { PlaceId } from '@game/content';
import type { Ending } from '@game/state';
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
  readonly endings: Readonly<Record<Ending, { readonly title: string; readonly who: Person; readonly said: string; readonly told: string; readonly voice?: VoiceId }>>;
}
const GISBORNE = {
  name: 'Gisborne', problem: 'Bare ground and a loan',
  opening: ['Mags Hale has left you Trufflewick: one hectare near Gisborne, a debt, and a notebook with the word PATIENT on the front.', 'You get one year to prepare the soil, then ten orchard years.'],
  voice: 'letter',
  mags: ['Gisborne. Clay, sun, wind off the bay. The soil is polite and says yes to everything.', 'Do not trust a soil that agrees with you too quickly.', 'I limed it, then I hurried. I have always been good at the first part.', 'The unsolved bit: how do you wait for something without looking at it every day?'],
  endings: {
    won: { title: 'The gate stands straight', who: 'okafor', voice: 'won', said: '“Cleared. In full. I had to look up the form.”', told: 'Trufflewick pays its way. In the notebook, under Mags’s last line on Gisborne, there is room for one of yours.' },
    short: { title: 'Still here', who: 'okafor', voice: 'short', said: '“It’s a lovely orchard. It’s also still partly mine.”', told: 'Ten years, and the trees are only getting started. The loan or the harvest was not there in time, but nobody has taken the sign down.' },
    fallow: { title: 'Fallow', who: 'pip', voice: 'fallow', said: '“The ground doesn’t mind, you know. It’s very good at waiting.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. The next spring a bare ring appears beneath the gate sign.' },
  },
} as const satisfies PlaceWords;
export const PLACE_WORDS: Readonly<Record<PlaceId, PlaceWords>> = {
  gisborne: GISBORNE,
  /** Its page and its endings are still to be written, and its letter has no recording yet. */
  plenty: {
    name: 'Bay of Plenty', problem: 'Old trees that nobody looked after', locked: 'Win at Gisborne once to open this gate',
    opening: ['Nobody has ever found a truffle in this orchard in the Bay of Plenty. The trees are grown, and nobody wrote down what is on their roots.', 'Test them, block by block. Rescue what you can, and start the rest again.'],
    mags: GISBORNE.mags, endings: GISBORNE.endings,
  },
};
