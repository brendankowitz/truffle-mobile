/** The evening on the screen: a page to arrive at, the bar with the two baskets, what is on a patch and what came of a dig, and how it ended. */
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactElement } from 'react';
import { ACROSS, BLOCKS } from '@game/content';
import { AWAY, basketsOf, fieldOf, ISLAND, type Seen } from '@game/island';
import { leanOf } from '@render/layout';
import { urlOf } from '@render/urls';
import { CARD, MAGS, MAGS_FROM } from '../../story/away';
import { ALL, ARRIVAL, BIRD, BUTTONS, CHOOSE, ENDS, FERRIS, FIELDS, GOAL, LOOKS, MISSING, STILL, TOP } from '../../story/island';
import type { Camera } from '../camera';
import type { Game } from '../Game';
import { sideOf } from '../moving';
import { filled, sitterWords } from '../words';
import { Animal } from '../components/Animal';
import { Lift } from '../components/Lift';
import { Face, Says, Sheet, Unsaved } from '../components/Parts';
import { Finder, Gone, MarkList, View as Photo } from '../components/Photo';
import { useRoom } from '../components/useRoom';
import { useSlipsWhen } from '../components/useSlips';
import type { Evening } from './Evening';
import { endOf, heard, patchOf, rulesOn, toldOf } from './words';
import './island.css';

interface Props { readonly game: Game; readonly on: Evening }
const fieldName = (field: number): string => filled(TOP.field, { field: field + 1 });
const still = ({ one, more }: { readonly one: string; readonly more: string }, n: number): string => (n === 1 ? one : filled(more, { count: n }));
const Missing = ({ on }: { readonly on: Evening }): ReactElement | null => (on.arrival === 'missing' ? <p role="alert"><b>{MISSING.said}</b> {MISSING.todo}</p> : null);

export function View({ game, on }: Props): ReactElement { return on.step === 'arrival' ? <Arrival game={game} on={on} /> : on.camera !== null ? <Snap game={game} on={on} camera={on.camera} /> : on.step === 'end' ? <End game={game} on={on} /> : <Field game={game} on={on} />; }

function Arrival({ game, on }: Props): ReactElement {
  const { evening } = on.island, { who, name } = on.lent;
  return (
    <Sheet title={CARD.name} kicker={CARD.label} name="isle" solid>
      {ARRIVAL.slice(0, -1).map((line) => <p key={line}>{line}</p>)}
      <div className="keeper"><span className="animal" aria-hidden="true"><Animal who={who} still={game.calm} aside /></span><p>{filled(ARRIVAL.at(-1) ?? '', { name })}</p></div>
      {evening === null && <Says who="ferris" line={FERRIS.start} still={game.calm} />}
      <Missing on={on} /><Unsaved saves={game.saves} />
      <button type="button" className="go whole" data-testid="arrive" aria-disabled={on.arrival === 'coming' || undefined} onClick={() => { void on.lookAround(); }}>{evening === null ? BUTTONS.arrive : <>{BUTTONS.resume}<small>{fieldName(fieldOf(evening))}</small></>}</button>
      <button type="button" className="go dim whole" data-testid="leave" onClick={() => { on.leave(); }}>{BUTTONS.leave}</button>
    </Sheet>
  );
}

/** A field tells of what is new on it, and the button with the question mark of all that is so there. */
function Rules({ game, on, field, all }: Props & { readonly field: number; readonly all: boolean }): ReactElement {
  return (
    <Sheet title={all ? BUTTONS.how : fieldName(field)} label={all ? BUTTONS.how : fieldName(field)} name="isle">
      {all ? <div className="rules">{rulesOn(field).map(({ title, text }) => <section key={title}><h3>{title}</h3><p>{text}</p></section>)}</div>
        : <>{field === 0 && <p>{GOAL}</p>}<p className="goal">{FIELDS[field]}</p><Says who="ferris" line={FERRIS.fields[field] ?? ''} still={game.calm} /></>}
      <div className={all ? 'foot' : ''}><button type="button" className="go whole" data-testid="read" onClick={() => { on.read(null); }}>{all ? BUTTONS.back : BUTTONS.begin}</button></div>
    </Sheet>
  );
}

function Field({ game, on }: Props): ReactElement | null {
  const top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null), next = useRef<HTMLButtonElement>(null), { evening, seen: now, up, chosen, page, waiting, mine, his } = on, covered = up !== null || page !== null, over = now?.over === true;
  useRoom(game, top, bottom, true);
  useSlipsWhen(over ? 'over' : 'on');
  // Whoever goes by keys lands on what is to be done next, once a page or the lift is gone, or the button to dig because the field is over. That page is also the one before the field.
  const was = useRef({ covered: true, over });
  useLayoutEffect(() => { const { activeElement: at } = document; if (!covered && (was.current.covered || (over && !was.current.over)) && (at === null || at === document.body)) next.current?.focus({ preventScroll: true }); was.current = { covered, over }; }, [covered, over]);
  if (evening === null || now === null) return null;
  const field = fieldOf(evening), digs = ISLAND.digs - (evening.digs.at(-1)?.length ?? 0), told = toldOf({ mine, his, waiting, now, field }), patch = chosen === null ? null : patchOf(now, chosen, field), dug = chosen !== null && now.holes.some(({ at }) => at === chosen);
  return (
    <>
      <div className="head isle" ref={top} inert={covered}>
        <div className="when"><b>{fieldName(field)}</b><small>{over ? TOP.done : <>{still(STILL.digs, digs)}, {still(STILL.truffles, now.left)}</>}</small></div>
        <Baskets {...on.baskets} line={told.ferris} still={game.calm} up={waiting} />
        <button type="button" className="go slim dim ask" data-testid="how" aria-label={BUTTONS.how} onClick={() => { on.read('all'); }}>?</button>
        {now.puffins !== null && <p className="look" role="status" data-testid="look">{LOOKS[now.puffins]}</p>}
      </div>
      <Patches game={game} on={on} now={now} field={field} inert={covered} />
      <div className="dock hunt isle" ref={bottom} inert={covered}>
        <div className="ground" role="status" data-testid="told">
          {patch !== null ? <><p><b>{patch.name}</b> {patch.signs}</p>{patch.means !== '' && <small>{patch.means}</small>}</>
            : told.first === '' ? <p>{CHOOSE}</p>
            : <><p><b>{told.first}</b> {told.then}</p>{told.ferris !== '' && <small>Ferris: {told.ferris}</small>}</>}
        </div>
        <div className="row">
          <button type="button" className="go dim" data-testid="leave" onClick={() => { on.leave(); }}>{BUTTONS.leave}</button>
          {over ? <button key="on" ref={next} type="button" className="go" data-testid="next" onClick={() => { on.goOn(); }}>{field === ISLAND.fields - 1 ? BUTTONS.end : BUTTONS.next}</button>
            : <button key="dig" ref={next} type="button" className={`go ${on.canDig ? '' : 'dim'}`} data-testid="dig" aria-disabled={!on.canDig && !waiting} onClick={() => { if (waiting) on.skip(); else on.dig(); }}>{waiting ? BUTTONS.skip : dug ? BUTTONS.dug : BUTTONS.dig}</button>}
        </div>
      </div>
      <Unsaved saves={game.saves} at="morning" />
      {up !== null && <Lift game={on} up={up.up} nicks={up.nicks} dug={false} patient={game.profile.settings.patient} name={on.lent.name} lost={game.graphics === 'lost'} />}
      {page !== null && <Rules game={game} on={on} field={field} all={page === 'all'} />}
    </>
  );
}

function Baskets({ you, ferris, line, still, up = false }: { readonly you: number; readonly ferris: number; readonly line: string; readonly still: boolean; readonly up?: boolean }): ReactElement {
  return (
    <div className="baskets" role="group" aria-label="Baskets">
      <span><small>{TOP.you}</small> <b data-testid="yours">{you}</b></span>
      <span>{up ? <span className="face small" aria-hidden="true"><img src={urlOf('cabbage-face-ferris-up')} alt="" draggable={false} /></span> : <Face who="ferris" line={line} still={still} small />}<small>{TOP.ferris}</small> <b data-testid="his">{ferris}</b></span>
    </div>
  );
}

const STEPS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** The patches for whoever goes by keys or by ear. When the field is over they only tell what lay there. One stop for Tab, and the arrows go from one to the next. */
function Patches({ game, on, now, field, inert }: Props & { readonly now: Seen; readonly field: number; readonly inert: boolean }): ReactElement {
  const all = useRef<HTMLDivElement>(null), { focused, chosen, answer } = on, at = focused === null || inert ? null : game.spotOf(focused), stop = focused ?? chosen ?? 0;
  useEffect(() => () => { on.focus(null); }, [on]);
  const step = (event: KeyboardEvent, id: number): void => {
    const way = STEPS[event.key]; if (way === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    const x = id % ACROSS + way[0], to = id + way[0] + way[1] * ACROSS;
    event.preventDefault(); if (x >= 0 && x < ACROSS && to >= 0 && to < BLOCKS) all.current?.querySelectorAll('button')[to]?.focus({ preventScroll: true });
  };
  return (
    <>
      <div className="unseen" role="group" aria-label="Patches. Arrow keys go from one to the next" ref={all} inert={inert}>{Array.from({ length: BLOCKS }, (_, id) => <button key={id} type="button" tabIndex={id === stop ? 0 : -1} data-testid={`patch-${id}`} aria-pressed={now.over ? undefined : chosen === id} aria-disabled={now.over} onFocus={() => { on.focus(id); }} onBlur={() => { on.focus(null); }} onKeyDown={(event) => { step(event, id); }} onClick={() => { on.tap(id); }}>{heard(now, id, field, answer)}</button>)}</div>
      {at !== null && focused !== null && <span className="tag" aria-hidden="true" style={{ left: at.x, top: at.under ? at.y + at.up : at.y - at.up, transform: `translate(${leanOf(at.x, document.documentElement.clientWidth) * -100}%, ${at.under ? '8px' : 'calc(-100% - 8px)'})` }}>{heard(now, focused, field, answer)}</span>}
    </>
  );
}

/** The puffin in the camera, and then its picture. The camera is the one of the orchards, but nobody buys what it takes here. */
function Snap({ game, on, camera }: Props & { readonly camera: Camera }): ReactElement {
  const { kind, taken, moments } = camera, moment = taken?.shot.at == null ? undefined : moments[taken.shot.at];
  if (taken === null) return <Finder game={on} place={AWAY} camera={camera} />;
  const keep = (): void => { on.leaveCamera(); };
  if (taken.marks === null || moment === undefined) return <Sheet title="Off it went" label="No picture" name="photo"><Gone why={taken.why} /><button type="button" className="go whole" data-testid="keep" onClick={keep}>{BIRD.keep}</button></Sheet>;
  return <Sheet title={sitterWords(kind).name} label="The picture" name="photo print"><Photo kind={kind} moment={moment} close={taken.marks.close} place={AWAY} side={sideOf(camera.moments, taken.shot.at ?? 0)} camera={camera} /><MarkList marks={taken.marks} /><p data-testid="kept">{!on.better ? BIRD.less : game.saves ? BIRD.best : BIRD.unsaved}</p><Unsaved saves={game.saves} /><button type="button" className="go whole" data-testid="keep" onClick={keep}>{BIRD.keep}</button></Sheet>;
}

function End({ game, on }: Props): ReactElement | null {
  const { over, island } = on, how = over === null ? null : endOf(over);
  if (over === null || how === null) return null;
  const { you, ferris } = basketsOf(over), { title, said, told } = ENDS[how];
  return (
    <Sheet title={title} kicker={CARD.name} name="isle" solid>
      <Baskets you={you} ferris={ferris} line="" still={game.calm} />
      <Says who="ferris" line={said} still={game.calm} /><p>{filled(told, { name: on.lent.name })}</p>
      {you === ISLAND.fields * ISLAND.truffles && <p><b>{ALL}</b></p>}
      {island.evenings === 1 && <div className="goal"><p><b>{MAGS_FROM}</b></p>{MAGS.map((line) => <p key={line}>{line}</p>)}</div>}
      <p><b>{filled(CARD.best, { best: island.best })}</b></p>
      {on.bird && <><p>{BIRD.there}</p><button type="button" className="go dim whole" data-testid="aim" onClick={() => { on.aim(); }}>{BIRD.take}<small>{BIRD.once}</small></button></>}
      <Missing on={on} /><Unsaved saves={game.saves} />
      <button type="button" className="go whole" data-testid="leave" onClick={() => { on.leave(); }}>{BUTTONS.leave}</button>
      <button type="button" className="go dim whole" data-testid="again" aria-disabled={on.arrival === 'coming' || undefined} onClick={() => { void on.lookAround(); }}>{BUTTONS.again}</button>
    </Sheet>
  );
}
