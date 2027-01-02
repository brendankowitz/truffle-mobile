/** The animal that comes by: where it sits on the land, its card, the camera, and the picture. */
import type { CSSProperties, ReactElement } from 'react';
import { PHOTO } from '@game/content';
import type { Stop } from '@game/island';
import { cardsFor, worthOf, type Marks, type Moment } from '@game/photo';
import type { GameState } from '@game/state';
import { DIP, dipOf, PERCH, POST, sharesOf, TAIL } from '@render/layout';
import { urlOf } from '@render/urls';
import { KIND_WORDS, MARK_NAMES } from '../../story/visits';
import type { Camera, Lens, Sitter, Taken } from '../camera';
import { sideOf } from '../moving';
import type { Game } from '../Game';
import { count, dollars, momentWords, sitterWords } from '../words';
import { Living, Resting } from './Moving';
import { Sheet } from './Parts';
import { useSlipsWhen } from './useSlips';
import { useSure } from './useSure';
import { Wild } from './Wild';

const capital = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
interface Props { readonly game: Game; readonly state: GameState }
/** On the grass behind the blocks, and never over one. Its name goes to the button with it, but only the animal takes the tap. */
export function Visitor({ game, state, inert }: Props & { readonly inert: boolean }): ReactElement | null {
  const { visit } = state.wild, at = game.perch();
  if (visit === null || at === null) return null;
  const { a, on } = KIND_WORDS[visit.kind], post = on === 'branch' ? urlOf('wild-post') : '', long = visit.kind === 'kangaroo' || visit.kind === 'quenda' ? TAIL[visit.kind] : null, right = long?.right ?? 0, down = long !== null ? long.down : post !== '' ? POST.drop : state.place === 'plenty' ? DIP : state.rope !== null ? dipOf(at.scale) : 0, less = post === '' ? PERCH.size * (1 - sharesOf(at.scale)) : 0;
  return <button type="button" className="visitor" data-testid="visitor" inert={inert} style={{ left: at.x - PERCH.size / 2, top: at.y - PERCH.size, width: PERCH.size, height: PERCH.size }} aria-label={`${capital(a)} by the edge of the orchard`} onClick={() => { game.meet(); }}>{post !== '' && <img className="post" data-testid="post" src={post} alt="" draggable={false} style={{ width: POST.wide, height: POST.foot + POST.under, bottom: -POST.foot }} />}<span style={{ position: 'absolute', top: down + less, right: -right, bottom: -down, left: right + less, pointerEvents: 'none' }}><Resting kind={visit.kind} seed={visit.seed} still={game.calm || inert} /></span>{game.saves && at.named && <small aria-hidden="true">{capital(a)}</small>}</button>;
}
/** The same, as a line above the jobs or in the place of the advice, where the screen has no room for it on the land. */
export function PassingBy({ game, state, drawn = false }: Props & { readonly drawn?: boolean }): ReactElement | null {
  const { visit } = state.wild;
  return visit === null || game.perch() !== null ? null : <button type="button" className="tile wide passing" data-testid="passing" onClick={() => { game.meet(); }}>{drawn && <span className="by"><Resting kind={visit.kind} seed={visit.seed} still={game.calm} /></span>}<b>{capital(KIND_WORDS[visit.kind].a)} has come by</b></button>;
}
/** What a camera sees. The other half of an animal that is not all in it is beyond the edge. */
export function View({ kind, moment, close, place, side = 0, camera }: { readonly kind: Sitter; readonly moment: Moment; readonly close: boolean; /** Where it is, for what lies behind it. */ readonly place: Stop; readonly side?: number; /** Whoever looks through it, or has taken the picture with it. */ readonly camera?: Camera }): ReactElement {
  const behind = urlOf(`wild-back-${place}`), moving = camera === undefined || camera.still ? null : camera.moving;
  return <div style={behind === '' ? undefined : { '--behind': `url("${behind}")` } as CSSProperties} className={`view ${moving === null ? '' : 'living'} ${close ? 'close' : ''} ${moment.whole ? '' : side % 2 === 0 ? 'left' : 'right'}`} data-whole={moment.whole} data-close={close} aria-hidden="true">{camera !== undefined && moving !== null ? <Living camera={camera} moving={moving} /> : <span><Wild kind={kind} moment={moment} /></span>}</div>;
}
export const MarkList = ({ marks }: { readonly marks: Marks }): ReactElement => <ul className="ticks">{(Object.keys(MARK_NAMES) as (keyof Marks)[]).map((mark) => <li key={mark} className={marks[mark] ? 'on' : ''}><i aria-hidden="true">{marks[mark] ? '✓' : '–'}</i>{MARK_NAMES[mark]}<span className="unseen">{marks[mark] ? ': yes' : ': no'}</span></li>)}</ul>;

export function Photo({ game, state }: Props): ReactElement | null {
  const { visit } = game;
  return visit === null ? null : visit === 'card' ? <Card game={game} state={state} /> : visit.taken === null ? <Finder game={game} place={state.place} camera={visit} /> : <Print game={game} state={state} camera={visit} />;
}
function Card({ game, state }: Props): ReactElement | null {
  const { visit, photos } = state.wild;
  if (visit === null) return null;
  const { a } = KIND_WORDS[visit.kind], best = photos[visit.kind];
  return (
    <Sheet title={capital(a)} kicker="Somebody has come by" name="photo"><div className="portrait"><Wild kind={visit.kind} /></div>
      <p>Watch it for a while, and take one picture. The paper pays {dollars(PHOTO.mark)} for each of four things: all of it in the frame, facing you, busy, and close.</p>
      {best !== undefined && <p>Your best picture of {a} has {best.marks} of the four. {best.marks < 4 ? 'The paper pays only for what is better.' : 'The paper will pay for no other.'}</p>}
      <p className="aside">It costs no labour. If you put the camera down without a picture, it goes on its way.</p>
      <button type="button" className="go whole" data-testid="aim" onClick={() => { game.aim(); }}>Take the camera</button><button type="button" className="go whole dim" data-testid="let-be" onClick={() => { game.putAway(); }}>Not now<small>It stays all season</small></button>
    </Sheet>
  );
}
/** The camera as it is held, in an orchard or on the island. */
export function Finder({ game, place, camera }: { readonly game: Lens; readonly place: Stop; readonly camera: Camera }): ReactElement {
  const { kind, at, moment, moments, nearer, still } = camera, { asked, ask } = useSure<'leave'>(), left = PHOTO.moments - at, last = left <= 1;
  // One tap, one moment.
  useSlipsWhen(still ? String(at) : '');
  return (
    <Sheet title={capital(sitterWords(kind).a)} label="The camera" solid name="photo finder">
      <View kind={kind} moment={moment} close={nearer !== null} place={place} side={sideOf(moments, at)} camera={camera} />
      <div className="film" style={{ '--of': PHOTO.moments } as CSSProperties} aria-hidden="true">{Array.from({ length: PHOTO.moments }, (_, i) => <i key={i} className={i < at ? 'gone' : i === at ? 'now' : ''} />)}</div>
      <p className={still ? 'seen' : 'unseen'} role="status" data-testid="moment">{momentWords(kind, moment)}{nearer !== null && ' Close.'}{last && ' It is about to go.'}</p>
      <div className="row"><button type="button" className="go dim" data-testid="nearer" disabled={nearer !== null} onClick={() => { game.nearer(); }}>{nearer !== null ? 'You are close' : 'A step nearer'}<small>{nearer !== null ? 'As near as it lets you' : 'Not while it looks up'}</small></button><button type="button" className="go" data-testid="shoot" onClick={() => { game.shoot(); }}>Take it<small>You have one picture</small></button></div>
      {still && <button type="button" className="go whole dim" data-testid="wait" onClick={() => { game.waitMoment(); }}>{last ? 'Let it go' : 'Wait'}<small>{last ? 'Without a picture' : `${count(left - 1, 'more moment', 'more moments')}, and no way back`}</small></button>}
      <div className="row small"><button type="button" className="link" aria-pressed={still} data-testid="still" onClick={() => { game.holdMoment(!still); }}>{still ? 'Let it move by itself' : 'One moment at a time'}</button><button type="button" className={`link ${asked === 'leave' ? 'hot' : ''}`} data-testid="leave" onClick={(event) => { ask(event, 'leave', () => { game.leaveCamera(); }); }}>{asked === 'leave' ? 'Leave? It goes too' : 'Put it down'}</button></div>
    </Sheet>
  );
}
/** Why there is no picture. */
export const Gone = ({ why }: Pick<Taken, 'why'>): ReactElement => <p>{why === 'scared' ? 'It looked straight at you, and you moved.' : 'It had seen enough of you.'} Another time.</p>;
function Print({ game, state, camera }: Props & { readonly camera: Camera }): ReactElement | null {
  const { kind, taken, moments } = camera;
  if (taken === null) return null;
  const { marks, shot, paid, known, why } = taken, { name, a } = sitterWords(kind), moment = shot.at === null ? undefined : moments[shot.at];
  if (marks === null || moment === undefined) return <Sheet title="Off it went" label="No picture" name="photo"><Gone why={why} /><button type="button" className="go whole" data-testid="keep" onClick={() => { game.putAway(); }}>Back to work</button></Sheet>;
  const worth = worthOf(marks);
  return (
    <Sheet title={name} label="The picture" name="photo print"><View kind={kind} moment={moment} close={marks.close} place={state.place} side={sideOf(moments, shot.at ?? 0)} camera={camera} /><MarkList marks={marks} />
      <p data-testid="paid">{paid > 0 ? <>The paper takes it{known && ', and pays for what is better than before'}: <b>{dollars(paid)}</b>. The stand sells postcards of it: <b>{dollars(cardsFor(paid))}</b>.</> : worth === 0 ? 'The paper finds nothing in it to pay for.' : `The paper has a picture of ${a} already that is as good as this one.`}</p>
      <button type="button" className="go whole" data-testid="keep" onClick={() => { game.putAway(); }}>Keep it</button>
    </Sheet>
  );
}
