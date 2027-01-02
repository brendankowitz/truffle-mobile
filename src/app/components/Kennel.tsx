/** The player's companion: five to choose from, one to teach, and in winter somebody to go looking with. */
import type { ReactElement } from 'react';
import { COSTS, PUPPY, yearOf, type StoryId } from '@game/content';
import { findRate, SCHOOL, STAGES, stageOf } from '@game/dog';
import type { GameState, Way } from '@game/state';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { gastonsBlock, huntsOf } from '@game/stories';
import { nameOf } from '@render/layout';
import * as ROPED from '../../story/quercy';
import { TRAPPED } from '../../story/apart';
import { FLOWN } from '../../story/flown';
import * as SOUTH from '../../story/manjimup';
import { HIRED } from '../../story/companions';
import type { Game } from '../Game';
import { toTheGram } from './MarketDay';
import { CleanNow, dugWords } from './Beetled';
import { basketSays } from './Roped';
import { dollars, filled, gaveNow, huntOn, huntWhen, inBasket, laden, onBox, onScales, weighed } from '../words';
import { Animal } from './Animal';
import { Chooser } from './Chooser';
import { Fitted, Meter, Pencil, Picture } from './Parts';
import { useSlipsWhen } from './useSlips';
import { WishLink } from './Wishes';

/** `still` is for less movement, and for as long as something lies over it. */
export function Kennel({ game, state, still }: { readonly game: Game; readonly state: GameState; readonly still: boolean }): ReactElement {
  const { dog } = state, tired = state.labour < 1;
  // The work with a dog comes up where it was bought, and the first lesson of a season makes that button wider.
  useSlipsWhen(dog === null ? 'none' : dog.lessons === 0 ? 'fresh' : 'taught');
  if (huntOn(state)) return <Harvest game={game} state={state} still={still} />;
  const { line, more } = huntWhen(state), when = <p className="aside hunts" data-testid="hunts">{line}{more !== '' && <span className="more"> {more}</span>}</p>;
  if (dog === null) return <><Chooser game={game} price={PUPPY} off={state.cash < PUPPY} still={still} rename={(who) => { game.openName(who); }} bring={(who, called) => { game.do({ type: 'buy', what: 'puppy', who, called }); game.speak(); }} />{when}</>;
  return (
    <><div className="kennel"><Animal who={dog.name} still={still} /><div>
      <button type="button" className="called" data-testid="rename" aria-label={`${dog.called}. Rename`} onClick={() => { game.openName(dog.name); }}><Fitted>{dog.called}</Fitted><Pencil /></button>
      <div className="line"><span>{STAGES[stageOf(dog)]}</span><Meter of={dog.schooling / SCHOOL} name="Schooling" /></div><div className="line"><span>Trust</span><Meter of={dog.bond / 10} name="Trust" tone="warm" /></div>
      <div className="row"><button type="button" className="go" data-testid="train" disabled={tired} onClick={() => { game.train(); }}>Train<small>{dog.lessons === 0 ? '1 labour' : 'Tired. Teaches less'}</small></button>
        <button type="button" className="go dim" data-testid="quick" disabled={tired} onClick={() => { game.quickLesson(); }}>Quick lesson<small>1 labour</small></button>
        <button type="button" className="go dim" data-testid="play" disabled={tired || dog.played} onClick={() => { game.do({ type: 'work', what: 'play' }); game.speak(); }}>Play<small>{dog.played ? 'Worn out' : '1 labour'}</small></button></div>
    </div></div>{when}</>
  );
}

/** What the last hunt brought, and what there is by now. */
function broughtHome(state: GameState): string {
  const { crop, box, rope, start, blocks, season } = state;
  const kg = onScales(crop), basket = kg === 0 ? (laden(state) ? 'No ripe black truffle in the basket.' : 'The basket is empty.') : `${inBasket(kg)} in the basket.`, block = start === null ? undefined : blocks[start], last = block === undefined ? undefined : gaveNow(block, season);
  const holds = rope !== null ? basketSays(state) : box === null ? basket : box.kg > 0 ? filled(SOUTH.BOX.holds, { kg: onBox(box.kg) }) : SOUTH.BOX.empty;
  if (start === null || last === undefined) return holds;
  const sound = dugWords(state);
  if (sound !== null) return `${sound} ${holds}`;
  return `${last === 0 ? `No black truffle in ${nameOf(start)} this time. That happens.` : `${nameOf(start)} gave ${weighed(last).replace('Under', 'under')}.`} ${holds}`;
}

function Harvest({ game, state, still }: { readonly game: Game; readonly state: GameState; readonly still: boolean }): ReactElement {
  const { way, chosen } = game, { dog, crop } = state, weak = state.labour < HUNT_LABOUR, finds = findRate(state, 'mudge');
  const none = !state.blocks.some((block) => canHunt(state, block)), hunts = huntsOf(state), again = hunts.length > 0;
  // Where another morning can follow, the sheet with the traps has said what the last one brought.
  const found = again && (state.beetles === null || weak || none) && <p className="aside found" data-testid="found" role="status">{broughtHome(state)}</p>, clean = <CleanNow state={state} />;
  const choice = (id: Way, icon: ReactElement, name: string, line: string, off: boolean): ReactElement => <button type="button" className="tile wide" data-testid={`way-${id}`} disabled={off} onClick={() => { game.look(id); }}>{icon}<span><b>{name}</b><small>{line}</small></span></button>;
  const block = chosen === null ? undefined : state.blocks[chosen], open = block !== undefined && canHunt(state, block), done = chosen !== null && state.hunted.includes(chosen);
  const picked = (by: StoryId): number | null => state.later.find(({ id }) => id === by)?.block ?? null, hums = picked('roots'), eaten = chosen !== null && gastonsBlock(state) === chosen;
  const market = (words: string, whole: boolean): ReactElement | false => laden(state) && <button type="button" className={`go ${whole ? 'whole' : 'dim'}`} data-testid="market" onClick={() => { game.weigh(true); }}>{state.box === null ? words : FLOWN.end.name}{state.box === null ? onScales(crop) > 0 && <small>{state.rope !== null ? `${toTheGram(crop?.black ?? 0)} kg` : inBasket(onScales(crop))}</small> : whole && state.box.kg > 0 && <small>{onBox(state.box.kg)} kg</small>}</button>;
  if (way !== null) return (
    <div className="holding">
      <div className="top">{way === 'rake' ? <Picture name="icon-basket" /> : way === 'mudge' && dog === null ? <Picture name="icon-dog" /> : <span className="animal"><Animal who={way === 'mudge' && dog !== null ? dog.name : 'biscotti'} still={still} picked /></span>}<div><b>{chosen === null ? 'Pick a block' : open ? `Block ${nameOf(chosen)}` : eaten ? 'Gaston was here first' : done ? 'Searched this winter already' : 'Nothing is planted there'}</b><small>{done ? 'Done for this winter.' : `${way === 'rake' ? 'You rake' : `${way === 'hire' || dog === null ? HIRED : dog.called} goes`}. ${state.labour} labour left`}</small></div><button type="button" className="link" onClick={() => { game.look(null); }}>{again ? 'Change or stop' : 'Back'}</button></div>
      {/* The flags are on the land by now, and nobody has said yet what they mean. */}
      {TRAPPED !== null && !again && yearOf(state.season) === 0 && state.beetles !== null && state.beetles.counts.length > 0 && <p className="aside flags" data-testid="flags">{TRAPPED.TRAPS.flags}</p>}
      {/* One line of advice before the first hunt of a winter, and after it what has come home. */}
      {found || <p className="aside">{state.firstTruffle === null ? 'Start where flies dance: nearly always a rich year, never a poor one. No flies? Try a bare ring.' : 'No flies does not mean no truffle. About half of those blocks still have an ordinary year or better.'}</p>}
      {/* What he heard goes first, as he names a block in every winter with fruit. */}
      {!again && (hums !== null ? <p className="aside">Ferris heard block {nameOf(hums)} hum.</p> : state.ferris !== null && <p className="aside">Ferris swears by block {nameOf(state.ferris)}.</p>)}
      <div className="row">{market('Market', false)}<button type="button" className="go" data-testid="setout" disabled={!open} onClick={() => { game.setOut(); }}>{way === 'rake' ? 'Rake it' : 'Set out'}<small>{HUNT_LABOUR} labour{way === 'hire' && ` and ${dollars(COSTS.hire)}`}</small></button></div>
    </div>
  );
  if (weak || none) return (
    <div className="holding">
      <div className="asks"><div>{found}{clean}<p className="ask">{weak ? 'No labour left for a hunt.' : state.blocks.every(({ id, tree }) => tree === null || hunts.includes(id)) ? 'Every planted block has been searched this winter.' : 'Nothing more to dig this winter.'}</p></div><WishLink game={game} state={state} /></div>
      <p className="aside">{laden(state) ? state.box !== null ? FLOWN.end.hint : state.rope !== null ? ROPED.MARKET.ends.hint : 'Take the basket to market now, or End season sells it for you.' : 'End the season when you are ready.'}</p>
      {market('Take the basket to market', true)}
    </div>
  );
  return (
    <>
      <div className="asks"><div>{found}{clean}<p className="ask">Who goes looking? {HUNT_LABOUR} labour a block.</p></div><WishLink game={game} state={state} /></div>
      <div className="tiles two">
        {choice('mudge', dog === null ? <Picture name="icon-dog" /> : <span className="animal"><Animal who={dog.name} still={still} /></span>, dog === null ? 'Your own' : dog.called, dog === null ? 'Nobody in the Kennel yet' : `${STAGES[stageOf(dog)]}. ${finds >= 0.9 ? 'Finds nearly all' : finds >= findRate(state, 'hire') ? 'Finds most' : 'Misses some'}`, dog === null)}
        {choice('hire', <span className="animal"><Animal who="biscotti" still={still} aside={dog !== null} /></span>, 'Hire Biscotti', `${dollars(COSTS.hire)} a block`, state.cash < COSTS.hire)}
        {choice('rake', <Picture name="icon-basket" />, 'Rake', 'Free. Half of it unripe, and it tears roots', false)}
        {/* Beside Rake, so that a basket at home takes no room from the land. */}
        {market('Take the basket to market', true)}
      </div>
    </>
  );
}
