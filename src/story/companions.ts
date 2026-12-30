/** What the five are and what is said of them, and the hired dog's name beside them. What each is called is the player's to say. What each is like is in src/game/dog.ts, and the words here have to say it truly. */
import type { Companion } from '@game/content';

/** What they are, beside the name, wherever one is chosen. The short one is for a narrow button. */
export const KIND_NAMES: Readonly<Record<Companion, string>> = { mudge: 'kelpie cross', dachshund: 'dachshund', cavalier: 'Cavalier King Charles', beagle: 'beagle', piglet: 'piglet' };
export const KIND_SHORT: Readonly<Record<Companion, string>> = { mudge: 'Kelpie', dachshund: 'Dachshund', cavalier: 'Cavalier', beagle: 'Beagle', piglet: 'Piglet' };
export const HIRED = 'Biscotti';
/** A piglet is no dog, so some sentences have to say what goes looking. */
export const sortOf = (who: Companion | 'biscotti'): 'dog' | 'pig' => (who === 'piglet' ? 'pig' : 'dog');

interface Nature { readonly line: string; /** The same where everybody waits to be praised, as patient animals do. */ readonly patient?: string; /** With good lessons and with plain ones, and no more than one a season. A second one makes it shorter. */ readonly school: string }
const NATURES: Readonly<Record<Companion, Nature>> = {
  mudge: { line: 'Two big ears, four large feet. Slow to start, and nobody will trust you more.', school: 'Five or six seasons' },
  dachshund: { line: 'Short legs and a mind of its own. Learns fast, walks slowly, will not wait long.', patient: 'Short legs and a mind of its own. Learns fast, and walks slowly.', school: 'Four or five seasons' },
  cavalier: { line: 'Loves everybody at once. Waits for you nicely. A soft nose, and a short morning.', patient: 'Loves everybody at once. A soft nose, and a short morning.', school: 'Five or six seasons' },
  beagle: { line: 'A fine nose, and goes where that goes. Slow to learn, and will not wait long.', patient: 'A fine nose, and goes where that goes. Slow to learn.', school: 'Six or seven seasons' },
  piglet: { line: 'The best nose of all. Learns fast, will not wait for slow praise, and eats some of what it finds.', patient: 'The best nose of all. Learns fast, and eats some of what it finds.', school: 'Four or five seasons' },
};
export const natureOf = (who: Companion, patient: boolean): string => { const { line, patient: calm = line } = NATURES[who]; return patient ? calm : line; };
/** What may be left out behind it where there is little room. */
export const LESSONS = ', with a lesson in each';
export const schoolOf = (who: Companion): string => `${NATURES[who].school} to train`;
