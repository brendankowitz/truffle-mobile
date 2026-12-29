/** People who take over the old orchard in the Bay of Plenty. They go by what the player can know, and by nothing else. */
import { GROUND, seasonOf, TREES, yearOf, type Stock } from '@game/content';
import { ageOf, expectedPh } from '@game/ground';
import type { Block, GameState } from '@game/state';
import { apply, fits } from '@game/step';
import { CAREFUL, workAll, type Habits } from './players';

type Kind = 'sour' | 'oneSided' | 'poor' | 'good' | 'unknown';
/** What the tests say is the matter with a block. */
export function kindOf(block: Block, season: number): Kind {
  const { roots, rival, mating } = block.known, ph = expectedPh(block, season);
  if (roots === null || rival === null || mating === null || ph === null) return 'unknown';
  if (rival.lo > 25 || roots.hi < 40) return 'poor';
  return Math.abs(mating.value - 50) > 14 ? 'oneSided' : ph < GROUND.full + 0.15 ? 'sour' : 'good';
}
export interface Plan {
  /** How many blocks are tested at the start, and in which year the tests of roots end. */
  readonly tests: number;
  /** How many of them in the first year, and the rest in the second. All, if not said. */
  readonly first?: number;
  /** What is done with those that the tests give up on, how many of them, and until which year. */
  readonly replants: number; readonly stock?: Stock;
  /** Lime and tending for blocks that nobody has tested. */
  readonly rescuesAll: boolean;
  readonly replantsAll: boolean;
  readonly tends: boolean;
  /** Goes by the tests when it gives lime and spores. */
  readonly acts: boolean;
}
const TESTER: Plan = { tests: 20, replants: 0, rescuesAll: false, replantsAll: false, tends: true, acts: true };
export function rounds(plan: Plan): (state: GameState) => void {
  const cleared = new Set<number>();
  return (state) => {
    const { season } = state, now = seasonOf(season), year = yearOf(season), kind = (id: number): Kind => { const block = state.blocks[id]; return block === undefined ? 'unknown' : kindOf(block, season); };
    const some = (job: Parameters<typeof workAll>[1], which: (id: number) => boolean, more = {}): void => { workAll(state, job, more, which); };
    const tested = year === 0 ? Math.min(plan.tests, plan.first ?? plan.tests) : year === 1 ? plan.tests : 0;
    if (year < 2) { some('roots', (id) => id < tested && state.blocks[id]?.known.roots === null); some('soil', (id) => id < tested && state.blocks[id]?.known.ph === null); }
    else if (now === 'spring' && year % 2 === 0) some('soil', (id) => id < plan.tests && kind(id) !== 'poor' && kind(id) !== 'unknown');
    if (plan.acts) {
      some('top', (id) => kind(id) === 'sour' || (kind(id) === 'oneSided' && (expectedPh(state.blocks[id] as Block, season) ?? 9) < GROUND.full + 0.15));
      for (let i = 0; i < 2; i += 1) some('traps', (id) => kind(id) === 'oneSided');
    }
    if (plan.rescuesAll && year < 2) some('top', (id) => kind(id) === 'unknown');
    const clears = (id: number): boolean => year < 2 && !cleared.has(id) && cleared.size < (plan.replantsAll ? 20 : plan.replants) && (plan.replantsAll || kind(id) === 'poor');
    for (const { id } of state.blocks) if (clears(id)) { apply(state, { type: 'job', job: 'clear', blocks: [id] }); if (state.blocks[id]?.tree === null) cleared.add(id); }
    some('plant', (id) => cleared.has(id) && ((state.blocks[id]?.doses ?? 0) >= 2 || year >= 1), { tree: 'hazel', stock: plan.stock ?? 'certified' });
    some('lime', (id) => cleared.has(id) && (state.blocks[id]?.doses ?? 0) < 2);
    if (plan.tends && now !== 'winter' && state.blocks.some((block) => fits(state, 'tend', block))) some('tend', (id) => kind(id) !== 'poor');
  };
}
/** Trees that are too young, and roots that the tests gave up on. */
const shuns = (block: Block, season: number): boolean => ageOf(block, season) < TREES.hazel.first + 2 || kindOf(block, season) === 'poor';
/** Everything of the careful player but the blocks. A new plan for each run, as it remembers. */
export const inBay = (plan: Partial<Plan>, more: Partial<Habits> = {}): Habits => ({ ...CAREFUL, doses: 0, plants: 0, tests: false, tends: false, top: false, water: false, refuses: ['bore'], shuns, rounds: rounds({ ...TESTER, ...plan }), ...more });
export const BAY: Readonly<Record<string, () => Habits>> = {
  tester: () => inBay({}),
  replantsPoor: () => inBay({ replants: 4 }),
  replantsTwo: () => inBay({ replants: 2 }),
  replantsCheap: () => inBay({ replants: 4, stock: 'diy' }),
  replantsAllPoor: () => inBay({ replants: 8 }),
  withDog: () => inBay({}, { way: 'mudge', buysIn: 1 }),
  learner: () => inBay({ first: 10 }, { well: 0.5, signs: 0.5, way: 'mudge', buysIn: 2 }),
  rescuesAll: () => inBay({ tests: 0, rescuesAll: true }),
  testsOnly: () => inBay({ acts: false, tends: false }),
  replantsAll: () => inBay({ tests: 0, replantsAll: true }),
  nothing: () => inBay({ tests: 0, tends: false }, { hunts: 0, works: false, signs: 0, fence: false }),
  onlyHunts: () => inBay({ tests: 0, tends: false }, { fence: false }),
};
