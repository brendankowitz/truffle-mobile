import { useEffect, useRef, type RefObject } from 'react';
import type { Game } from '../Game';

/**
 * For whoever goes by keys. When blocks are to be picked, the panel is another one, and the button that was pressed is
 * gone. So the focus goes to Back, and afterwards to the tile it came from. Escape does the same as Back.
 */
export function useBack(game: Game, dock: RefObject<HTMLElement | null>, covered: boolean): void {
  const tile = game.held !== null ? `job-${game.held.job}` : game.way !== null ? `way-${game.way}` : null, was = useRef<string | null>(null), picking = tile !== null;
  useEffect(() => {
    const from = was.current;
    was.current = tile;
    // Whoever left by a tab stays on it, and a sheet has the focus for itself.
    if (tile === from || covered || document.activeElement?.closest('.tabs') != null) return;
    const panel = dock.current?.querySelector<HTMLElement>('.panel'), to = panel?.querySelector<HTMLElement>(tile !== null ? '.link' : `[data-testid=${from ?? ''}]:enabled`) ?? panel;
    to?.focus({ preventScroll: true });
  }, [tile, dock, covered]);
  useEffect(() => {
    if (!picking || covered) return;
    const back = ({ key }: KeyboardEvent): void => { if (key === 'Escape') game.look(null); };
    document.addEventListener('keydown', back);
    return () => { document.removeEventListener('keydown', back); };
  }, [game, picking, covered]);
}
