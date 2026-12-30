/** A truffle that is drawn out of the ground, by a finger, by keys or by itself. It knows nothing of where that is. */
import { useEffect, useRef, type ReactElement } from 'react';
import type { Game } from '../Game';
import { Meter, Picture } from './Parts';

/** Whoever goes by keys lands on what has come up over the picture. */
export const land = (element: HTMLElement | null): void => { element?.focus({ preventScroll: true }); };

/** How far a finger goes for a whole lift. */
const REACH = 300;
/** How far the truffle comes up for it, in pixels. Its top shows from the start. */
const RISE = 124;
export function Lift({ game, up, nicks, dug, patient, name, lost }: { readonly game: Pick<Game, 'pull' | 'dropPull' | 'ease'>; readonly up: number; readonly nicks: number; readonly dug: boolean; readonly patient: boolean; readonly name: string; readonly lost: boolean }): ReactElement {
  const from = useRef<{ readonly y: number; readonly at: number } | null>(null), torn = dug ? nicks - 1 : nicks;
  // Wherever the finger goes while there is no picture, that is no pull.
  useEffect(() => { if (lost) from.current = null; }, [lost]);
  return (
    // The click does nothing, but a finger that starts well beside the button is not taken for a tap on it, as on the board.
    <div className="lift" data-testid="lift" data-free="" role="dialog" aria-label="Lift the truffle" ref={land} tabIndex={-1} onClick={() => undefined}
      onPointerDown={(event) => { if (!event.isPrimary) return; event.currentTarget.setPointerCapture(event.pointerId); from.current = { y: event.clientY, at: event.timeStamp }; }}
      onPointerMove={({ nativeEvent }) => {
        if (!nativeEvent.isPrimary) return;
        // A busy page gets many moves as one. Not every browser hands them over singly too.
        const singly = (nativeEvent as { getCoalescedEvents?: PointerEvent['getCoalescedEvents'] }).getCoalescedEvents?.() ?? [];
        for (const { clientY: y, timeStamp: at } of [...singly, nativeEvent]) { if (from.current === null) return; game.pull((from.current.y - y) / REACH, from.current.at, at); from.current = { y, at }; }
      }}
      onPointerUp={(event) => { if (event.isPrimary) from.current = null; }} onPointerCancel={(event) => { if (!event.isPrimary) return; from.current = null; game.dropPull(); }}>
      <div className="told"><p>{dug ? `${name} could not wait, and has dug.` : torn > 0 ? 'Gently. The skin tears.' : 'Draw it up slowly.'}</p><Meter of={up} name="Lifted" /></div>
      <div className="hole">
        <svg viewBox="0 0 290 290" aria-hidden="true"><ellipse className="earth" cx="145" cy="214" rx="141" ry="72" /><path className="cut" d="M22 232l26 14M40 252l30 12M76 270l30 6M130 278l34 1M190 274l28-7M226 260l26-13M250 240l20-12M18 204l12 5M262 206l12-6" /><ellipse className="dark" cx="145" cy="200" rx="110" ry="32" /></svg>
        <div className="mouth"><div className="truffle" key={torn} data-torn={torn > 0} style={{ transform: `translateY(${(1 - up) * RISE}px)` }}><Picture name={nicks === 0 ? 'truffle-extra' : nicks === 1 ? 'truffle-good' : nicks === 2 ? 'truffle-nicked' : 'truffle-pieces'} /></div></div>
        <svg viewBox="0 0 290 290" aria-hidden="true"><path className="lip" d="M35 200A110 32 0 0 0 255 200" /><path className={`hint ${up > 0 ? 'known' : ''}`} d="M145 276v-30M132 258l13-13 13 13" /></svg>
      </div>
      {/* Who asked for patient animals sees it. For everybody else it is there for keys and screen readers, as a dog may dig before anybody has touched anything. */}
      <button type="button" className={`go dim ${patient ? '' : 'keys'}`} onPointerDown={(event) => { event.stopPropagation(); }} onClick={() => { game.ease(); }}>Lift it for me</button>
    </div>
  );
}
