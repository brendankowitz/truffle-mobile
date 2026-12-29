/** The three stars of an orchard. What each is for is told with the numbers of its place, in `src/app/words.ts`. */
import type { Star } from '@game/stars';

export const STAR_NAMES: Readonly<Record<Star, string>> = { early: 'Early', full: 'Full', small: 'Small' };
export const STARS_LINE = 'For whoever wants more than the win. Each is kept for good, and no run has to bring all three.';
