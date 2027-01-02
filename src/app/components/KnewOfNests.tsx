/** The nests at the end of a run, winter by winter. It is the one place where the player is ever shown them. */
import type { ReactElement } from 'react';
import { ACROSS, BLOCKS } from '@game/content';
import { nestsOf, type Nesting, type Nests } from '@game/replay';
import type { GameState } from '@game/state';
import { nameOf } from '@render/layout';
import { TRAPPED } from '../../story/apart';
import { filled } from '../words';
import './knew.css';

/** The years are counted from the second on, as everywhere at a place that was there before. */
const FIRST = 'The first winter';
type Words = NonNullable<typeof TRAPPED>;
/** One block is this wide in the drawing. */
const CELL = 10;
const middle = (block: number): { readonly x: number; readonly y: number } => ({ x: (block % ACROSS + 0.5) * CELL, y: (Math.floor(block / ACROSS) + 0.5) * CELL });
const told = (words: { readonly none?: string; readonly one: string; readonly more: string }, count: number, more: Readonly<Record<string, string>> = {}): string => filled(count === 0 ? words.none ?? '' : count === 1 ? words.one : words.more, { ...more, count });

/** The marks differ in their shape too, for whoever does not tell the colours apart. */
const Nest = ({ x, y, cleared }: { readonly x: number; readonly y: number; readonly cleared: boolean }): ReactElement => <circle cx={x} cy={y} r={2.4} className={cleared ? 'nest cleared' : 'nest'} />;
const Trap = ({ x, y }: { readonly x: number; readonly y: number }): ReactElement => <rect x={x - 3.9} y={y - 3.9} width={7.8} height={7.8} rx={1.6} className="trap" />;
const Spoiled = ({ x, y }: { readonly x: number; readonly y: number }): ReactElement => <rect x={x - CELL / 2} y={y - CELL / 2} width={CELL} height={CELL} className="spoiled" />;

/** One winter from above, as the rows lie in the names of the blocks: A at the top, and 1 on the left. */
function Board({ winter: { year, nests, traps, spoiled }, words }: { readonly winter: Nesting; readonly words: Words['KNEW'] }): ReactElement {
  const { aloud } = words, blocks = nests.map(({ block }) => nameOf(block)).join(', '), name = year === 0 ? FIRST : filled(words.winter, { year });
  const says = nests.length === 0 ? aloud.free : `${told(aloud.nests, nests.length, { blocks })} ${told(aloud.cleared, nests.filter(({ cleared }) => cleared).length)}`;
  return (
    <li>
      <span className="unseen">{`${name}. ${says}`}</span>
      <svg viewBox={`-1 -1 ${ACROSS * CELL + 2} ${BLOCKS / ACROSS * CELL + 2}`} aria-hidden="true">
        {Array.from({ length: BLOCKS }, (_, block) => <rect key={block} x={block % ACROSS * CELL} y={Math.floor(block / ACROSS) * CELL} width={CELL} height={CELL} className="ground" />)}
        {spoiled.map((block) => <Spoiled key={block} {...middle(block)} />)}
        {traps.map((block) => <Trap key={block} {...middle(block)} />)}
        {nests.flatMap(({ block, from }) => { if (from === null) return []; const a = middle(from), b = middle(block); return [<line key={block} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />]; })}
        {nests.map(({ block, cleared }) => <Nest key={block} {...middle(block)} cleared={cleared} />)}
      </svg>
      <small aria-hidden="true">{name}</small>
    </li>
  );
}
function Key({ words: { legend } }: { readonly words: Words['KNEW'] }): ReactElement {
  const at = { x: 5, y: 5 }, marks = { nest: <Nest {...at} cleared={false} />, trap: <Trap {...at} />, spoiled: <Spoiled {...at} />, line: <line x1={1} y1={5} x2={9} y2={5} /> };
  return <ul className="key" aria-hidden="true">{(Object.keys(marks) as (keyof typeof marks)[]).map((mark) => <li key={mark}><svg viewBox="-0.5 -0.5 11 11">{marks[mark]}</svg>{legend[mark]}</li>)}</ul>;
}
const WARMTHS = ['cold', 'mild', 'warm'] as const;
/** What the autumn before a beetle year had said, and whether there were more traps for it. */
function Surge({ words: { KNEW: { surge }, WARMTH }, outlook, ready }: { readonly words: Words; readonly outlook: number; readonly ready: boolean }): ReactElement {
  const warmth = WARMTHS[outlook] ?? 'cold';
  return <p data-testid="knew-surge">{[filled(surge.was, { outlook: WARMTH[warmth].name, odds: WARMTH[warmth].odds }), ready ? surge.more : surge.none, ...warmth === 'cold' ? [surge.luck] : ready ? [] : [surge.could]].join(' ')}</p>;
}
/** What came, how the goal was met or missed, and what could have been done: a paragraph each. */
function linesOf({ all, cleared, spread, dirty, little, still, bare }: Nests, clean: number, asked: number, words: Words['KNEW']): readonly string[] {
  return [[
    told(words.all, all), told(words.cleared, cleared), told(words.spread, spread),
  ], [
    told(words.dirty, dirty), told(words.little, little),
    clean < asked ? told(words.short, asked - clean) : dirty + little > 0 ? words.met : '',
  ], [
    bare ? words.bare : still ? words.still : '', clean < asked && !bare ? words.could : '',
  ]].map((lines) => lines.filter((line) => line !== '').join(' ')).filter((line) => line !== '');
}
export function KnewOfNests({ state, clean, asked }: { readonly state: GameState; /** How many winters were clean, and how many it takes. */ readonly clean: number; readonly asked: number }): ReactElement | null {
  const nests = nestsOf(state); if (nests === null || TRAPPED === null) return null;
  const { KNEW: words } = TRAPPED, struck = state.danger?.struck ?? null;
  return (
    <>
      <h3>{words.title}</h3>
      <Key words={words} />
      <ul className="boards" data-testid="boards">{nests.winters.map((winter) => <Board key={winter.year} winter={winter} words={words} />)}</ul>
      <div className="lines" data-testid="knew-nests">{linesOf(nests, clean, asked, words).map((line) => <p key={line}>{line}</p>)}</div>
      {struck !== null && <Surge words={TRAPPED} outlook={struck.outlook} ready={struck.ready} />}
    </>
  );
}
