import { describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import type { Tree } from './content';
import { ageOf, cropOf, growGround, matingShare, phShare, showFlies } from './ground';
import { newGame } from './newGame';
import type { Block, GameState, Sky } from './state';
import { apply } from './step';

/** The winter after so many winters, for a block planted in the first spring. */
const winterOf = (age: number): number => age * 4 - 1;
/** One full-grown block in perfect ground. */
function orchard(tree: Tree = 'hazel', more: Partial<Block> = {}, season = winterOf(10)): { state: GameState; block: Block } {
  const state: GameState = { ...newGame(1), season, late: 0 }, block = state.blocks[0];
  if (block === undefined) throw new Error('no block');
  Object.assign(block, { tree, stock: 'certified', planted: 0, ph: 7.9, roots: 100, room: 100, mating: 50, ...more });
  return { state, block };
}
const black = (tree: Tree, more: Partial<Block> = {}, season?: number): number => { const { state, block } = orchard(tree, more, season); return cropOf(state, block).black; };

describe('sour ground', () => {
  it.each([[6, 0.2], [6.99, 0.2], [7, 0.6], [7.49, 0.6], [7.5, 1], [8.3, 1], [8.31, 0.7]])('at pH %f lets through a share of %f', (ph, share) => {
    expect(phShare(ph)).toBe(share);
    expect(black('hazel', { ph }) / black('hazel')).toBeCloseTo(share, 10);
  });
});

describe('the mating balance', () => {
  it('is best at 50, and as bad on either side of it', () => {
    expect(matingShare(50)).toBe(1);
    for (const off of [10, 30, 50]) {
      expect(matingShare(50 - off)).toBe(matingShare(50 + off));
      expect(matingShare(50 + off)).toBeLessThan(matingShare(50 + off - 10));
    }
    expect(matingShare(100)).toBeGreaterThan(0);
  });
});

describe('a thirsty summer', () => {
  it('halves what hazel bears, and takes less from oak', () => {
    expect(black('hazel', { thirsty: true }) / black('hazel')).toBeCloseTo(0.5, 10);
    expect(black('oak', { thirsty: true }) / black('oak')).toBeCloseTo(0.85, 10);
  });

  const summer = (sky: Sky, irrigation: boolean, rain = 0): Block => {
    const { state, block } = orchard('hazel', {}, 1);
    Object.assign(state, { sky, irrigation });
    state.perks.rain = rain;
    growGround(state);
    return block;
  };

  it('is one with the water below 30', () => {
    expect(summer('dry', false)).toMatchObject({ thirsty: true });
    expect(summer('dry', false).water).toBeLessThan(30);
    expect(summer('fair', false)).toMatchObject({ thirsty: false });
  });

  it('does not happen under irrigation, which holds the water at 50', () => {
    expect(summer('dry', true)).toMatchObject({ water: 50, thirsty: false });
  });

  it('is wetter with a rain tank', () => {
    expect(summer('dry', false, 12).water - summer('dry', false).water).toBeCloseTo(12, 10);
  });

  it('leaves no block thirsty when a tank has been filled for it, however dry', () => {
    for (let seed = 0; seed < 500; seed += 1) {
      const state: GameState = { ...newGame(seed), season: 1, sky: 'dry' };
      CARDS.tank.play(state);
      growGround(state);
      expect(state.blocks.filter(({ thirsty }) => thirsty), `seed ${seed}`).toEqual([]);
    }
  });
});

describe('the age of trees', () => {
  // The season planted, then the winter looked at, both counted from the first spring.
  it.each([
    ['spring', 0, 3, 1], ['spring', 4, 7, 1], ['autumn', 2, 3, 0], ['autumn', 6, 7, 0], ['autumn', 6, 11, 1], ['winter', 3, 3, 0], ['winter', 3, 7, 1], ['winter', 7, 11, 1],
  ])('planted in %s (season %i) is, by season %i, %i winters', (_, planted, season, winters) => {
    expect(ageOf(orchard('hazel', { planted }).block, season)).toBe(winters);
  });

  it.each([['hazel', 4], ['oak', 6]] as const)('%s first bears a little at %i winters', (tree, first) => {
    expect(black(tree, {}, winterOf(first - 1))).toBe(0);
    expect(black(tree, {}, winterOf(first))).toBeGreaterThan(0);
  });

  it('counts for two years less in a slow orchard', () => {
    const { state, block } = orchard('hazel', {}, winterOf(8));
    expect(cropOf({ ...state, late: 2 }, block).black).toBeCloseTo(black('hazel', {}, winterOf(6)), 10);
  });

  it('lets hazel lead early and oak overtake it', () => {
    expect(black('hazel', {}, winterOf(7))).toBeGreaterThan(black('oak', {}, winterOf(7)));
    expect(black('oak', {}, winterOf(10))).toBeGreaterThan(black('hazel', {}, winterOf(10)));
  });
});

describe('winter truffle on the roots', () => {
  it('takes from the black and bears under its own name', () => {
    const { state, block } = orchard('hazel', { rival: 50 }), crop = cropOf(state, block);
    expect(crop.rival).toBeGreaterThan(0);
    expect(crop.black).toBeLessThan(black('hazel'));
  });
});

describe('lime', () => {
  it('washes out a little each season, and ground never limed stays as it was', () => {
    for (const [doses, lost] of [[3, 0.013], [0, 0]] as const) {
      const { state, block } = orchard('hazel', { doses, ph: 7.8 });
      growGround(state);
      expect(7.8 - block.ph).toBeCloseTo(lost, 10);
    }
  });
});

describe('roots', () => {
  const after = (more: Partial<Block>): number => { const { state, block } = orchard('hazel', { roots: 50, ...more }); growGround(state); return block.roots; };

  it('die back in sour ground, and fill faster where tended', () => {
    expect(after({ ph: 6.5 })).toBeLessThan(after({ ph: 7.2 }));
    expect(after({ ph: 7.2 })).toBeLessThan(50);
    expect(after({})).toBeGreaterThan(50);
    expect(after({ tended: true })).toBeGreaterThan(after({}));
  });

  it('fill no further than there is room', () => {
    expect(after({ roots: 80, room: 80, tended: true })).toBe(80);
  });
});

describe('torn roots', () => {
  it('mend by 0.03 a season', () => {
    const { state, block } = orchard('hazel', { hurt: 0.5 });
    growGround(state);
    expect(block.hurt).toBeCloseTo(0.47, 10);
  });
});

describe('winter truffle left alone', () => {
  it('spreads by 0.9 a season, and by 0.3 where the block is tended', () => {
    for (const [tended, spread] of [[false, 0.9], [true, 0.3]] as const) {
      const { state, block } = orchard('hazel', { rival: 10, tended });
      growGround(state);
      expect(block.rival - 10).toBeCloseTo(spread, 10);
    }
  });
});

describe('flies', () => {
  it.each(['still', 'fair', 'dry', 'wet', 'frost', 'storm'] as const)('over ripe truffle show on a still morning only (%s)', (sky) => {
    const { state, block } = orchard();
    state.sky = sky;
    const seen = Array.from({ length: 50 }, (_, rng) => { state.rng = rng; showFlies(state); return block.flies; });
    expect(seen.some(Boolean)).toBe(sky === 'still');
  });
});

describe('a bare ring', () => {
  it('fades when the vigour of its block falls below 0.28', () => {
    // In perfect ground the vigour is the share of the roots held, which fills by 0.4 in the season.
    const after = (roots: number): boolean => { const { state, block } = orchard('hazel', { roots, brule: true }, 40); growGround(state); return block.brule; };
    expect([after(27), after(28)]).toEqual([false, true]);
  });

  /** Whether one shows after a spring, over many seeds. */
  const rings = (age: number, more: Partial<Block> = {}): boolean => Array.from({ length: 50 }, (_, rng) => {
    // The spring of the year in which the trees will be that many winters old.
    const { state, block } = orchard('hazel', more, age * 4 - 4);
    state.rng = rng;
    growGround(state);
    return block.brule;
  }).some(Boolean);

  it('shows round strong trees a year or two before they bear', () => {
    // Hazel bears from five years old.
    expect([rings(2), rings(3)]).toEqual([false, true]);
  });

  it('does not show round weak ones', () => { expect(rings(8, { roots: 20 })).toBe(false); });
});

describe('a soil test', () => {
  it.each([[6.94, 6.9], [6.96, 6.9], [7, 7], [7.04, 7], [7.44, 7.4], [7.46, 7.4], [7.4999, 7.4], [7.5, 7.5], [7.96, 8], [8.26, 8.3], [8.3, 8.3], [8.3001, 8.4], [8.34, 8.4], [8.36, 8.4], [8.6, 8.6]])('reads pH %f as %f, never on the better side of a limit', (ph, read) => {
    const { state, block } = orchard('hazel', { ph }, 8);
    apply(state, { type: 'job', job: 'soil', blocks: [block.id] });
    expect(block.known.ph).toEqual({ value: read, at: 8 });
    expect(phShare(read)).toBe(phShare(ph));
  });
});
