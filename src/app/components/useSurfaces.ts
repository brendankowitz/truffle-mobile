import { useEffect, type RefObject } from 'react';
import type { Surface } from '@render/rain';
import type { Game } from '../Game';

/** What has an upper edge for the rain to hit. The land on a card is a window, so only the words under it count. */
const SURFACES = '.menu .go:not(.gone), .place[aria-checked=true] .tells, .head, .below, .dock, .advice, .over .sheet';

/** Where they are on the canvas now. */
export function surfacesOf(page: HTMLElement): readonly Surface[] {
  const { left, top } = page.querySelector('.canvas')?.getBoundingClientRect() ?? { left: 0, top: 0 };
  return [...page.querySelectorAll<HTMLElement>(SURFACES)].flatMap((one) => {
    const { x, y, width: w, height: h } = one.getBoundingClientRect();
    return w === 0 || h === 0 ? [] : [{ x: x - left, y: y - top, w, h, round: Number.parseFloat(getComputedStyle(one).borderTopLeftRadius) || 0, airy: one.matches('.head') }];
  });
}
/** Tells the canvas of them, once for each change of what is on the page and where. */
export function useSurfaces(game: Game, page: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const root = page.current;
    if (root === null || typeof ResizeObserver === 'undefined') return;
    let asked = 0;
    const sizes = new ResizeObserver(() => { ask(); });
    const measure = (): void => { asked = 0; game.surfaces(surfacesOf(root)); };
    // Many things change at once, and are measured together before the next picture.
    const ask = (): void => { if (asked === 0) asked = requestAnimationFrame(measure); };
    const parts = new MutationObserver(() => { sizes.disconnect(); for (const one of [root, ...root.querySelectorAll(SURFACES)]) sizes.observe(one); ask(); });
    parts.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-checked'] });
    sizes.observe(root);
    // A row of cards that is swiped, a long sheet that is moved, and whatever slides or grows into its place.
    const moves = ['scroll', 'transitionend', 'animationend'] as const;
    for (const kind of moves) root.addEventListener(kind, ask, true);
    window.addEventListener('resize', ask); ask();
    return () => { cancelAnimationFrame(asked); parts.disconnect(); sizes.disconnect(); for (const kind of moves) root.removeEventListener(kind, ask, true); window.removeEventListener('resize', ask); };
  }, [game, page]);
}
