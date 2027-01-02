import type { ReactElement } from 'react';
import { flownBy } from '@game/box';
import { goalKgOf, CONTRACTS, PLACES, RATINGS, SALE, seasonOf, type Goal, type Place } from '@game/content';
import { earned, creditLeft, runway, seasonCosts } from '@game/money';
import { kiloPrice } from '@game/price';
import { wellSold } from '@game/rope';
import type { GameState } from '@game/state';
import { FLOWN } from '../../story/flown';
import type { Game } from '../Game';
import { count, dollars, filled } from '../words';
import { useSlipsWhen } from './useSlips';
import { Picks } from './Picks';

export function Bank({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const aim: Goal = PLACES[state.place].goal, abroad = (PLACES[state.place] as Place).box?.abroad;
  const credit = creditLeft(state), { upkeep, interest, dog } = seasonCosts(state), left = runway(state), lend = Math.min(2_000, credit), pay = [2_000, 10_000].filter((amount) => amount < Math.min(state.loan, state.cash)), whole = Math.min(state.loan, Math.max(0, state.cash));
  // The dock hangs from the bottom, so what is left of the buttons moves down to where the finger is.
  useSlipsWhen(`${lend > 0} ${pay.join()} ${state.loan > 0} ${state.owed > 0}`);
  return (
    <div className="bank">
      <dl>
        <div><dt>Loan</dt><dd>{dollars(state.loan)}</dd></div><div><dt>Rating</dt><dd>{state.rating}, {(RATINGS[state.rating].rate * 100).toFixed(1).replace('.0', '')}% a year</dd></div>
        <div><dt>Each season</dt><dd>{dollars(upkeep + interest + dog)}</dd></div><div><dt>Lasts</dt><dd className={left !== null && left <= 3 ? 'red' : ''}>{left === null ? 'Over two years' : count(left, 'season')}</dd></div>
      </dl>
      {/* Above the loan, which can be five buttons: a promise below the edge of a small screen would look like no choice at all. */}
      {seasonOf(state.season) === 'autumn' && state.rope === null && (state.season > 12 || state.bestKg > 0) && (
        <div className="contract"><p><b>Promise the restaurants</b> <small>{abroad !== undefined ? filled(FLOWN.bank, { rest: Math.round(abroad * 100), fine: SALE.penalty * 100 }) : `They pay the full price, the broker ${SALE.broker * 100}%. Each kilo you miss costs ${SALE.penalty * 100}%.`}</small></p>
          <Picks name="Kilograms to promise" of={CONTRACTS} chosen={state.signed} pick={(kg) => { game.do({ type: 'sign', kg }); game.sound('tap'); }}>{(kg) => <b>{kg === 0 ? 'None' : kg}</b>}</Picks></div>
      )}
      <div className="row">
        <button type="button" className="go dim" data-testid="borrow" disabled={lend <= 0} onClick={() => { game.do({ type: 'borrow', amount: lend }); }}>{lend > 0 ? `Borrow ${dollars(lend)}` : 'Borrow'}<small>{credit > 0 ? `Up to ${dollars(credit)}` : 'No credit left'}</small></button>
        {pay.map((amount) => <button key={amount} type="button" className="go dim" onClick={() => { game.do({ type: 'repay', amount }); }}>Repay {dollars(amount)}</button>)}
        {state.loan > 0 && <button type="button" className={`go ${(aim.kind === 'flown' ? flownBy(state) >= aim.kg : aim.kind === 'sold' ? wellSold(state) >= aim.times : goalKgOf(state.place) === null ? earned(state) >= 0 : state.bestKg >= (goalKgOf(state.place) ?? 0)) ? '' : 'dim'}`} data-testid="repay" disabled={whole <= 0} onClick={() => { game.do({ type: 'repay', amount: whole }); }}>{whole >= state.loan ? 'Clear the loan' : 'Repay all you have'}{whole > 0 && <small>{dollars(whole)}</small>}</button>}
        {state.owed > 0 && <button type="button" className="go" disabled={state.cash < state.owed} onClick={() => { game.do({ type: 'repayFerris' }); }}>Buy back the caravan<small>{dollars(state.owed)}</small></button>}
      </div>
      {seasonOf(state.season) === 'winter' && state.rope === null && <p className="aside">Black truffle fetches {dollars(kiloPrice(state))} a kilo this winter.{state.signed > 0 ? ` You promised ${state.signed} kg.` : ''}</p>}
    </div>
  );
}
