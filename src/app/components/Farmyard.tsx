/** The cards of the small farm: the stand and the two places, and what each season asks of them. */
import { useRef, useState, type PointerEvent, type ReactElement } from 'react';
import { FARM, KITCHEN, PLACES, THINGS, type Thing } from '@game/content';
import { asksOf, backAt, canBox, costOf, hasGoods, isGrown, isSettled, leavesShort, mostKept, priceAt, shelfPlan, tires, toGraze, winterWorth, type Ask } from '@game/farm';
import { mayCook } from '@game/kitchen';
import type { GameState } from '@game/state';
import { nameOf } from '@render/layout';
import { thingOf } from '@render/urls';
import { ASKS, FRAME_WORDS, NUMBERS, SHORT_GRASS, THING_WORDS } from '../../story/farm';
import * as ROPED from '../../story/quercy';
import { GOODS, STAND } from '../../story/kitchen';
import { TRAPPED } from '../../story/apart';
import type { Game } from '../Game';
import { count, dollars, filled } from '../words';
import { Naming } from './Naming';
import { Picture, Says, Sheet } from './Parts';
import { useSlipsWhen } from './useSlips';
import { useSure } from './useSure';
import { WishSheet } from './Wishes';

interface Props { readonly game: Game; readonly state: GameState }
/** A thing as it stands on the land, but the sheep instead of their trough. */
const thing = (state: GameState, what: Thing): ReactElement => <Picture name={what === 'sheep' ? 'farm-sheep-stand-right' : thingOf(state, what)} />;
export const stand = (state: GameState): ReactElement => <Picture name={hasGoods(state) ? 'farm-stand-goods' : 'farm-stand-empty'} />;
export const asking = (state: GameState, ask: Ask): ReactElement => (ask === 'shelf' ? stand(state) : thing(state, ask === 'graze' ? 'sheep' : 'hives'));
/** Two pegs and a string, as on the land. */
const Pegs = (): ReactElement => <svg viewBox="0 0 46 46" className="pegs" aria-hidden="true"><path d="M8 30Q24 27 38 15" fill="none" stroke="#231b18" strokeWidth="1.6" /><path d="M5.5 24h5v14h-5zM35.5 9h5v14h-5z" fill="#b98a5a" stroke="#231b18" strokeWidth="1.6" strokeLinejoin="round" /></svg>;
/** The question of the season, in the place of the advice. */
export const AskLine = ({ game, state, ask }: Props & { readonly ask: Ask }): ReactElement => <button type="button" className="advice asks" data-testid="asks" onClick={() => { game.openFarm(ask); }}>{asking(state, ask)}<span><small>{ASKS[ask].about}</small><b>{ASKS[ask].line}</b></span></button>;

export function Farmyard({ game, state }: Props): ReactElement | null {
  const { beside } = game, { farm } = state;
  switch (beside) {
    case null: return null;
    case 'name': return <Naming game={game} done={() => { game.leaveFarm(); }} />;
    case 'wishes': return <WishSheet game={game} state={state} />;
    case 'all': return <All game={game} state={state} />;
    case 0: case 1: return <Place key={beside} game={game} state={state} at={beside} />;
    // Once it is answered there is nothing left to ask, but the harvest has a last word.
    case 'crowded': return farm.crowded ? <Crowded game={game} state={state} /> : null;
    case 'graze': return <Graze game={game} state={state} />;
    case 'honey': return farm.frames !== null ? <Honey game={game} frames={farm.frames} /> : farm.taken !== null ? <Taken game={game} taken={farm.taken} /> : null;
    case 'shelf': return <Shelf game={game} state={state} />;
  }
}
const Back = ({ game, says = 'Back to work', hint }: { readonly game: Game; readonly says?: string; readonly hint?: string }): ReactElement => <button type="button" className="go whole dim" data-testid="farm-back" onClick={() => { game.leaveFarm(); }}>{says}{hint !== undefined && <small>{hint}</small>}</button>;

/** What stands on the land beside the blocks, for keys and for screen readers. A finger taps the picture itself. */
export const Beside = ({ game, state, inert }: Props & { readonly inert: boolean }): ReactElement => (
  <div className="unseen strip" role="group" aria-label="Beside the orchard" inert={inert}><button type="button" data-testid="stand" onClick={() => { game.openFarm('all'); }}>The farm stand</button>{state.season >= FARM.from && state.farm.places.map((place, at) => <button key={at} type="button" data-testid={`beside-${at}`} onClick={() => { game.openFarm(at === 0 ? 0 : 1); }}>{place === null ? 'An empty place' : `${THING_WORDS[place.what].name}: ${standing(state, place.what)}`}</button>)}</div>
);
/** The most blocks that the sheep graze here, as a number and in words. */
const most = ({ place }: GameState): number => PLACES[place].graze;
const mostWord = (state: GameState): string => NUMBERS[most(state) - 1] ?? String(most(state));
const doesOf = (state: GameState, what: Thing): string => `${THING_WORDS[what].does.replace('{blocks}', mostWord(state))}${what === 'sheep' && state.water !== null ? ` ${SHORT_GRASS}` : ''}${state.rope !== null && (what === 'sheep' || what === 'shelter') ? ` ${ROPED.HERE[what]}` : ''}`;
/** How a thing is doing. */
function standing(state: GameState, what: Thing): string {
  const { farm } = state, there = farm.places.find((place) => place?.what === what);
  if (what === 'hives') return `${count(farm.boxes, 'box', 'boxes')}${farm.weak ? ', weak this year' : ''}`;
  if (what === 'sheep') return farm.grazed ? 'They have grazed this year' : 'They graze in spring';
  return isGrown(state) ? 'Tall enough to help' : `Tall enough in ${count(FARM.grown - (state.season - (there?.since ?? state.season)), 'season')}`;
}
function All({ game, state }: Props): ReactElement {
  const { places, jars, batch } = state.farm, pictures = Object.keys(state.wild.photos).length, early = state.season < FARM.from, goods = [jars > 0 ? count(jars, 'jar of honey', 'jars of honey') : '', pictures > 0 ? 'postcards of your pictures' : ''].filter((one) => one !== '');
  return (
    <Sheet title="The farm stand" kicker="Beside the orchard" name="yard">
      <p data-testid="goods">{goods.length > 0 && `On the shelf: ${goods.join(' and ')}. `}{batch !== null ? GOODS[batch.what].waits : goods.length > 0 ? '' : state.box === null ? STAND.empty : 'The shelf is empty. It sells honey, and postcards of the animals you photograph.'}</p>
      <p className="aside">{early ? 'There is room beside it for two things. They can come from the spring of year 1 on.' : 'There is room beside it for two things out of three. Nothing here is needed to win.'}</p>
      <div className="tiles">{asksOf(state).map((ask) => <button key={ask} type="button" className="tile wide sure" data-testid={`ask-${ask}`} onClick={() => { game.openFarm(ask); }}>{asking(state, ask)}<span><b>{ASKS[ask].about}</b><small>{ASKS[ask].line}</small></span></button>)}{places.map((place, at) => <button key={at} type="button" className="tile wide" data-testid={`place-${at}`} disabled={early} onClick={() => { game.openFarm(at === 0 ? 0 : 1); }}>{place === null ? <Pegs /> : thing(state, place.what)}<span><b>{place === null ? 'An empty place' : THING_WORDS[place.what].name}</b><small>{place === null ? early ? 'From next spring' : 'Room for one thing' : standing(state, place.what)}</small></span></button>)}</div>
      <Back game={game} />
    </Sheet>
  );
}
/** What stands there, and what could. Money is spent by a second tap. */
function Place({ game, state, at }: Props & { readonly at: 0 | 1 }): ReactElement {
  const there = state.farm.places[at] ?? null, { asked, ask } = useSure<Thing | 'none'>(), settled = isSettled(state, at), back = backAt(state, at), [left, setLeft] = useState<number | null>(null), early = TRAPPED?.SECOND;
  // The sheet grows by it, and the tiles are not where they were.
  useSlipsWhen(left === null ? '' : 'keep');
  // It comes with the first tap, which buys nothing yet.
  const warn = (what: Thing): void => { const short = leavesShort(state, at, what); if (left !== null) setLeft(short); else if (short !== null && early !== undefined && game.saysKeep()) setLeft(short); };
  const others = settled ? [] : THINGS.filter((what) => !state.farm.places.some((place) => place?.what === what));
  return (
    <Sheet title={there === null ? 'An empty place' : THING_WORDS[there.what].name} kicker="Beside the orchard" name="yard" step={there?.what ?? 'none'}>
      {there !== null && <><p data-testid="standing"><b>{standing(state, there.what)}.</b> {doesOf(state, there.what)}</p><p className="aside">{THING_WORDS[there.what].more}</p></>}
      {settled ? <p className="aside">{there?.since === state.season ? 'They have only just come. You can change your mind next spring.' : 'You can change your mind in spring.'}</p>
        : there !== null && <p>{back > 0 ? `If they go, ${dollars(back)} comes back. It is taken off the price of what comes instead.` : 'If they go, nothing comes back, and new ones need two years again.'}</p>}
      <div className="tiles">{others.map((what) => {
        const cost = costOf(state, at, what), price = priceAt(state, at, what), sure = asked === what;
        return <button key={what} type="button" className={`tile wide ${sure ? 'sure' : ''}`} data-testid={`put-${what}`} disabled={cost === null} onClick={(event) => { warn(what); ask(event, what, () => { game.do({ type: 'place', at, what }); }); }}>{thing(state, what)}<span><b>{sure ? `${price < 0 ? 'Change to' : 'Buy'} ${THING_WORDS[what].name.toLowerCase()}?` : `${THING_WORDS[what].name}, ${price < 0 ? `${dollars(-price)} back` : dollars(price)}`}</b><small>{cost === null ? 'Not enough cash' : `${doesOf(state, what)} No labour.`}</small></span></button>;
      })}</div>
      {left !== null && early !== undefined && there === null && <div data-testid="keep"><Says who={early.who} line={early.said} still={game.calm} /><p className="aside">{filled(early.more, { money: dollars(left) })}</p></div>}
      {there !== null && !settled && <button type="button" className={`go whole ${asked === 'none' ? 'hot' : 'dim'}`} data-testid="put-none" onClick={(event) => { ask(event, 'none', () => { game.do({ type: 'place', at, what: null }); }); }}>{asked === 'none' ? 'Really give them up?' : 'Give them up'}<small>{back > 0 ? `${dollars(back)} back` : 'Nothing comes back'}</small></button>}
      <Back game={game} />
    </Sheet>
  );
}
function Crowded({ game, state }: Props): ReactElement {
  const more = state.farm.boxes < FARM.boxes, { asked, ask } = useSure<'box'>();
  return (
    <Sheet title="A crowded hive" kicker="The hives" name="yard">
      <p>The bees are short of room. In one spring of two, half of them leave a hive like this. Then there is half the honey this summer.</p>
      <p className="aside">{more ? 'Another box stays, and brings more honey every year.' : 'There are three boxes already. More room is only for this summer.'}</p>
      <button type="button" className={`go whole ${asked === 'box' ? 'hot' : ''}`} data-testid="box" disabled={!canBox(state)} onClick={(event) => { ask(event, 'box', () => { game.do({ type: 'box' }); game.leaveFarm(); }); }}>{asked === 'box' ? `Pay ${dollars(FARM.box)}?` : more ? 'Another box' : 'More room'}<small>{canBox(state) ? dollars(FARM.box) : `${dollars(FARM.box)}, and there is not enough cash`}</small></button>
      <Back game={game} says="Let them be" hint="You can still do it this spring" />
    </Sheet>
  );
}
/** As many blocks as they graze are marked to begin with, and only such as nobody has weeded: the ones that are known to have the most truffle on their roots. */
export function grazed(state: GameState): readonly number[] {
  const roots = ({ known }: GameState['blocks'][number]): number => (known.roots === null ? 0 : known.roots.lo + known.roots.hi);
  return [...toGraze(state)].sort((a, b) => roots(b) - roots(a) || a.id - b.id).slice(0, most(state)).map(({ id }) => id);
}
function Graze({ game, state }: Props): ReactElement {
  const [on, setOn] = useState<readonly number[]>(() => grazed(state)), full = on.length >= most(state);
  const flip = (id: number): void => { game.sound('tap'); setOn(on.includes(id) ? on.filter((one) => one !== id) : [...on, id]); };
  return (
    <Sheet title="Where shall they graze?" kicker="The sheep" name="yard">
      <p>Up to {mostWord(state)} blocks, once a year.{state.water === null ? '' : ` ${SHORT_GRASS}`} They count as weeded. The hooves cost the roots a little, so spare the thin ones.</p>
      <div className="plots" role="group" aria-label="Blocks">{state.blocks.map((block) => {
        const { id, tree, known, tended } = block, is = on.includes(id), says = tree === null ? 'bare' : tended ? 'weeded' : known.roots === null ? 'roots ?' : `${Math.round((known.roots.lo + known.roots.hi) / 2)}%`;
        return <button key={id} type="button" aria-pressed={is} data-testid={`graze-${id}`} disabled={tree === null || (full && !is)} aria-label={`${nameOf(id)}, ${tree === null ? 'bare' : tended ? 'weeded already' : known.roots === null ? 'roots not tested' : `about ${says} black truffle on the roots`}`} onClick={() => { flip(id); }}><b>{nameOf(id)}</b><small>{says}</small></button>;
      })}</div>
      <p role="status">{on.length} of {most(state)} marked. A percentage is black truffle on the roots, as last tested.</p>
      <button type="button" className="go whole" data-testid="graze" disabled={on.length === 0} onClick={() => { game.do({ type: 'graze', blocks: [...on] }); game.leaveFarm(); }}>Let them graze</button>
      <Back game={game} says="Not now" hint={`By summer they graze up to ${mostWord(state)} that nobody has weeded`} />
    </Sheet>
  );
}

/** A frame of honey: pale wax over what is ripe, and dark open cells where it is not. */
export function Comb({ ripe }: { readonly ripe: boolean }): ReactElement {
  const cells = Array.from({ length: 60 }, (_, i) => { const row = Math.floor(i / 12), x = 13 + (i % 12) * 8 + (row % 2) * 4, y = 17 + row * 8; return { x, y, open: ripe ? i === 0 || i === 11 || i === 48 : row > 2 || (row === 2 && i % 2 === 0) }; });
  return (
    <svg viewBox="0 0 120 64" className="comb" aria-hidden="true"><path d="M2 3h116v8H2z" fill="#b98a5a" stroke="#231b18" strokeWidth="2" /><path d="M7 11h106v48H7z" fill="#dd8f1f" stroke="#231b18" strokeWidth="2" />
      {cells.map(({ x, y, open }) => <circle key={`${x} ${y}`} cx={x} cy={y} r="3.6" fill={open ? '#7a3d12' : '#f3dfae'} stroke={open ? '#231b18' : '#d9b877'} strokeWidth="0.8" />)}
    </svg>
  );
}
/** A frame is drawn up by a tap. A stroke upwards takes it and one downwards lets it down again, and so do the two buttons. Nothing runs meanwhile. */
function Honey({ game, frames }: { readonly game: Game; readonly frames: readonly boolean[] }): ReactElement {
  const [up, setUp] = useState<number | null>(null), [seen, setSeen] = useState<readonly number[]>([]), [taken, setTaken] = useState<readonly number[]>([]), { asked, ask, forget } = useSure<string>(), from = useRef<number | null>(null);
  const left = frames.length - taken.length, short = tires(left), nameAt = (at: number): string => `Frame ${NUMBERS[at] ?? at + 1}`;
  const draw = (at: number): void => { game.sound('tap'); forget(); setUp(at); if (!seen.includes(at)) setSeen([...seen, at]); };
  const put = (at: number, take: boolean): void => { game.sound(take ? 'pluck' : 'tap'); forget(); setTaken(take ? [...taken.filter((one) => one !== at), at] : taken.filter((one) => one !== at)); setUp(null); };
  const lift = ({ clientY }: PointerEvent): void => { const { current } = from; from.current = null; if (current === null || up === null || Math.abs(clientY - current) < 36) return; put(up, clientY < current); };
  const words = (at: number): string => FRAME_WORDS[frames[at] === true ? 'ripe' : 'open'];
  return (
    <Sheet title="The honey harvest" kicker="The hives" name="yard" label="The honey harvest">
      <p>Leave at least three for the bees’ winter, or there is half the honey next year. A ripe frame is closed with wax nearly all over. An open one is thin, and counts half.</p>
      <div className="lifted" data-testid="lifted" onPointerDown={({ currentTarget, pointerId, clientY }) => { currentTarget.setPointerCapture(pointerId); from.current = clientY; }} onPointerUp={lift} onPointerCancel={() => { from.current = null; }}>{up === null ? <span>Tap a frame to draw it up.</span> : <Comb ripe={frames[up] === true} />}</div>
      <p role="status" data-testid="frame-says">{up === null ? `${taken.length} taken, ${left} left for the bees.` : `${nameAt(up)}. ${words(up)}`}</p>
      <div className="row"><button type="button" className="go dim" data-testid="frame-leave" disabled={up === null} onClick={() => { if (up !== null) put(up, false); }}>Leave</button><button type="button" className="go" data-testid="frame-take" disabled={up === null} onClick={() => { if (up !== null) put(up, true); }}>Take</button></div>
      <div className="frames" role="group" aria-label="The frames">{frames.map((_, at) => { const is = taken.includes(at), says = up === at ? 'held up' : is ? 'taken' : seen.includes(at) ? 'left' : 'not seen'; return <button key={at} type="button" className={is ? 'taken' : ''} aria-pressed={up === at} data-testid={`frame-${at}`} aria-label={`${nameAt(at)}, ${says}${seen.includes(at) ? `. ${words(at)}` : ''}`} onClick={() => { draw(at); }}><b>{at + 1}</b><small>{says}</small></button>; })}</div>
      <button type="button" className={`go whole ${asked === String(taken.length) ? 'hot' : ''}`} data-testid="harvest" disabled={up !== null} onClick={(event) => { const done = (): void => { game.do({ type: 'honey', take: [...taken] }); }; if (short || taken.length === 0) ask(event, String(taken.length), done); else done(); }}>{asked !== String(taken.length) ? 'Close the hive' : short ? 'Half the honey next year?' : 'No honey this year?'}<small>{`${count(taken.length, 'frame')} for you, ${left} for the bees`}</small></button>
      <Back game={game} says="Not now" hint="By autumn three frames are taken without you" />
    </Sheet>
  );
}
const Taken = ({ game, taken: { ripe, open } }: { readonly game: Game; readonly taken: NonNullable<GameState['farm']['taken']> }): ReactElement => (
  <Sheet title="The hive is closed" kicker="The hives" name="yard"><p data-testid="taken">{ripe + open === 0 ? 'You left all of it to the bees. There is no new honey this year.' : `You took ${count(ripe, 'ripe frame')}${open > 0 ? ` and ${count(open, 'open one')}` : ''}. How many jars they fill hangs on the rest of the summer. They stand on the shelf in autumn.`}</p><button type="button" className="go whole" data-testid="farm-back" onClick={() => { game.leaveFarm(); }}>Back to work</button></Sheet>
);
function Shelf({ game, state }: Props): ReactElement {
  const { jars } = state.farm, most = mostKept(state);
  const worth = (keep: number): string => { const { now, later } = shelfPlan(state, keep); return [now > 0 ? `${dollars(now * FARM.honey)} now` : '', later > 0 ? `${dollars(winterWorth(later, 0))} to ${dollars(winterWorth(later, Infinity))} in winter` : ''].filter((one) => one !== '').join(', '); };
  const choose = (keep: number): void => { game.do({ type: 'shelf', keep }); game.leaveFarm(); };
  return (
    <Sheet title={count(jars, 'jar of honey', 'jars of honey')} kicker="The stand" name="yard">
      <p>{dollars(FARM.honey)} a jar now. In winter {dollars(FARM.withTruffle)}, but only one jar for every two kilos of truffle you find. The rest go for {dollars(FARM.without)}.{jars > FARM.sold && ` No more than ${FARM.sold} are sold in a season.`}</p>
      {/* Said only where it hangs on the answer whether there will be ten jars. */}
      {most >= KITCHEN.jars && shelfPlan(state, 0).later < KITCHEN.jars && mayCook(state) && <p className="aside">{STAND.keep}</p>}
      <button type="button" className="go whole" data-testid="sell-now" onClick={() => { choose(0); }}>{jars > FARM.sold ? `Sell ${FARM.sold} now` : 'Sell all now'}<small>{worth(0)}</small></button>
      <button type="button" className="go whole" data-testid="keep-jars" onClick={() => { choose(most); }}>{most < jars ? `Keep ${most} for winter` : 'Keep all for winter'}<small>{worth(most)}</small></button>
      <Back game={game} says="Not now" hint="Nobody minds the stand then, and it sells for a fifth less" />
    </Sheet>
  );
}
