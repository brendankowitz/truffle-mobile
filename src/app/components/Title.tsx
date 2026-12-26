import { useLayoutEffect, useRef, type ReactElement } from 'react';
import type { Game } from '../Game';
import { count, kilos, whenOf } from '../words';
import { slips } from '../slips';
import { Picture } from './Parts';
import { Leaving, NewVersion, useLeaving } from './Phone';
import { useRoom } from './useRoom';
import { useSure } from './useSure';

export function Title({ game }: { readonly game: Game }): ReactElement {
  const { run, orchards, bestKg, wins, unread, carry } = game.profile, { asked, ask } = useSure<'new'>(), leaving = useLeaving(), top = useRef<HTMLElement>(null), bottom = useRef<HTMLDivElement>(null);
  useRoom(game, top, bottom);
  // Only when it goes. It comes by itself, and there is nothing on it to press by mistake.
  useLayoutEffect(() => () => { slips.changed(); }, []);
  const left = [carry.cash > 0 ? 'some savings' : '', carry.mudge ? 'Mudge' : '', carry.reputation > 0 ? 'a good name' : ''].filter((one) => one !== '');
  return (
    <>
      <div className="title" inert={leaving}>
        <header ref={top}><h1>Trufflewick</h1><p>A truffle orchard story</p></header>
        <div className="menu" ref={bottom}>
          <NewVersion />
          {run !== null && <button type="button" className="go whole" data-testid="continue" onClick={() => { game.goOn(); }}>Go on<small>{whenOf(run.season)}</small></button>}
          <button type="button" className={`go whole ${run === null ? '' : asked === null ? 'dim' : 'hot'}`} data-testid="start" onClick={() => { if (run === null) game.begin(); else ask('new', () => { game.begin(); }); }}>
            {asked !== null ? <>Leave the old one?<small>It cannot be brought back</small></> : <>{orchards === 0 ? 'Open the gate' : 'A new orchard'}{run === null && left.length > 0 && <small>You bring {left.join(', ').replace(/, ([^,]*)$/, ' and $1')}</small>}</>}
          </button>
          <div className="pair">
            <button type="button" className="go dim" onClick={() => { game.open('almanac'); }}><Picture name="icon-book" />Almanac{unread.length > 0 && <b className="new" aria-label={count(unread.length, 'new page')}>{unread.length}</b>}</button>
            <button type="button" className="go dim" onClick={() => { game.open('settings'); }}>Settings</button>
          </div>
          {bestKg > 0 && <p className="best">Best winter {kilos(bestKg)} kg{wins > 0 ? `. ${count(wins, 'loan')} cleared` : ''}</p>}
          {!game.kept && <p className="best">This save is from a newer version. Nothing will be written over it.</p>}
        </div>
      </div>
      {leaving && <Leaving />}
    </>
  );
}
