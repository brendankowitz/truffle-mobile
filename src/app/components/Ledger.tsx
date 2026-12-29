import { Fragment, type ReactElement } from 'react';
import type { Entry, GameState } from '@game/state';
import { dollars, kilos } from '../words';
import type { Profile } from '../../progress/profile';
import { Sheet } from './Parts';
import { StarList } from './Stars';

export const Entries = ({ news }: { readonly news: readonly Entry[] }): ReactElement => <table className="entries"><tbody>{news.map(({ what, amount }) => <tr key={what}><th scope="row">{what}</th><td className={amount < 0 ? '' : 'green'}>{amount > 0 ? '+' : ''}{dollars(amount)}</td></tr>)}</tbody></table>;
/** Money that is neither in nor out, though it changes what is left. A save from before the ledger kept what was borrowed has none. */
const moved = (borrowed: number, repaid: number): string => [borrowed > 0 ? `Borrowed ${dollars(borrowed)}` : '', repaid > 0 ? `${borrowed > 0 ? 'repaid' : 'Repaid'} ${dollars(repaid)}` : ''].filter((part) => part !== '').join(', ');
export function Ledger({ state, profile, close }: { readonly state: GameState; readonly profile: Profile; readonly close: () => void }): ReactElement {
  return (
    <Sheet title="The ledger" name="ledger">
      <table className="years"><thead><tr><th scope="col">Year</th><th scope="col">kg</th><th scope="col">In</th><th scope="col">Out</th><th scope="col">Left</th></tr></thead>
        <tbody>{state.years.map(({ year, kg, income, costs, borrowed, repaid, cash }, i) => { const now = i === state.years.length - 1, left = now ? state.cash : cash; return <Fragment key={year}><tr className={now ? 'now' : ''}><th scope="row">{year}</th><td>{kg > 0 ? kilos(kg) : ''}</td><td>{dollars(income)}</td><td>{dollars(costs)}</td><td className={left < 0 ? 'red' : ''}>{dollars(left)}</td></tr>{(borrowed > 0 || repaid > 0) && <tr className={`moved ${now ? 'now' : ''}`}><td colSpan={5}>{moved(borrowed, repaid)}</td></tr>}</Fragment>; })}</tbody></table>
      <p className="aside">A year that ends below zero is a strike. Two in a row, and the bank steps in.</p>
      {state.news.length > 0 && <><h3>This season</h3><Entries news={state.news} /></>}
      <StarList profile={profile} state={state} />
      <button type="button" className="go whole" onClick={close}>Close</button>
    </Sheet>
  );
}
