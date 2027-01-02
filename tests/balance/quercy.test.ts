/** What must hold at Quercy, over the same 1,000 orchards for everybody. The players are in `quercy.ts`, a market day itself is held in `src/game/rope.test.ts`, and what stands beside the orchard in `farm.test.ts`. */
import { describe, expect, it } from 'vitest';
import { PLACES, STREET, yearOf } from '@game/content';
import type { Day, GameState } from '@game/state';
import { play, type Habits, type Run } from './players';
import { QUERCY } from './quercy';

const N = 1_000, known = new Map<string, readonly Run[]>(), { danger: GALE } = PLACES.quercy;
type Name = keyof typeof QUERCY;
function runs(name: Name, more: Partial<Habits> = {}): readonly Run[] {
  const key = `${name} ${JSON.stringify(more)}`, all = known.get(key) ?? Array.from({ length: N }, (_, i) => play(i * 977 + 5, { ...QUERCY[name], ...more }, undefined, 'quercy')); known.set(key, all); return all;
}
const wins = (name: Name, more?: Partial<Habits>): number => runs(name, more).filter(({ state }) => state.won).length / N * 100;
const money = (name: Name, more?: Partial<Habits>): number => runs(name, more).reduce((sum, { state }) => sum + state.cash - state.loan - state.owed, 0) / N;
const days = (name: Name): readonly Day[] => runs(name).flatMap(({ state }) => state.rope?.days ?? []);
const DEAF = ['alwaysNods', 'alwaysWaits', 'coin'] as const, DEAF_LEARNERS = ['learnerNods', 'learnerWaits', 'learnerCoin'] as const;

describe('Quercy', () => {
  it('is won by whoever reads the street and the offer, and props by the forecast', () => { expect(wins('careful')).toBeGreaterThanOrEqual(85); expect(wins('careful')).toBeLessThanOrEqual(93); });
  it('leaves a learner a good chance, who reads the street alone', () => { expect(wins('learner')).toBeGreaterThanOrEqual(60); expect(wins('learner')).toBeLessThanOrEqual(75); });
  it.each(DEAF)('is won far less often by whoever looks at nothing: %s', (name) => { expect(wins(name)).toBeLessThanOrEqual(wins('careful') - 60); });
  it.each(DEAF_LEARNERS)('is so for a learner too: %s', (name) => { expect(wins(name)).toBeLessThanOrEqual(wins('learner') - 45); });
  it('makes a trap of the high offer: to nod to it is no better than a coin', () => { expect(wins('nodsToHigh')).toBeLessThanOrEqual(wins('coin')); });
  it('repays a learner who heeds the offer as well from year 3 on', () => { expect(wins('learnerWhoHeeds')).toBeGreaterThanOrEqual(wins('learner') + 3); });
  it('pays for props when there is wind about', () => { expect(money('propsNever')).toBeLessThanOrEqual(money('careful') - 1_500); });
  it('does not pay for them every autumn', () => { expect(money('propsAlways')).toBeLessThanOrEqual(money('careful')); });
  it('is won by nobody who does nothing', () => { expect(wins('nothing')).toBe(0); });
  it('has a forecast that keeps its odds, no gale before its first year, and never two', () => {
    const told = [0, 0, 0], came = [0, 0, 0];
    for (let i = 0; i < N; i += 1) {
      let last = -1, gales = 0, outlook: number | null = null;
      const look = (state: GameState): boolean => {
        const { danger, season } = state; if (danger === null || season === last) return false; last = season;
        if (season % 4 === 3 && danger.struck !== null && danger.struck.year === yearOf(season)) { gales += 1; if (outlook !== null) came[outlook] = (came[outlook] ?? 0) + 1; expect(yearOf(season)).toBeGreaterThanOrEqual(GALE.from); }
        outlook = season % 4 === 2 ? danger.outlook : null; if (outlook !== null) told[outlook] = (told[outlook] ?? 0) + 1;
        return false;
      };
      play(i * 977 + 5, QUERCY.careful, look, 'quercy'); expect(gales).toBeLessThanOrEqual(GALE.most);
    }
    const all = told.reduce((sum, one) => sum + one, 0);
    for (const outlook of [0, 1, 2] as const) { expect(Math.abs((told[outlook] ?? 0) / all - GALE.outlook[outlook]), `told ${outlook}`).toBeLessThan(0.03); expect(Math.abs((came[outlook] ?? 0) / (told[outlook] ?? 1) - GALE.odds[outlook]), `came ${outlook}`).toBeLessThan(0.03); }
  });
  it('has a street and an offer that keep the odds which the plan names', () => {
    const all = days('careful'), better = { few: { low: 0.9, high: 0.86 }, some: { low: 0.31, high: 0.65 }, many: { low: 0.17, high: 0.13 } } as const; expect(all.length).toBeGreaterThan(15_000);
    for (const [i, street] of (['few', 'some', 'many'] as const).entries()) {
      expect(Math.abs(all.filter((day) => day.street === street).length / all.length - (STREET.baskets[i] ?? 0)), street).toBeLessThan(0.03);
      for (const offer of ['low', 'high'] as const) { const here = all.filter((day) => day.street === street && day.offer === offer); expect(Math.abs(here.filter(({ price, rope }) => rope > price).length / here.length - better[street][offer]), `${street}, ${offer}`).toBeLessThan(0.03); }
    }
  });
  it('changes no later street, offer or rope by what is chosen today', () => {
    // The winter's price can differ by what else was done, so the rope is held as a share of the offer, to the dollar that both are rounded to.
    const look = (run: Run | undefined): ReadonlyMap<string, Day> => { const met = new Map<string, Day>(), count = new Map<number, number>(); for (const day of run?.state.rope?.days ?? []) { const n = (count.get(day.year) ?? 0) + 1; count.set(day.year, n); met.set(`${day.year} ${n}`, day); } return met; };
    let pairs = 0;
    for (let i = 0; i < N; i += 1) {
      const [first, ...others] = (['alwaysNods', 'alwaysWaits', 'learnerCoin'] as const).map((name) => look(runs(name)[i])); if (first === undefined) throw new Error('nobody played');
      for (const other of others) for (const [when, day] of other) { const same = first.get(when); if (same === undefined) continue; pairs += 1; if (same.street !== day.street || same.offer !== day.offer || Math.abs(same.rope / same.price - day.rope / day.price) > 0.01) expect.fail(`orchard ${i}, ${when}: ${JSON.stringify([same, day])}`); }
    }
    expect(pairs).toBeGreaterThan(30_000);
  });
  it('lets nobody lose a win by playing on', () => {
    for (const name of ['careful', 'learner'] as const) { const won = runs(name).filter(({ wonIn }) => wonIn !== null); expect(won.filter(({ wonIn }) => wonIn !== PLACES.quercy.years - 1).length).toBeGreaterThan(N / 4); for (const { state } of won) expect([state.won, state.ending]).toEqual([true, 'won']); }
  });
}, 600_000);
