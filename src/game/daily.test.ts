import { describe, expect, it } from 'vitest';
import { DAILY, dailyHunt, dateOf, dayOf, fieldDone, isDaily, nextField, totalOf, wentOf, withField, type Daily, type FieldDone } from './daily';
import { GENTLE, praise, pull, stepHunt, type Hunt } from './hunt';

/** Leads the dog to so many truffles, and lifts each gently, or so roughly that its skin tears once. */
function lifts(hunt: Hunt, many: number, rough = false): Hunt {
  for (let guard = 0; hunt.grades.length < many && guard < 9_000; guard += 1) {
    if (hunt.lift !== null) pull(hunt, rough && hunt.lift.nicks === 0 ? 0.1 : GENTLE); else if (hunt.dog.mood === 'sit') praise(hunt); else stepHunt(hunt, hunt.truffles.find(({ found }) => !found) ?? null);
  }
  expect(hunt.grades).toHaveLength(many); return hunt;
}
const done = (more: Partial<FieldDone> = {}): FieldDone => ({ grades: ['extra', 'second'], lay: 5, found: 100, of: 400, worth: 9_000, best: 40_000, ...more });
const whole = (day: number): Daily => ({ day, kind: DAILY.kind, fields: [done(), done(), done()] });

describe('a day', () => {
  it('is a whole number that goes up by one with each date, over months, leap years and before the first', () => {
    expect([dayOf(2027, 0, 1), dayOf(2027, 0, 2), dayOf(2026, 11, 31), dayOf(2028, 2, 1) - dayOf(2028, 1, 28), dayOf(2027, 2, 14)]).toEqual([0, 1, -1, 2, 72]);
    for (const [year, month, date] of [[2027, 0, 1], [2028, 1, 29], [2026, 11, 29], [2031, 6, 9]] as const) expect(dateOf(dayOf(year, month, date))).toEqual({ month, date });
  });
  // These figures are what everybody else hunts that day. If they change, `DAILY.kind` has to go up, and only then may they be taken anew.
  it('has the same fields for everybody: day 72, number by number', () => {
    expect(DAILY.kind).toBe(1);
    expect([0, 1, 2].map((field) => { const { setup: { seed }, wind, truffles } = dailyHunt(72, field); return [seed, wind.x, wind.y, ...truffles.map(({ x, y, grams, fine }) => `${x.toFixed(6)} ${y.toFixed(6)} ${grams} ${fine.toFixed(6)}`)]; })).toEqual([
      [429847264, 0.8, 0.6, '75.485030 109.447739 31 0.452173', '19.976987 54.417625 95 0.594327', '7.357339 26.980539 117 0.058669', '50.673606 24.816314 69 0.272537', '91.451010 20.862403 19 0.851475'],
      [1943353027, -1, 0, '88.540940 105.367236 44 0.463873', '27.875029 72.466501 99 0.508846', '68.372940 51.116287 51 0.721162', '73.586621 74.951206 40 0.727541', '11.870647 52.861328 24 0.954987'],
      [1798409062, -0.8, 0.6, '12.145271 106.027018 27 0.598658', '27.796338 22.323123 98 0.627526', '74.264897 22.513020 46 0.205285', '71.724214 106.570902 46 0.276936', '12.447967 54.375088 24 0.395213'],
    ]);
  });
  it('is walked by the same dog for everybody', () => {
    // Led from corner to corner, so that a dog that walks, smells or tires in another way ends elsewhere.
    const hunt = dailyHunt(72, 1), seen: string[] = [];
    for (let tick = 0; !hunt.over && tick < 6_000; tick += 1) { if (hunt.lift !== null) pull(hunt, GENTLE); else if (hunt.dog.mood === 'sit') praise(hunt); else stepHunt(hunt, { x: (Math.floor(tick / 60) * 37) % 100, y: (Math.floor(tick / 60) * 53) % 118 }); if (tick % 250 === 0) seen.push(`${hunt.dog.x.toFixed(6)} ${hunt.dog.y.toFixed(6)}`); }
    expect([hunt.tick, hunt.grades, seen]).toEqual([1291, ['extra', 'extra', 'extra'], ['49.605981 111.117398', '33.542614 66.903345', '70.619924 34.123684', '39.684903 62.716081', '68.807035 61.788258', '21.029503 74.376369']]);
  });
  it('has other fields than the day before, and three that differ', () => {
    const seen = new Set<number>(); for (let day = -400; day < 1_000; day += 1) for (let field = 0; field < DAILY.fields; field += 1) seen.add(dailyHunt(day, field).setup.seed);
    expect(seen.size).toBe(1_400 * DAILY.fields);
    expect(dailyHunt(5, 0).truffles).not.toEqual(dailyHunt(6, 0).truffles); expect(dailyHunt(5, 0)).toEqual(dailyHunt(5, 0));
  });
  it('has five truffles in each field, for the first 1,000 days', () => {
    for (let day = 0; day < 1_000; day += 1) for (let field = 0; field < DAILY.fields; field += 1) expect(dailyHunt(day, field).truffles.length, `day ${day}, field ${field}`).toBe(5);
  });
  it('waits to be told, for as long as it takes', () => {
    const hunt = dailyHunt(3, 0); while (hunt.dog.mood !== 'sit') stepHunt(hunt, hunt.truffles[0] ?? null);
    for (let tick = 0; tick < 9_000; tick += 1) stepHunt(hunt, null);
    expect([hunt.dog.mood, hunt.lift]).toEqual(['sit', null]);
  });
});

describe('what came of it', () => {
  it('is all of it where every truffle came out whole, whatever they were', () => {
    for (let day = 0; day < 40; day += 1) { const one = fieldDone(lifts(dailyHunt(day, 0), 5)); expect([one.worth, one.found], `day ${day}`).toEqual([one.best, one.of]); expect(totalOf({ fields: [one] }).share).toBe(100); }
  });
  it('goes by weight and by grade, and a torn skin costs', () => {
    const calm = fieldDone(lifts(dailyHunt(9, 1), 3)), rough = fieldDone(lifts(dailyHunt(9, 1), 3, true));
    expect([rough.found, rough.of, rough.best, rough.lay]).toEqual([calm.found, calm.of, calm.best, 5]); expect(rough.worth).toBeLessThan(calm.worth); expect(calm.found).toBeLessThan(calm.of);
    const { truffles } = lifts(dailyHunt(9, 1), 3), of = (some: typeof truffles): number => some.reduce((sum, { grams }) => sum + grams, 0);
    expect(calm).toMatchObject({ found: of(truffles.filter(({ found }) => found)), of: of(truffles) });
  });
  it('adds the fields up by what lay there, and says 100 only for all of it', () => {
    expect(totalOf({ fields: [done({ found: 10, of: 100, worth: 1_000, best: 10_000 }), done({ found: 300, of: 300, worth: 30_000, best: 30_000 })] })).toEqual({ found: 310, of: 400, share: 77 });
    expect(totalOf({ fields: [done({ worth: 39_999, best: 40_000 })] }).share).toBe(99); expect(totalOf({ fields: [] }).share).toBe(0);
  });
  it('lists the best first, not in the order in which they were found, and tells of no place', () => {
    const hunt = dailyHunt(1, 0); hunt.truffles.forEach((one, i) => { const grade = (['pieces', 'extra', undefined, 'second', 'first'] as const)[i]; if (grade !== undefined) one.grade = grade; });
    const one = fieldDone(hunt); expect(one.grades).toEqual(['extra', 'first', 'second', 'pieces']); expect(Object.keys(one).sort()).toEqual(['best', 'found', 'grades', 'lay', 'of', 'worth']);
  });
  it.each([[0, 'poor'], [39, 'poor'], [40, 'fair'], [69, 'fair'], [70, 'good'], [94, 'good'], [95, 'best'], [100, 'best']] as const)('has gone at %i%% as: %s', (share, went) => { expect(wentOf(share)).toBe(went); });
});

describe('the day that is kept', () => {
  const play = (day: number, from: Daily | null = null): Daily | null => { let was = from; for (let field = 0; field < 3; field += 1) was = withField(was, day, field, done({ found: field })); return was; };
  it('counts once', () => {
    const first = play(7); expect(first).toEqual({ day: 7, kind: 1, fields: [done({ found: 0 }), done({ found: 1 }), done({ found: 2 })] }); expect(nextField(first, 7)).toBeNull();
    for (const field of [0, 1, 2, 3]) expect(withField(first, 7, field, done({ found: 99 }))).toBe(first);
  });
  it('begins a field again that was broken off, and keeps those that are done, after a reload too', () => {
    const one = withField(null, 7, 0, done()), back = JSON.parse(JSON.stringify(one)) as Daily;
    expect([nextField(null, 7), nextField(back, 7)]).toEqual([0, 1]);
    expect(withField(back, 7, 0, done({ found: 99 }))).toBe(back); expect(withField(back, 7, 2, done())).toBe(back);
    expect(withField(back, 7, 1, done({ found: 5 }))?.fields).toEqual([done(), done({ found: 5 })]);
  });
  it('goes on with the day on which it set out, also after midnight', () => {
    const two = withField(withField(null, 7, 0, done()), 7, 1, done()), last = withField(two, 7, 2, done());
    expect([last?.day, last?.fields.length]).toEqual([7, 3]); expect(nextField(last, 8)).toBe(0);
  });
  it('gives way to another day only when a field of that is done', () => {
    const was = play(7); expect(withField(was, 8, 1, done())).toBe(was); expect(withField(was, 8, 0, done())).toEqual({ day: 8, kind: 1, fields: [done()] });
  });
  it('begins again where the rest was of another kind of hunt, and leaves a day that is done', () => {
    const old: Daily = { ...whole(7), kind: 99 }, half: Daily = { ...old, fields: [done()] };
    expect([nextField(old, 7), nextField(half, 7)]).toEqual([null, 0]); expect(withField(half, 7, 0, done({ found: 3 }))).toEqual({ day: 7, kind: 1, fields: [done({ found: 3 })] });
  });
  it('is read from a save only where it is sound', () => {
    expect([whole(7), whole(-3), { ...whole(7), fields: [done({ grades: [], found: 0, worth: 0 })] }].map(isDaily)).toEqual([true, true, true]);
    const field = (more: object): unknown => ({ ...whole(7), fields: [{ ...done(), ...more }] });
    for (const bad of [null, 7, [], { ...whole(7), day: 1.5 }, { ...whole(7), day: '7' }, { ...whole(7), day: 1e14 }, { ...whole(7), day: -1e14 }, { ...whole(7), kind: 0 }, { ...whole(7), fields: [] }, { ...whole(7), fields: [done(), done(), done(), done()] }, { ...whole(7), fields: {} }, { day: 7, kind: 1 }, field({ grades: ['gold'] }), field({ grades: 3 }), field({ lay: 1 }), field({ lay: 21 }), field({ lay: 1e12 }), field({ grades: [], worth: 0 }), field({ grades: [], found: 0 }), field({ found: 401 }), field({ worth: 40_001 }), field({ best: 0, worth: 0 }), field({ of: null }), field({ found: -1 })]) expect(isDaily(bad), JSON.stringify(bad)).toBe(false);
  });
});
