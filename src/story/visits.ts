/** The wild animals that come by. What each one does has a source, and says no more than that. */
import type { Kind } from '@game/content';

export interface KindWords { readonly name: string; /** With its article, inside a sentence. */ readonly a: string; /** What it is busy with. */ readonly doing: string; readonly source: { readonly name: string; readonly url: string } }
const birds = (page: string): KindWords['source'] => ({ name: 'New Zealand Birds Online', url: `https://www.nzbirdsonline.org.nz/species/${page}` });
export const KIND_WORDS: Readonly<Record<Kind, KindWords>> = {
  fantail: { name: 'Fantail', a: 'a fantail', doing: 'Turning in the air after an insect', source: { name: 'Department of Conservation', url: 'https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka' } },
  weka: { name: 'Weka', a: 'a weka', doing: 'Turning over leaves with its bill', source: birds('weka') },
  ruru: { name: 'Ruru', a: 'a ruru', doing: 'Eating a moth', source: birds('morepork') },
  kereru: { name: 'Kererū', a: 'a kererū', doing: 'Reaching for a fruit', source: birds('new-zealand-pigeon') },
  pukeko: { name: 'Pūkeko', a: 'a pūkeko', doing: 'Holding a shoot in its foot to eat', source: birds('pukeko') },
  tui: { name: 'Tūī', a: 'a tūī', doing: 'Drinking from a flower', source: birds('tui') },
};
