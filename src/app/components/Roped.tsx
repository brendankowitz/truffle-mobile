/** What the rules say of the rope and the gale, for the pages that show it. The hooks of the game's own sheets lead here, and all of it is nothing where there is no rope. */
import { useEffect, useId, useRef, useState, type ReactElement } from 'react';
import { weigh } from '@game/box';
import { PLACES, seasonOf, yearOf, type Place } from '@game/content';
import { canPrepare, savedBy } from '@game/disaster';
import { isFound } from '@game/ground';
import { daysOf, hasDayLeft, offerOf, paysAt, wellSold } from '@game/rope';
import type { Block, Day, GameState } from '@game/state';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { FINGER } from '@render/layout';
import { pictureOf, urlOf } from '@render/urls';
import { ROPED } from '../../story/apart';
import { BASKET } from '../../story/basket';
import type { Game } from '../Game';
import { count, dollars, filled } from '../words';
import { AfterGale, KnewOfGale, Props as PropsCard, PropsTile, WindLine, type WindId } from './Gale';
import { KnewOfRope } from './KnewOfRope';
import { askedAt, MarketDay, MarketEve, noseFor, RopeDown, toTheGram, type Dropped } from './MarketDay';
import { Meter, Sheet } from './Parts';

interface Props { readonly game: Game; readonly state: GameState }
// ---------------------------------------------------------------- the rope
const isMorningLeft = (state: GameState): boolean => state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block));
/** The first two market days of a run have a page before them. How many there have been says so, and nothing else keeps it. */
export function RopeUp({ game, state }: Props): ReactElement | null {
  const { rope, crop, place } = state, nth = (rope?.days.length ?? 0) + 1, [read, setRead] = useState(false);
  if (rope?.today == null || crop === null) return null;
  if (!read && (nth === 1 || nth === 2)) return <MarketEve nth={nth} still={game.calm} onward={() => { game.sound('card'); setRead(true); }} />;
  const { street, offer, last } = rope.today, price = offerOf(state, offer);
  return <MarketDay still={game.calm} day={{ place, day: daysOf(state).length + 1, street, offer: { level: offer, price }, kg: crop.black, past: weigh(crop.over + crop.unripe + crop.rival), nose: noseFor(crop.quality), money: paysAt(state, price).money, well: wellSold(state), ends: last && isMorningLeft(state) }} choose={(nod) => { game.do({ type: 'rope', nod }); }} />;
}
/** Gaston lies by the wall, and a tap says who he is. He asks for nothing. Like an animal that comes by he covers no block, and where there is no room for that he is not seen. */
export function Gaston({ game, state, inert }: Props & { readonly inert: boolean }): ReactElement | null {
  const [open, setOpen] = useState(false), own = useRef<HTMLButtonElement>(null), id = useId(), url = urlOf(pictureOf(state.place, 'gaston-lie')), at = game.lair(), shown = open && !inert;
  // Whatever is done next takes the words away again, and is done all the same.
  useEffect(() => {
    if (!shown) return;
    const away = ({ target }: Event): void => { if (!(target instanceof Node && own.current?.contains(target) === true)) setOpen(false); };
    for (const what of ['pointerdown', 'keydown'] as const) window.addEventListener(what, away, true);
    return () => { for (const what of ['pointerdown', 'keydown'] as const) window.removeEventListener(what, away, true); };
  }, [shown]);
  if (ROPED === null || state.rope === null || url === '' || at === null) return null;
  return (
    <>
      <button type="button" ref={own} className="gastons" data-testid="gaston" inert={inert} aria-label="Gaston, by the wall" aria-expanded={shown} aria-controls={id} style={{ left: at.at.x, top: at.at.y, width: FINGER, height: FINGER }} onClick={() => { game.sound('tap'); setOpen(!shown); }}><span className="shade" style={{ left: 0.12 * at.w, top: 0.44 * at.h, width: 0.95 * at.w, height: 0.3 * at.h }} /><img src={url} alt="" draggable={false} style={{ left: at.left - at.at.x, top: at.top - at.at.y, width: at.w, height: at.h }} /></button>
      <p id={id} className="gaston-is" role="status" data-testid="gaston-is" style={{ top: at.top + at.h + 6 }}>{shown ? ROPED.GASTON.is : ''}</p>
    </>
  );
}
/** The basket of a winter's best is what was sold, and so is the sum of all of them. */
export const soldInAll = ({ rope }: GameState): number => (rope?.days ?? []).reduce((all, { kg }) => all + kg, 0);
/** In the header: how many baskets are well sold. */
export function WellSold({ state }: { readonly state: GameState }): ReactElement | null {
  const count = wellSold(state), of = askedAt(state.place);
  if (ROPED === null) return null;
  const words = filled(count > of ? ROPED.GOAL.head.over : ROPED.GOAL.head.so, { count });
  return <><span data-testid="well">{words}</span><Meter of={count / of} name={words} /></>;
}
/** In the kennel: the same weight as on the market day, and apart from it what nobody buys there. */
export function basketSays({ crop }: GameState): string {
  const past = weigh((crop?.over ?? 0) + (crop?.unripe ?? 0) + (crop?.rival ?? 0));
  if (ROPED === null) return '';
  const { besides, left } = ROPED.MARKET, black = crop?.black ?? 0, other = filled(black > 0 ? besides : left, { kg: toTheGram(past) });
  return [...black > 0 ? [`${toTheGram(black)} kg in the basket.`] : past < 0.05 ? ['The basket is empty.'] : [], ...past < 0.05 ? [] : [other]].join(' ');
}
const isWrong = ({ how, price, rope }: Day): boolean => (how === 'wait' || how === 'left' ? rope < price : how !== 'watch' && rope > price);
/** The day that has just gone by, as the page tells it. */
function fellOf(state: GameState): Dropped | null {
  const days = state.rope?.days ?? [], day = days.at(-1);
  if (day === undefined) return null;
  const { street, offer, price, rope, kg, money, how, well } = day, wrong = isWrong(day);
  return { place: state.place, day: daysOf(state, day.year).length, street, offer: { level: offer, price }, rope, kg, money, well: wellSold(state), took: ({ nod: 'offer', wait: 'rope', fixed: 'sterling', watch: 'none', left: 'rope' } as const)[how], verdict: how === 'watch' ? 'none' : well ? 'well' : wrong ? 'not' : 'light', owes: state.loan > 0, remark: wrong && how !== 'fixed' && days.filter((one) => one.how !== 'fixed' && isWrong(one)).length === 1 ? 'wrong' : days.length === 1 ? 'day' : null, last: state.sold && state.phase === 'work' };
}
export function RopeFell({ game, state }: Props): ReactElement | null { const day = fellOf(state); return day === null ? null : <RopeDown day={day} onward={() => { game.seeDay(); }} />; }
/** On the button that ends the season, at the first tap. Nobody is asked anything where the winter was sold beforehand. */
export const sureOf = (state: GameState): string => (ROPED !== null && hasDayLeft(state) && state.rope?.fixed !== yearOf(state.season) ? ROPED.MARKET.ends.sure : 'Sell and end?');
/** What weeding and pruning does besides where old oaks stand. */
export const pruneOf = ({ place }: GameState): { readonly does: string; readonly more: string } | null => (ROPED !== null && (PLACES[place] as Place).old !== null ? ROPED.PRUNE : null);
/** Whoever goes to market of their own accord ends the harvest with it. No price is known before the street is. */
export function LastDay({ game, state }: Props): ReactElement | null {
  if (ROPED === null) return null;
  return (
    <Sheet title={`${toTheGram(state.crop?.black ?? 0)} kg in the basket`} kicker={ROPED.MARKET.name} name="market" label="Market">
      {isMorningLeft(state) && <p className="goal">{ROPED.MARKET.next}</p>}
      <div className="row"><button type="button" className="go dim" data-testid="keep" onClick={() => { game.weigh(false); }}>{BASKET.sheet.keep}</button><button type="button" className="go" data-testid="sell" onClick={() => { game.sell(); }}>{ROPED.SECOND.button}</button></div>
    </Sheet>
  );
}
/** The evening of a winter: how many market days there were, and how many baskets were well sold on them. */
export function AfterMarkets({ state }: { readonly state: GameState }): ReactElement | null {
  if (ROPED === null || state.rope === null) return null;
  const { AFTER } = ROPED, days = daysOf(state), told = (words: { readonly none: string; readonly one: string; readonly more: string }, many: number): string => filled(many === 0 ? words.none : many === 1 ? words.one : words.more, { count: many });
  return <p data-testid="markets">{told(AFTER.days, days.length)}{days.length > 0 && ` ${told(AFTER.well, days.filter(({ well }) => well).length)}`}</p>;
}

/** On the card of a block whose oaks stood there from the start. */
export function OldOaks({ state, block }: { readonly state: GameState; readonly block: Block }): ReactElement | null { return ROPED === null || (PLACES[state.place] as Place).old === null || !isFound(block) ? null : <p data-testid="old">{ROPED.OLD.line}</p>; }

// ---------------------------------------------------------------- the gale
const WINDS: readonly WindId[] = ['calm', 'about', 'gale'];
const galeOf = ({ place }: GameState): NonNullable<Place['danger']> | null => { const { danger } = PLACES[place] as Place; return danger?.kind === 'gale' ? danger : null; };
const windOf = (state: GameState): WindId | null => (galeOf(state) === null || state.danger?.outlook == null ? null : WINDS[state.danger.outlook] ?? null);
/** In the header, in an autumn with a forecast. */
export function Wind({ state }: { readonly state: GameState }): ReactElement | null { const wind = windOf(state); return wind === null ? null : <WindLine wind={wind} />; }
export const hasProps = (state: GameState): boolean => ROPED !== null && windOf(state) !== null && seasonOf(state.season) === galeOf(state)?.told;
/** Among the jobs. */
export function PropsJob({ game, state }: Props): ReactElement | null {
  const wind = windOf(state), rules = galeOf(state);
  return wind === null || rules === null || !hasProps(state) ? null : <PropsTile ready={state.danger?.ready === true} able={canPrepare(state)} cost={rules.prepare.cost} open={() => { game.openStrip(true); }} />;
}
export function PropUp({ game, state }: Props): ReactElement | null {
  const wind = windOf(state), rules = galeOf(state), close = (): void => { game.openStrip(false); };
  return wind === null || rules === null ? null : <PropsCard wind={wind} able={canPrepare(state)} price={`${count(rules.prepare.labour, 'labour', 'labour')}, ${dollars(rules.prepare.cost)}`} prop={() => { game.do({ type: 'prepare' }); close(); }} close={close} />;
}
/** Whether the gale has come in the season that is just over. */
export const hasBlown = (state: GameState): boolean => ROPED !== null && state.danger?.struck?.year === yearOf(state.season) && seasonOf(state.season) === galeOf(state)?.comes;
export function GaleEvening({ game, state, done }: Props & { readonly done: () => void }): ReactElement | null {
  const struck = state.danger?.struck ?? null, rules = galeOf(state);
  return struck === null || rules === null ? null : <AfterGale place={state.place} still={game.calm} done={done} gale={{ wind: WINDS[struck.outlook] ?? 'calm', ready: struck.ready, hit: struck.blocks.length, saved: savedBy(state), bill: rules.bill[struck.ready ? 1 : 0] }} />;
}

/** At the end of a run: what each kind of street did, and what the wind had said. */
export function KnewOfRoped({ state }: { readonly state: GameState }): ReactElement | null {
  const { rope, place } = state, struck = state.danger?.struck ?? null;
  if (ROPED === null || rope === null) return null;
  const sold = rope.days.filter(({ how }) => how === 'nod' || how === 'wait').map((day) => ({ street: day.street, level: day.offer, waited: day.how === 'wait', rope: day.rope > day.price, wrong: isWrong(day) }));
  return <><KnewOfRope sold={sold} well={wellSold(state)} asked={askedAt(place)} />{struck !== null && galeOf(state) !== null && <KnewOfGale gale={{ wind: WINDS[struck.outlook] ?? 'calm', ready: struck.ready, saved: savedBy(state) }} />}</>;
}
