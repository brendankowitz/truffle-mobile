/** A market day in Quercy. Before the choice this is given everything but the rope's price, so there is nothing here that could tell it. */
import type { ReactElement, ReactNode } from 'react';
import { urlOf } from '@render/urls';
import { MARKET, OFFER, REGULARS, STREET, WHISTLE } from '../../story/quercy';
import { dollars, filled, kilos } from '../words';
import { Says, Sheet } from './Parts';
import './market.css';

export type StreetId = keyof typeof STREET;
/** What can be seen while the rope is up. */
export interface Day {
  /** Which market day of this winter it is, from one, and of how many. */
  readonly day: number; readonly days: number;
  /** Which one it is of the whole run, from one. The first two have a page before them. */
  readonly nth: number;
  readonly street: StreetId;
  readonly offer: { readonly level: keyof typeof OFFER; readonly price: number };
  readonly kg: number;
  /** What the basket brings at a nod, or at the price it was promised for. */
  readonly money: number;
  /** Baskets well sold so far. */
  readonly well: number;
  /** Whether this winter was sold beforehand. */
  readonly fixed: boolean;
}
/** And once it is down. */
export interface Dropped extends Omit<Day, 'fixed'> {
  readonly rope: number;
  /** `none` for whoever only watched, and in a winter that was sold beforehand. */
  readonly took: 'offer' | 'rope' | 'none';
  readonly verdict: 'well' | 'not' | 'light' | 'none';
  /** The loan is still there. */
  readonly owes: boolean;
}

/** Words that the story does not have yet. */
const SOON = { head: 'Market day {day} of {days} · {count} of 12 well sold', enough: 'Market day {day} of {days} · {count} well sold', offer: 'The offer', rope: 'The rope', took: 'You took it', better: 'Better', same: 'The same', each: 'a kilogram', on: 'Go on', look: 'To the street' } as const;
const LEAST = 1, GOAL = 12;
const headOf = ({ day, days, well }: Pick<Day, 'day' | 'days' | 'well'>): string => filled(well > GOAL ? SOON.enough : SOON.head, { day, days, count: well });

/** The street, which the title says in words. Until it is painted a drawing stands in for it: benches, and baskets on some of them. */
function Street({ street, down = false }: { readonly street: StreetId; readonly down?: boolean }): ReactElement {
  const url = urlOf(`quercy-street-${down ? 'down' : street}`), on = { few: [1, 8], some: [0, 2, 4, 7, 9, 11], many: [...Array(12).keys()] }[street];
  if (url !== '') return <img src={url} alt="" draggable={false} className="street" />;
  return (
    <svg viewBox="0 0 1050 600" preserveAspectRatio="xMidYMax slice" className="street" aria-hidden="true">
      <path d="M0 0h1050v600H0z" fill="#d9c79c" /><path d="M0 0h1050v150H0z" fill="#b98f63" />
      {[...Array(12).keys()].map((i) => <g key={i} transform={`translate(${30 + (i % 6) * 170} ${i < 6 ? 250 : 400})`}><path d="M-20 60h150v14H-20z" fill="#8a6a45" />{on.includes(i) && <><path d="M25-14h60v60H25z" fill="#5b6d7a" /><circle cx="55" cy="-40" r="26" fill="#5b6d7a" /><path d="M0 10h110l-14 50H14z" fill="#f4eedd" stroke="#231b18" strokeWidth="5" /></>}</g>)}
      {!down && <path d="M0 520q525 60 1050 0" stroke="#a83f24" strokeWidth="14" fill="none" />}
    </svg>
  );
}
const Foot = ({ children }: { readonly children: ReactNode }): ReactElement => <div className="choices foot">{children}</div>;

/** Before the first two market days of a run: what a basket well sold is, and what two regulars make of a high price. */
export function MarketEve({ nth, still, onward }: { readonly nth: 1 | 2; readonly still: boolean; readonly onward: () => void }): ReactElement {
  if (nth === 1) return (
    <Sheet title={WHISTLE.title} kicker={MARKET.name} name="day" step="eve">
      <Says who={WHISTLE.who} line={WHISTLE.told[0]} still={still} /><p>{WHISTLE.told[1]}</p><p className="goal" data-testid="aim">{MARKET.first}</p><p className="aside">{WHISTLE.truth}</p>
      <Foot><button type="button" data-testid="stand-by" onClick={onward}><b>{WHISTLE.button}</b></button></Foot>
    </Sheet>
  );
  return (
    <Sheet title={MARKET.name} name="day" step="eve">
      {REGULARS.filter(({ when }) => when === 'The second market day').map(({ who, said }) => <Says key={who} who={who} line={said} still={still} />)}
      <Foot><button type="button" data-testid="stand-by" onClick={onward}><b>{SOON.look}</b></button></Foot>
    </Sheet>
  );
}

/** The rope is up. */
export function MarketDay({ day, choose }: { readonly day: Day; readonly choose: (nod: boolean) => void }): ReactElement {
  const { street, offer, kg, money, fixed } = day, { buyer, said } = OFFER[offer.level], empty = kg <= 0;
  return (
    <Sheet title={STREET[street].today} kicker={headOf(day)} name="day" label={MARKET.name} step={`up ${day.nth}`}>
      <Street street={street} />
      <p data-testid="holds">{empty ? MARKET.empty : <>{filled(MARKET.holds, { kg: kilos(kg) })}{kg < LEAST && <> {MARKET.small}</>}</>}</p>
      {fixed && !empty ? <p className="murmur">{filled(MARKET.fixed, { money: dollars(money) })}</p> : <div><p>{buyer}</p><p className="murmur" data-testid="murmur">{filled(said, { price: dollars(offer.price) })}</p></div>}
      {/* Two buttons that look the same: a green one would be advice. */}
      <Foot>{empty || fixed ? <button type="button" data-testid="watch" onClick={() => { choose(false); }}><b>{MARKET.watch}</b></button> : <>
        <button type="button" data-testid="nod" onClick={() => { choose(true); }}><b>{MARKET.nod.label}</b><small>{filled(MARKET.nod.does, { money: dollars(money) })}</small></button>
        <button type="button" data-testid="wait" onClick={() => { choose(false); }}><b>{MARKET.wait.label}</b><small>{MARKET.wait.does}</small></button></>}</Foot>
    </Sheet>
  );
}

function Price({ name, price, other, mine }: { readonly name: string; readonly price: number; readonly other: number; readonly mine: boolean }): ReactElement {
  const best = Math.round(price) >= Math.round(other), same = Math.round(price) === Math.round(other);
  return <div className={best ? 'higher' : ''}><dt>{name}</dt><dd><b>{dollars(price)}</b> <small>{SOON.each}</small>{best && <small className="mark">{same ? SOON.same : SOON.better}</small>}{mine && <small className="mine">{SOON.took}</small>}</dd></div>;
}
/** The rope is down, and both prices stand side by side, whatever was chosen. */
export function RopeDown({ day, onward }: { readonly day: Dropped; readonly onward: () => void }): ReactElement {
  const { offer, rope, took, verdict, well, money, owes } = day, line = { offer: MARKET.rope.nodded, rope: MARKET.rope.waited, none: MARKET.rope.watched }[took];
  const title = { well: MARKET.well, light: MARKET.light, not: took === 'offer' ? MARKET.nodded : MARKET.waited, none: STREET[day.street].today }[verdict];
  return (
    <Sheet title={title} kicker={filled(MARKET.day, { day: day.day, days: day.days })} name="day" label={MARKET.name} step={`down ${day.nth}`}>
      <Street street={day.street} down />
      <dl className="prices"><Price name={SOON.offer} price={offer.price} other={rope} mine={took === 'offer'} /><Price name={SOON.rope} price={rope} other={offer.price} mine={took === 'rope'} /></dl>
      <p>{filled(line, { rope: dollars(rope), price: dollars(offer.price) })}{money > 0 && ` ${filled(MARKET.got, { money: dollars(money) })}`}</p>
      <p data-testid="count">{filled(well > GOAL ? MARKET.over : MARKET.goal, { count: well })}{well >= GOAL ? '' : '.'}{verdict === 'well' && well === GOAL && `. ${owes ? MARKET.owes : MARKET.done}`}</p>
      <Foot><button type="button" data-testid="onward" onClick={onward}><b>{SOON.on}</b></button></Foot>
    </Sheet>
  );
}
