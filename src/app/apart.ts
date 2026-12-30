import type { Evening, Lent } from './island/Evening';
import type { View } from './island/View';

/**
 * How the evening on the island is played, for as long as nobody can come to it. `ISLAND=yes npm run dev` puts it here, as it does the picture: see `src/render/apart.ts` and `vite.config.ts`.
 * Without that nothing asks for it, so that neither its code nor a word of it is in the game.
 */
export const ISLAND: (() => Promise<{ readonly begin: (lent: Lent) => Evening; readonly View: typeof View }>) | null = null;
