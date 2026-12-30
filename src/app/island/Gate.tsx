import type { ReactElement } from 'react';
import { GATE } from '../../story/island';
import type { Game } from '../Game';
import { offline } from '../offline';

/** The way to the island. While its piece is on the way it says so, and only looks disabled, as whoever goes by keys would lose their place on a button that is. Not every browser asks again for a piece that did not come once, for as long as the page is open, and a new release may have replaced it. So trying again begins the page anew, unless nothing can be saved: then all that was played is in this page alone. Until that page is there the whole title is covered. */
export function Gate({ game }: { readonly game: Game }): ReactElement {
  const { evenings, saves, canSetOut, setsOut } = game, failed = evenings === 0 ? '' : evenings > 1 && !saves ? GATE.stuck : GATE.failed;
  return (
    <>
      <button type="button" className="go dim whole" data-testid="evening" disabled={!canSetOut && !setsOut} aria-disabled={setsOut || undefined} onClick={() => { if (setsOut) return; if (evenings > 0 && saves) offline.again(); else void game.openEvening(); }}>{setsOut ? 'One moment' : evenings > 0 ? <>Try again<small>{failed}</small></> : GATE.go}</button>
      <p className="unseen" role="status">{failed}</p>
    </>
  );
}
