import { expect, it } from 'vitest';
import { buriedIn, dig, fieldOf, goOn, isDone, lift, newEvening, seen } from '@game/island';
import { chanceOf, evening, still, waysOf, type IslandPlayer, type Way } from './island';

const share = (who: IslandPlayer, tears = 0, many = 4_000): { readonly won: number; readonly lost: number; readonly finds: number } => {
  const all = Array.from({ length: many }, (_, i) => evening(who, i * 7919 + 3, tears)), part = (by: string): number => (100 * all.filter((one) => one.by === by).length) / many;
  return { won: part('you'), lost: part('ferris'), finds: all.reduce((sum, { you }) => sum + you, 0) / many };
};
it('gives the evening to whoever reads the signs, and to Ferris now and then where nobody does', () => {
  const careful = share('careful'), hasty = share('hasty');
  expect(careful.won).toBeGreaterThanOrEqual(98); expect(careful.finds - hasty.finds).toBeGreaterThanOrEqual(3);
  expect(hasty.won).toBeGreaterThan(50); expect(hasty.won).toBeLessThan(75); expect(hasty.lost).toBeGreaterThan(15);
}, 60_000);
it('gives something for each sign: the ring, the wind, and the look of the puffins', () => {
  const [hasty, rings, wind, careful] = (['hasty', 'rings', 'wind', 'careful'] as const).map((who) => share(who).finds) as [number, number, number, number];
  expect(rings - hasty).toBeGreaterThan(1); expect(wind - rings).toBeGreaterThan(1); expect(careful - wind).toBeGreaterThan(0.25);
}, 60_000);
it('lets nobody go wrong who only believes the signs: what is so is never ruled out', () => {
  for (let seed = 0; seed < 120; seed += 1) {
    let now = newEvening(seed), ways: readonly Way[] = [];
    while (!isDone(now)) {
      const sight = seen(now), field = fieldOf(now); if (sight.over) { now = goOn(now); continue; }
      ways = sight.holes.length === 0 ? waysOf(sight, field) : still(ways, sight);
      const lies = buriedIn(seed, field).map(({ at }) => at).sort((a, b) => a - b).join(); expect(ways.some((way) => way.lies.map(({ at }) => at).sort((a, b) => a - b).join() === lies), `${seed}, field ${field}`).toBe(true);
      const sure = Array.from({ length: 20 }, (_, at) => at).filter((at) => sight.holes.every((hole) => hole.at !== at)).sort((a, b) => chanceOf(ways, b) - chanceOf(ways, a)); now = lift(dig(now, sure[0] ?? 0), false);
    }
  }
}, 120_000);
