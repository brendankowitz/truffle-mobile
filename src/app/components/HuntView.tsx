/** A morning with a dog. The picture and the dog say nearly everything, and this says the rest. */
import { useEffect, useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react';
import { DAILY } from '@game/daily';
import { NATURE } from '@game/dog';
import type { Grade } from '@game/hunt';
import { HIRED, sortOf } from '../../story/companions';
import type { Game, Outing } from '../Game';
import { count } from '../words';
import { Meter, Picture } from './Parts';
import { useSlips, useSlipsWhen } from './useSlips';
import { useSure } from './useSure';
import { useToday } from './useToday';

export const GRADE_WORDS: Readonly<Record<Grade, { readonly name: string; readonly art: string }>> = { extra: { name: 'Extra grade', art: 'truffle-extra' }, first: { name: 'First grade', art: 'truffle-good' }, second: { name: 'Second grade', art: 'truffle-nicked' }, pieces: { name: 'Pieces', art: 'truffle-pieces' } };
/** Whoever goes by keys lands on what has come up over the rows. */
const land = (element: HTMLElement | null): void => { element?.focus({ preventScroll: true }); };
interface Props { readonly game: Game; readonly outing: Outing; readonly top: RefObject<HTMLDivElement | null>; readonly bottom: RefObject<HTMLDivElement | null> }

export function HuntView({ game, outing, top, bottom }: Props): ReactElement {
  const now = useToday();
  // Whoever waits less long than a dog for hire, which knows the work, says so.
  const { morning } = game, { hunt, lesson, who, ready } = outing, name = who === 'biscotti' ? HIRED : game.nameOf(who), kind = sortOf(who), { dog, lift, over, grades } = hunt, sits = dog.mood === 'sit' && lift === null, hasty = !hunt.setup.patient && hunt.setup.steadiness < NATURE.hire.steadiness, covered = lift !== null || over;
  const enjoyed = `The ${kind} enjoyed it anyway.`, targets = count(hunt.truffles.length, 'target');
  // The companion finds some of its own wherever there is any, so nothing, or next to nothing, came home only from a block with as little under it.
  const told = lesson ? (grades.length === 0 ? `None of ${targets}. ${enjoyed}` : `${grades.length} of ${targets}. ${name} would like it known who did the work.`) : hunt.truffles.length === 0 ? `Nothing this time. ${enjoyed}` : grades.length === 0 ? `None by your own hand. Anything ${name} found still counts.` : 'Only this block was searched. It is done for this winter.';
  const line = !ready ? 'Finding the lead' : lift !== null ? `${name} watches you.` : sits ? `${name} sits down on the spot.${hasty ? ' It will not wait long.' : ''}` : dog.mood === 'sniff' ? `${name} slows down. Nose to the ground.` : grades.length === 0 ? `Lead ${name} with ${game.keys ? 'the arrow keys' : 'your finger'}. Watch how fast the ${kind} goes.` : 'On to the next. The scent drifts with the wind.';
  // The whole morning lies over the dock, and the lift and the basket over the morning.
  useSlips(lift !== null ? 'lift' : over);
  // Whatever ends a morning asks first. A lesson can be had again.
  const { asked, ask } = useSure<string>(), leave = `leave ${outing.steps}`, home = `home ${outing.steps}`, leaving = asked === leave, going = asked === home;
  // The praise comes up where a finger may just be tapping to leave. The keys go along to it, if they were there.
  const praise = useRef<HTMLButtonElement>(null), there = useRef(false);
  useSlipsWhen(sits ? 'praise' : 'leave');
  useLayoutEffect(() => { if (sits && there.current) praise.current?.focus({ preventScroll: true }); there.current = false; }, [sits]);
  return (
    <>
      <div className="head hunt" ref={top} inert={covered}><div className="when"><b>{morning !== null ? `Field ${morning.fields.length + 1} of ${DAILY.fields}` : lesson ? 'A lesson' : 'Winter morning'}</b><div className="left"><small>{lesson ? 'Buried targets' : count(grades.length, 'truffle')}</small><Meter of={hunt.left} name="What is left of the morning" /></div></div>
        <button type="button" className={`go slim ${going ? 'hot' : 'dim'}`} data-testid="home" disabled={morning !== null && !ready} onClick={(event) => { if (lesson) game.endOuting(); else ask(event, home, () => { game.endOuting(); }); }}>{morning !== null ? going ? <>Done here?<small className="tag">What stays in the ground counts as left</small></> : 'Done here' : going ? <>Go home?<small className="tag">What stays in the ground is lost this winter</small></> : 'Go home'}</button></div>
      <Rows game={game} name={name} inert={covered} />
      <div className="dock hunt" ref={bottom} inert={covered}>
        <p className="mood" role="status" data-mood={dog.mood}>{line}</p>
        <div className="row">{sits ? <button key="praise" ref={praise} type="button" className="go whole" data-testid="praise" onClick={() => { game.praise(); }}>Good {kind}</button>
          : <button key="leave" type="button" className={`go whole ${leaving ? 'hot' : 'dim'}`} data-testid="skip" disabled={!ready && morning === null} onFocus={() => { there.current = true; }} onBlur={() => { there.current = false; }} onClick={(event) => { if (lesson) game.skipOuting(); else ask(event, leave, () => { game.skipOuting(); }); }}>
            {morning !== null ? <>Stop for now{leaving && '?'}<small>{morning.fun ? 'It does not count' : morning.day === now ? 'Later today this field begins again' : 'The day is over, and its hunt ends here'}</small></> :
            /* It is worth more than a morning that has hardly begun, and less than a good one. So neither line may speak of a loss. */
            <>Leave it to {name}{leaving && '?'}<small>{lesson ? 'A plain lesson' : leaving ? `${name}'s basket counts, not yours` : 'Finds a little less than a good morning'}</small></>}</button>}</div>
      </div>
      {lift !== null && <Lift game={game} up={lift.up} nicks={lift.nicks} dug={lift.dug} patient={hunt.setup.patient} name={name} lost={game.graphics === 'lost'} />}
      {over && lift === null && morning === null && (
        <div className="over"><div className="sheet" role="dialog" aria-label="The basket"><h2 ref={land} tabIndex={-1}>{lesson ? 'Well done' : grades.length > 0 && grades.length === hunt.truffles.length ? 'That was all of it' : 'The morning is over'}</h2>
          <ul className="basket">{grades.map((grade, i) => <li key={i}><Picture name={lesson ? 'icon-basket' : GRADE_WORDS[grade].art} /><small>{lesson ? 'Found' : GRADE_WORDS[grade].name}</small></li>)}</ul>
          <p>{told}</p>
          <button type="button" className="go whole" data-testid="done" onClick={() => { game.endOuting(); }}>{lesson || hunt.truffles.length === 0 ? 'Home' : 'Weigh it'}</button></div></div>
      )}
    </>
  );
}

const ARROWS: ReadonlyMap<string, readonly [number, number]> = new Map([['ArrowLeft', [-1, 0]], ['ArrowRight', [1, 0]], ['ArrowUp', [0, -1]], ['ArrowDown', [0, 1]]]);
/** The rows for whoever goes by keys: the dog is led for as long as an arrow is held, or two of them. It lies between the head and the dock, so that the next stop is the praise. A finger goes through it to the picture. */
function Rows({ game, name, inert }: { readonly game: Game; readonly name: string; readonly inert: boolean }): ReactElement {
  const rows = useRef<HTMLDivElement>(null), held = useRef(new Set<string>());
  // What was pressed to set out, or to lift, is gone.
  useEffect(() => { if (!inert) land(rows.current); }, [inert]);
  const steer = (): void => { let x = 0, y = 0; for (const key of held.current) { const [across, down] = ARROWS.get(key) ?? [0, 0]; x += across; y += down; } game.steer(x, y); };
  // Only what the keys lead, or a click on the picture would let go of its own lead.
  const letGo = (): void => { if (held.current.size > 0) { held.current.clear(); steer(); } };
  return (
    <div className="rows" ref={rows} role="application" aria-label={`The rows. Lead ${name} with the arrow keys`} tabIndex={0} inert={inert} onBlur={letGo}
      onKeyDown={(event) => { if (event.altKey || event.ctrlKey || event.metaKey) { letGo(); return; } if (!ARROWS.has(event.key)) return; event.preventDefault(); held.current.add(event.key); steer(); }}
      onKeyUp={({ key }) => { if (held.current.delete(key)) steer(); }}>
      <span className="tag" aria-hidden="true">Arrow keys lead {name}</span>
    </div>
  );
}

/** How far a finger goes for a whole lift. */
const REACH = 300;
/** How far the truffle comes up for it, in pixels. Its top shows from the start. */
const RISE = 124;
function Lift({ game, up, nicks, dug, patient, name, lost }: { readonly game: Game; readonly up: number; readonly nicks: number; readonly dug: boolean; readonly patient: boolean; readonly name: string; readonly lost: boolean }): ReactElement {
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
