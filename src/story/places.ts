/** What a place has of its own to say. All else in this folder is told everywhere. */
import type { PlaceId } from '@game/content';
import type { Ending } from '@game/state';
import type { Person } from './people';
import type { VoiceId } from './voices';

export interface PlaceWords {
  /** The letter that opens a run, and the recording that reads it. */
  readonly opening: readonly string[]; readonly voice: VoiceId;
  /** Mags Hale's page on it, from the notebook called Patient Ground. */
  readonly mags: readonly string[];
  readonly endings: Readonly<Record<Ending, { readonly title: string; readonly who: Person; readonly said: string; readonly told: string }>>;
}
export const PLACE_WORDS: Readonly<Record<PlaceId, PlaceWords>> = {
  gisborne: {
    opening: ['Mags Hale has left you Trufflewick: one hectare near Gisborne, a debt, and a notebook with the word PATIENT on the front.', 'You get one year to prepare the soil, then ten orchard years.'],
    voice: 'letter',
    mags: ['Gisborne. Clay, sun, wind off the bay. The soil is polite and says yes to everything.', 'Do not trust a soil that agrees with you too quickly.', 'I limed it, then I hurried. I have always been good at the first part.', 'The unsolved bit: how do you wait for something without looking at it every day?'],
    endings: {
      won: { title: 'The gate stands straight', who: 'okafor', said: '“Cleared. In full. I had to look up the form.”', told: 'Trufflewick pays its way. In the notebook, under Mags’s last line on Gisborne, there is room for one of yours.' },
      short: { title: 'Still here', who: 'okafor', said: '“It’s a lovely orchard. It’s also still partly mine.”', told: 'Ten years, and the trees are only getting started. The loan or the harvest was not there in time, but nobody has taken the sign down.' },
      fallow: { title: 'Fallow', who: 'pip', said: '“The ground doesn’t mind, you know. It’s very good at waiting.”', told: 'The bank sells the land. You keep the animals, the notebook and the good boots. The next spring a bare ring appears beneath the gate sign.' },
    },
  },
};
