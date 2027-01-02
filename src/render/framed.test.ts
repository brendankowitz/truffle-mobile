/** Which picture a block and the land get, above all where trees stood before the player came. */
import { PLACES, SEASONS, type PlaceId } from '@game/content';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newGame } from '@game/newGame';
import { ageOf, isUntouched } from '@game/ground';
import type { Block, GameState } from '@game/state';
import { apply, type Command } from '@game/step';
import { coverOf, FRAMES, growthOf, isWild, kindOf, landOf, oldOf, tileOf, trapOf, treeOf } from './framed';

const found = (seed = 9): GameState => newGame(seed, undefined, 'plenty'), first = (state: GameState): Block => { const [block] = state.blocks; if (block === undefined) throw new Error('no block'); return block; };
describe('trees that were there before the player', () => {
  it('look old until something is done for them, and a test does nothing', () => {
    const state = found(), block = first(state);
    apply(state, { type: 'job', job: 'roots', blocks: [0] }); apply(state, { type: 'job', job: 'soil', blocks: [0] });
    expect([isUntouched(block), tileOf(block, 0)]).toEqual([true, 'tile-old-spring']); expect(treeOf(block, 0)).toMatch(/^old-(hazel|oak)-[0-3]-spring$/);
  });
  it.each<readonly [string, Command]>([['tending', { type: 'job', job: 'tend', blocks: [0] }], ['a top-up', { type: 'job', job: 'top', blocks: [0] }], ['spores', { type: 'job', job: 'traps', blocks: [0] }]])('come alive with %s, and stay so', (_, command) => {
    const state = found(), block = first(state);
    block.known.mating = { value: 5, at: 0 }; block.mating = 5; apply(state, command);
    expect(block.notes).toEqual([expect.objectContaining({ kind: 'rescued', at: 0 })]); expect(tileOf(block, 0)).toBe('tile-planted'); expect(treeOf(block, 0)).toBe(`${block.tree ?? ''}-3-spring`);
    block.tended = false; block.topped = 0; expect(treeOf(block, 4)).toBe(`${block.tree ?? ''}-3-spring`);
  });
  it('leave bare ground when they are cleared, and young trees come after them', () => {
    const state = found(), block = first(state);
    apply(state, { type: 'job', job: 'clear', blocks: [0] }); expect([tileOf(block, 0), treeOf(block, 0)]).toEqual([null, null]);
    apply(state, { type: 'job', job: 'plant', blocks: [0], tree: 'oak', stock: 'diy' }); expect(treeOf(block, 0)).toBe('oak-0-spring');
  });
  it('tell nothing by their looks of what is under them', () => {
    const kinds = new Map<string, Set<string>>();
    for (let seed = 1; seed <= 60; seed += 1) for (const block of found(seed).blocks) { const kind = block.rival > 0 ? 'taken over' : block.roots < 40 ? 'empty' : block.ph < 7 ? 'sour' : 'one-sided', looks = kinds.get(kind) ?? new Set(); looks.add(treeOf(block, 0) ?? ''); kinds.set(kind, looks); }
    expect([...kinds.values()].map((looks) => looks.size)).toEqual([8, 8, 8, 8]);
    const state = found(); for (const block of state.blocks) { const look = [tileOf(block, 0), treeOf(block, 0)]; Object.assign(block, { ph: 5, roots: 1, rival: 90, mating: 3, stock: null }); expect([tileOf(block, 0), treeOf(block, 0)]).toEqual(look); expect(ageOf(block, 0)).toBeGreaterThan(9); }
  });
  it('have every picture that is asked for, cut like the others', () => {
    for (const block of found().blocks) for (const season of [0, 1, 2, 3]) for (const name of [tileOf(block, season), treeOf(block, season)]) expect(FRAMES[`plenty-${name ?? ''}`], name ?? '').toBeDefined();
    for (const season of ['spring', 'summer', 'autumn', 'winter']) for (const name of [`land-old-${season}`, `tile-old-${season}`, ...['hazel', 'oak'].flatMap((tree) => [0, 1, 2, 3].map((n) => `old-${tree}-${String(n)}-${season}`))]) expect(FRAMES[`plenty-${name}`], name).toBeDefined();
    expect([kindOf('land-old-spring'), kindOf('tile-old-spring'), kindOf('old-oak-2-winter')]).toEqual([kindOf('land-spring'), kindOf('tile-planted'), kindOf('oak-2-winter')]);
  });
});
describe('trees grow every spring', () => {
  const planted = (id: number, tree: 'hazel' | 'oak', at: number): Block => ({ ...first(newGame(1)), id, tree, planted: at, stock: 'certified' });
  /** How high a tree stands on the screen, in points of the board: its picture, by as much as that is scaled. */
  const high = (block: Block, season: number): number => { const name = treeOf(block, season) ?? '', frame = FRAMES[name], { fine, y } = kindOf(name); if (frame === undefined) throw new Error('no picture'); return (y - frame[1] / fine) * growthOf(block, season); };
  const EVERY = Array.from({ length: 20 }, (_, id) => id);
  it.each(['hazel', 'oak'] as const)('and the %s is higher each year than in the same season of the last one, wherever and whenever it was planted', (tree) => {
    for (const id of EVERY) for (const at of [0, 2, 3, 5]) { const block = planted(id, tree, at); for (let season = at; season < 44; season += 1) if (season >= at + 4) { const was = high(block, season - 4), now = high(block, season), old = ageOf(block, season) > 10; expect(old ? now >= was : now > was, `${String(id)} ${String(at)} ${String(season)}`).toBe(true); } }
  });
  it('and never shrink from one season to the next, but for the leaves that fall, nor grow past the size that they were painted in', () => {
    for (const id of EVERY) for (const tree of ['hazel', 'oak'] as const) { const block = planted(id, tree, 0); for (let season = 1; season < 44; season += 1) { expect(growthOf(block, season)).toBeLessThanOrEqual(1); if (season % 4 !== 3) expect(high(block, season), `${tree} ${String(season)}`).toBeGreaterThanOrEqual(high(block, season - 1 - (season % 4 === 0 ? 1 : 0)) - 0.001); } }
  });
  it('and between two springs change by nothing but the steps of their pictures', () => {
    for (const block of [planted(3, 'oak', 0), ...found().blocks]) for (let season = 0; season < 44; season += 1) if (season % 4 !== 0 && treeOf(block, season)?.replace(/-[a-z]+$/, '') === treeOf(block, season - 1)?.replace(/-[a-z]+$/, '')) expect(growthOf(block, season)).toBe(growthOf(block, season - 1));
  });
  it('and those that were there before grow too, touched or not, by the years of the orchard alone', () => {
    const { blocks } = found(); for (const block of blocks) for (let season = 4; season < 44; season += 1) { expect(growthOf(block, season)).toBeGreaterThan(growthOf(block, season - 4)); expect(growthOf(block, season)).toBeLessThanOrEqual(1); expect(growthOf({ ...block, planted: (block.planted ?? 0) - 4 }, season)).toBeCloseTo(growthOf(block, season), 9); }
  });
  it('and tell nothing of what is under them', () => {
    for (const block of [planted(4, 'hazel', 0), ...found().blocks]) for (const season of [0, 9, 30]) expect(growthOf({ ...block, roots: 1, ph: 5, rival: 90, mating: 3, room: 10, brule: true, flies: true, stock: 'bargain', hurt: 1 }, season)).toBe(growthOf(block, season));
  });
});
it('takes the land for wild until more than half of the blocks are worked on, and never in Gisborne', () => {
  const state = found(); expect(isWild(state)).toBe(true);
  for (const block of state.blocks.slice(0, 10)) block.notes.push({ at: 0, kind: 'rescued', value: 7 });
  expect(isWild(state)).toBe(true); state.blocks[10]?.notes.push({ at: 0, kind: 'rescued', value: 7 }); expect(isWild(state)).toBe(false);
  expect(isWild(newGame(9))).toBe(false);
});
describe('the land where water is bought', () => {
  const dry = (season: number) => { const state = newGame(5, undefined, 'canterbury'); state.season = season; for (const block of state.blocks.slice(0, 3)) Object.assign(block, { tree: 'hazel', planted: 0, thirsty: true }); if (state.water !== null) { state.water.straw = [0, 10]; state.water.summers = [{ year: 0, outlook: 1, low: false, offer: null, asked: 0, lots: 0, tanker: false, pond: false, dry: true, watered: 0, straw: 1, thirsty: 3 }]; } return state; };
  const covers = (season: number): readonly (string | null)[] => { const state = dry(season); return [0, 1, 10, 11].map((id) => { const block = state.blocks[id]; return block === undefined ? '?' : coverOf(state, block); }); };
  it('shows straw under trees, and cracked earth until the next spring', () => { expect(covers(2)).toEqual(['tile-straw', 'tile-dry', null, null]); expect(covers(3)).toEqual(['tile-straw', 'tile-dry', null, null]); expect(covers(4)).toEqual(['tile-straw', null, null, null]); });
  it('shows neither where nobody buys water', () => { const state = newGame(5); for (const block of state.blocks) block.thirsty = true; expect(state.blocks.map((block) => coverOf(state, block)).every((one) => one === null)).toBe(true); });
});
describe('the land where a fire can come', () => {
  /** All that is drawn, as this place waits and the game itself does not know its pictures yet. */
  const drawn = JSON.parse(readFileSync('design/art/frames.json', 'utf8')) as Readonly<Record<string, readonly number[]>>;
  /** Blocks 0 and 1 were struck in the second summer, and 1 has rested since. */
  const burnt = (season = 6): GameState => { const state = newGame(5, undefined, 'manjimup'); state.season = season; state.danger = { outlook: null, ready: false, struck: { year: 1, outlook: 1, ready: false, near: 12, blocks: [0, 1] } }; state.blocks.forEach((block, id) => { Object.assign(block, { tree: id % 2 === 0 ? 'hazel' : 'oak', planted: 0, barren: id === 0 ? 2 : 0 }); }); return state; };
  const at = (state: GameState, id: number): Block => { const block = state.blocks[id]; if (block === undefined) throw new Error('no block'); return block; };
  it('is scorched where nothing is borne, green in old ash after that, and untouched next to it', () => { const state = burnt(); expect([0, 1, 2].map((id) => coverOf(state, at(state, id)))).toEqual(['tile-scorched', 'tile-after', null]); });
  it('keeps the ash to the end of the run, but not where the trees were cleared or are new', () => {
    const state = burnt(43); expect(coverOf(state, at(state, 1))).toBe('tile-after');
    at(state, 1).planted = 6; expect(coverOf(state, at(state, 1))).toBeNull(); at(state, 1).planted = 5; expect(coverOf(state, at(state, 1))).toBe('tile-after');
    Object.assign(at(state, 1), { tree: null, planted: null }); expect(coverOf(state, at(state, 1))).toBeNull();
  });
  it('has brown trees of the same size in every season, for as long as they bear nothing', () => {
    const state = burnt(), block = at(state, 0); block.planted = -8;
    for (const season of [6, 7, 8, 9]) expect(treeOf(block, season)).toMatch(/^hazel-[123]-scorched$/);
    block.barren = 0; expect(treeOf(block, 9)).toMatch(/-summer$/); block.barren = 1; block.planted = 6; expect(treeOf(block, 6)).toBe('hazel-0-autumn');
  });
  it('takes the young trees that were there for ordinary ones, and the land for looked after', () => {
    const state = newGame(5, undefined, 'manjimup'), there = state.blocks.filter((block) => isUntouched(block)); expect(there.length).toBeGreaterThan(9); expect(isWild(state)).toBe(false);
    for (const block of there) for (const season of [0, 1, 2, 3, 16]) { expect(tileOf(block, season)).not.toMatch(/old/); expect(treeOf(block, season)).toMatch(/^(hazel|oak)-[123]-/); expect(growthOf(block, season)).toBeLessThanOrEqual(1); }
  });
  it('has a strip along the forest in spring and summer once it is mown, and is not left waiting for a picture anywhere else', () => {
    const state = newGame(5, undefined, 'manjimup'), all = (): readonly (string | null)[] => (['spring', 'summer', 'autumn', 'winter'] as const).map((season) => landOf(state, season));
    expect(all()).toEqual([null, null, null, null]); if (state.danger !== null) state.danger.ready = true; expect(all()).toEqual(['land-mown-spring', 'land-mown-summer', null, null]);
    expect(landOf(newGame(5), 'summer')).toBeNull(); expect(landOf(found(), 'summer')).toBe('land-old-summer');
  });
  it('has every picture that is asked for', () => {
    for (const name of ['land-mown-spring', 'land-mown-summer', 'tile-scorched', 'tile-after', ...['empty', 'half', 'full', 'shut'].flatMap((how) => [`box-${how}`, `crate-${how}`]), ...['hazel', 'oak'].flatMap((tree) => [1, 2, 3].map((size) => `${tree}-${String(size)}-scorched`)), 'fence-back', ...['spring', 'summer', 'autumn', 'winter'].flatMap((season) => [`land-${season}`, `hills-${season}`, `sky-${season}-back`])]) expect(drawn[`manjimup-${name}`], name).toBeDefined();
    expect(kindOf('land-mown-summer')).toEqual(kindOf('land-spring'));
  });
});
describe('old oaks that bear', () => {
  const drawn = JSON.parse(readFileSync('design/art/frames.json', 'utf8')) as Readonly<Record<string, readonly number[]>>, at = (state: GameState, id: number): Block => { const block = state.blocks[id]; if (block === undefined) throw new Error('no block'); return block; };
  const grove = (season: number): GameState => ({ ...newGame(5, undefined, 'quercy'), season }), looks = (state: GameState): readonly (string | null)[] => { const look = oldOf(state, at(state, 4)); return [look?.tile ?? null, look?.tree ?? null]; };
  it('have dead wood until they are pruned, props while they hold, and a limb on the ground while they bear nothing', () => {
    const state = grove(2), block = at(state, 4); Object.assign(block, { brule: true, tended: false }); expect(looks(state)).toEqual(['tile-weeds', 'oak-old-1-autumn']);
    block.tended = true; expect(looks(state)).toEqual(['tile-ring', 'oak-kept-1-autumn']); if (state.danger === null) throw new Error('no danger'); state.danger.ready = true; expect(looks(state)).toEqual(['tile-ring', 'oak-prop-1-autumn']);
    state.season = 4; expect(looks(state)).toEqual(['tile-ring', 'oak-kept-1-spring']); block.barren = 2; expect(looks(state)).toEqual(['tile-gale', 'oak-gale-1-spring']);
  });
  it('show a ring only where there is one', () => { const state = grove(0); at(state, 4).brule = false; expect(looks(state)[0]).toBe('tile-planted'); });
  it('are not taken for an orchard left to itself, and trees planted there look like any others', () => {
    const state = grove(1); expect(isWild(state)).toBe(false); expect(landOf(state, 'summer')).toBeNull(); Object.assign(at(state, 4), { planted: 0, stock: 'diy', barren: 1 }); expect(looks(state)).toEqual(['tile-gale', 'oak-1-summer']); expect(oldOf(newGame(5), at(newGame(5), 4))).toBeNull();
  });
  it('have a picture for every look, in every season and shape', () => {
    for (const ready of [false, true]) for (const tended of [false, true]) for (const barren of [0, 1]) for (const brule of [false, true]) for (let season = 0; season < 4; season += 1) { const state = grove(season); if (state.danger !== null) state.danger.ready = ready; for (const block of state.blocks) { const look = oldOf(state, Object.assign(block, { tended, barren, brule })); for (const name of [look?.tile, look?.tree]) expect(drawn[`quercy-${name ?? ''}`] ?? drawn[name ?? ''], name ?? '').toBeDefined(); } }
  });
});

describe('oaks over bare earth', () => {
  const grove = (season: number, sky: GameState['sky'] = 'fair'): GameState => ({ ...newGame(5, undefined, 'teruel'), season, sky }), looks = (state: GameState): readonly (string | null)[] => { const look = oldOf(state, state.blocks[4] as Block); return [look?.tile ?? null, look?.tree ?? null]; };
  it('stand in raked earth, with rime on a cold day in winter, and in weeds from summer until these are pulled', () => {
    expect([looks(grove(0)), looks(grove(3)), looks(grove(3, 'frost')), looks(grove(0, 'frost'))]).toEqual([['tile-raked', 'oak-spring'], ['tile-raked', 'oak-winter'], ['tile-frost', 'oak-winter'], ['tile-raked', 'oak-spring']]);
    const state = grove(1); expect(looks(state)).toEqual(['tile-weedy', 'oak-summer']); Object.assign(state.blocks[4] as Block, { tended: true }); expect(looks(state)).toEqual(['tile-raked', 'oak-summer']);
  });
  it('were never left to themselves, and what is planted there later looks like anywhere, over the same earth', () => {
    const state = grove(1); expect(isWild(state)).toBe(false); expect(landOf(state, 'summer')).toBeNull(); Object.assign(state.blocks[4] as Block, { planted: 0, stock: 'diy', tended: true }); expect(looks(state)).toEqual(['tile-raked', 'oak-1-summer']); Object.assign(state.blocks[4] as Block, { tree: null, planted: null, stock: null, doses: 0 }); expect(looks(state)).toEqual([null, null]);
  });
  it('have a picture for every look', () => {
    const drawn = JSON.parse(readFileSync('design/art/frames.json', 'utf8')) as Readonly<Record<string, readonly number[]>>, own = (name: string | null): unknown => drawn[`teruel-${name ?? ''}`] ?? drawn[name ?? ''];
    for (const sky of ['still', 'frost'] as const) for (let season = 0; season < 4; season += 1) for (const name of looks(grove(season, sky))) expect(own(name), name ?? '').toBeDefined();
    for (const knots of [0, 1, 2, 3]) expect(own(`trap-${String(knots)}`)).toBeDefined();
  });
});
it('shows by the cloth on a trap what it counted last, and nothing of an earlier place, in winter alone', () => {
  const state = newGame(3, undefined, 'teruel'), { beetles } = state; if (beetles === null) throw new Error('no beetles');
  state.season = 3; Object.assign(beetles, { traps: [5, 7, 12, 14], spare: 0, week: 2, counts: [{ block: 5, tally: 'many', week: 0, cleared: false }, { block: 5, tally: 'none', week: 1, cleared: false }, { block: 7, tally: 'few', week: 1, cleared: false }, { block: 12, tally: 'many', week: 1, cleared: true }, { block: 14, tally: 'many', week: 0, cleared: false }, { block: 9, tally: 'many', week: 1, cleared: false }] });
  const seen = (): readonly (string | null)[] => [5, 7, 12, 14, 9, 0].map((id) => trapOf(state, { id }));
  expect(seen()).toEqual(['trap-1', 'trap-2', 'trap-3', 'trap-0', null, null]);
  for (const season of [0, 1, 2, 4]) { state.season = season; expect(seen()).toEqual([null, null, null, null, null, null]); }
  expect(trapOf(newGame(3), { id: 5 })).toBeNull();
});
it('asks for no land that is not painted, at any place, in any season, and whether or not somebody got ready for the worst', () => {
  const drawn = JSON.parse(readFileSync('design/art/frames.json', 'utf8')) as Readonly<Record<string, readonly number[]>>, mown: string[] = [];
  for (const place of Object.keys(PLACES) as PlaceId[]) for (const ready of [false, true]) for (const season of SEASONS) {
    const state = newGame(5, undefined, place); if (state.danger !== null) state.danger.ready = ready;
    const name = landOf(state, season); if (name === null) continue;
    expect(drawn[`${place}-${name}`] ?? drawn[name], `${place} ${name}`).toBeDefined(); if (name.includes('mown')) mown.push(`${place} ${season}`);
  }
  expect(mown).toEqual(['manjimup spring', 'manjimup summer']);
});
