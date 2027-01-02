/** The orchard: a line of numbers above it, the work below it, and now and then a sheet of paper over it. */
import { earned, goodWinters } from '@game/money';
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { goalKgOf, LABOUR, PLACES, seasonOf, yearOf, type Goal } from '@game/content';
import type { Block, GameState } from '@game/state';
import { expectedPh, isRinged } from '@game/ground';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { gastonsBlock } from '@game/stories';
import { leanOf, nameOf } from '@render/layout';
import { PAGES, type PageId } from '../../story/almanac';
import { ASKS } from '../../story/farm';
import { PEOPLE } from '../../story/people';
import { OUTLOOK_WORDS } from '../../story/water';
import { adviceFor } from '../advice';
import type { Game, Tab } from '../Game';
import { count, dollars, drinkOf, kilos, laden, limeLeft, SEASON_NAMES, treeName, gaveNow, searchedNow, weighed } from '../words';
import { Bank } from './Bank';
import { Basket } from './Basket';
import { CleanSoFar, Warmth } from './Beetled';
import { Farm } from './Farm';
import { asking, AskLine, Beside } from './Farmyard';
import { FlownSoFar, ForestLine, scorchedWords } from './Flown';
import { Gaston, sureOf, WellSold, Wind } from './Roped';
import { Ground } from './Ground';
import { HuntView } from './HuntView';
import { Kennel } from './Kennel';
import { Ledger } from './Ledger';
import { Face, Meter, Picture, Unsaved } from './Parts';
import { PassingBy, Visitor } from './Photo';
import { Sheets } from './Sheets';
import { useBack } from './useBack';
import { useRoom } from './useRoom';
import { useSlipsAfter } from './useSlips';
import { useSure } from './useSure';
import { WishTag } from './Wishes';

const TABS: readonly { readonly id: Tab; readonly name: string; readonly icon: string }[] = [{ id: 'ground', name: 'Ground', icon: 'lime' }, { id: 'farm', name: 'Farm', icon: 'work' }, { id: 'kennel', name: 'Kennel', icon: 'dog' }, { id: 'bank', name: 'Bank', icon: 'bank' }];

interface Props { readonly game: Game; readonly state: GameState }
export function Play({ game, state }: Props): ReactElement {
  return (
    <>
      <Farmstead game={game} state={state} />
      <Unsaved saves={game.saves} at={game.outing === null ? 'beside' : 'morning'} />
    </>
  );
}
function Farmstead({ game, state }: Props): ReactElement {
  const goal = goalKgOf(state.place), back = earned(state), aim: Goal = PLACES[state.place].goal, good = goodWinters(state);
  const top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null), [ledger, setLedger] = useState(false), hunting = game.outing !== null, working = state.phase === 'work' && !hunting;
  // The button that closes the ledger goes with it, and the keys would be left nowhere.
  const cash = useRef<HTMLButtonElement>(null), read = useRef(false);
  useEffect(() => { if (read.current && !ledger) cash.current?.focus({ preventScroll: true }); read.current = ledger; }, [ledger]);
  // While blocks are being picked, the land gets the room.
  const picking = game.held !== null || game.way !== null, about = working && !picking && !game.below && game.shown, covered = !working || game.boxGone || game.dayOver || ledger || game.letter || game.selling || game.firstEver || game.visit !== null || game.beside !== null;
  useRoom(game, top, bottom, !hunting, picking);
  useBack(game, bottom, covered);
  // The tabs that were away on a small screen come back, with End season among them.
  useSlipsAfter(picking);
  if (game.outing !== null) return <HuntView game={game} outing={game.outing} top={top} bottom={bottom} />;
  return (
    <>
      <div className="head" ref={top} inert={covered}>
        <div className="when"><b>{SEASON_NAMES[seasonOf(state.season)]}</b><small>{yearOf(state.season) === 0 ? (PLACES[state.place].found === null ? 'Prep year' : 'First year') : `Year ${yearOf(state.season)} of ${PLACES[state.place].years - 1}`}</small></div>
        <button type="button" ref={cash} className={`cash ${state.cash < 0 ? 'red' : ''} ${dollars(state.cash).length > 7 ? 'long' : ''}`} data-testid="cash" aria-label={`Ledger. Cash ${dollars(state.cash)}`} onClick={() => { game.sound('card'); setLedger(true); }}><b>{dollars(state.cash)}</b><small>{state.strikes > 0 ? 'One strike' : 'Ledger'}</small></button>
        <button type="button" className="round" aria-label="Almanac" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" />{game.profile.unread.length > 0 && <i className="dot" />}</button>
        <button type="button" className="round" aria-label="Menu" onClick={() => { game.title(); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
        <Forecast state={state} /><ForestLine state={state} /><Wind state={state} /><Warmth state={state} />
        <div className="aim">{aim.kind === 'flown' ? <FlownSoFar state={state} /> : aim.kind === 'sold' ? <WellSold state={state} /> : aim.kind === 'clean' ? <CleanSoFar state={state} /> : aim.kind === 'winters' ? <><span>{aim.kg} kg winters <b>{Math.min(good, aim.times)}</b> of {aim.times}</span><Meter of={good / aim.times} name={`Winters with ${aim.kg} kg`} /></> : goal === null ? <><span>{back < 0 ? <>Still to earn back <b>{dollars(-back)}</b></> : <b>All earned back</b>}</span><Meter of={1 + Math.min(0, back) / Math.max(1, PLACES[state.place].price)} name="Earned back" /></> : <><span>Best winter <b>{kilos(state.bestKg)}</b> of {goal} kg</span><Meter of={state.bestKg / goal} name="Best winter" /></>}<span>{state.loan > 0 ? <>Loan <b>{dollars(state.loan)}</b></> : <b>Loan cleared</b>}</span></div>
      </div>
      <Blocks game={game} state={state} inert={covered} />
      {working && !picking && !game.below && <Beside game={game} state={state} inert={covered} />}
      {working && !picking && !game.below && <WishTag game={game} state={state} inert={covered} />}
      {working && !picking && !game.below && <Gaston game={game} state={state} inert={covered} />}
      {about && <Visitor game={game} state={state} inert={covered} />}
      <div className="corner"><Basket game={game} state={state} inert={covered} /><button type="button" className="below" aria-pressed={game.below} inert={covered} onClick={() => { game.lift(); }}>{game.below ? 'Put the grass back' : 'Look below'}</button></div>
      <div className={`dock ${picking ? 'picking' : ''}`} ref={bottom} inert={covered}>
        {!picking && <Advice game={game} state={state} covered={covered} saidRef={game.said} passing={about && game.tab !== 'ground'} />}
        <div className="panel" key={game.tab} tabIndex={-1}>
          {about && game.tab === 'ground' && game.chosen === null && <PassingBy game={game} state={state} />}
          {game.tab === 'ground' && <Ground game={game} state={state} />}{game.tab === 'farm' && <Farm game={game} state={state} />}{game.tab === 'kennel' && <Kennel game={game} state={state} still={game.calm || covered} />}{game.tab === 'bank' && <Bank game={game} state={state} />}
        </div>
        <nav className="tabs">{TABS.map(({ id, name, icon }) => { const sold = id === 'farm' && state.water?.bid === null && seasonOf(state.season) === 'spring' && state.blocks.some(({ tree }) => tree !== null), waits = id === 'kennel' && state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block)); return <button key={id} type="button" aria-current={game.tab === id ? 'page' : undefined} aria-label={waits ? `${name}, a hunt waits` : sold ? `${name}, water is for sale` : undefined} onClick={() => { game.go(id); }}><Picture name={`icon-${icon}`} />{name}{(waits || sold) && <i className="waits" data-testid="waits" aria-hidden="true">!</i>}</button>; })}<End game={game} state={state} /></nav>
      </div>
      {ledger && <Ledger state={state} profile={game.profile} close={() => { setLedger(false); }} />}
      {!ledger && <Sheets game={game} state={state} />}
    </>
  );
}

/** What the forecaster said, for as long as that summer is not over. */
const Forecast = ({ state }: { readonly state: GameState }): ReactElement | null => (state.water !== null && state.season % 4 < 2 ? <small className="forecast" data-testid="forecast">Dry summer: <b>{OUTLOOK_WORDS[state.water.outlook]}</b></small> : state.perks.forecast === null ? null : <small className="forecast" data-testid="forecast">{seasonOf(state.season) === 'summer' ? 'This' : 'Next'} summer: <b>{state.perks.forecast}</b></small>);

/** `saidRef` holds what the card said last. It outlives the card, which makes way for the picking of blocks and for other screens, and comes back with the same line. */
function Advice({ game, state, covered, saidRef, passing }: { readonly game: Game; readonly state: GameState; readonly covered: boolean; readonly saidRef: RefObject<string>; /** Whether a visitor that has no room on the land is said here, as no other place on the screen does. */ readonly passing: boolean }): ReactElement {
  const { who, line, more, glad } = adviceFor(state), words = useRef<HTMLSpanElement>(null), news = game.fresh !== null && Object.hasOwn(PAGES, game.fresh) ? PAGES[game.fresh as PageId].title : null, now = news ?? line, still = game.calm || covered, [open, setOpen] = useState<string | null>(null), here = `${line} ${game.tab} ${game.chosen ?? ''}`, shown = open === here;
  // It lies over the work, where a tap spends money.
  useSlipsAfter(shown);
  // New words come in softly, once somebody can see them. The face looks there first, so it knows that they are new.
  useLayoutEffect(() => {
    if (covered || saidRef.current === now) return;
    if (!still) words.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: 'ease-out' });
    saidRef.current = now;
  }, [covered, still, now, saidRef]);
  // Whoever is overdrawn hears of that before a question.
  const ask = state.cash >= 0 ? game.asks : null;
  if (passing && state.cash >= 0 && state.wild.visit !== null && game.perch() === null) {
    // The animal leaves, and the page and the question wait. It lies over the words that it stands in for, and so takes their height: with less of it the land could have room for the animal after all, and the two would take turns.
    const [kind, picture, small, text] = news !== null ? ['news', <Picture key="book" name="icon-book" />, 'New in the Almanac', news] : ask !== null ? ['asks', asking(state, ask), ASKS[ask].about, ASKS[ask].line] : ['', <span key="face" className="face small" />, PEOPLE[who].name, line];
    return <div className="instead"><div className={`advice ${kind}`} aria-hidden="true">{picture}<span><small>{small}</small><b>{text}</b></span></div><PassingBy game={game} state={state} drawn /></div>;
  }
  if (news !== null) return <button type="button" className="advice news" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" /><span ref={words}><small>New in the Almanac</small><b>{news}</b></span></button>;
  if (ask !== null) return <AskLine game={game} state={state} ask={ask} />;
  return (
    <button type="button" className="advice" aria-expanded={shown} data-testid="advice" onClick={() => { game.sound('tap'); setOpen(shown ? null : here); }}>
      <Face who={who} line={line} still={still} glad={glad} small said={saidRef} /><span ref={words}><small>{PEOPLE[who].name}</small><b>{line}</b></span>{shown && <em>{more}</em>}
    </button>
  );
}

function End({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const { asked, ask } = useSure<string>(), wasted = state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block)), unsold = laden(state);
  // The question is what it asks and what had happened by then, so that after a hunt or a sale it is asked afresh.
  const question = `${state.season} ${unsold ? 'sell' : 'leave'} ${state.hunted.length}`, sure = asked === question;
  return (
    <button type="button" className={`end ${sure ? 'hot' : ''}`} data-testid="end" onClick={(event) => { if (wasted || unsold) ask(event, question, () => { game.do({ type: 'end' }); }); else game.do({ type: 'end' }); }}>
      {sure ? <b>{unsold ? sureOf(state) : 'Leave the truffles?'}</b> : <><b>End season</b><small aria-label={`${count(state.labour, 'labour', 'labour')} left`}><span className="pips" aria-hidden="true">{Array.from({ length: Math.max(LABOUR, state.labour) }, (_, i) => <i key={i} className={i < state.labour ? 'on' : ''} />)}</span></small></>}
    </button>
  );
}

/** The blocks again, as buttons, for keys and for screen readers. The picture says all of it to everybody else. */
function Blocks({ game, state, inert }: { readonly game: Game; readonly state: GameState; readonly inert: boolean }): ReactElement {
  const open = game.openBlocks, { focused } = game, at = focused === null || inert ? null : game.spotOf(focused);
  useEffect(() => () => { game.focus(null); }, [game]);
  const done = (id: number): string => { const block = state.blocks[id]; if (block === undefined || !searchedNow(block, state)) return ''; const kg = gaveNow(block, state.season); return gastonsBlock(state) === id ? 'Gaston was here, done for this winter' : `searched this winter${kg === undefined ? '' : kg === 0 ? ', no black truffle' : `, gave ${weighed(kg)}`}, done for this winter`; };
  const says = (block: Block): string => { const { id, tree, flies, known } = block, ph = expectedPh(block, state.season); return [nameOf(id), tree === null ? 'bare' : treeName(state, block).toLowerCase(), done(id), drinkOf(state, block).toLowerCase(), scorchedWords(state, block).join(' ').toLowerCase().replace(/\.$/, ''), isRinged(block) ? 'bare ring' : '', flies && done(id) === '' ? 'flies' : '', ph === null ? '' : `pH ${(known.ph?.added ?? 0) > 0 ? 'about ' : ''}${ph.toFixed(1)}`, game.held === null ? '' : limeLeft(game.held.job, block, state.season)].filter((one) => one !== '').join(', '); };
  return (
    <>
      <div className="unseen" role="group" aria-label="Blocks" inert={inert}>{state.blocks.map((block) => { const { id } = block; return <button key={id} type="button" data-testid={`block-${id}`} aria-pressed={game.held?.blocks.includes(id) ?? game.chosen === id} aria-disabled={open !== null && !open.includes(id)} onFocus={() => { game.focus(id); }} onBlur={() => { game.focus(null); }} onClick={() => { game.tapBlock(id); }}>{says(block)}</button>; })}</div>
      {/* Whoever goes by keys and by sight reads it at the block itself. */}
      {at !== null && <span className="tag" aria-hidden="true" style={{ left: at.x, top: at.under ? at.y + at.up : at.y - at.up, transform: `translate(${leanOf(at.x, document.documentElement.clientWidth) * -100}%, ${at.under ? '8px' : 'calc(-100% - 8px)'})` }}>{state.blocks.filter(({ id }) => id === focused).map(says)}</span>}
    </>
  );
}
