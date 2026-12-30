import { useRef, useState, type ReactElement } from 'react';
import { COMPANION_NAMES, type PlaceId } from '@game/content';
import { GATE } from '../../story/island';
import type { Game } from '../Game';
import { startAfresh } from '../afresh';
import { ISLAND } from '../apart';
import { dailyWords } from '../daily';
import { count, whenOf } from '../words';
import { isWrapped } from '../wrapped';
import { Picture, Unsaved } from './Parts';
import { useToday } from './useToday';
import { Leaving, NewVersion, useLeaving } from './Phone';
import { Places } from './Places';
import { useRoom } from './useRoom';
import { useSlipsAfter } from './useSlips';
import { useSure } from './useSure';

/** The way to the island. Safari keeps a failure for as long as the page is open, and a new release may have replaced that piece. So trying again begins the page anew, unless nothing can be saved: then all that was played is in this page alone. */
function Away({ game }: { readonly game: Game }): ReactElement {
  const [going, setGoing] = useState(false), { evenings, saves } = game, failed = evenings === 0 ? '' : evenings > 1 && !saves ? GATE.stuck : GATE.failed;
  return (
    <>
      <button type="button" className="go dim whole" data-testid="evening" disabled={going} onClick={() => { if (evenings > 0 && saves) { setGoing(true); startAfresh(false); } else void game.openEvening(); }}>{going ? 'One moment' : evenings > 0 ? <>Try again<small>{failed}</small></> : GATE.go}</button>
      <p className="unseen" role="status">{failed}</p>
    </>
  );
}

export function Title({ game }: { readonly game: Game }): ReactElement {
  const now = useToday();
  const { orchards, unread, carry, runs, feats } = game.profile, { card, ground } = game, run = card === ground ? game.profile.runs[card] ?? null : null, ended = run?.phase === 'over', { asked, ask } = useSure<PlaceId>(), leaving = useLeaving(), top = useRef<HTMLElement>(null), bottom = useRef<HTMLDivElement>(null);
  useRoom(game, top, bottom);
  useSlipsAfter(true);
  const sure = asked === card, locked = card !== ground, here = game.arrival === 'here' && !locked;
  const left = [carry.cash > 0 ? 'some savings' : '', carry.mudge ? carry.called ?? COMPANION_NAMES[carry.who ?? 'mudge'] : '', carry.reputation > 0 ? 'a good name' : ''].filter((one) => one !== '');
  const brings = left.length > 0 && <small>You bring {left.length === 1 ? left[0] : `${left.slice(0, -1).join(', ')} and ${left.at(-1) ?? ''}`}</small>;
  return (
    <>
      <div className="title" inert={leaving}>
        <header ref={top}><h1>Trufflewick</h1><p>A truffle orchard story</p></header>
        <Places game={game} />
        <div className="menu" ref={bottom}>
          {/* First in the menu, which stands on the bottom, so that no button moves when it comes. A newer version's save has its own words below. */}
          <Unsaved saves={game.saves || !game.kept} />
          <NewVersion saves={game.saves} />
          {/* While any place has a run there is room for this, so that the cards stay as they are from one to the next. */}
          {run === null && Object.keys(runs).length > 0 && <button type="button" className="go whole gone" disabled>Go on<small>Spring</small></button>}
          {run !== null && <button type="button" className="go whole" data-testid="continue" disabled={!here} onClick={() => { game.goOn(); }}>{ended ? 'How it ended' : 'Go on'}<small>{whenOf(run.season, run.place)}</small></button>}
          <div className="start">
          {brings !== false && <button type="button" className="go whole gone" disabled>A new orchard{brings}</button>}
          {game.arrival === 'missing' && !locked ? <button type="button" className="go whole" data-testid="again" onClick={() => { game.again(); }}>Try again<small>The pictures of this place did not come</small></button> :
          <button type="button" className={`go whole ${run === null ? '' : sure ? 'hot' : 'dim'}`} data-testid="start" disabled={!here} onClick={(event) => { if (run === null) game.begin(); else ask(event, card, () => { game.begin(); }); }}>
            {locked ? 'Locked' : sure ? <>Leave the old one?<small>{ended ? 'Only its ending cannot be read again' : 'It cannot be brought back'}</small></> : <>{orchards === 0 || (run === null && feats[card] === undefined) ? 'Open the gate' : 'A new orchard'}{(run === null || ended) && brings}</>}
          </button>}
          </div>
          <div className={game.hasDaily ? 'pair three' : 'pair'}>
            {game.hasDaily && <button type="button" className="go dim" data-testid="daily" disabled={!game.canHuntDaily} onClick={() => { game.openDaily(); }}>{dailyWords(game.profile.daily, now)}</button>}
            <button type="button" className="go dim" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" />Almanac{unread.length > 0 && <b className="new" aria-label={count(unread.length, 'new page')}>{unread.length}</b>}</button>
            <button type="button" className="go dim" onClick={() => { game.open('settings'); }}>Settings</button>
          </div>
          {/* Only where the build was asked for it, until it has a card of its own. */}
          {ISLAND !== null && <Away game={game} />}
          {!game.kept && <p className="best">This save is from a newer version. {isWrapped() ? 'Update the app' : 'Close this window'} and open the game again. Until then nothing you play here is saved, and nothing is written over it.</p>}
        </div>
      </div>
      {leaving && <Leaving />}
    </>
  );
}
