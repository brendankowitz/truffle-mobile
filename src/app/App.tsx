import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type PointerEvent, type ReactElement, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { openRun } from '@progress/profile';
import { startAfresh } from './afresh';
import type { Game } from './Game';
import { Almanac } from './components/Almanac';
import { Daily } from './components/Daily';
import { Play } from './components/Play';
import { SettingsScreen } from './components/Settings';
import { Title } from './components/Title';
import { useSlips } from './components/useSlips';
import { useSurfaces } from './components/useSurfaces';
import { slips } from './slips';
import { isWrapped } from './wrapped';

/** Where on the picture a finger is. */
function where(event: PointerEvent): readonly [number, number] { const box = event.currentTarget.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; }

/** It goes by itself when the picture comes back, perhaps just as somebody taps. */
function Lost({ game, heading }: { readonly game: Game; readonly heading: RefObject<HTMLHeadingElement | null> }): ReactElement {
  useSlips();
  const { saves, outing } = game, orchard = game.state ?? openRun(game.profile), what = game.morning !== null ? 'field' : outing?.lesson === true ? 'lesson' : 'morning';
  return <div className="over" role="alert"><div className="sheet"><h2 ref={heading} tabIndex={-1}>The picture is gone</h2><p>Your phone needed the memory.{!saves ? ' Nothing is saved just now. If you bring the picture back, whatever was not saved is lost. It may also come back by itself.' : orchard === null ? '' : ' The orchard is saved.'}{saves && outing !== null && ` If the picture comes back by itself, this ${what} goes on. If you bring it back, the ${what} ${outing.lesson ? 'has to begin' : 'starts'} again.`}</p><button type="button" className="go whole" onClick={() => { location.reload(); }}>Bring it back</button></div></div>;
}

/** Takes the keys to that heading while the picture is gone. Afterwards they are where they were, or else on whatever is up by then: a sheet, the lift, the panel. The half second after it keeps a press that was under way from landing there. */
function useAside(lost: boolean, behind: RefObject<HTMLElement | null>, heading: RefObject<HTMLHeadingElement | null>): void {
  const from = useRef<Element | null>(null);
  // Not in what the effect returns: while React is at that, it hears of no focus, and a block would not get its label back.
  useLayoutEffect(() => {
    const was = from.current;
    from.current = lost ? document.activeElement : null;
    if (lost) heading.current?.focus({ preventScroll: true });
    if (lost || !(was instanceof HTMLElement)) return;
    was.focus({ preventScroll: true });
    if (document.activeElement !== was) [...behind.current?.querySelectorAll<HTMLElement>('[tabindex]') ?? []].filter((one) => one.closest('[inert]') === null).at(-1)?.focus({ preventScroll: true });
  }, [lost, behind, heading]);
}

export function App({ game }: { readonly game: Game }): ReactElement {
  useSyncExternalStore(game.watch, () => game.version);
  const host = useCallback((element: HTMLDivElement | null) => { if (element !== null) game.attach(element); }, [game]), [failed, setFailed] = useState(false), { screen } = game;
  const lost = game.graphics === 'lost', page = useRef<HTMLElement>(null), inset = useRef<HTMLElement>(null), heading = useRef<HTMLHeadingElement>(null), look = `tw ${game.calm ? 'calm' : 'lively'} ${game.profile.settings.large ? 'large' : ''}`;
  useAside(lost, page, heading);
  useSurfaces(game, page);
  useEffect(() => slips.listen(document), []);
  useEffect(() => {
    const view = window.visualViewport, measure = (): void => { document.documentElement.toggleAttribute('data-zoomed', (view?.scale ?? 1) > 1.01); };
    measure(); view?.addEventListener('resize', measure);
    return () => { view?.removeEventListener('resize', measure); };
  }, []);
  // The height of the page and the place of the header go by the status bar too, and an iPhone may tell of that later than of the window. The canvas and `useRoom` hear of neither unless the window says so.
  useEffect(() => {
    const one = inset.current;
    if (one === null || typeof ResizeObserver === 'undefined') return;
    const size = (): string => `${one.clientWidth} ${one.clientHeight}`;
    let was = size();
    const heard = (): void => { was = size(); }, watch = new ResizeObserver(() => { if (size() !== was) window.dispatchEvent(new Event('resize')); });
    window.addEventListener('resize', heard); watch.observe(one);
    return () => { watch.disconnect(); window.removeEventListener('resize', heard); };
  }, []);
  return (
    <main className={look} ref={page} inert={lost} data-screen={screen} data-phase={game.state?.phase}>
      <i className="inset" ref={inset} />
      {/* The click does nothing. But browsers move a touch to the nearest thing that can be clicked, and without it a tap on a block went to the button beside it. */}
      <div className="canvas" ref={host} data-testid="board" data-land="" data-free={game.outing === null ? undefined : ''} onClick={() => undefined}
        /* A second finger makes the land larger. If the first had slid before, no browser need say that it was taken away. In a hunt nothing gets larger, and the first goes on leading until it is lifted itself. */
        onPointerDown={(event) => { if (!event.isPrimary) { if (game.outing === null) game.cancel(); return; } event.currentTarget.setPointerCapture(event.pointerId); game.press(...where(event)); }} onPointerMove={(event) => { if (event.isPrimary) game.drag(...where(event)); }}
        onPointerUp={(event) => { if (event.isPrimary) game.release(); }} onPointerCancel={(event) => { if (event.isPrimary || game.outing === null) game.cancel(); }} />
      {screen === 'loading' && <div className="over solid"><div className="loading"><p>Opening the gate</p><div className="bar"><i style={{ width: `${game.loaded * 100}%` }} /></div></div></div>}
      {screen === 'failed' && (
        <div className="over solid" role="alert"><div className="sheet">
          <h2>The game could not start</h2><p>{isWrapped() ? 'Try again. If that does not help, close the app and open it again.' : 'Check your connection and try again. It also needs a browser with 3D graphics turned on.'}</p>
          {/* What fails twice may be the release that is kept. */}
          <button type="button" className="go whole" onClick={() => { if (failed) startAfresh(true); else { setFailed(true); void game.start(); } }}>Try again</button>
        </div></div>
      )}
      {screen === 'title' && <Title game={game} />}
      {screen === 'play' && game.state !== null && <Play game={game} state={game.state} />}
      {screen === 'daily' && <Daily game={game} />}
      {screen === 'evening' && game.evening !== null && <game.evening.View game={game} on={game.evening.on} />}
      {screen === 'almanac' && <Almanac game={game} />}
      {screen === 'settings' && <SettingsScreen game={game} />}
      {/* Beside all the rest, which is inert. */}
      {lost && createPortal(<div className={look}><Lost game={game} heading={heading} /></div>, document.body)}
    </main>
  );
}
