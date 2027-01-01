import { expect, it } from 'vitest';
import { dayOf, type Daily, type FieldDone } from '@game/daily';
import { newGame } from '@game/newGame';
import { newProfile, parseProfile, withRun } from '../progress/profile';
import { DAILY_LINES, MARKS } from '../story/daily';
import { dateWords, marksOf, shareText, sumWords } from './daily';

const field = (grades: FieldDone['grades'], more: Partial<FieldDone> = {}): FieldDone => ({ grades, lay: 5, found: 300, of: 440, worth: 29_000, best: 50_000, ...more });
const DAY: Daily = { day: dayOf(2027, 2, 14), kind: 1, fields: [field(['extra', 'first', 'first', 'second']), field(['extra', 'extra', 'first']), field(['first', 'second', 'pieces'], { found: 340 })] };

it('shows somebody the date, the kind of hunt, the marks and the share, and nothing else', () => {
  expect(shareText(DAY)).toBe('Trufflewick, 14 March, hunt 1\n★●●○·\n★★●··\n●○×··\n58%');
});
it('shows a day with nothing in the basket as what was left', () => {
  expect(marksOf(field([], { found: 0, worth: 0 }))).toBe('·····'); expect(shareText({ ...DAY, fields: [field([], { found: 0, worth: 0 })] })).toMatch(/\n·····\n0%$/);
});
it('says what the share is a share of, as it is not the one weight against the other', () => {
  expect(sumWords(DAY)).toBe('940 g of 1,320 g, worth 58% of all that lay there.');
});
it('has a mark of another shape for each grade, a date for each day and a line for each kind of day', () => {
  expect(new Set(Object.values(MARKS).map(({ mark }) => mark)).size).toBe(5); expect([dateWords(0), dateWords(-3), dateWords(364)]).toEqual(['1 January', '29 December', '31 December']); expect(Object.keys(DAILY_LINES)).toHaveLength(4);
});
it('is kept beside the orchards, which stay as they were byte for byte', () => {
  const before = withRun(newProfile(), newGame(5)), after = parseProfile(JSON.stringify({ ...before, daily: DAY })).profile;
  expect(after.daily).toStrictEqual(DAY); expect(JSON.stringify({ ...after, daily: null })).toBe(JSON.stringify(parseProfile(JSON.stringify(before)).profile));
});
it('is dropped from a save where it is damaged, and nothing else with it', () => {
  const run = withRun(newProfile(), newGame(5)); expect(parseProfile(JSON.stringify({ ...run, daily: { ...DAY, day: 'x' } })).profile).toStrictEqual(run);
  const { daily, ...old } = run; expect(daily).toBeNull(); expect(parseProfile(JSON.stringify({ ...old, version: 7 })).profile).toStrictEqual(run);
});
