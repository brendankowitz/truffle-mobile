/** How the five are called and what is said of them, and the hired dog's name beside them. What each is like is in src/game/dog.ts, and the words here have to say it truly. */
import { COMPANION_NAMES } from '@game/cards';
import type { Companion } from '@game/content';

/** By name, inside a sentence, and at the start of one. A piglet is no dog, so what they are is said too. */
export interface Called { readonly name: string; readonly the: string; readonly The: string; readonly kind: 'dog' | 'pig' }
const named = (name: string): Called => ({ name, the: name, The: name, kind: 'dog' }), oneOf = (name: string, kind: Called['kind'] = 'dog'): Called => ({ name, the: `the ${name.toLowerCase()}`, The: `The ${name.toLowerCase()}`, kind });
export const CALLED: Readonly<Record<Companion | 'biscotti', Called>> = {
  mudge: named(COMPANION_NAMES.mudge), dachshund: oneOf(COMPANION_NAMES.dachshund), cavalier: oneOf(COMPANION_NAMES.cavalier), beagle: oneOf(COMPANION_NAMES.beagle), piglet: oneOf(COMPANION_NAMES.piglet, 'pig'), biscotti: named('Biscotti'),
};

interface Nature { readonly line: string; /** The same where everybody waits to be praised, as patient animals do. */ readonly patient?: string; /** With good lessons and with plain ones, and no more than one a season. A second one makes it shorter. */ readonly school: string }
const NATURES: Readonly<Record<Companion, Nature>> = {
  mudge: { line: 'Two big ears, four large feet. Slow to start, and nobody will trust you more.', school: 'Five or six seasons' },
  dachshund: { line: 'Short legs and a mind of its own. Learns fast, walks slowly, will not wait long.', patient: 'Short legs and a mind of its own. Learns fast, and walks slowly.', school: 'Four or five seasons' },
  cavalier: { line: 'Loves everybody at once. Waits for you nicely. A soft nose, and a short morning.', patient: 'Loves everybody at once. A soft nose, and a short morning.', school: 'Five or six seasons' },
  beagle: { line: 'A fine nose, and goes where that goes. Slow to learn, and will not wait long.', patient: 'A fine nose, and goes where that goes. Slow to learn.', school: 'Six or seven seasons' },
  piglet: { line: 'The best nose of all. Learns fast, will not wait for slow praise, and eats some of what it finds.', patient: 'The best nose of all. Learns fast, and eats some of what it finds.', school: 'Four or five seasons' },
};
export const natureOf = (who: Companion, patient: boolean): string => { const { line, patient: calm = line } = NATURES[who]; return patient ? calm : line; };
export const schoolOf = (who: Companion): string => `${NATURES[who].school} to train, with a lesson in each.`;
