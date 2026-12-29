/** One morning a day, the same for everybody: three fields with truffles in them, and no orchard around it. */
import { isRecord, isWhole, list, one, shape, type Check } from './check';
import { gradeOf, GRADES, newHunt, type Grade, type Hunt } from './hunt';
import { mixSeed } from './rng';

export const DAILY = {
  /** Goes into the seed, and stands on what is shown to others. Up by one when the same seed no longer gives the same hunt. */
  kind: 1,
  fields: 3,
  /** More than the 1 to 4 of an orchard: the fields are for the hunt alone. */
  truffles: 5,
  /** A fair nose, not the best. At 0.8 the dog finds more by itself, and reading it pays less. */
  skill: 0.6,
  /** The rest of the dog. A whole morning, no mind of its own, and it never digs unasked. */
  drive: 4, steadiness: 4, stamina: 5, wander: 0, bite: 1, patient: true,
} as const;

const LONG = 86_400_000, FIRST = Date.UTC(2027, 0, 1);
/** Whole days since 1 January 2027, of a date as a calendar has it, with months from 0. Whoever has a clock reads it and hands that in. Before that day it is less than 0, for a phone that is set so. */
export const dayOf = (year: number, month: number, date: number): number => (Date.UTC(year, month, date) - FIRST) / LONG;
/** The month, from 0, and the date of a day. */
export function dateOf(day: number): { readonly month: number; readonly date: number } { const on = new Date(FIRST + day * LONG); return { month: on.getUTCMonth(), date: on.getUTCDate() }; }

/** The hunt of a day on one of its fields, from 0. */
export function dailyHunt(day: number, field: number): Hunt {
  const { kind, truffles, skill, drive, steadiness, stamina, wander, bite, patient } = DAILY;
  return newHunt({ seed: mixSeed(mixSeed(mixSeed(kind, 777), day), field), truffles, skill, drive, steadiness, stamina, wander, bite, patient });
}

/** A field that is done. It says nothing of where anything lay. */
export interface FieldDone {
  /** What was lifted, the best first. */ readonly grades: readonly Grade[];
  /** How many lay there. */ readonly lay: number;
  /** In grams: what was lifted, and all that lay there. */ readonly found: number; readonly of: number;
  /** The same as the market counts it, a gram of first grade being 100. What was left counts as it would have come out whole. */ readonly worth: number; readonly best: number;
}
/** The last day that was hunted, with the fields that are done, and the kind of hunt that it was. */
export interface Daily { readonly day: number; readonly kind: number; readonly fields: readonly FieldDone[] }

const ORDER = Object.keys(GRADES) as Grade[];
/** Whole numbers, so that all of it is the same sum in whatever order it was lifted. */
const worthOf = (grams: number, grade: Grade): number => Math.round(grams * GRADES[grade] * 100);
/** What came of a field. */
export function fieldDone({ truffles }: Hunt): FieldDone {
  const lifted = truffles.flatMap(({ grade, grams }) => (grade === undefined ? [] : [{ grade, grams }])), sum = (all: readonly number[]): number => all.reduce((a, b) => a + b, 0);
  return {
    grades: ORDER.flatMap((grade) => lifted.filter((one) => one.grade === grade).map(() => grade)), lay: truffles.length,
    found: sum(lifted.map(({ grams }) => grams)), of: sum(truffles.map(({ grams }) => grams)),
    worth: sum(lifted.map(({ grams, grade }) => worthOf(grams, grade))), best: sum(truffles.map(({ grams, fine }) => worthOf(grams, gradeOf(fine)))),
  };
}

const isDone = ({ fields }: Daily): boolean => fields.length >= DAILY.fields;
/** Which field comes next on a day, or null where the day is done. A day begun with another kind of hunt begins again, as its other fields are no longer there. */
export function nextField(was: Daily | null, day: number): number | null {
  if (was?.day !== day) return 0;
  return isDone(was) ? null : was.kind === DAILY.kind ? was.fields.length : 0;
}
/** With a field that is done. Each counts once: the same day as before where it is not the one that comes next. */
export function withField(was: Daily | null, day: number, field: number, done: FieldDone): Daily | null {
  if (nextField(was, day) !== field) return was;
  return { day, kind: DAILY.kind, fields: field === 0 ? [done] : [...(was?.fields ?? []), done] };
}

export interface Total { readonly found: number; readonly of: number; /** In whole hundredths of what all of it would have fetched, and 100 only for all of it. */ readonly share: number }
export function totalOf({ fields }: Pick<Daily, 'fields'>): Total {
  const sum = (key: 'found' | 'of' | 'worth' | 'best'): number => fields.reduce((all, field) => all + field[key], 0), best = sum('best');
  return { found: sum('found'), of: sum('of'), share: best === 0 ? 0 : Math.floor((sum('worth') * 100) / best) };
}
/** How a day went, for whoever has a word to say about it. */
export type Went = 'poor' | 'fair' | 'good' | 'best';
export const wentOf = (share: number): Went => (share >= 95 ? 'best' : share >= 70 ? 'good' : share >= 40 ? 'fair' : 'poor');

/** More than any kind of hunt will ever lay in a field. A save may hold anything, and each of them is a mark on the screen. */
const MOST = 20;
const isField: Check = (value) => shape<FieldDone>({ grades: list(one(...ORDER)), lay: (n) => isWhole(n, 1, MOST), found: (n) => isWhole(n), of: (n) => isWhole(n), worth: (n) => isWhole(n), best: (n) => isWhole(n, 1) })(value) && isRecord(value) && Number(value['found']) <= Number(value['of']) && Number(value['worth']) <= Number(value['best']) && (value['grades'] as unknown[]).length <= Number(value['lay']) && ((value['grades'] as unknown[]).length > 0 || (value['found'] === 0 && value['worth'] === 0));
/** Whether a calendar goes that far. */
const isDay: Check = (n) => Number.isSafeInteger(n) && !Number.isNaN(new Date(FIRST + Number(n) * LONG).getTime());
/** Whether a save tells of a day. */
export const isDaily = (value: unknown): value is Daily => shape<Daily>({ day: isDay, kind: (n) => isWhole(n, 1), fields: (all) => list(isField)(all) && isWhole((all as unknown[]).length, 1, DAILY.fields) })(value);
