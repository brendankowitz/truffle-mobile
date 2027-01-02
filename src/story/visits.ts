/** The wild animals that come by. What each one does has a source, and says no more than that. */
import type { Kind } from '@game/content';
import * as ROPED from './quercy';
import { TRAPPED } from './apart';
import { ANIMALS } from './manjimup';

export interface KindWords { readonly name: string; /** With its article, inside a sentence. */ readonly a: string; /** What it is busy with. */ readonly doing: string; /** What it sits on in its pictures. A branch needs something to hold it up on the land. */ readonly on: 'ground' | 'branch' | 'post'; readonly fact: string; readonly source: { readonly name: string; readonly url: string } }
const birds = (page: string): KindWords['source'] => ({ name: 'New Zealand Birds Online', url: `https://www.nzbirdsonline.org.nz/species/${page}` });
/** What can be in a picture, as the marks are called in the rules. */
export const MARK_NAMES = { whole: 'All of it in the frame', facing: 'Facing you', doing: 'Busy', close: 'Close' } as const;
/** For an animal of a place that nobody can come to. It is never met. */
const UNMET: KindWords = { name: '', a: '', doing: '', on: 'ground', fact: '', source: { name: '', url: '' } };
export const KIND_WORDS: Readonly<Record<Kind, KindWords>> = {
  fantail: { name: 'Fantail', a: 'a fantail', doing: 'Fanning its tail', on: 'branch', fact: 'It takes insects that people stir up, and so it may follow you about.', source: { name: 'Department of Conservation', url: 'https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka' } },
  weka: { name: 'Weka', a: 'a weka', doing: 'Turning over leaves with its bill', on: 'ground', fact: 'It moves the leaves with its bill, never with its feet, to get at what lives there. It eats fruit, invertebrates, eggs, lizards and more.', source: birds('weka') },
  kereru: { name: 'Kererū', a: 'a kererū', doing: 'Eating a fruit', on: 'branch', fact: 'It can swallow large fruit, which hardly any other bird in New Zealand can, and so it carries the seeds a long way.', source: { name: 'Department of Conservation', url: 'https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/nz-pigeon-kereru' } },
  pukeko: { name: 'Pūkeko', a: 'a pūkeko', doing: 'Holding a shoot in its foot to eat', on: 'ground', fact: 'It cuts or digs up plants with its bill, and mostly holds them in its foot to eat, as a parrot does.', source: birds('pukeko') },
  kingfisher: { name: 'Kingfisher', a: 'a kingfisher', doing: 'Looking down for something to eat', on: 'post', fact: 'It waits hunched on a wire or another high perch, and dives at its food as a green streak. It seldom sits on the ground.', source: birds('sacred-kingfisher') },
  shelduck: { name: 'Paradise shelduck', a: 'a pair of paradise shelducks', doing: 'Grazing', on: 'ground', fact: 'It lives on grass and clover. A pair keeps its own ground all year, but for the weeks when many gather to moult.', source: birds('paradise-shelduck') },
  tui: { name: 'Tūī', a: 'a tūī', doing: 'Drinking from a flower', on: 'branch', fact: 'It likes nectar best, and may fly more than ten kilometres a day for it. Many flowers are pollinated by it on the way.', source: birds('tui') },
  harrier: { name: 'Swamp harrier', a: 'a swamp harrier', doing: 'Gliding low, looking down', on: 'post', fact: 'It looks for food low over open land, with its wings held in a shallow V, and often sits on a fence post beside the road.', source: birds('swamp-harrier') },
  ...ANIMALS,
  ...ROPED.ANIMALS,
  ...TRAPPED?.ANIMALS ?? { vulture: UNMET, hare: UNMET, ibex: UNMET, redstart: UNMET, chough: UNMET, lark: UNMET },
};
