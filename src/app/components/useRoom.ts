import { useEffect, type RefObject } from 'react';
import type { Game } from '../Game';

/** Tells the canvas how much of the screen the header and the dock cover, whenever that changes. `near` is for when blocks can be tapped there, and `on` changes when the header and the dock are others. */
export function useRoom(game: Game, top: RefObject<HTMLElement | null>, bottom: RefObject<HTMLElement | null>, near = false, on?: unknown): void {
  useEffect(() => {
    const measure = (): void => {
      // Not by the height of the window: on an iPhone that is less while somebody has made the page larger.
      const head = top.current?.getBoundingClientRect().bottom ?? 0, dock = bottom.current, floor = dock?.parentElement?.getBoundingClientRect().bottom ?? 0;
      top.current?.parentElement?.style.setProperty('--head', `${head}px`);
      // The tile that stands in for the farm stand has a row of its own, or shares one, and then it takes no room.
      const tile = dock?.querySelector('.tile.yard') ?? null, before = tile?.previousElementSibling ?? null, spare = tile === null || before === null || tile.getClientRects().length === 0 ? 0 : Math.max(0, tile.getBoundingClientRect().bottom - before.getBoundingClientRect().bottom);
      // The advice stands up above the dock, and is the first thing in it.
      game.room(head, dock === null ? 0 : floor - Math.min(dock.getBoundingClientRect().top, (dock.firstElementChild ?? dock).getBoundingClientRect().top), near, spare);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    for (const one of [top.current, bottom.current]) if (one !== null) watch.observe(one);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  }, [game, top, bottom, near, on]);
}
