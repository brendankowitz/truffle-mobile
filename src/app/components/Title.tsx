import { useRef, type ReactElement } from 'react';
import { openRun } from '@progress/profile';
import { CALLED } from '../../story/companions';
import type { Game } from '../Game';
import { count, kilos, whenOf } from '../words';
import { isWrapped } from '../wrapped';
import { Picture, Unsaved } from './Parts';
import { Leaving, NewVersion, useLeaving } from './Phone';
import { useRoom } from './useRoom';
import { useSlipsAfter } from './useSlips';
import { useSure } from './useSure';

export function Title({ game }: { readonly game: Game }): ReactElement {
  const { orchards, bestKg, wins, unread, carry } = game.profile, run = openRun(game.profile), ended = run?.phase === 'over', { asked, ask } = useSure<'new'>(), leaving = useLeaving(), top = useRef<HTMLElement>(null), bottom = useRef<HTMLDivElement>(null);
  useRoom(game, top, bottom);
  useSlipsAfter(true);
  const left = [carry.cash > 0 ? 'some savings' : '', carry.mudge ? CALLED[carry.who ?? 'mudge'].the : '', carry.reputation > 0 ? 'a good name' : ''].filter((one) => one !== '');
  return (
    <>
      <div className="title" inert={leaving}>
        <header ref={top}><h1>Trufflewick</h1><p>A truffle orchard story</p></header>
        <div className="menu" ref={bottom}>
          {/* First in the menu, which stands on the bottom, so that no button moves when it comes. A newer version's save has its own words below. */}
          <Unsaved saves={game.saves || !game.kept} />
          <NewVersion saves={game.saves} />
          {run !== null && <button type="button" className="go whole" data-testid="continue" onClick={() => { game.goOn(); }}>{ended ? 'How it ended' : 'Go on'}<small>{whenOf(run.season)}</small></button>}
          <button type="button" className={`go whole ${run === null ? '' : asked === null ? 'dim' : 'hot'}`} data-testid="start" onClick={(event) => { if (run === null) game.begin(); else ask(event, 'new', () => { game.begin(); }); }}>
            {asked !== null ? <>Leave the old one?<small>{ended ? 'Only its ending cannot be read again' : 'It cannot be brought back'}</small></> : <>{orchards === 0 ? 'Open the gate' : 'A new orchard'}{(run === null || ended) && left.length > 0 && <small>You bring {left.join(', ').replace(/, ([^,]*)$/, ' and $1')}</small>}</>}
          </button>
          <div className="pair">
            <button type="button" className="go dim" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" />Almanac{unread.length > 0 && <b className="new" aria-label={count(unread.length, 'new page')}>{unread.length}</b>}</button>
            <button type="button" className="go dim" onClick={() => { game.open('settings'); }}>Settings</button>
          </div>
          {bestKg > 0 && <p className="best">Best winter {kilos(bestKg)} kg{wins > 0 ? `. ${count(wins, 'loan')} cleared` : ''}</p>}
          {!game.kept && <p className="best">This save is from a newer version. {isWrapped() ? 'Update the app' : 'Close this window'} and open the game again. Until then nothing you play here is saved, and nothing is written over it.</p>}
        </div>
      </div>
      {leaving && <Leaving />}
    </>
  );
}
