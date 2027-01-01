import { useEffect, type RefObject } from 'react';
import type { Game } from '../Game';

/** Tells the canvas how much of the screen the header and the dock cover, whenever that changes. `near` is for when blocks can be tapped there, and `on` changes when the header and the dock are others. */
export function useRoom(game: Game, top: RefObject<HTMLElement | null>, bottom: RefObject<HTMLElement | null>, near = false, on?: unknown): void {
  useEffect(() => {
    const measure = (): void => {
      // Not by the height of the window: on an iPhone that is less while somebody has made the page larger.
      const head = (top.current?.getBoundingClientRect().bottom ?? 0) - (top.current?.parentElement?.getBoundingClientRect().top ?? 0), dock = bottom.current, floor = dock?.parentElement?.getBoundingClientRect().bottom ?? 0;
      top.current?.parentElement?.style.setProperty('--head', `${head}px`);
      // The advice stands up above the dock, and is the first thing in it.
      const covers = (): number => (dock === null ? 0 : floor - Math.min(dock.getBoundingClientRect().top, (dock.firstElementChild ?? dock).getBoundingClientRect().top)), all = covers(), tile = dock?.querySelector<HTMLElement>('.tile.yard') ?? null;
      // What goes with the tile that stands in for the farm stand is seen by taking it away: the panel has a least height, so the tile's own is not the answer, and two pixels out would have it come and go for ever.
      let spare = 0;
      if (tile !== null && tile.getClientRects().length > 0) { tile.style.display = 'none'; spare = all - covers(); tile.style.display = ''; }
      game.room(head, all, near, spare);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    for (const one of [top.current, bottom.current]) if (one !== null) watch.observe(one);
    window.addEventListener('resize', measure);
    return () => { watch.disconnect(); window.removeEventListener('resize', measure); };
  }, [game, top, bottom, near, on]);
}
