/** The traps in the panels, as they stand on the land. */
import type { ReactElement } from 'react';
import type { Tally } from '@game/state';
import { Picture } from './Parts';
import './traps.css';

const KNOTS: Readonly<Record<Tally, number>> = { none: 1, few: 2, many: 3 };

/** The cloth of a trap has a knot for none, two for few and three for many, and by itself it can be told in a small place too. Until a week has gone by there is nothing to read, and the whole trap is shown. */
export const Trap = ({ tally }: { readonly tally: Tally | null }): ReactElement => <Picture name={tally === null ? 'teruel-trap-0' : `teruel-flag-${String(KNOTS[tally])}`} className={tally === null ? 'trap whole' : 'trap'} />;
