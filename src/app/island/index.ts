/** All that the game asks for of the evening on the island, in one piece that comes when somebody goes there. */
import { Evening, type Lent } from './Evening';

export { View } from './View';
export const begin = (lent: Lent): Evening => new Evening(lent);
