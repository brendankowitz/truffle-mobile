/** What goes on under the trees. The player sees none of it, only what they have paid or waited to learn. */
import { GROUND, PLACES, seasonOf, TIRED_MOST, TREES, WATER, yearOf, type Place, type Tree } from './content';
import { createRng, mixSeed } from './rng';
import { between, clamp, roll, type Block, type GameState, type Note } from './state';

/** How many winters old a block's trees are this winter. */
export const ageOf = (block: Pick<Block, 'planted'>, season: number): number => (block.planted === null ? 0 : Math.max(0, yearOf(season) - Math.round(block.planted / 4 - 0.75 + 0.01)));
/** What the soil lets through: nearly nothing in sour ground. */
export const phShare = (ph: number): number => (ph < GROUND.some ? 0.2 : ph < GROUND.full ? 0.6 : ph <= GROUND.most ? 1 : 0.7);
/** What a soil test says: one decimal, and never on the better side of a limit that the ground is past. */
export function readPh(ph: number): number {
  const near = Math.round(ph * 10);
  return (phShare(near / 10) > phShare(ph) ? near + (ph > near / 10 ? 1 : -1) : near) / 10;
}
/** Sums of decimals are a hair off, and a hair is enough to be past a limit. */
const neat = (ph: number): number => Math.round(ph * 1_000) / 1_000;
const washed = (at: number, season: number): number => GROUND.drift * (season - at);
/** How much can have been put on since a test that said `value` for the ground to be at the most a top-up goes to. Never less than none. */
const roomFor = (value: number, at: number, season: number): number => Math.max(0, neat(GROUND.cap - value + washed(at, season)));
/**
 * Notes that lime was put on, for whoever goes by the last test. What a top-up brings past its cap is lost at once, and not when the rain has made room. A full dressing has no cap.
 * The rain takes lime only from ground that has had some, so with the first of it the seasons since the test are given back. */
export function spread({ known, doses }: Block, job: 'lime' | 'top', season: number): void {
  const { ph } = known;
  if (ph === null) return;
  const had = doses === 0 ? washed(ph.at, season) : ph.added;
  known.ph = { ...ph, added: job === 'lime' ? neat(had + GROUND.heavy) : Math.max(had, Math.min(neat(had + GROUND.topUp), roomFor(ph.value, ph.at, season))) };
}
/**
 * The pH to go by, from what the player knows, or null where nobody has tested. The last test stands for as long as no lime was put on.
 * After that it is a guess: with the lime, less what the rain has washed out by this `season`, and on the worse side of a limit in doubt.
 */
export const expectedPh = ({ known: { ph } }: Pick<Block, 'known'>, season: number): number | null => (ph === null ? null : ph.added === 0 ? ph.value : readPh(neat(ph.value + ph.added - washed(ph.at, season))));
export const matingShare = (mating: number): number => 1 - 0.8 * (Math.abs(mating - 50) / 50);
/** Winter truffle takes most of the roots that it has, but not all. */
export const rivalShare = (rival: number): number => 1 - (rival / 100) * 0.7;
/** Everything but the age of the trees and last summer. */
export const vigour = (block: Block): number => phShare(block.ph) * (block.roots / 100) * matingShare(block.mating) * (1 - block.hurt);

/** Kilograms of a full-grown block with perfect ground, before its year takes or adds a share. */
const FULL = 7.5;
/** What a block's year makes of its crop, and how often flies tell of it, on a still morning and on any other. */
export const YIELDS = { poor: { share: 0.3, still: 0, other: 0 }, fair: { share: 0.9, still: 0.15, other: 0.1 }, rich: { share: 2.5, still: 0.9, other: 0.7 } } as const;
/** How a winter is for a block: four in ten are poor and one in four is rich, whatever the year before was. It follows from the seed, the year and the block alone, so there is nothing to save. */
export function yieldOf({ seed, season }: Pick<GameState, 'seed' | 'season'>, id: number): keyof typeof YIELDS {
  const rng = createRng(mixSeed(mixSeed(seed, 7_001 + yearOf(season)), id));
  // The first number of neighbouring blocks is too much alike.
  rng.next();
  const chance = rng.next();
  return chance < 0.4 ? 'poor' : chance < 0.75 ? 'fair' : 'rich';
}
/** What will lie under a block this winter, black truffle first. */
export function cropOf(state: GameState, block: Block): { readonly black: number; readonly rival: number } {
  const { share } = YIELDS[yieldOf(state, block.id)], { black, rival } = bearsOf(state, block);
  return { black: black * share, rival: rival * share };
}
/** What thirst leaves of a block's crop. */
export function thirstShare({ water }: Pick<GameState, 'water'>, { id, tree, thirsty }: Pick<Block, 'id' | 'tree' | 'thirsty'>): number {
  if (!thirsty || tree === null) return 1;
  return water === null ? TREES[tree].thirst : WATER.bears[tree][water.straw.includes(id) ? 1 : 0];
}
/** The points of roots that a dry summer takes where water is bought: less from oak that is no longer young, and from any tree under straw. */
const rootsLost = (state: GameState, block: Block): number => (state.water === null || !block.thirsty ? 0 : WATER.roots * (block.tree === 'oak' && ageOf(block, state.season) >= WATER.grown ? WATER.oldOak : 1) * (state.water.straw.includes(block.id) ? WATER.straws : 1));
/** Whether trees of that age have ever had truffle under them, in the best of years. */
export const canBear = (tree: Tree, age: number): boolean => (TREES[tree].crop[clamp(age, 0, TREES[tree].crop.length - 1)] ?? 0) > 0;
/** What it would be in a year like any other: the ground, the trees and last summer, and no luck. */
export function bearsOf(state: GameState, block: Block): { readonly black: number; readonly rival: number } {
  if (block.tree === null || block.barren > 0) return { black: 0, rival: 0 };
  const { crop } = TREES[block.tree], age = ageOf(block, state.season) - state.late, share = crop[clamp(age, 0, crop.length - 1)] ?? 0;
  const base = FULL * share * thirstShare(state, block) * (1 - block.tired / 100), rival = block.rival / 100;
  return { black: base * vigour(block) * rivalShare(block.rival), rival: base * rival * 0.8 * (1 - block.hurt) };
}

export function note(state: GameState, block: Block, kind: Note['kind'], value: number): void {
  if (!block.notes.some((other) => other.kind === kind)) block.notes.push({ at: state.season, kind, value });
}

/** Whether a bare ring is to be seen. It means truffle, so there is none on a block that bears nothing after a fire or a gale, however well its roots are. */
export const isRinged = ({ brule, barren }: Pick<Block, 'brule' | 'barren'>): boolean => brule && barren === 0;
/** Whether these are trees that were there before the player. */
export const isFound = ({ tree, planted }: Pick<Block, 'tree' | 'planted'>): boolean => tree !== null && planted !== null && planted < 0;
/** Whether nobody has done anything for them yet. A test does nothing for them. */
export const isUntouched = (block: Pick<Block, 'tree' | 'planted' | 'notes'>): boolean => isFound(block) && !block.notes.some(({ kind }) => kind === 'rescued');

/** As a year ends: old trees are a little more tired, unless they were tended at any time in it. What was planted since is young. */
export function tire(state: GameState): void {
  const { old } = PLACES[state.place] as Place;
  if (old !== null) for (const block of state.blocks) if (isFound(block)) block.tired = Math.min(TIRED_MOST, block.tired + old.year[block.tended ? 1 : 0]);
}

/** One season under the ground, after the weather. */
export function growGround(state: GameState): void {
  const season = seasonOf(state.season);
  for (const block of state.blocks) {
    const wet = { fair: 46, dry: 21, wet: 62, frost: 48, storm: 60, still: 44 }[state.sky];
    if (season === 'summer') {
      const rain = wet + state.perks.rain + between(state, -5, 5);
      block.water = clamp(state.irrigation || state.water?.watered.includes(block.id) === true ? Math.max(GROUND.irrigated, rain) : rain, 0, 100);
      block.thirsty = block.water < GROUND.dry;
      if (block.thirsty && block.tree !== null) note(state, block, 'dry', block.water);
      const lost = block.tree === null ? 0 : rootsLost(state, block);
      block.roots = Math.max(0, block.roots - lost); block.unsoured = Math.max(0, block.unsoured - lost);
    } else block.water = clamp(wet + 12 + between(state, -5, 5), 0, 100);
    if (block.doses > 0) block.ph = Math.max(PLACES[state.place].ground.ph - 0.1, block.ph - GROUND.drift);
    if (block.tree !== null) {
      const sweet = block.tended ? 1.6 : 0.4, change = block.ph < GROUND.some ? -4 : block.ph < GROUND.full ? -1 : sweet;
      block.roots = clamp(block.roots + change, 0, block.room); block.unsoured = clamp(block.unsoured + sweet, 0, block.room);
      // Weeds and rivals both like ground that nobody looks after.
      if (block.rival > 0) block.rival = clamp(block.rival + (block.tended ? 0.3 : 0.9), 0, 90);
      if (block.ph < GROUND.full) note(state, block, 'sour', block.ph);
      if (block.ph > GROUND.most) note(state, block, 'limed', 0);
      if (block.roots < 35) note(state, block, 'thin', block.roots);
      if (Math.abs(block.mating - 50) > 28) note(state, block, 'mating', block.mating);
    }
    block.hurt = Math.max(0, block.hurt - 0.03);
    block.limed = false;
  }
  if (season === 'spring' || season === 'summer') showRings(state);
}

/** A bare ring shows a year or two before fruit, round trees that are doing well. */
function showRings(state: GameState): void {
  for (const block of state.blocks) {
    if (block.tree === null) continue;
    const { first } = TREES[block.tree], soon = ageOf(block, state.season) - state.late >= first - 2, well = vigour(block);
    if (!block.brule && soon && well > 0.42 && roll(state) < 0.75) { block.brule = true; note(state, block, 'brule', well); }
    else if (block.brule && well < 0.28) block.brule = false;
  }
}

/** Flies dance over a block that has a rich year. They come best on a still morning, are easily missed, and now and then dance over an ordinary one. */
export function showFlies(state: GameState): void {
  const sky = state.sky === 'still' ? 'still' : 'other';
  for (const block of state.blocks) block.flies = cropOf(state, block).black > 0.05 && roll(state) < YIELDS[yieldOf(state, block.id)][sky];
}
