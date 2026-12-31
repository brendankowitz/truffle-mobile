import { useEffect, useRef, type RefObject } from 'react';

/**
 * For whoever goes by keys, where a card takes the place of the tile it was opened from. The focus goes to its Back, and afterwards to the tile, or to the panel where that is gone or off. Escape does the same as Back.
 * A button in it can go once it is pressed, as others take its place, or be off. Then the focus is on Back again.
 * What asks for blocks has the same from `useBack`.
 */
export function useCard(tile: string, close: () => void): RefObject<HTMLDivElement | null> {
  const card = useRef<HTMLDivElement>(null), closes = useRef(close), last = useRef<Element | null>(null);
  useEffect(() => {
    closes.current = close; const own = card.current, on = document.activeElement;
    if (own !== null && last.current !== null && on === document.body && (!last.current.isConnected || last.current.matches(':disabled'))) own.querySelector<HTMLElement>('.link')?.focus({ preventScroll: true });
  });
  useEffect(() => {
    const own = card.current, panel = own?.closest<HTMLElement>('.panel'), nowhere = (): boolean => document.activeElement === document.body;
    if (nowhere()) own?.querySelector<HTMLElement>('.link')?.focus({ preventScroll: true });
    // Under a sheet it is not the card that is meant.
    const back = ({ key }: KeyboardEvent): void => { if (key === 'Escape' && own?.closest('[inert]') === null) closes.current(); };
    const seen = ({ target }: FocusEvent): void => { last.current = target instanceof Element ? target : null; };
    document.addEventListener('keydown', back); own?.addEventListener('focusin', seen);
    return () => { document.removeEventListener('keydown', back); own?.removeEventListener('focusin', seen); if (nowhere()) (panel?.querySelector<HTMLElement>(`[data-testid=${tile}]:enabled`) ?? panel)?.focus({ preventScroll: true }); };
  }, [tile]);
  return card;
}
