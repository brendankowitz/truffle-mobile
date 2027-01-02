/** Where the traps stand: as winter opens, after each hunt, and once more before the next winter. Two taps move one, and nothing goes on before the button is pressed. */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { ACROSS, BLOCKS } from '@game/content';
import { amid, between, clearedOf, harvestsOf, isGuarded } from '@game/beetles';
import type { Beetles, Counted, GameState, Tally } from '@game/state';
import { isLastWeek } from '@game/step';
import { nameOf } from '@render/layout';
import { TRAPPED } from '../../story/apart';
import type { Game } from '../Game';
import { filled } from '../words';
import { Bea, dugWords } from './Beetled';
import { Says, Sheet } from './Parts';
import { Trap } from './Trap';
import './traps.css';

type Words = NonNullable<typeof TRAPPED>;
/** A trap in the hand: the block that it stood on, or null for one from beside the board. */
interface Held { readonly from: number | null }
const ARROWS: Readonly<Record<string, readonly [number, number]>> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
/** The newest count of each block this winter. */
const lastCounts = ({ counts }: Beetles): ReadonlyMap<number, Counted> => new Map(counts.map((one) => [one.block, one]));
/** What a trap showed last week, if it still stands there. */
const showsNow = ({ week, traps }: Beetles, one: Counted | undefined): boolean => one !== undefined && one.week === week - 1 && traps.includes(one.block);

/** What the three counts mean. It lies below the board, so whoever asks for it is taken there. */
function Counts({ words: { COUNTS, TRAPS }, near }: { readonly words: Words; readonly near: boolean }): ReactElement {
  const here = useRef<HTMLDivElement>(null);
  useEffect(() => { if (near) here.current?.scrollIntoView({ block: 'end' }); }, [near]);
  return <div className="means" data-testid="means" ref={here}><ul>{(Object.keys(COUNTS) as Tally[]).map((tally) => <li key={tally}><Trap tally={tally} /><b>{COUNTS[tally].name}</b><span>{COUNTS[tally].means}</span></li>)}</ul><p>{TRAPS.sure} {TRAPS.clears}</p></div>;
}

export function TrapBoard({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement | null {
  const [held, setHeld] = useState<Held | null>(null), [at, setAt] = useState<number | null>(null), [said, setSaid] = useState<string | null>(null), [asks, setAsks] = useState(false), board = useRef<HTMLDivElement>(null), { beetles } = state;
  if (TRAPPED === null || beetles === null) return null;
  const { TRAPS, COUNTS, REGULARS, HERE } = TRAPPED, { traps, spare, week, moved, counts } = beetles, winters = harvestsOf(state).length, open = week === 0, last = isLastWeek(state), newest = lastCounts(beetles), flies = (id: number): boolean => state.blocks[id]?.flies === true && !state.hunted.includes(id);
  const gone = clearedOf(beetles), saidBy = (one: string): string => REGULARS.find(({ who }) => who === one)?.said ?? '';
  const told = ({ block, tally }: Counted): string => filled(TRAPS.count, { block: nameOf(block), count: COUNTS[tally].name, means: COUNTS[tally].means }), cleared = counts.filter((one) => one.cleared && one.week === week - 1).map(({ block }) => nameOf(block));
  const news = cleared.length === 0 ? null : filled(cleared.length === 1 ? TRAPS.cleared.one : TRAPS.cleared.more, { block: cleared[0] ?? '', blocks: cleared.join(', ') }), mine = held?.from ?? null, hint = between(state) === null ? undefined : REGULARS.find(({ who, when }) => who === 'okafor' && when.startsWith('From the second'));
  // After a hunt one of them goes somewhere, and until the week goes by only that one may go on or back.
  const isFixed = (from: number | null): boolean => !open && moved !== null && moved.to !== from;
  const take = (from: number | null): void => { if (isFixed(from)) { setSaid(TRAPS.one); return; } const one = from === null ? undefined : newest.get(from); setHeld({ from }); setSaid(one === undefined ? null : told(one)); game.sound('tap'); };
  const put = (from: number | null, to: number | null): void => { game.do({ type: 'trap', from, to }); setHeld(null); setSaid(null); game.sound('card'); };
  const tap = (id: number): void => {
    setAt(id);
    if (held !== null) { if (held.from === id) { setHeld(null); setSaid(null); } else if (traps.includes(id)) setSaid(TRAPS.taken); else put(held.from, id); return; }
    if (traps.includes(id)) { take(id); return; }
    const one = newest.get(id);
    // One that lies beside the board goes where the finger is.
    if (spare > 0 && !isFixed(null)) put(null, id); else setSaid(one === undefined ? null : told(one));
  };
  const back = (): void => { if (held === null) return; if (!open && moved !== null && moved.to === held.from) put(held.from, moved.from); else { setHeld(null); setSaid(null); } };
  const key = (event: KeyboardEvent): void => {
    if (event.key === 'Escape' && held !== null) { event.stopPropagation(); setHeld(null); setSaid(null); return; }
    const step = ARROWS[event.key]; if (step === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const here = at ?? 0, x = Math.max(0, Math.min(ACROSS - 1, here % ACROSS + step[0])), y = Math.max(0, Math.min(BLOCKS / ACROSS - 1, Math.floor(here / ACROSS) + step[1])), next = y * ACROSS + x;
    setAt(next); board.current?.querySelector<HTMLElement>(`[data-testid="patch-${String(next)}"]`)?.focus();
  };
  const sayOf = (id: number): string => {
    const one = newest.get(id), { aloud } = TRAPS, old = one === undefined ? 0 : week - one.week;
    return [filled(aloud.block, { block: nameOf(id) }), ...traps.includes(id) ? [aloud.trap] : [], ...one === undefined ? [] : [showsNow(beetles, one) ? COUNTS[one.tally].name : filled(old === 1 ? aloud.week : aloud.before, { count: COUNTS[one.tally].name, weeks: old })], ...isGuarded(beetles, id) ? [aloud.guarded] : [], ...flies(id) ? [aloud.flies] : []].join(', ');
  };
  const say = held !== null ? TRAPS.take : open ? (winters === 1 ? TRAPS.say.fresh : TRAPS.say.open) : last ? TRAPS.say.last : TRAPS.say.after, out = spare === 0 ? '' : spare === 1 ? TRAPS.left.one : filled(TRAPS.left.more, { count: spare }), brought = dugWords(state), faint = counts.some((one) => !showsNow(beetles, one));
  return (
    <Sheet title={open ? TRAPS.top.open : last ? TRAPS.top.last : filled(TRAPS.top.after, { count: week })} name="trapping" step={String(week)}>
      <div className="say"><p aria-live="polite">{say}</p><button type="button" className="ask" aria-expanded={asks} aria-label={TRAPS.name} data-testid="ask" onClick={() => { setAsks(!asks); }}>?</button></div>
      {open && winters === 1 && <p className="aside">{TRAPS.first}</p>}
      {brought !== null && held === null && <p className="brought" data-testid="brought">{brought}</p>}
      {(said ?? news ?? '') !== '' && <p className="status" role="status" data-testid="learned">{said ?? news}</p>}
      <div className="posts" role="group" aria-label={TRAPS.name} ref={board} onKeyDown={key}>{Array.from({ length: BLOCKS }, (_, id) => {
        const one = newest.get(id), has = traps.includes(id), now = showsNow(beetles, one);
        return (
          <button key={id} type="button" data-testid={`patch-${String(id)}`} tabIndex={id === (at ?? 0) ? 0 : -1} aria-label={sayOf(id)} aria-pressed={held !== null && mine === id} className={[isGuarded(beetles, id) ? 'safe' : '', state.hunted.includes(id) ? 'dug' : ''].join(' ')} onFocus={() => { setAt(id); }} onClick={() => { tap(id); }}>
            <small>{nameOf(id)}</small>{flies(id) && <em>{TRAPS.flies}</em>}
            {has && <Trap tally={now ? one?.tally ?? null : null} />}{one !== undefined && <span className={now ? '' : 'faint'}>{COUNTS[one.tally].name}</span>}
          </button>
        );
      })}</div>
      {spare > 0 && <button type="button" className="beside" data-testid="spare" aria-pressed={held !== null && mine === null} onClick={() => { if (held === null) take(null); else if (open && mine !== null) put(mine, null); else back(); }}>{Array.from({ length: spare }, (_, i) => <Trap key={i} tally={null} />)}<span>{out}</span></button>}
      {faint && <p className="aside">{TRAPS.old}</p>}
      {(asks || (week === 1 && winters === 1)) && <Counts words={TRAPPED} near={asks} />}
      {asks && <p className="aside" data-testid="pip">{counts.some((one) => one.tally === 'none' && showsNow(beetles, one)) ? HERE.cleared : amid(beetles) !== null ? HERE.between : HERE.flies}</p>}
      {/* The block between two traps goes before the others, as it is so only now. */}
      {held === null && (hint !== undefined ? <Says who="okafor" line={hint.said} still={game.calm} /> : cleared.length > 0 && cleared.length === gone ? <Says who="ferris" line={saidBy('ferris')} still={game.calm} /> : week === 1 && winters === 1 && <Bea line={saidBy('bea')} />)}
      <div className="foot">{held === null ? <button type="button" className="go whole" data-testid="week" onClick={() => { setSaid(null); setAsks(false); game.do({ type: 'week' }); }}>{open ? TRAPS.go.open : last ? TRAPS.go.last : moved !== null ? TRAPS.go.moved : TRAPS.go.stay}</button> : <button type="button" className="go whole" data-testid="back" onClick={back}>{TRAPS.back}</button>}</div>
    </Sheet>
  );
}
