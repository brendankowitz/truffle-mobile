/** The words for the hunt of a day, put together from what came of it. */
import { DAILY, dateOf, dayOf, nextField, totalOf, type Daily, type FieldDone } from '@game/daily';
import { MARKS, MONTHS } from '../story/daily';

/** The day on the phone, where the player is. By UTC it would turn at noon or one o'clock in New Zealand. */
export const today = (now = new Date()): number => dayOf(now.getFullYear(), now.getMonth(), now.getDate());
/** The marks of a field: what was lifted, the best first, and then what was left. */
export const marksOf = ({ grades, lay }: FieldDone): string => [...grades.map((grade) => MARKS[grade].mark), ...Array.from({ length: lay - grades.length }, () => MARKS.left.mark)].join('');
export const dateWords = (day: number): string => { const { month, date } = dateOf(day); return `${date} ${MONTHS[month] ?? ''}`; };
const grams = (n: number): string => `${n.toLocaleString('en-NZ')} g`;
/** What stands on the title. Of any other day there is no word. */
export function dailyWords(kept: Daily | null, day = today()): string {
  const next = nextField(kept, day), name = 'Today’s hunt';
  return next === null && kept !== null ? `${name}: ${totalOf(kept).share}%` : next === 0 || next === null ? name : `${name}: ${next} of ${DAILY.fields}`;
}
/** What came home. The share goes by weight and grade, so it is not the one weight against the other. */
export function sumWords(done: Pick<Daily, 'fields'>): string { const { found, of, share } = totalOf(done); return `${grams(found)} of ${grams(of)}, worth ${share}% of all that lay there.`; }
/** The same before all of it is done. A share would only be right for the fields so far. */
export function soFar(fields: readonly FieldDone[]): string { const { found, of } = totalOf({ fields }); return `So far ${grams(found)} of ${grams(of)}.`; }
/** The marks of a field in words. */
export function saidOf({ grades, lay }: FieldDone): string {
  const left = lay - grades.length, all = (Object.keys(MARKS) as (keyof typeof MARKS)[]).map((mark) => [mark === 'left' ? left : grades.filter((grade) => grade === mark).length, MARKS[mark].name] as const);
  return all.filter(([n]) => n > 0).map(([n, name]) => `${n} ${name}`).join(', ');
}
/** What a player can send to somebody. It says how it went, and neither where anything lay nor who played. */
export const shareText = (done: Daily): string => [`Trufflewick, ${dateWords(done.day)}, hunt ${done.kind}`, ...done.fields.map(marksOf), `${totalOf(done).share}%`].join('\n');
