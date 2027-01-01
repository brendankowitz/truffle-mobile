/** One evening on the island that smells of cabbage: three fields to be read, with Ferris digging beside you. No orchard has a part in it. */
import { ACROSS, ALONG, BLOCKS, type PlaceId } from './content';
import { createRng, mixSeed } from './rng';

export const ISLAND = {
  fields: 3, truffles: 3,
  /** For each of the two, on each field. */
  digs: 6,
  /** How many patches the flies may be blown along, for each field. */
  wind: [[1], [1], [1, 2]],
  /** The field from which on the puffins are there, from 0. */
  puffins: 1,
} as const;

/** The patches are numbered as the blocks of an orchard: `ACROSS` in a row, and row 0 at the back. */
const acrossOf = (at: number): number => at % ACROSS, rowOf = (at: number): number => Math.floor(at / ACROSS);
/** A patch and those that share an edge with it. */
export const around = (at: number): readonly number[] => [at, ...(acrossOf(at) > 0 ? [at - 1] : []), ...(acrossOf(at) < ACROSS - 1 ? [at + 1] : []), ...(rowOf(at) > 0 ? [at - ACROSS] : []), ...(rowOf(at) < ALONG - 1 ? [at + ACROSS] : [])];
/** Where the wind takes flies: up and to the right, as the steam goes. Null over the sea, where nobody sees them. */
export const blown = (at: number, by: number): number | null => (rowOf(at) < by ? null : at - by * ACROSS);
export type Side = 'left' | 'middle' | 'right';
/** On which side of the field a patch lies, as the board stands on the screen. */
export const sideOf = (at: number): Side => { const way = acrossOf(at) - rowOf(at); return way <= -2 ? 'left' : way >= 1 ? 'right' : 'middle'; };

/** A truffle with its two signs. Nobody but the rules may look at this before the field is over. */
export interface Buried { readonly at: number; readonly ring: number; readonly flies: number | null }
/** Where the most of these lie. Straight ahead stands for the middle, and for no side that has more than each of the others. */
export function lookOf(left: readonly Pick<Buried, 'at'>[]): Side {
  const on = (side: Side): number => left.filter(({ at }) => sideOf(at) === side).length, [l, m, r] = [on('left'), on('middle'), on('right')];
  return l > m && l > r ? 'left' : r > m && r > l ? 'right' : 'middle';
}
/** A field of an evening, from 0. */
export function buriedIn(seed: number, field: number): readonly Buried[] {
  const rng = createRng(mixSeed(mixSeed(seed, 611), field)), one = <T>(of: readonly T[]): T => of[Math.floor(rng.next() * of.length)] as T, free = Array.from({ length: BLOCKS }, (_, at) => at);
  return Array.from({ length: ISLAND.truffles }, () => { const at = one(free); free.splice(free.indexOf(at), 1); return { at, ring: one(around(at)), flies: blown(at, one(ISLAND.wind[field] ?? [1])) }; });
}

/** What the player has done, and nothing else. All the rest follows from it and the seed, Ferris's digs too, so that nothing can be had by leaving and coming back. */
export interface Evening { readonly seed: number; /** For each field that was begun, one dig after the other. */ readonly digs: readonly (readonly { readonly at: number; /** Whether the truffle there tore as it was lifted. Null while it is still being lifted: whoever leaves then comes back to it still in the ground. */ readonly torn: boolean | null }[])[] }
export interface Hole { readonly at: number; readonly by: 'you' | 'ferris'; readonly truffle: boolean; /** Null while it is still being lifted. */ readonly torn: boolean | null }
export const newEvening = (seed: number): Evening => ({ seed, digs: [[]] });
/** The field that is on, from 0. */
export const fieldOf = ({ digs }: Evening): number => digs.length - 1;

/** Ferris takes any patch without a hole, each as likely. He is no worse at it than a dog would be here. */
function ferris(seed: number, field: number, turn: number, holes: readonly Hole[]): number {
  const free = Array.from({ length: BLOCKS }, (_, at) => at).filter((at) => holes.every((hole) => hole.at !== at));
  return free[Math.floor(createRng(mixSeed(mixSeed(mixSeed(seed, 977), field), turn)).next() * free.length)] ?? 0;
}
interface Stand { readonly holes: readonly Hole[]; readonly left: readonly Buried[]; readonly lifting: number | null; readonly over: boolean }
/** How a field stands, with every turn played over again. While a truffle is being lifted it is not yet Ferris's turn, and nothing is over. `short` stops before his last dig. */
function standOf({ seed, digs }: Evening, field: number, short = false): Stand {
  const mine = digs[field] ?? [], holes: Hole[] = []; let left = buriedIn(seed, field);
  const open = (at: number, by: Hole['by'], torn: boolean): void => { const truffle = left.some((one) => one.at === at); holes.push({ at, by, truffle, torn: truffle && torn }); left = left.filter((one) => one.at !== at); };
  for (const [turn, { at, torn }] of mine.entries()) {
    if (torn === null && left.some((one) => one.at === at)) return { holes: [...holes, { at, by: 'you', truffle: true, torn }], left, lifting: at, over: false };
    open(at, 'you', torn === true); if (short && turn === mine.length - 1) return { holes, left, lifting: null, over: left.length === 0 };
    if (left.length > 0) open(ferris(seed, field, turn, holes), 'ferris', false);
  }
  return { holes, left, lifting: null, over: left.length === 0 || mine.length >= ISLAND.digs };
}

/** What there is to be seen on a field. Whatever is drawn or said comes from here, and none of it tells more than the player may know. */
export interface Seen {
  /** In the order in which they were dug. */ readonly holes: readonly Hole[];
  /** A ring stays in the grass when its truffle is out. So for each of these a truffle is there, or was. */ readonly rings: readonly number[]; /** They leave with their truffle, once it is out. */ readonly flies: readonly number[];
  /** Null where there are none. */ readonly puffins: Side | null;
  /** How many truffles are still in the ground. */ readonly left: number;
  /** The patch with the truffle that is just being lifted. */ readonly lifting: number | null;
  readonly over: boolean;
}
const each = (of: readonly (number | null)[]): readonly number[] => [...new Set(of.filter((at) => at !== null))].sort((a, b) => a - b);
/** Of a field that is not begun there is nothing to be seen but how much lies there. `short` is for while Ferris is about to dig: he has done it, but it is not shown yet. */
export function seen(evening: Evening, field = fieldOf(evening), short = false): Seen {
  if (evening.digs[field] === undefined) return { holes: [], rings: [], flies: [], puffins: null, left: ISLAND.truffles, lifting: null, over: false };
  const { holes, left, lifting, over } = standOf(evening, field, short);
  return { holes, rings: each(buriedIn(evening.seed, field).map(({ ring }) => ring)), flies: each(left.map(({ flies }) => flies)), puffins: field >= ISLAND.puffins ? lookOf(left) : null, left: left.length, lifting, over };
}
/** The patches that the signs on this one speak of: for a ring its own and those that share an edge, and for flies those that the wind can have brought them from. It goes by the signs alone, so it knows no more than whoever reads them. */
export function spokenOf({ rings, flies }: Pick<Seen, 'rings' | 'flies'>, at: number, field: number): readonly number[] {
  return each([...(rings.includes(at) ? around(at) : []), ...(flies.includes(at) ? (ISLAND.wind[field] ?? []).map((by) => at + by * ACROSS).filter((from) => from < BLOCKS) : [])]);
}
/** Where everything lay and what spoke for it, once the field is over. Null before that. */
export const answerOf = (evening: Evening, field = fieldOf(evening)): readonly Buried[] | null => (standOf(evening, field).over ? buriedIn(evening.seed, field) : null);

const withDigs = (evening: Evening, mine: Evening['digs'][number]): Evening => ({ ...evening, digs: [...evening.digs.slice(0, -1), mine] });
export const canDig = (evening: Evening, at: number): boolean => { const { holes, lifting, over } = standOf(evening, fieldOf(evening)); return !over && lifting === null && Number.isInteger(at) && at >= 0 && at < BLOCKS && holes.every((hole) => hole.at !== at); };
/** Digs. Where there is nothing, Ferris digs after it, and where there is a truffle it has to be lifted first. A patch that cannot be dug changes nothing. */
export function dig(evening: Evening, at: number): Evening {
  if (!canDig(evening, at)) return evening;
  const lies = standOf(evening, fieldOf(evening)).left.some((one) => one.at === at);
  return withDigs(evening, [...evening.digs.at(-1) ?? [], { at, torn: lies ? null : false }]);
}
/** The truffle that is being lifted is out, whole or torn, and Ferris digs. A torn one counts all the same, and only decides an evening that would be level. */
export function lift(evening: Evening, torn: boolean): Evening {
  const mine = evening.digs.at(-1) ?? [], last = mine.at(-1);
  return last === undefined || standOf(evening, fieldOf(evening)).lifting === null ? evening : withDigs(evening, [...mine.slice(0, -1), { ...last, torn }]);
}
/** On to the next field, once this one is over. */
export const goOn = (evening: Evening): Evening => (seen(evening).over && evening.digs.length < ISLAND.fields ? { ...evening, digs: [...evening.digs, []] } : evening);

/** What is out of the ground. */
export interface Baskets { readonly you: number; readonly ferris: number; /** How many of yours are torn. */ readonly torn: number }
export function basketsOf(evening: Evening): Baskets {
  const holes = evening.digs.flatMap((_, field) => standOf(evening, field).holes).filter(({ truffle, torn }) => truffle && torn !== null);
  return { you: holes.filter(({ by }) => by === 'you').length, ferris: holes.filter(({ by }) => by === 'ferris').length, torn: holes.filter(({ torn }) => torn === true).length };
}
export const isDone = (evening: Evening): boolean => evening.digs.length >= ISLAND.fields && seen(evening).over;
/** Whose evening it was, or null while it goes on. Where both have as many, a torn one of yours gives it to Ferris. */
export function wonBy(evening: Evening): 'you' | 'level' | 'ferris' | null {
  if (!isDone(evening)) return null;
  const { you, ferris: his, torn } = basketsOf(evening);
  return you > his ? 'you' : you < his || torn > 0 ? 'ferris' : 'level';
}

/** The island among the cards of the title, and in the names of its files. It is none of `PLACES`: nothing of an orchard is there. */
export const AWAY = 'cabbage' as const;
/** Whatever has a card on the title. */
export type Stop = PlaceId | typeof AWAY;
/** What is kept of the island. The page of the notebook and the picture of a puffin are for whoever has been there, and not for winning. */
export interface Island { /** The evening that is on. */ readonly evening: Evening | null; /** The most truffles of one evening. */ readonly best: number; readonly evenings: number }
export const NOWHERE: Island = { evening: null, best: 0, evenings: 0 };
export const wasThere = ({ evenings }: Pick<Island, 'evenings'>): boolean => evenings > 0;
/** With an evening that is done put away. One that still goes on stays where it is. */
export const putAway = (island: Island): Island => (island.evening === null || !isDone(island.evening) ? island : { evening: null, best: Math.max(island.best, basketsOf(island.evening).you), evenings: island.evenings + 1 });
