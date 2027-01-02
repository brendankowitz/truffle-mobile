/** A morning with a dog. The picture and the dog say nearly everything, and this says the rest. */
import { useEffect, useLayoutEffect, useRef, type ReactElement, type RefObject } from 'react';
import { DAILY } from '@game/daily';
import { NATURE } from '@game/dog';
import type { Grade } from '@game/hunt';
import { TRAPPED } from '../../story/apart';
import { HIRED, sortOf } from '../../story/companions';
import type { Game, Outing } from '../Game';
import { count } from '../words';
import { land, Lift } from './Lift';
import { Meter, Picture } from './Parts';
import { useSlips, useSlipsWhen } from './useSlips';
import { useSure } from './useSure';
import { useToday } from './useToday';

export const GRADE_WORDS: Readonly<Record<Grade, { readonly name: string; readonly art: string }>> = { extra: { name: 'Extra grade', art: 'truffle-extra' }, first: { name: 'First grade', art: 'truffle-good' }, second: { name: 'Second grade', art: 'truffle-nicked' }, pieces: { name: 'Pieces', art: 'truffle-pieces' } };
interface Props { readonly game: Game; readonly outing: Outing; readonly top: RefObject<HTMLDivElement | null>; readonly bottom: RefObject<HTMLDivElement | null> }

export function HuntView({ game, outing, top, bottom }: Props): ReactElement {
  const now = useToday();
  // Whoever waits less long than a dog for hire, which knows the work, says so.
  const { morning } = game, { hunt, lesson, who, ready } = outing, name = who === 'biscotti' ? HIRED : game.nameOf(who), kind = sortOf(who), { dog, lift, over, grades } = hunt, sits = dog.mood === 'sit' && lift === null, hasty = !hunt.setup.patient && hunt.setup.steadiness < NATURE.hire.steadiness, covered = lift !== null || over;
  const enjoyed = `The ${kind} enjoyed it anyway.`, targets = count(hunt.truffles.length, 'target');
  // The companion finds some of its own wherever there is any, so nothing, or next to nothing, came home only from a block with as little under it.
  const told = lesson ? (grades.length === 0 ? `None of ${targets}. ${enjoyed}` : `${grades.length} of ${targets}. ${name} would like it known who did the work.`) : hunt.truffles.length === 0 ? `Nothing this time. ${enjoyed}` : grades.length === 0 ? `None by your own hand. Anything ${name} found still counts.` : 'Only this block was searched. It is done for this winter.';
  const line = !ready ? 'Finding the lead' : lift !== null ? `${name} watches you.` : sits ? `${name} sits down on the spot.${hasty ? ' It will not wait long.' : ''}` : dog.mood === 'sniff' ? `${name} slows down. Nose to the ground.` : grades.length === 0 ? `Lead ${name} with ${game.keys ? 'the arrow keys' : 'your finger'}. Watch how fast the ${kind} goes.` : 'On to the next. The scent drifts with the wind.';
  // Where the beetles are, a truffle that they have got into says so as it comes up, and until the next one is lifted.
  const spoiled = TRAPPED === null ? null : TRAPPED.HUNT, bad = (i: number): boolean => spoiled !== null && hunt.lifted[i]?.tunnelled === true;
  const tunnels = spoiled !== null && ready && lift === null && !sits && bad(hunt.lifted.length - 1) ? `${spoiled.truffle}. ${spoiled.does}` : null;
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
        <p className={`mood ${tunnels === null ? '' : 'tunnels'}`} role="status" data-mood={dog.mood}>{tunnels === null ? line : <><Picture name="teruel-truffle-spoiled" /><span>{tunnels}</span></>}</p>
        <div className="row">{sits ? <button key="praise" ref={praise} type="button" className="go whole" data-testid="praise" onClick={() => { game.praise(); }}>Good {kind}</button>
          : <button key="leave" type="button" className={`go whole ${leaving ? 'hot' : 'dim'}`} data-testid="skip" disabled={!ready && morning === null} onFocus={() => { there.current = true; }} onBlur={() => { there.current = false; }} onClick={(event) => { if (lesson) game.skipOuting(); else ask(event, leave, () => { game.skipOuting(); }); }}>
            {morning !== null ? <>Stop for now{leaving && '?'}<small>{morning.fun ? 'It does not count' : morning.day === now ? 'Later today this field begins again' : 'The day is over, and its hunt ends here'}</small></> :
            /* It is worth more than a morning that has hardly begun, and less than a good one. So neither line may speak of a loss. */
            <>Leave it to {name}{leaving && '?'}<small>{lesson ? 'A plain lesson' : leaving ? `${name}'s basket counts, not yours` : 'Finds a little less than a good morning'}</small></>}</button>}</div>
      </div>
      {lift !== null && <Lift game={game} up={lift.up} nicks={lift.nicks} dug={lift.dug} patient={hunt.setup.patient} name={name} lost={game.graphics === 'lost'} />}
      {over && lift === null && morning === null && (
        <div className="over"><div className="sheet" role="dialog" aria-label="The basket"><h2 ref={land} tabIndex={-1}>{lesson ? 'Well done' : grades.length > 0 && grades.length === hunt.truffles.length ? 'That was all of it' : 'The morning is over'}</h2>
          <ul className="basket">{grades.map((grade, i) => <li key={i}><Picture name={lesson ? 'icon-basket' : bad(i) ? 'teruel-truffle-spoiled' : GRADE_WORDS[grade].art} /><small>{lesson ? 'Found' : bad(i) ? spoiled?.truffle : GRADE_WORDS[grade].name}</small></li>)}</ul>
          <p>{told}</p>
          {spoiled !== null && hunt.lifted.some((_, i) => bad(i)) && <p data-testid="tunnels">{spoiled.does}</p>}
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
