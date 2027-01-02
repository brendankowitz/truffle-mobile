/** A market day behind the rope. Before the choice this is given everything but the rope's price, so there is nothing here that could tell it. */
import type { ReactElement, ReactNode } from 'react';
import { PLACES, STREET as RULES, type Goal, type PlaceId } from '@game/content';
import type { Murmur, Street as Baskets } from '@game/state';
import { pictureOf, urlOf } from '@render/urls';
import * as ROPED from '../../story/quercy';
import { dollars, filled } from '../words';
import { Face, Picture, Says, Sheet } from './Parts';
import './market.css';

/** What Gaston makes of a basket. He goes by its grade alone, and so he is no hint about the rope. */
export type Nose = 'good' | 'fair' | 'poor';
export const noseFor = (quality: number): Nose => (quality >= RULES.nose.good ? 'good' : quality >= RULES.nose.fair ? 'fair' : 'poor');

/** What can be seen while the rope is up. */
export interface Seen {
  readonly place: PlaceId;
  /** Which market day of this winter it is, from one. */
  readonly day: number;
  readonly street: Baskets;
  /** The buyer's, or Sterling's price in a winter that was sold beforehand. */
  readonly offer: { readonly level: Murmur; readonly price: number };
  readonly kg: number;
  /** What lies beside it and nobody buys. */
  readonly past: number;
  /** What Gaston makes of it. */
  readonly nose: Nose;
  /** What the basket brings at a nod, and afterwards what it did bring. */
  readonly money: number;
  /** Baskets well sold so far. */
  readonly well: number;
  /** The harvest ends with it, though somebody could still go out: whoever ends the season with truffle in the basket has this day first. */
  readonly ends: boolean;
}
/** And once it is down. */
export interface Dropped extends Omit<Seen, 'ends' | 'past' | 'nose'> {
  readonly rope: number;
  /** `none` for whoever only watched. */
  readonly took: 'offer' | 'rope' | 'sterling' | 'none';
  /** `light` for the better price in a basket too small to count. */
  readonly verdict: 'well' | 'not' | 'light' | 'none';
  /** The loan is still there. */
  readonly owes: boolean;
  /** What a regular has a word about: the first market day of a run, or the first basket of it that was not well sold. */
  readonly remark: 'day' | 'wrong' | null;
  /** The harvest is over with it, and the season is not yet. */
  readonly last: boolean;
}

/** To ten grams, so that kilograms times the price can be checked by eye. */
export const toTheGram = (kg: number): string => kg.toFixed(2);
/** How many baskets the place asks for. */
export const askedAt = (place: PlaceId): number => { const goal: Goal = PLACES[place].goal; return goal.kind === 'sold' ? goal.times : 0; };
const saidOn = (when: string): typeof ROPED['REGULARS'] => ROPED.REGULARS.filter((one) => one.when === when);
/** How many baskets are well sold by now. */
const countOf = ({ MARKET }: typeof ROPED, { well, place }: Dropped): string => `${filled(well > askedAt(place) ? MARKET.over : MARKET.goal, { count: well })}.`;

/** What the street is drawn in, by how many baskets stand there. Once the rope has dropped one sees it from nearer, and it still holds as many as before. */
const STREETS: Readonly<Record<Baskets, { readonly before: string; readonly after: string }>> = {
  few: { before: 'street-few', after: 'street-down-few' }, some: { before: 'street-some', after: 'street-down' }, many: { before: 'street-many', after: 'street-down-many' },
};
/** The street, which the title says in words. Until it is painted a drawing stands in for it: benches, and baskets on some of them. */
function Street({ place, street, down = false }: { readonly place: PlaceId; readonly street: Baskets; readonly down?: boolean }): ReactElement {
  const url = urlOf(pictureOf(place, STREETS[street][down ? 'after' : 'before'])), on = { few: [1, 8], some: [0, 2, 4, 7, 9, 11], many: [...Array(12).keys()] }[street];
  if (url !== '') return <img src={url} alt="" draggable={false} className={`street ${down ? 'down' : ''}`} />;
  return (
    <svg viewBox="0 0 1050 600" preserveAspectRatio="xMidYMax slice" className="street" aria-hidden="true">
      <path d="M0 0h1050v600H0z" fill="#d9c79c" /><path d="M0 0h1050v150H0z" fill="#b98f63" />
      {[...Array(12).keys()].map((i) => <g key={i} transform={`translate(${30 + (i % 6) * 170} ${i < 6 ? 250 : 400})`}><path d="M-20 60h150v14H-20z" fill="#8a6a45" />{on.includes(i) && <><path d="M25-14h60v60H25z" fill="#5b6d7a" /><circle cx="55" cy="-40" r="26" fill="#5b6d7a" /><path d="M0 10h110l-14 50H14z" fill="#f4eedd" stroke="#231b18" strokeWidth="5" /></>}</g>)}
      {!down && <path d="M0 520q525 60 1050 0" stroke="#a83f24" strokeWidth="14" fill="none" />}
    </svg>
  );
}
/** From how many kilograms the basket looks full. Below what counts there is hardly anything in it. */
const FULL = 5;
export const basketOf = (kg: number): 'empty' | 'low' | 'half' | 'full' => (kg <= 0 ? 'empty' : kg < RULES.least ? 'low' : kg < FULL ? 'half' : 'full');
/** A picture that is left out until it is painted. */
const Painted = ({ name, place, className }: { readonly name: string; readonly place: PlaceId; readonly className: string }): ReactElement | null => (urlOf(pictureOf(place, name)) === '' ? null : <Picture name={name} place={place} className={className} />);
const Foot = ({ children }: { readonly children: ReactNode }): ReactElement => <div className="choices foot">{children}</div>;

/** Before the first two market days of a run: what a basket well sold is, and what two regulars make of a high price. */
export function MarketEve({ nth, still, onward }: { readonly nth: 1 | 2; readonly still: boolean; readonly onward: () => void }): ReactElement | null {
  const { MARKET, SECOND, WHISTLE } = ROPED;
  if (nth === 1) return (
    <Sheet title={WHISTLE.title} kicker={MARKET.name} name="day" step="eve">
      <Says who={WHISTLE.who} line={WHISTLE.told[0]} still={still} /><p>{WHISTLE.told[1]}</p><p className="goal" data-testid="aim">{MARKET.first}</p><p className="aside">{WHISTLE.truth}</p>
      <Foot><button type="button" data-testid="stand-by" onClick={onward}><b>{WHISTLE.button}</b></button></Foot>
    </Sheet>
  );
  return (
    <Sheet title={SECOND.title} kicker={MARKET.name} name="day" step="eve">
      <p>{SECOND.told}</p>{saidOn('The second market day').map(({ who, said }) => <Says key={who} who={who} line={said} still={still} />)}
      <Foot><button type="button" data-testid="stand-by" onClick={onward}><b>{SECOND.button}</b></button></Foot>
    </Sheet>
  );
}

/** The rope is up. */
export function MarketDay({ day, still, choose }: { readonly day: Seen; readonly still: boolean; readonly choose: (nod: boolean) => void }): ReactElement | null {
  const { GASTON, MARKET, OFFER, STREET } = ROPED, { place, street, offer, kg, past, nose, money, well, ends } = day, { buyer, said } = OFFER[offer.level], empty = kg <= 0, beside = past >= 0.05, murmur = filled(said, { price: dollars(offer.price) });
  return (
    <Sheet title={STREET[street].today} kicker={filled(well > askedAt(place) ? MARKET.top.over : MARKET.top.so, { day: day.day, count: well })} name="day" label={MARKET.name} step={`up ${day.day}`}>
      <Street place={place} street={street} />
      {ends && <p className="goal" data-testid="ends">{MARKET.ends.first}</p>}
      <div className="beside"><Painted name={`basket-${basketOf(kg)}`} place={place} className="basket" /><p data-testid="holds" className={beside ? 'more' : ''}>{empty ? beside ? filled(MARKET.unfit, { kg: toTheGram(past) }) : MARKET.empty : [filled(MARKET.holds, { kg: toTheGram(kg) }), ...kg < RULES.least ? [MARKET.small] : [], ...beside ? [filled(MARKET.beside, { kg: toTheGram(past) })] : []].join(' ')}</p></div>
      {!empty && <div className="beside nose"><Painted name={`gaston-${nose === 'good' ? 'nose' : 'lie'}`} place={place} className="gaston" /><p data-testid="nose">{GASTON[nose]}</p></div>}
      {/* The face goes by the offer alone, as the words do. */}
      <div className="beside">{urlOf(`face-buyer-${offer.level}-look`) !== '' && <Face who={`buyer-${offer.level}`} line={murmur} still={still} small />}<div><p>{buyer}</p><p className="murmur" data-testid="murmur">{murmur}</p></div></div>
      {/* Two buttons that look the same: a green one would be advice. */}
      <Foot>{empty ? <button type="button" data-testid="watch" onClick={() => { choose(false); }}><b>{MARKET.watch}</b></button> : <>
        <button type="button" data-testid="nod" onClick={() => { choose(true); }}><Painted name="icon-nod" place={place} className="sign" /><b>{MARKET.nod.label}</b><small>{filled(MARKET.nod.does, { money: dollars(money) })}</small></button>
        <button type="button" data-testid="wait" onClick={() => { choose(false); }}><Painted name="icon-rope" place={place} className="sign" /><b>{MARKET.wait.label}</b><small>{MARKET.wait.does}</small></button></>}</Foot>
    </Sheet>
  );
}

function Price({ words: { MARKET }, name, price, other, mark }: { readonly words: typeof ROPED; readonly name: string; readonly price: number; readonly other: number; readonly mark: string }): ReactElement {
  const best = Math.round(price) > Math.round(other), [, each = ''] = MARKET.boxes.each.split('{price}');
  return <div className={best ? 'higher' : ''}><dt>{name}</dt><dd><b>{dollars(price)}</b> <small className="each">{each.trim()}</small>{best && <small className="mark">{MARKET.marks.better}</small>}{mark !== '' && <small className="mine">{mark}</small>}</dd></div>;
}
/** The rope is down, and both prices stand side by side, whatever was chosen. */
export function RopeDown({ day, onward }: { readonly day: Dropped; readonly onward: () => void }): ReactElement | null {
  const { MARKET } = ROPED, { place, offer, rope, took, verdict, well, money, owes, remark, last } = day, { boxes, marks } = MARKET, same = Math.round(offer.price) === Math.round(rope);
  const line = { offer: MARKET.rope.nodded, rope: MARKET.rope.waited, sterling: MARKET.fixedRope, none: MARKET.rope.watched }[took];
  const title = { well: MARKET.well, light: same ? MARKET.even : MARKET.light, not: took === 'rope' ? MARKET.waited : MARKET.nodded, none: MARKET.only }[verdict];
  return (
    <Sheet title={title} kicker={`${MARKET.name} · ${ROPED.STREET[day.street].name}`} name="day" label={MARKET.name} step={`down ${day.day}`}>
      <Street place={place} street={day.street} down />
      <dl className="prices"><Price words={ROPED} name={took === 'sterling' ? boxes.sterling : boxes.offer} price={offer.price} other={rope} mark={took === 'sterling' ? marks.agreed : took === 'offer' ? marks.took : ''} /><Price words={ROPED} name={boxes.rope} price={rope} other={offer.price} mark={took === 'rope' ? marks.took : ''} /></dl>
      {same && <p className="same">{marks.same}</p>}
      {took === 'sterling' && <p>{filled(MARKET.fixed, { money: dollars(money) })}</p>}
      <p>{filled(line, { rope: dollars(rope), price: dollars(offer.price) })}{money > 0 && took !== 'sterling' && ` ${filled(MARKET.got, { money: dollars(money) })}`}</p>
      <p data-testid="count">{verdict === 'well' && well === askedAt(place) ? owes ? MARKET.owes : MARKET.done : countOf(ROPED, day)}</p>
      {remark !== null && saidOn(remark === 'day' ? 'The first market day' : 'The first basket that was not well sold').map(({ who, said }) => <Says key={who} who={who} line={said} still />)}
      {last && <p className="goal" data-testid="ended">{MARKET.ends.after}</p>}
      <Foot><button type="button" data-testid="onward" onClick={onward}><b>{MARKET.button}</b></button></Foot>
    </Sheet>
  );
}
