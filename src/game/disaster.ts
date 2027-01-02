/** What can befall an orchard once: foretold in one season, prepared for in it, suffered at the end of that one or a later one, and mended. A place names its own in PLACES: the bushfire, the gale, or the year of the beetles, whose nests are in beetles.ts. */
import { PLACES, seasonOf, yearOf, type Disaster, type Place, type PlaceId, type Surge } from './content';
import { diceOf as beetleDice } from './beetles';
import { note } from './ground';
import { createRng, mixSeed, type Rng } from './rng';
import { book, type Danger, type GameState, type Outlook } from './state';

const rulesOf = (place: PlaceId): Place['danger'] => (PLACES[place] as Place).danger;
/** Of what hits blocks. */
export const hitsOf = (place: PlaceId): Disaster | null => { const rules = rulesOf(place); return rules === null || rules.kind === 'beetles' ? null : rules; };
export const surgeOf = (place: PlaceId): Surge | null => { const rules = rulesOf(place); return rules?.kind === 'beetles' ? rules : null; };
export const newDanger = (place: PlaceId): Danger | null => (rulesOf(place) === null ? null : { outlook: null, ready: false, struck: null });
/** What the books call it, the note on a block that it hit, and what the evening tells. */
const NAMES = { fire: { ready: 'A strip along the forest', after: 'After the fire', note: 'burnt', tale: 'fire' }, gale: { ready: 'Props under the old limbs', after: 'After the gale', note: 'broken', tale: 'gale' }, beetles: { ready: 'Two more traps', tale: 'surge' } } as const satisfies Record<Disaster['kind'] | Surge['kind'], object>;
/** Dice of its own for each year. Nothing that anybody does moves them, and they move nothing else. */
function diceOf({ seed, season }: GameState): Rng { const rng = createRng(mixSeed(mixSeed(seed, 8_001), yearOf(season))); rng.next(); return rng; }
/** As its season opens: what is foretold for this year, once there can be anything, and never after it has been. */
export function foretellDanger(state: GameState): void {
  const { danger } = state, rules = rulesOf(state.place);
  if (danger === null || rules === null || seasonOf(state.season) !== rules.told) return;
  danger.ready = false; danger.outlook = null;
  if (yearOf(state.season) < rules.from || danger.struck !== null) return;
  const chance = (rules.kind === 'beetles' ? beetleDice(state, 1) : diceOf(state)).next(), [best, middling] = rules.outlook;
  danger.outlook = chance < best ? 0 : chance < best + middling ? 1 : 2;
}
/** How likely it is this year, in truth, or null where nothing is foretold. */
export const oddsOf = ({ place, danger }: GameState): number | null => (danger?.outlook === undefined || danger.outlook === null ? null : rulesOf(place)?.odds[danger.outlook] ?? null);
export function canPrepare(state: GameState): boolean {
  const { danger, labour, cash } = state, rules = rulesOf(state.place);
  return danger !== null && rules !== null && seasonOf(state.season) === rules.told && danger.outlook !== null && !danger.ready && labour >= rules.prepare.labour && cash >= rules.prepare.cost;
}
/** The strip, the props or more traps. They last for one year. */
export function prepare(state: GameState): void {
  const { danger } = state, rules = rulesOf(state.place);
  if (danger === null || rules === null || !canPrepare(state)) return;
  state.labour -= rules.prepare.labour; danger.ready = true; book(state, NAMES[rules.kind].ready, -rules.prepare.cost);
}
/** As winter opens: how many more nests come. It is a beetle year, or the danger is past. */
export function surges(state: GameState): number {
  const { danger } = state, rules = surgeOf(state.place);
  if (danger === null || rules === null || danger.outlook === null) return 0;
  const { outlook, ready } = danger;
  danger.outlook = null;
  if (beetleDice(state, 3).next() >= rules.odds[outlook]) return 0;
  danger.struck = { year: yearOf(state.season), outlook, ready, near: 0, blocks: [] };
  state.tale.push(NAMES.beetles.tale);
  return rules.nests;
}
/** As its season ends. Either it comes, or the danger is past. */
export function strikes(state: GameState): void {
  const { danger } = state, rules = hitsOf(state.place);
  if (danger === null || rules === null || danger.outlook === null || seasonOf(state.season) !== rules.comes) return;
  const { outlook, ready } = danger, rng = diceOf(state);
  rng.next(); danger.outlook = null;
  if (rng.next() >= rules.odds[outlook]) return;
  const many = rules.blocks[ready ? 1 : 0], hit: number[] = [];
  const near = rules.edge.flat().filter((id) => state.blocks[id]?.tree != null).length;
  // Bare ground neither burns nor breaks. Where fewer trees stand there, fewer are hit.
  for (const row of rules.edge) { const left = row.filter((id) => state.blocks[id]?.tree != null); while (left.length > 0 && hit.length < many) hit.push(...left.splice(Math.floor(rng.next() * left.length), 1)); }
  for (const id of hit) {
    const block = state.blocks[id];
    if (block === undefined) continue;
    block.roots = Math.max(0, block.roots - rules.roots); block.unsoured = Math.max(0, block.unsoured - rules.roots); block.barren = rules.barren[1]; block.brule = false;
    note(state, block, NAMES[rules.kind].note, rules.roots);
  }
  danger.struck = { year: yearOf(state.season), outlook: outlook satisfies Outlook, ready, near, blocks: hit.sort((a, b) => a - b) };
  state.tale.push(NAMES[rules.kind].tale); book(state, NAMES[rules.kind].after, -rules.bill[ready ? 1 : 0]);
}
/** How many blocks the strip or the props kept it from, or would have where there was none. Nothing where so few trees stood there that it made no difference. */
export function savedBy({ place, danger }: GameState): number {
  const rules = hitsOf(place), struck = danger?.struck ?? null;
  if (rules === null || struck === null) return 0;
  const [open, less] = rules.blocks;
  return Math.max(0, Math.min(open, struck.near) - less);
}
/** As a year ends. A block that was hit and tended at any time in it, afterwards or before, bears again the next winter. */
export function mend(state: GameState): void {
  if (hitsOf(state.place) === null) return;
  for (const block of state.blocks) {
    block.barren = block.tended ? 0 : Math.max(0, block.barren - 1);
    // A gale takes no roots, so nothing else would know at the end of the next winter that it bore nothing either: its note counts the two.
    const gale = block.barren > 0 ? block.notes.find(({ kind }) => kind === 'broken') : undefined;
    if (gale !== undefined) gale.value = 2;
  }
}
