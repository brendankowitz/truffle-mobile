import { Fragment, type ReactElement } from 'react';
import { PLACES, type Goal } from '@game/content';
import { flownBy } from '@game/box';
import { goodWinters } from '@game/money';
import { wellSold } from '@game/rope';
import type { Entry, GameState } from '@game/state';
import { ROPED } from '../../story/apart';
import { FLOWN } from '../../story/flown';
import * as SOUTH from '../../story/manjimup';
import { dollars, filled, kilos } from '../words';
import type { Profile } from '../../progress/profile';
import { flownIn } from './Flown';
import { Sheet } from './Parts';
import { StarList } from './Stars';

export const Entries = ({ news }: { readonly news: readonly Entry[] }): ReactElement => <table className="entries"><tbody>{news.map(({ what, amount }) => <tr key={what}><th scope="row">{what}</th><td className={amount < 0 ? '' : 'green'}>{amount > 0 ? '+' : ''}{dollars(amount)}</td></tr>)}</tbody></table>;
/** Money that is neither in nor out, though it changes what is left. A save from before the ledger kept what was borrowed has none. */
const moved = (borrowed: number, repaid: number): string => [borrowed > 0 ? `Borrowed ${dollars(borrowed)}` : '', repaid > 0 ? `${borrowed > 0 ? 'repaid' : 'Repaid'} ${dollars(repaid)}` : ''].filter((part) => part !== '').join(', ');
export function Ledger({ state, profile, close }: { readonly state: GameState; readonly profile: Profile; readonly close: () => void }): ReactElement {
  // The winters that count are marked where they are part of the goal.
  const goal: Goal = PLACES[state.place].goal, least = goal.kind === 'winters' ? goal.kg : Infinity;
  return (
    <Sheet title="The ledger" name="ledger">
      <table className="years"><thead><tr><th scope="col">Year</th><th scope="col">{state.box === null ? 'kg' : FLOWN.winter}</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Left</th></tr></thead>
        <tbody>{state.years.map(({ year, kg: dug, income, costs, borrowed, repaid, cash }, i) => { const kg = state.box === null ? dug : flownIn(state, year), now = i === state.years.length - 1, left = now ? state.cash : cash; return <Fragment key={year}><tr className={now ? 'now' : ''}><th scope="row">{year}</th><td>{kg >= least && <><i aria-hidden="true">✓</i><span className="unseen">Counts: </span></>}{kg > 0 ? kilos(kg) : ''}</td><td>{dollars(income)}</td><td>{dollars(costs)}</td><td className={left < 0 ? 'red' : ''}>{dollars(left)}</td></tr>{(borrowed > 0 || repaid > 0) && <tr className={`moved ${now ? 'now' : ''}`}><td colSpan={5}>{moved(borrowed, repaid)}</td></tr>}</Fragment>; })}</tbody></table>
      {goal.kind === 'winters' && <p data-testid="winters"><b>{goodWinters(state)} of {goal.times}</b> winters of {goal.kg} kg or more.</p>}
      {goal.kind === 'flown' && <p data-testid="flying"><b>{filled(SOUTH.BOX.goal, { kg: kilos(flownBy(state)) })}</b></p>}
      {goal.kind === 'sold' && <p data-testid="baskets"><b>{filled(wellSold(state) > goal.times ? ROPED?.MARKET.over ?? '' : ROPED?.MARKET.goal ?? '', { count: wellSold(state) })}</b></p>}
      <p className="aside">A year that ends below zero is a strike. Two in a row, and the bank steps in.</p>
      {state.news.length > 0 && <><h3>This season</h3><Entries news={state.news} /></>}
      <StarList profile={profile} state={state} />
      <button type="button" className="go whole" onClick={close}>Close</button>
    </Sheet>
  );
}
