/** The words for the hunt of a day, put together from what came of it. */
import { dateOf, totalOf, type Daily, type FieldDone } from '@game/daily';
import { MARKS, MONTHS } from '../story/daily';

/** The marks of a field: what was lifted, the best first, and then what was left. */
export const marksOf = ({ grades, lay }: FieldDone): string => [...grades.map((grade) => MARKS[grade].mark), ...Array.from({ length: lay - grades.length }, () => MARKS.left.mark)].join('');
export const dateWords = (day: number): string => { const { month, date } = dateOf(day); return `${date} ${MONTHS[month] ?? ''}`; };
const grams = (n: number): string => `${n.toLocaleString('en-NZ')} g`;
/** What came home. The share goes by weight and grade, so it is not the one weight against the other. */
export function sumWords(done: Pick<Daily, 'fields'>): string { const { found, of, share } = totalOf(done); return `${grams(found)} of ${grams(of)}, worth ${share}% of all that lay there.`; }
/** What a player can send to somebody. It says how it went, and neither where anything lay nor who played. */
export const shareText = (done: Daily): string => [`Trufflewick, ${dateWords(done.day)}, hunt ${done.kind}`, ...done.fields.map(marksOf), `${totalOf(done).share}%`].join('\n');
