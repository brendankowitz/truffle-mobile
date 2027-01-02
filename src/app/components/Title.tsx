import { useCallback, useEffect, useRef, type ReactElement } from 'react';
import { COMPANION_NAMES } from '@game/content';
import { AWAY, type Stop } from '@game/island';
import { isOpen } from '@progress/profile';
import { CARD } from '../../story/away';
import type { Game } from '../Game';
import { dailyWords } from '../daily';
import { offline } from '../offline';
import { count, whenOf } from '../words';
import { isWrapped } from '../wrapped';
import { Picture, Unsaved } from './Parts';
import { useToday } from './useToday';
import { News } from './News';
import { Leaving, NewVersion, useLeaving } from './Phone';
import { Places } from './Places';
import { useRoom } from './useRoom';
import { useSlipsAfter } from './useSlips';
import { useSure } from './useSure';

export function Title({ game }: { readonly game: Game }): ReactElement {
  const now = useToday();
  const { orchards, unread, carry, runs, feats } = game.profile, { card, ground } = game, run = card === ground ? runs[ground] ?? null : null, ended = run?.phase === 'over', { asked, ask } = useSure<Stop>(), leaving = useLeaving(), top = useRef<HTMLElement>(null), bottom = useRef<HTMLDivElement>(null);
  useRoom(game, top, bottom);
  // Once after an update, and over the title alone.
  const news = leaving === null ? game.news : [], telling = news.length > 0, told = useRef(false), read = useCallback(() => { game.readNews(); }, [game]);
  useEffect(() => {
    // Whoever plays by keys is not left nowhere when it closes.
    if (told.current && !telling) bottom.current?.querySelector<HTMLButtonElement>('button:enabled')?.focus({ preventScroll: true });
    told.current = telling;
  }, [telling]);
  useSlipsAfter(true);
  // The land of the island is not behind its card, so the orchard before it stays there.
  const away = card === AWAY && isOpen(game.profile, AWAY), sure = asked === card, locked = card !== ground, here = game.arrival === 'here' && !locked;
  const left = [carry.cash > 0 ? 'some savings' : '', carry.mudge ? carry.called ?? COMPANION_NAMES[carry.who ?? 'mudge'] : '', carry.reputation > 0 ? 'a good name' : ''].filter((one) => one !== '');
  const brings = left.length > 0 && <small>You bring {left.length === 1 ? left[0] : `${left.slice(0, -1).join(', ')} and ${left.at(-1) ?? ''}`}</small>;
  // Not every browser asks again for a piece that did not come once, for as long as the page is open, and a new release may have replaced it. So trying again for the island begins the page anew, unless nothing can be saved: then all that was played is in this page alone. Until the new one is there the whole title is covered.
  // While the piece is on its way the button only looks disabled, as whoever goes by keys would lose their place on one that is.
  const failed = !away || game.evenings === 0 ? '' : game.evenings > 1 && !game.saves ? CARD.stuck : CARD.failed;
  return (
    <>
      <div className="title" inert={leaving !== null || telling}>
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
          {away ? <button type="button" className="go whole" data-testid="start" disabled={!game.canSetOut && !game.setsOut} aria-disabled={game.setsOut || undefined} onClick={() => { if (game.setsOut) return; if (game.evenings > 0 && game.saves) offline.again(); else void game.openEvening(); }}>{game.setsOut ? 'One moment' : game.evenings > 0 ? <>Try again<small>{failed}</small></> : game.profile.island.evening === null ? CARD.go : CARD.back}</button>
          : game.arrival === 'missing' && !locked ? <button type="button" className="go whole" data-testid="again" onClick={() => { game.again(); }}>Try again<small>The pictures of this place did not come</small></button> :
          <button type="button" className={`go whole ${run === null ? '' : sure ? 'hot' : 'dim'}`} data-testid="start" disabled={!here} onClick={(event) => { if (run === null) game.begin(); else ask(event, card, () => { game.begin(); }); }}>
            {locked ? 'Locked' : sure ? <>Leave the old one?<small>{ended ? 'Only its ending cannot be read again' : 'It cannot be brought back'}</small></> : <>{orchards === 0 || (run === null && feats[ground] === undefined) ? 'Open the gate' : 'A new orchard'}{(run === null || ended) && brings}</>}
          </button>}
          </div>
          <div className={game.hasDaily ? 'pair three' : 'pair'}>
            {game.hasDaily && <button type="button" className="go dim" data-testid="daily" disabled={!game.canHuntDaily} onClick={() => { game.openDaily(); }}>{dailyWords(game.profile.daily, now)}</button>}
            <button type="button" className="go dim" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" />Almanac{unread.length > 0 && <b className="new" aria-label={count(unread.length, 'new page')}>{unread.length}</b>}</button>
            <button type="button" className="go dim" onClick={() => { game.open('settings'); }}>Settings</button>
          </div>
          <p className="unseen" role="status">{failed}</p>
          {!game.kept && <p className="best">This save is from a newer version. {isWrapped() ? 'Update the app' : 'Close this window'} and open the game again. Until then nothing you play here is saved, and nothing is written over it.</p>}
        </div>
      </div>
      {telling && <News notes={news} close={read} />}
      {leaving !== null && <Leaving why={leaving} />}
    </>
  );
}
