/** The wild animals that come by. What each one does has a source, and says no more than that. */
import type { Kind } from '@game/content';

export interface KindWords { readonly name: string; /** With its article, inside a sentence. */ readonly a: string; /** What it is busy with. */ readonly doing: string; readonly fact: string; readonly game?: string; readonly source: { readonly name: string; readonly url: string } }
const birds = (page: string): KindWords['source'] => ({ name: 'New Zealand Birds Online', url: `https://www.nzbirdsonline.org.nz/species/${page}` });
/** What can be in a picture, as the marks are called in the rules. */
export const MARK_NAMES = { whole: 'All of it in the frame', facing: 'Facing you', doing: 'Busy', close: 'Close' } as const;
export const KIND_WORDS: Readonly<Record<Kind, KindWords>> = {
  fantail: { name: 'Fantail', a: 'a fantail', doing: 'Turning in the air after an insect', fact: 'It takes insects that people stir up, and so it may follow you about.', source: { name: 'Department of Conservation', url: 'https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka' } },
  weka: { name: 'Weka', a: 'a weka', doing: 'Turning over leaves with its bill', fact: 'It moves the leaves with its bill, never with its feet, to get at what lives there. It eats fruit, invertebrates, eggs, lizards and more.', source: birds('weka') },
  ruru: { name: 'Ruru', a: 'a ruru', doing: 'Eating a moth', fact: 'It hunts small animals, large moths and wētā among them. It is seen most often near street lights, where the moths are.', game: 'Here it is about by day, as you are.', source: birds('morepork') },
  kereru: { name: 'Kererū', a: 'a kererū', doing: 'Reaching for a fruit', fact: 'Large fruit goes down whole. No other bird does more to carry seeds from one patch of native forest to another.', source: birds('new-zealand-pigeon') },
  pukeko: { name: 'Pūkeko', a: 'a pūkeko', doing: 'Holding a shoot in its foot to eat', fact: 'It cuts or digs up plants with its bill, and mostly holds them in its foot to eat, as a parrot does.', source: birds('pukeko') },
  tui: { name: 'Tūī', a: 'a tūī', doing: 'Drinking from a flower', fact: 'It likes nectar best, and may fly ten kilometres a day for it. Many flowers are pollinated by it on the way.', source: birds('tui') },
};
