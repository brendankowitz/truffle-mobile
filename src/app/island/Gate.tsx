import { useState, type ReactElement } from 'react';
import { GATE } from '../../story/island';
import type { Game } from '../Game';
import { startAfresh } from '../afresh';

/** The way to the island. Not every browser asks again for a piece that did not come once, for as long as the page is open, and a new release may have replaced it. So trying again begins the page anew, unless nothing can be saved: then all that was played is in this page alone. */
export function Gate({ game }: { readonly game: Game }): ReactElement {
  const [going, setGoing] = useState(false), { evenings, saves } = game, failed = evenings === 0 ? '' : evenings > 1 && !saves ? GATE.stuck : GATE.failed;
  return (
    <>
      <button type="button" className="go dim whole" data-testid="evening" disabled={going} onClick={() => { if (evenings > 0 && saves) { setGoing(true); startAfresh(false); } else void game.openEvening(); }}>{going ? 'One moment' : evenings > 0 ? <>Try again<small>{failed}</small></> : GATE.go}</button>
      <p className="unseen" role="status">{failed}</p>
    </>
  );
}
