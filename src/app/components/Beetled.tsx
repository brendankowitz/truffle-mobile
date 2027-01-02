/** What is said of the beetles outside the sheet with the traps: how the goal stands, what a hunt and a winter brought, the warm autumn, and the beetle year. All of its words wait in `apart.ts` until the place is open. */
import type { ReactElement } from 'react';
import { lastSeasonOf, PLACES, seasonOf, yearOf, type Goal, type Surge } from '@game/content';
import { cleanWinters, harvestsOf, type Harvest } from '@game/beetles';
import { canPrepare, surgeOf } from '@game/disaster';
import type { GameState } from '@game/state';
import { nameOf } from '@render/layout';
import { TRAPPED } from '../../story/apart';
import type { Game } from '../Game';
import { isTunnelled } from '@game/step';
import { count, dollars, filled, onBox } from '../words';
import { Face, Meter, Picture, Says, Sheet } from './Parts';
import { Trap } from './Trap';
import { useCard } from './useCard';
import { useSlipsAfter } from './useSlips';

type Words = NonNullable<typeof TRAPPED>;
interface Props { readonly game: Game; readonly state: GameState }
const asked = ({ place }: GameState): number => { const goal: Goal = PLACES[place].goal; return goal.kind === 'clean' ? goal.times : 0; };
/** Down to a tenth, and a share down to the whole, so that no winter looks clean that is not, nor the other way round. */
const inWords = ({ sound, share }: Harvest): { readonly kg: string; readonly share: string } => ({ kg: String(Math.floor(Math.round(sound * 100) / 10) / 10), share: String(Math.floor(Math.round(share * 1e6) / 1e4)) });
const thisWinter = (state: GameState): Harvest | undefined => harvestsOf(state).find(({ year }) => year === yearOf(state.season));

/** In the header: how many winters were clean. */
export function CleanSoFar({ state }: { readonly state: GameState }): ReactElement | null {
  if (TRAPPED === null) return null;
  const { head } = TRAPPED.GOAL, clean = cleanWinters(state), of = asked(state), words = filled(clean > of ? head.over : head.so, { count: clean });
  return <><span data-testid="clean">{words}</span><Meter of={clean / of} name={words} /></>;
}
/** How the winter that is on stands, for whoever hunts. */
export function CleanNow({ state }: { readonly state: GameState }): ReactElement | null {
  const winter = TRAPPED === null || state.beetles === null ? undefined : thisWinter(state);
  return winter === undefined || TRAPPED === null ? null : <p className="aside" data-testid="clean-now">{winter.sound + winter.spoiled === 0 ? TRAPPED.GOAL.none : filled(TRAPPED.GOAL.now, { ...inWords(winter) })}</p>;
}
/** Which nests the traps cleared in the week that has just gone by, or null where it was none. In the evening it is said in other words, as no count is shown after the last week. */
export function goneWords({ beetles }: GameState, { one, more }: { readonly one: string; readonly more: string }): string | null {
  const blocks = (beetles?.counts ?? []).filter((one) => one.cleared && one.week === (beetles?.week ?? 0) - 1).map(({ block }) => nameOf(block));
  return blocks.length === 0 ? null : filled(blocks.length === 1 ? one : more, { block: blocks[0] ?? '', blocks: blocks.join(', ') });
}
/** What the last hunt brought, sound and not, and whether a trap guarded the block. */
export function dugWords(state: GameState): string | null {
  const last = state.beetles?.dug ?? null;
  if (TRAPPED === null || last === null || last.sound + last.spoiled === 0) return null;
  // What the hunt has shown as spoiled is never called sound, however little it weighs.
  const { HUNT } = TRAPPED, bad = last.spoiled > 0 || isTunnelled(state, last.block), kg = { sound: onBox(last.sound), spoiled: onBox(Math.max(last.spoiled, 0.01)) };
  return `${nameOf(last.block)}: ${filled(!bad ? HUNT.all : last.sound === 0 ? HUNT.nothing : HUNT.so, kg)} ${last.guarded ? HUNT.guarded : HUNT.open}`;
}
/** The evening of a winter: whether it was a clean one, and if not, what it lacked. */
export function AfterClean({ game, state }: Props): ReactElement | null {
  const winter = TRAPPED === null || state.beetles === null ? undefined : thisWinter(state), goal: Goal = PLACES[state.place].goal;
  if (winter === undefined || TRAPPED === null || goal.kind !== 'clean') return null;
  const { AFTER, REGULARS } = TRAPPED, clean = cleanWinters(state), little = winter.sound < goal.kg, much = winter.share >= goal.share, dug = winter.sound + winter.spoiled > 0;
  const line = !dug ? AFTER.none : winter.clean ? clean > goal.times ? AFTER.over : AFTER.clean : little && much ? AFTER.both : little ? AFTER.little : AFTER.spoiled;
  // She says it of the first winter that had anything to spoil.
  const first = much && harvestsOf(state).every(({ year, share }) => year === winter.year || share < goal.share) ? REGULARS.find(({ id }) => id === 'unclean') : undefined;
  // The last week ends the season, so this is where it is told.
  const gone = state.beetles?.last === true ? goneWords(state, AFTER.cleared) : null;
  return <div data-testid="after-clean"><p>{filled(line, { ...inWords(winter), count: clean })}</p>{gone !== null && <p data-testid="gone">{gone}</p>}{first !== undefined && <Says who="okafor" line={first.said} still={game.calm} />}{yearOf(state.season) === 0 && <p className="aside" data-testid="shed">{TRAPPED.HERE.spring}</p>}</div>;
}

// ---------------------------------------------------------------- the beetle year
const WARMTHS = ['cold', 'mild', 'warm'] as const;
interface Warm { readonly words: Words; readonly name: (typeof WARMTHS)[number]; readonly rules: Surge; readonly says: string }
export function warmthOf(state: GameState): Warm | null {
  const rules = surgeOf(state.place), outlook = state.danger?.outlook ?? null;
  if (TRAPPED === null || rules === null || outlook === null) return null;
  const name = WARMTHS[outlook], { name: called, odds } = TRAPPED.WARMTH[name];
  return { words: TRAPPED, name, rules, says: filled(TRAPPED.FORECAST.card, { outlook: called, odds }) };
}
/** What is foretold, in the header, in autumn. */
export function Warmth({ state }: { readonly state: GameState }): ReactElement | null { const warm = warmthOf(state); return warm === null ? null : <small className="forecast warmth" data-testid="warmth">{warm.says}</small>; }
export const hasMore = (state: GameState): boolean => { const warm = warmthOf(state); return warm !== null && seasonOf(state.season) === warm.rules.told; };
/** Two more traps among the jobs, in an autumn with a forecast. */
export function MoreJob({ game, state }: Props): ReactElement | null {
  const warm = warmthOf(state);
  return warm === null || !hasMore(state) ? null : <button type="button" className="tile" data-testid="job-more" disabled={!canPrepare(state)} onClick={() => { game.openStrip(true); }}><Trap tally={null} /><b>{warm.words.MORE.tile}</b><small>{state.danger?.ready === true ? warm.words.MORE.done : dollars(warm.rules.prepare.cost)}</small></button>;
}
/** What they cost and what they do, before any money goes out. */
export function MoreTraps({ game, state }: Props): ReactElement | null {
  const warm = warmthOf(state), close = (): void => { game.openStrip(false); };
  useSlipsAfter(true);
  const card = useCard('job-more', close);
  if (warm === null) return null;
  const { words: { MORE, FORECAST }, rules: { prepare } } = warm;
  return (
    <div className="holding more-traps" ref={card}>
      <div className="top"><Picture name={`teruel-forecast-${warm.name}`} className="outlook" /><div><b>{MORE.label}</b><small>{warm.says}</small></div><button type="button" className="link" onClick={close}>Back</button></div>
      <p>{FORECAST.what} {state.beetles?.lent === true ? MORE.lent : MORE.does}.</p><p className="aside">{MORE.more}</p>
      <button type="button" className="go whole" data-testid="more" disabled={!canPrepare(state)} onClick={() => { game.do({ type: 'prepare' }); close(); }}>{MORE.label}<small>{count(prepare.labour, 'labour', 'labour')}, {dollars(prepare.cost)}</small></button>
    </div>
  );
}
/** Whether the winter that has just opened is that of a beetle year. */
export const hasSurged = ({ danger, beetles, season }: GameState): boolean => beetles !== null && beetles.week === 0 && danger?.struck?.year === yearOf(season) && seasonOf(season) === 'winter';
/** It comes before the traps are put out. */
export function SurgeCard({ state, still, done }: { readonly state: GameState; readonly still: boolean; readonly done: () => void }): ReactElement | null {
  const { beetles } = state;
  if (TRAPPED === null || beetles === null) return null;
  const { SURGE } = TRAPPED;
  return (
    <Sheet title={SURGE.title} name="surge">
      <Bea line={SURGE.said} still={still} /><p>{SURGE.told}{state.danger?.struck?.ready === true && ` ${filled(SURGE.more, { count: beetles.traps.length + beetles.spare })}`}</p>{state.season < lastSeasonOf(state.place) && <p className="goal">{SURGE.next}</p>}
      <div className="foot"><button type="button" className="go whole" data-testid="goon" onClick={done}>{SURGE.button}</button></div>
    </Sheet>
  );
}
/** She speaks of beetles and of nothing else, so she is not among those who say what they think of the orchard. */
export const Bea = ({ line, still }: { readonly line: string; readonly still: boolean }): ReactElement | null => (TRAPPED === null ? null : <div className="says bea"><Face who="bea" line={line} still={still} /><div><small>{TRAPPED.BEA.name}</small><p>{line}</p></div></div>);
