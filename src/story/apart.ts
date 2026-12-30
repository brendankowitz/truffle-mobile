import type { FLOWN } from './flown';
import type * as Words from './manjimup';

/**
 * The words of the fourth orchard, for as long as nobody can come to it. `ORCHARDS=all npm run dev` puts them here, as it does the gate and the pictures: see `vite.config.ts`.
 * Without that nothing asks for them, so that not a word of them is in the game. What shows them has nothing to show then.
 */
export const SOUTH = null as (typeof Words & { readonly FLOWN: typeof FLOWN }) | null;
