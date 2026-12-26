import { useCallback, useEffect, useState, useSyncExternalStore, type PointerEvent, type ReactElement } from 'react';
import { startAfresh } from './afresh';
import type { Game } from './Game';
import { Almanac } from './components/Almanac';
import { Play } from './components/Play';
import { SettingsScreen } from './components/Settings';
import { Title } from './components/Title';
import { useSlips } from './components/useSlips';
import { slips } from './slips';

/** Where on the picture a finger is. */
function where(event: PointerEvent): readonly [number, number] { const box = event.currentTarget.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; }

/** It goes by itself when the picture comes back, perhaps just as somebody taps. */
function Lost(): ReactElement {
  useSlips();
  return <div className="over" role="alert"><div className="sheet"><h2>The picture is gone</h2><p>Your phone needed the memory. The orchard is saved.</p><button type="button" className="go whole" onClick={() => { location.reload(); }}>Bring it back</button></div></div>;
}

export function App({ game }: { readonly game: Game }): ReactElement {
  useSyncExternalStore(game.watch, () => game.version);
  const host = useCallback((element: HTMLDivElement | null) => { if (element !== null) game.attach(element); }, [game]), [failed, setFailed] = useState(false), { screen } = game;
  useEffect(() => slips.listen(document), []);
  useEffect(() => {
    const view = window.visualViewport, look = (): void => { document.documentElement.toggleAttribute('data-zoomed', (view?.scale ?? 1) > 1.01); };
    look(); view?.addEventListener('resize', look);
    return () => { view?.removeEventListener('resize', look); };
  }, []);
  return (
    <main className={`tw ${game.calm ? 'calm' : 'lively'} ${game.profile.settings.large ? 'large' : ''}`} data-screen={screen} data-phase={game.state?.phase}>
      {/* The click does nothing. But browsers move a touch to the nearest thing that can be clicked, and without it a tap on a block went to the button beside it. */}
      <div className="canvas" ref={host} data-testid="board" data-free={game.outing === null ? undefined : ''} onClick={() => undefined}
        onPointerDown={(event) => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); game.press(...where(event)); }} onPointerMove={(event) => { if (event.isPrimary) game.drag(...where(event)); }}
        onPointerUp={() => { game.release(); }} onPointerCancel={() => { game.release(); }} />
      {screen === 'loading' && <div className="over solid"><div className="loading"><p>Opening the gate</p><div className="bar"><i style={{ width: `${game.loaded * 100}%` }} /></div></div></div>}
      {screen === 'failed' && (
        <div className="over solid" role="alert"><div className="sheet">
          <h2>The game could not start</h2><p>Check your connection and try again. It also needs a browser with 3D graphics turned on.</p>
          {/* What fails twice may be the release that is kept. */}
          <button type="button" className="go whole" onClick={() => { if (failed) startAfresh(true); else { setFailed(true); void game.start(); } }}>Try again</button>
        </div></div>
      )}
      {screen === 'title' && <Title game={game} />}
      {screen === 'play' && game.state !== null && <Play game={game} state={game.state} />}
      {screen === 'almanac' && <Almanac game={game} />}
      {screen === 'settings' && <SettingsScreen game={game} />}
      {game.graphics === 'lost' && <Lost />}
    </main>
  );
}
