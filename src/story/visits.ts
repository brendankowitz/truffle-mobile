/** The wild animals that come by. What each one does has a source, and says no more than that. */
import type { Kind } from '@game/content';

export interface KindWords { readonly name: string; /** With its article, inside a sentence. */ readonly a: string; /** What it is busy with. */ readonly doing: string; /** What it sits on in its pictures. A branch needs something to hold it up on the land. */ readonly on: 'ground' | 'branch' | 'post'; readonly fact: string; readonly source: { readonly name: string; readonly url: string } }
const birds = (page: string): KindWords['source'] => ({ name: 'New Zealand Birds Online', url: `https://www.nzbirdsonline.org.nz/species/${page}` });
/** What can be in a picture, as the marks are called in the rules. */
export const MARK_NAMES = { whole: 'All of it in the frame', facing: 'Facing you', doing: 'Busy', close: 'Close' } as const;
export const KIND_WORDS: Readonly<Record<Kind, KindWords>> = {
  fantail: { name: 'Fantail', a: 'a fantail', doing: 'Turning in the air after an insect', on: 'branch', fact: 'It takes insects that people stir up, and so it may follow you about.', source: { name: 'Department of Conservation', url: 'https://www.doc.govt.nz/nature/native-animals/birds/birds-a-z/fantail-piwakawaka' } },
  weka: { name: 'Weka', a: 'a weka', doing: 'Turning over leaves with its bill', on: 'ground', fact: 'It moves the leaves with its bill, never with its feet, to get at what lives there. It eats fruit, invertebrates, eggs, lizards and more.', source: birds('weka') },
  kereru: { name: 'Kererū', a: 'a kererū', doing: 'Eating a fruit', on: 'branch', fact: 'Large fruit goes down whole. No other bird does more to carry seeds from one patch of native forest to another.', source: birds('new-zealand-pigeon') },
  pukeko: { name: 'Pūkeko', a: 'a pūkeko', doing: 'Holding a shoot in its foot to eat', on: 'ground', fact: 'It cuts or digs up plants with its bill, and mostly holds them in its foot to eat, as a parrot does.', source: birds('pukeko') },
  kingfisher: { name: 'Kingfisher', a: 'a kingfisher', doing: 'Eating a beetle', on: 'post', fact: 'It waits hunched on a post or a wire until something moves below, and then it is a green streak. It seldom sits on the ground.', source: birds('sacred-kingfisher') },
  shelduck: { name: 'Paradise shelduck', a: 'a paradise shelduck', doing: 'Grazing', on: 'ground', fact: 'It lives on grass and clover. A pair keeps its own ground, most of them all year round.', source: birds('paradise-shelduck') },
  tui: { name: 'Tūī', a: 'a tūī', doing: 'Drinking from a flower', on: 'branch', fact: 'It likes nectar best, and may fly ten kilometres a day for it. Many flowers are pollinated by it on the way.', source: birds('tui') },
};
