/** A trap, until it is painted. */
import type { ReactElement } from 'react';
import type { Tally } from '@game/state';
import './traps.css';

const KNOTS: Readonly<Record<Tally, number>> = { none: 1, few: 2, many: 3 };

/** A trap with its flag, as it stands on the land. The flag has a knot for none, two for few and three for many, and is empty until a week has gone by. */
export const Trap = ({ tally }: { readonly tally: Tally | null }): ReactElement => (
  <svg className="trap" viewBox="0 0 34 30" aria-hidden="true">
    <path className="legs" d="M5 21 3 28M13 22v6M21 21l2 7" /><path className="lid" d="M2 20c1-7 21-7 22 0 0 3-22 3-22 0Z" />
    <path className="legs" d="M23 20V3" /><path className="flag" d="M23 3h10v11H23Z" />
    {tally !== null && Array.from({ length: KNOTS[tally] }, (_, i) => <circle key={i} className="knot" cx={28} cy={8.5 + (i - (KNOTS[tally] - 1) / 2) * 3.4} r={1.35} />)}
  </svg>
);
