/** What is said in the bar, put together from what is to be seen. The words themselves are in `src/story/island.ts`. */
import { ACROSS } from '@game/content';
import { basketsOf, ISLAND, wonBy, type Buried, type Evening, type Hole, type Seen } from '@game/island';
import { DUG, ENDS, FERRIS, HIS, HOLES, HOW, LAY, LEFT, LINES, MEANS, PATCHES, ROWS, SIGNS } from '../../story/island';

const pick = <T>(of: readonly T[], by: number): T => of[by % of.length] as T;
const heap = ({ truffle, torn }: Pick<Hole, 'truffle' | 'torn'>): 'cabbage' | 'truffle' | 'torn' => (!truffle ? 'cabbage' : torn === true ? 'torn' : 'truffle');
export const placeOf = (at: number): string => `${ROWS[Math.floor(at / ACROSS)] ?? ''}, ${PATCHES[at % ACROSS] ?? ''}.`;
/** What is there, and what that means on this field. For everybody, so that nobody has to make out a small ring by eye. Once the field is over there is an `answer`, and all flies are back in the picture. */
export function patchOf({ rings, flies, holes }: Seen, at: number, field: number, answer: readonly Buried[] | null = null): { readonly name: string; readonly signs: string; readonly means: string } {
  const ring = rings.includes(at), swarm = (answer?.map((one) => one.flies) ?? flies).includes(at), hole = holes.find((one) => one.at === at), gust = (ISLAND.wind[field]?.length ?? 1) > 1;
  const dug = hole === undefined ? (answer === null ? '' : LAY[answer.some((one) => one.at === at) ? 'truffle' : 'nothing']) : hole.by === 'you' ? HOLES.you[heap(hole)] : HOLES.ferris[hole.truffle ? 'truffle' : 'cabbage'];
  return { name: placeOf(at), signs: [ring && swarm ? SIGNS.both : ring ? SIGNS.ring : swarm ? SIGNS.flies : dug === '' ? SIGNS.none : '', dug].filter((one) => one !== '').join(' '), means: [ring ? MEANS.ring : '', swarm ? MEANS[gust ? 'gust' : 'flies'] : ''].filter((one) => one !== '').join(' ') };
}
/** The same for a button that is only heard. What it means is said once it is chosen. */
export const heard = (now: Seen, at: number, field: number, answer: readonly Buried[] | null = null): string => { const { name, signs } = patchOf(now, at, field, answer); return `${name} ${signs}`; };

export interface Told { /** Shown first, and larger. */ readonly first: string; readonly then: string; /** What Ferris says of it, or nothing. */ readonly ferris: string }
/** What came of the last dig of each. Which of his lines it is goes by the field and by how often he has dug there, so that he does not say the same thing twice in a row, nor the same row on every field. */
export function toldOf({ mine, his, waiting, now, field }: { readonly mine: Hole | null; readonly his: Hole | null; readonly waiting: boolean; readonly now: Seen; readonly field: number }): Told {
  const turn = now.holes.filter(({ by }) => by === 'ferris').length + field, end = now.over ? `${LEFT[now.left] ?? ''} ${LINES}` : '';
  if (his !== null) return { first: HIS[his.truffle ? 'truffle' : 'cabbage'], then: [placeOf(his.at), end].filter((one) => one !== '').join(' '), ferris: his.truffle ? FERRIS.truffle : pick(FERRIS.cabbage, turn) };
  if (mine !== null) return { first: DUG[heap(mine)], then: waiting ? FERRIS.turn : end, ferris: !mine.truffle ? '' : mine.torn === true ? FERRIS.torn : pick(FERRIS.yours, turn) };
  return { first: now.over ? LEFT[now.left] ?? '' : '', then: now.over ? LINES : '', ferris: '' };
}
/** All that is so on this field, of what is behind the question mark. */
export const rulesOn = (field: number): typeof HOW => HOW.filter((one) => (one.field ?? 0) <= field && field <= (one.until ?? ISLAND.fields));
export function endOf(evening: Evening): keyof typeof ENDS | null { const by = wonBy(evening), { you, ferris } = basketsOf(evening); return by === 'ferris' && you === ferris ? 'pieces' : by; }
/** Puts a name or a number into a line. */
export const fill = (line: string, by: Readonly<Record<string, string | number>>): string => line.replace(/\{([a-z]+)\}/g, (whole, key: string) => String(by[key] ?? whole));
