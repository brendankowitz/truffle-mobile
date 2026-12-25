import { useEffect, type RefObject } from 'react';
import type { Game } from '../Game';

/** Tells the canvas how much of the screen the header and the dock cover, whenever that changes. `on` changes when they are others. */
export function useRoom(game: Game, top: RefObject<HTMLElement | null>, bottom: RefObject<HTMLElement | null>, on?: unknown): void {
  useEffect(() => {
    const measure = (): void => { const high = top.current?.getBoundingClientRect(), low = bottom.current?.getBoundingClientRect(); top.current?.parentElement?.style.setProperty('--head', `${high?.bottom ?? 0}px`); game.room(high?.bottom ?? 0, low === undefined ? 0 : window.innerHeight - low.top); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    for (const one of [top.current, bottom.current]) if (one !== null) watch.observe(one);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  }, [game, top, bottom, on]);
}
