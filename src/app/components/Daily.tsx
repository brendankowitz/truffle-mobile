/** The hunt of a day: a card to set out from, a morning on each of three fields, and what came of it. */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { DAILY, totalOf, wentOf, type Daily as Day, type FieldDone } from '@game/daily';
import { openRun } from '@progress/profile';
import { CALLED } from '../../story/companions';
import { DAILY_LINES, MARKS } from '../../story/daily';
import { dateWords, marksOf, saidOf, shareText, soFar, sumWords } from '../daily';
import type { Game, Morning } from '../Game';
import { send, sends } from '../send';
import { Animal } from './Animal';
import { HuntView } from './HuntView';
import { Picture, Says, Sheet, Unsaved } from './Parts';
import { useRoom } from './useRoom';
import { useToday } from './useToday';

interface Props { readonly game: Game; readonly morning: Morning }
export function Daily({ game }: { readonly game: Game }): ReactElement | null {
  const { morning } = game;
  if (morning === null) return null;
  if (game.outing !== null) return <Field game={game} />;
  return morning.step === 'end' ? <End game={game} morning={morning} /> : morning.fields.length > 0 && morning.step === 'between' ? <Between game={game} morning={morning} /> : <Start game={game} morning={morning} />;
}

function Field({ game }: { readonly game: Game }): ReactElement | null {
  const top = useRef<HTMLDivElement>(null), bottom = useRef<HTMLDivElement>(null);
  useRoom(game, top, bottom);
  return game.outing === null ? null : <><HuntView game={game} outing={game.outing} top={top} bottom={bottom} /><Unsaved saves={game.saves || game.morning?.fun === true} at="morning" /></>;
}

const Missing = ({ morning }: { readonly morning: Morning }): ReactElement | null => (morning.missing ? <p role="alert"><b>The pictures of the field did not come.</b> Try again.</p> : null);

function Start({ game, morning }: Props): ReactElement {
  const { day, fun, fields } = morning, own = openRun(game.profile)?.dog?.name, now = useToday();
  useEffect(() => { if (now !== day) game.turnDay(); }, [game, now, day]);
  return (
    <Sheet title={fun ? 'Again, for fun' : 'Today’s hunt'} kicker={dateWords(day)} name="daily" step={String(day)} solid>
      <div className="plots" aria-hidden="true">{Array.from({ length: DAILY.fields }, (_, i) => <span key={i} className={i < fields.length ? 'plot done' : 'plot'}><Picture name="hunt-hazel" />{i < fields.length && <i>✓</i>}</span>)}<span className="animal"><Animal who="biscotti" still={game.calm} /></span></div>
      <p><b>Three fields. The same for everybody today.</b> Biscotti comes with you, and waits until you praise her.</p>
      <p className="goal">{fun ? 'This time does not count.' : fields.length > 0 ? `${fields.length === 1 ? 'Field 1 is' : 'Fields 1 and 2 are'} done, and what you found there counts.` : 'You get one try that counts. After that you can walk the fields again for fun.'} Your orchard stays as it is.</p>
      {own !== undefined && <p className="gatekeeper"><span className="animal" aria-hidden="true"><Animal who={own} still={game.calm} aside /></span><span>{CALLED[own].The} minds the gate.</span></p>}
      <Missing morning={morning} />
      <button type="button" className="go whole" data-testid="set-out" onClick={() => { game.goHunting(); }}>Set out{fields.length > 0 && <small>{`Field ${fields.length + 1} of ${DAILY.fields}`}</small>}</button>
      <button type="button" className="go dim whole" data-testid="leave" onClick={() => { game.leaveDaily(); }}>Back</button>
    </Sheet>
  );
}

/** A row for each field. The marks are told apart by their shape, and said in words to whoever does not see them. */
function Marks({ fields }: { readonly fields: readonly FieldDone[] }): ReactElement {
  return <><ol className="marks">{fields.map((field, i) => <li key={i}><small>Field {i + 1}</small><b role="img" aria-label={saidOf(field)}>{marksOf(field)}</b></li>)}</ol><p className="key" aria-hidden="true">{Object.values(MARKS).map(({ mark, name }) => <span key={mark}><b>{mark}</b> {name}</span>)}</p></>;
}

function Between({ game, morning }: Props): ReactElement {
  const { fields, fun, day } = morning, next = fields.length + 1, late = useToday() !== day;
  return (
    <Sheet title={`Field ${fields.length} is done`} kicker={fun ? 'Again, for fun' : dateWords(day)} name="daily" step={`${next}`} solid>
      <Marks fields={fields} /><p>{soFar(fields)}</p><Unsaved saves={game.saves || fun} /><Missing morning={morning} />
      <button type="button" className="go whole" data-testid="set-out" onClick={() => { game.goHunting(); }}>On to field {next}</button>
      <button type="button" className="go dim whole" data-testid="leave" onClick={() => { game.leaveDaily(); }}>Stop for now{!fun && <small>{late ? 'The day is over, and its hunt ends here' : 'Later today you can go on from here'}</small>}</button>
    </Sheet>
  );
}

function End({ game, morning }: Props): ReactElement {
  const { fields, fun, day } = morning, kept = game.profile.daily, first: Day | null = fun || kept?.day !== day ? null : kept, { share } = totalOf({ fields }), { who, line } = DAILY_LINES[wentOf(share)], stands = fun && kept?.day === day ? totalOf(kept).share : null;
  return (
    <Sheet title={fun ? 'That was for fun' : 'The day’s hunt'} kicker={dateWords(day)} name="daily" solid>
      <Marks fields={fields} /><p>{sumWords({ fields })}</p><Unsaved saves={game.saves || fun} />
      {stands !== null && <p className="goal">This time does not count. Your {stands}% from the first time stands.</p>}
      {who === 'biscotti' ? <div className="says"><span className="animal" aria-hidden="true"><Animal who={who} still={game.calm} /></span><div><small>{CALLED[who].name}’s card</small><p>{line}</p></div></div> : <Says who={who} line={line} still={game.calm} />}
      {first !== null && <Send text={shareText(first)} />}
      <div className="row"><button type="button" className="go dim" data-testid="for-fun" onClick={() => { game.huntForFun(); }}>Again, for fun</button><button type="button" className={first === null ? 'go' : 'go dim'} data-testid="leave" onClick={() => { game.leaveDaily(); }}>Back</button></div>
    </Sheet>
  );
}

/** Nothing leaves the phone before this is tapped, and then it is this text and nothing else. */
function Send({ text }: { readonly text: string }): ReactElement {
  const [came, setCame] = useState<'copied' | 'failed' | null>(null), by = sends();
  return (
    <>
      <button type="button" className="go whole" data-testid="send" onClick={() => { void send(text).then((how) => { setCame(how === 'copied' || how === 'failed' ? how : null); }); }}>{by === 'share' ? 'Show somebody' : 'Copy'}</button>
      <p className="sent" role="status">{came === 'copied' ? 'Copied. Paste it wherever you like.' : came === 'failed' ? 'That did not work here. This is what it says:' : ''}</p>
      {came === 'failed' && <pre className="text" tabIndex={0}>{text}</pre>}
    </>
  );
}
