/** The market days at the end of a run in Quercy: what each kind of street did, and what the player did in it. */
import type { ReactElement } from 'react';
import { KNEW, STREET, type OFFER } from '../../story/quercy';
import { filled } from '../words';
import type { StreetId } from './MarketDay';
import './market.css';

/** A market day with a basket that the player sold. Days without one, and a winter that was sold beforehand, are left out by whoever makes the list. */
export interface Sold { readonly street: StreetId; readonly level: keyof typeof OFFER; readonly waited: boolean; /** Whether the rope brought more, and whether the player took the lower of the two. Where both were the same, neither. */ readonly rope: boolean; readonly wrong: boolean }
const STREETS = Object.keys(STREET) as StreetId[], GOAL = 12;
const told = (words: { readonly none?: string; readonly one: string; readonly more: string }, count: number, more: Readonly<Record<string, string>> = {}): string => filled(count === 0 ? words.none ?? '' : count === 1 ? words.one : words.more, { ...more, count });

export function KnewOfRope({ sold, well }: { readonly sold: readonly Sold[]; readonly well: number }): ReactElement {
  const { market } = KNEW, high = sold.filter(({ level, waited, wrong }) => level === 'high' && !waited && wrong).length, missed = sold.some(({ wrong }) => wrong);
  const end = [told(market.high, high), ...well < GOAL ? [told(market.short, GOAL - well), market.could] : missed ? [market.met] : []].filter((line) => line !== '');
  return (
    <>
      <h3>{market.title}</h3>
      <ul className="streets" data-testid="knew-rope">{STREETS.map((street) => {
        const days = sold.filter((one) => one.street === street); if (days.length === 0) return null;
        return <li key={street}>{[told(market.days, days.length, { street: STREET[street].name }), told(market.waits, days.filter(({ waited }) => waited).length), told(market.rope, days.filter(({ rope }) => rope).length)].join(' ')}</li>;
      })}</ul>
      {end.length > 0 && <p data-testid="knew-end">{end.join(' ')}</p>}
    </>
  );
}
