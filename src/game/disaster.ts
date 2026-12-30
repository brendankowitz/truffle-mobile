/** What can befall an orchard once: foretold in spring, prepared for, suffered at the end of its season, and mended. A place names its own in PLACES, and the bushfire is the only one so far. */
import { PLACES, seasonOf, yearOf, type Place, type PlaceId } from './content';
import { note } from './ground';
import { createRng, mixSeed, type Rng } from './rng';
import { book, type Danger, type GameState, type Outlook } from './state';

const rulesOf = (place: PlaceId): Place['danger'] => (PLACES[place] as Place).danger;
export const newDanger = (place: PlaceId): Danger | null => (rulesOf(place) === null ? null : { outlook: null, ready: false, struck: null });
/** Dice of its own for each year. Nothing that anybody does moves them, and they move nothing else. */
function diceOf({ seed, season }: GameState): Rng { const rng = createRng(mixSeed(mixSeed(seed, 8_001), yearOf(season))); rng.next(); return rng; }
/** As spring opens: what is foretold for this year, once there can be anything, and never after it has been. */
export function foretellDanger(state: GameState): void {
  const { danger } = state, rules = rulesOf(state.place);
  if (danger === null || rules === null) return;
  danger.ready = false; danger.outlook = null;
  if (yearOf(state.season) < rules.from || danger.struck !== null) return;
  const chance = diceOf(state).next(), [quiet, dry] = rules.outlook;
  danger.outlook = chance < quiet ? 0 : chance < quiet + dry ? 1 : 2;
}
/** How likely it is this year, in truth, or null where nothing is foretold. */
export const oddsOf = ({ place, danger }: GameState): number | null => (danger?.outlook === undefined || danger.outlook === null ? null : rulesOf(place)?.odds[danger.outlook] ?? null);
export function canPrepare(state: GameState): boolean {
  const { danger, labour, cash } = state, rules = rulesOf(state.place);
  return danger !== null && rules !== null && seasonOf(state.season) === 'spring' && danger.outlook !== null && !danger.ready && labour >= rules.prepare.labour && cash >= rules.prepare.cost;
}
/** The strip. It lasts for one summer. */
export function prepare(state: GameState): void {
  const { danger } = state, rules = rulesOf(state.place);
  if (danger === null || rules === null || !canPrepare(state)) return;
  state.labour -= rules.prepare.labour; danger.ready = true; book(state, 'A strip along the forest', -rules.prepare.cost);
}
/** As summer ends. Either it comes, or the danger is past. */
export function strikes(state: GameState): void {
  const { danger } = state, rules = rulesOf(state.place);
  if (danger === null || rules === null || danger.outlook === null) return;
  const { outlook, ready } = danger, rng = diceOf(state);
  rng.next(); danger.outlook = null;
  if (rng.next() >= rules.odds[outlook]) return;
  const many = rules.blocks[ready ? 1 : 0], hit: number[] = [];
  const near = rules.edge.flat().filter((id) => state.blocks[id]?.tree != null).length;
  // Bare ground does not burn. Where fewer trees stand there, fewer burn.
  for (const row of rules.edge) { const left = row.filter((id) => state.blocks[id]?.tree != null); while (left.length > 0 && hit.length < many) hit.push(...left.splice(Math.floor(rng.next() * left.length), 1)); }
  for (const id of hit) {
    const block = state.blocks[id];
    if (block === undefined) continue;
    block.roots = Math.max(0, block.roots - rules.roots); block.unsoured = Math.max(0, block.unsoured - rules.roots); block.barren = rules.barren[1]; block.brule = false;
    note(state, block, 'burnt', rules.roots);
  }
  danger.struck = { year: yearOf(state.season), outlook: outlook satisfies Outlook, ready, near, blocks: hit.sort((a, b) => a - b) };
  state.tale.push('fire'); book(state, 'After the fire', -rules.bill[ready ? 1 : 0]);
}
/** How many blocks a strip kept it from, or would have where there was none. Nothing where so few trees stood there that it made no difference. */
export function savedBy({ place, danger }: GameState): number {
  const rules = rulesOf(place), struck = danger?.struck ?? null;
  if (rules === null || struck === null) return 0;
  const [open, less] = rules.blocks;
  return Math.max(0, Math.min(open, struck.near) - less);
}
/** As a year ends. A scorched block that was tended at any time in it, after the fire or before, bears again the next winter. */
export function mend(state: GameState): void {
  const rules = rulesOf(state.place);
  if (rules === null) return;
  for (const block of state.blocks) block.barren = block.tended ? 0 : Math.max(0, block.barren - 1);
}
