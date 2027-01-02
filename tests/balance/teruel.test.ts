/** What must hold at Teruel, over the same 1,000 orchards for everybody. The players are in `teruel.ts`, a week itself is held in `src/game/beetles.test.ts`, and what stands beside the orchard in `farm.test.ts`. */
import { describe, expect, it } from 'vitest';
import { ACROSS, BEETLE_YEAR, PLACES, yearOf } from '@game/content';
import type { GameState, Tally } from '@game/state';
import { play, type Habits, type Run } from './players';
import { TERUEL } from './teruel';

const N = 1_000, known = new Map<string, readonly Run[]>();
type Name = keyof typeof TERUEL;
function runs(name: Name, more: Partial<Habits> = {}): readonly Run[] {
  const key = `${name} ${JSON.stringify(more)}`, all = known.get(key) ?? Array.from({ length: N }, (_, i) => play(i * 977 + 5, { ...TERUEL[name], ...more }, undefined, 'teruel')); known.set(key, all); return all;
}
const wins = (name: Name, more?: Partial<Habits>): number => runs(name, more).filter(({ state }) => state.won).length / N * 100;
const money = (name: Name): number => runs(name).reduce((sum, { state }) => sum + state.cash - state.loan - state.owed, 0) / N;

describe('Teruel', () => {
  it('is won by whoever reads the counts and the flies', () => { expect(wins('careful')).toBeGreaterThanOrEqual(85); expect(wins('careful')).toBeLessThanOrEqual(93); });
  it('leaves a learner a good chance, who puts the traps by the flies', () => { expect(wins('learner')).toBeGreaterThanOrEqual(58); expect(wins('learner')).toBeLessThanOrEqual(75); });
  it('is about where the traps stand, and not that there are any', () => { expect(wins('sameFour')).toBeLessThanOrEqual(wins('careful') - 55); });
  it('asks for both halves: neither the crop alone nor the counts alone will do', () => {
    for (const half of ['cropOnly', 'countsOnly'] as const) expect(wins(half), half).toBeLessThanOrEqual(wins('careful') - 12);
    expect(Math.abs(wins('cropOnly') - wins('countsOnly'))).toBeLessThanOrEqual(12);
  });
  it.each(['goesRound', 'anywhere'] as const)('cannot be walked by rote: %s', (name) => { expect(wins(name)).toBeLessThanOrEqual(wins('sameFour')); });
  it.each(['noTraps', 'learnerNoTraps', 'nothing'] as const)('is won by nobody without a trap: %s', (name) => { expect(wins(name)).toBe(0); });
  it('repays a learner who reads the counts', () => { expect(wins('learnerWhoReads')).toBeGreaterThanOrEqual(wins('learner') + 12); });
  it('sells more traps as what they are: a better chance to win, and no gain', () => {
    expect(wins('ordersAlways')).toBeGreaterThanOrEqual(wins('sure')); expect(wins('sure')).toBeGreaterThanOrEqual(wins('ordersNever'));
    expect(money('ordersAlways')).toBeLessThanOrEqual(money('sure')); expect(money('sure')).toBeLessThanOrEqual(money('ordersNever'));
  });
  it('has a forecast that keeps its odds, no beetle year before its first, and never two', () => {
    const told = [0, 0, 0], came = [0, 0, 0];
    for (let i = 0; i < N; i += 1) {
      let last = -1, years = 0, outlook: number | null = null;
      play(i * 977 + 5, TERUEL.careful, ({ danger, season }: GameState): boolean => {
        if (danger === null || season === last) return false;
        last = season;
        if (season % 4 === 3 && danger.struck?.year === yearOf(season)) { years += 1; if (outlook !== null) came[outlook] = (came[outlook] ?? 0) + 1; expect(yearOf(season)).toBeGreaterThanOrEqual(BEETLE_YEAR.from); }
        outlook = season % 4 === 2 ? danger.outlook : null; if (outlook !== null) told[outlook] = (told[outlook] ?? 0) + 1;
        return false;
      }, 'teruel');
      expect(years).toBeLessThanOrEqual(BEETLE_YEAR.most);
    }
    const all = told.reduce((sum, one) => sum + one, 0);
    // So few autumns are as warm as September that a thousand runs tell less of them.
    for (const outlook of [0, 1, 2] as const) { expect(Math.abs((told[outlook] ?? 0) / all - BEETLE_YEAR.outlook[outlook]), `told ${outlook}`).toBeLessThan(0.03); expect(Math.abs((came[outlook] ?? 0) / (told[outlook] ?? 1) - BEETLE_YEAR.odds[outlook]), `came ${outlook}`).toBeLessThan(outlook === 2 ? 0.05 : 0.03); }
  });
  it('shows counts that mean what the sheet says they do', () => {
    const apart = (one: number, other: number): number => Math.abs((one % ACROSS) - (other % ACROSS)) + Math.abs(Math.floor(one / ACROSS) - Math.floor(other / ACROSS)), all: Record<Tally, number> = { none: 0, few: 0, many: 0 }, right = { none: 0, few: 0, many: 0 };
    for (let i = 0; i < 300; i += 1) {
      let nests: readonly number[] = [];
      // A nest that a trap cleared in that very week was still there when it was counted, so the nests are those that there were before it.
      const look = ({ phase, beetles }: GameState): boolean => {
        if (beetles === null || beetles.boards.length === 0) return false;
        if (phase === 'traps') nests = beetles.boards.at(-1)?.nests.filter(({ cleared }) => !cleared).map(({ block }) => block) ?? [];
        else if (beetles.week > 0 && nests.length > 0) { for (const { block, tally } of beetles.counts.filter(({ week }) => week === beetles.week - 1)) { const near = Math.min(9, ...nests.map((nest) => apart(nest, block))); all[tally] += 1; right[tally] += Number(tally === 'none' ? near > 2 : tally === 'few' ? near === 2 : near < 2); } nests = []; }
        return false;
      };
      play(i * 977 + 5, TERUEL.careful, look, 'teruel');
    }
    expect(all.none).toBeGreaterThan(500); expect(right.none).toBe(all.none); for (const tally of ['few', 'many'] as const) expect(right[tally] / all[tally], tally).toBeGreaterThan(0.83);
  });
  it('changes no forecast and no beetle year by where the traps stand', () => {
    for (let i = 0; i < N; i += 1) { const [first, ...others] = (['careful', 'sameFour', 'goesRound'] as const).map((name) => { const { danger } = runs(name)[i]?.state ?? {}; return [danger?.struck?.year, danger?.struck?.outlook]; }); for (const other of others) expect(other, `orchard ${i}`).toEqual(first); }
  });
  it('lets nobody lose a win by playing on', () => {
    for (const name of ['careful', 'learner'] as const) { const won = runs(name).filter(({ wonIn }) => wonIn !== null); expect(won.filter(({ wonIn }) => wonIn !== PLACES.teruel.years - 1).length).toBeGreaterThan(N / 4); for (const { state } of won) expect([state.won, state.ending]).toEqual([true, 'won']); }
  });
}, 600_000);
