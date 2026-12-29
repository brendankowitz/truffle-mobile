import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Game } from '../Game';

/**
 * For whoever goes by keys. When blocks are to be picked, the panel is another one, and the button that was pressed is
 * gone. So the focus goes to Back, and afterwards to the tile it came from. Escape does the same as Back.
 * A sheet of the farm gives it back to what opened it, or to the advice where that was a question and is answered.
 * A sheet or a morning can leave it nowhere at all, and then it goes on to the animal whose card that was, or to the basket, if there is one.
 */
export function useBack(game: Game, dock: RefObject<HTMLElement | null>, covered: boolean): void {
  const tile = game.held !== null ? `job-${game.held.job}` : game.way !== null ? `way-${game.way}` : null, was = useRef<string | null>(null), picking = tile !== null, out = game.outing !== null, away = useRef(false), met = useRef(false), opener = useRef<HTMLElement | null>(null), { beside } = game;
  // Before the sheet takes the focus.
  useLayoutEffect(() => { if (beside === null) return; const on = document.activeElement; if (opener.current === null && on instanceof HTMLElement && on !== document.body && on.closest('.sheet') === null) opener.current = on; }, [beside]);
  useEffect(() => {
    // A morning takes the panel away, so whoever comes back from it lands as if the blocks had only just been asked for.
    if (out) { was.current = null; away.current = true; return; }
    // A sheet has the focus for itself. What lies under it is looked at once it is gone.
    if (covered) { away.current = true; met.current = game.visit !== null; return; }
    const from = was.current, back = away.current, animal = met.current ? dock.current?.parentElement?.querySelector<HTMLElement>('[data-testid=visitor], [data-testid=passing]') : null;
    was.current = tile;
    away.current = false; met.current = false;
    const by = opener.current; opener.current = null;
    if (back && by !== null && document.activeElement === document.body) {
      (by.isConnected ? by : dock.current?.querySelector<HTMLElement>('.advice'))?.focus({ preventScroll: true });
      if (document.activeElement !== document.body) return;
    }
    // Whoever left by a tab stays on it.
    const lost = back && tile === from && document.activeElement === document.body;
    if ((tile === from && !lost) || document.activeElement?.closest('.tabs') != null) return;
    const panel = dock.current?.querySelector<HTMLElement>('.panel'), to = (lost ? animal : null) ?? panel?.querySelector<HTMLElement>(lost ? '[data-testid=market]' : tile !== null ? '.link' : `[data-testid=${from ?? ''}]:enabled`) ?? (lost ? panel?.querySelector<HTMLElement>('.link') : null) ?? panel;
    to?.focus({ preventScroll: true });
  }, [game, tile, dock, covered, out]);
  useEffect(() => {
    if (!picking || covered) return;
    const back = ({ key }: KeyboardEvent): void => { if (key === 'Escape') game.look(null); };
    document.addEventListener('keydown', back);
    return () => { document.removeEventListener('keydown', back); };
  }, [game, picking, covered]);
}
