/** What is on the picture of the orchard, and which pictures it holds for that. Pixi itself loads and arranges them. Only the pictures from the net are made up. */
import { Assets, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newDog } from '@game/cards';
import { COMPANIONS, type Companion } from '@game/content';
import { newGame } from '@game/newGame';
import { apply } from '@game/step';
import type { GameState } from '@game/state';
import { pictures as store } from './store';
import { Art } from './art';
import { skyOf } from './Heavens';
import { opensIn } from './life';
import { crownOf, KINDS } from './rain';
import { Orchard, PLAIN, type Look } from './Orchard';

vi.mock('./rain', async (load) => { const real = await load<typeof import('./rain')>(); return { ...real, crownOf: vi.fn(real.crownOf) }; });
/** What was asked for, and what is refused. */
let asked: string[] = [], refused = new Set<string>();
class Picture {
  onload: () => void = () => undefined; onerror: (why: Error) => void = () => undefined; crossOrigin = ''; complete = false; width = 0; height = 0; #src = '';
  get src(): string { return this.#src; }
  set src(url: string) {
    this.#src = url; const name = /([^/]*)\.webp/.exec(url)?.[1] ?? '';
    if (!url.startsWith('data:')) asked.push(name);
    [this.width, this.height] = name.startsWith('walk-') ? [832, 1664] : [768, 768];
    queueMicrotask(() => { if (refused.has(name)) this.onerror(new Error('no net')); else this.onload(); });
  }
}
vi.stubGlobal('Image', Picture);

const FRAME = 1 / 32, ROOM = { w: 390, h: 844, top: 90, bottom: 400, near: false };
const TITLE: Look = { ...PLAIN, place: 'title' }, SHOW: Look = { ...PLAIN, place: 'show' };
function grown(season: number, who: Companion | null = 'cavalier'): GameState {
  const state = newGame(7); state.season = season; state.fence = true; state.irrigation = true; state.dog = who === null ? null : newDog(who);
  for (const block of state.blocks) { block.tree = 'hazel'; block.stock = 'certified'; block.planted = 3; }
  return state;
}
async function make(seed: number, first: GameState | null = null): Promise<{ readonly art: Art; readonly orchard: Orchard }> { const art = await Art.load(() => undefined, skyOf(opensIn(first, false))), orchard = new Orchard(art, seed); orchard.fit(ROOM); return { art, orchard }; }
/** Lets the pictures come that are under way. */
const come = async (): Promise<void> => { await new Promise((done) => { setTimeout(done, 5); }); };
/** Draws for so many seconds, and looks at every picture. */
async function watch(orchard: Orchard, state: GameState, look: Look, seconds: number, see: () => void = () => undefined): Promise<void> { for (let i = 0; i < seconds / FRAME; i += 1) { orchard.draw(state, look, FRAME); if (i % 8 === 0) await come(); see(); } await come(); orchard.draw(state, look, FRAME); }
const names = (texture: Texture): string => /([^/]*)\.webp/.exec(texture.source.label)?.[1] ?? '';
const all = (of: Container): readonly Container[] => [of, ...of.children.flatMap((one) => all(one))];
/** All that can be seen: where, how, and of which picture which part. */
function picture(of: Container): readonly string[] {
  if (!of.visible || of.alpha === 0) return [];
  const { a, b, c, d, tx, ty } = of.localTransform, part = of instanceof Sprite ? [names(of.texture), of.texture.frame.x, of.texture.frame.y, of.anchor.x, of.anchor.y] : of instanceof Graphics ? [JSON.stringify(of.context.instructions.map(({ data }) => ('path' in data ? data.path.instructions.map((one): unknown => one.data) : 0)))] : [];
  of.updateLocalTransform();
  return [[a, b, c, d, tx, ty, of.alpha, of.tint, ...part].join(), ...of.children.flatMap((one) => picture(one))];
}
const seen = (orchard: Orchard): readonly string[] => { picture(orchard.view); return picture(orchard.view); };
/** What is drawn from although it was let go. */
const gone = (orchard: Orchard): readonly string[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.texture.source.destroyed).map(({ texture }) => names(texture));
const animal = (orchard: Orchard): Sprite | undefined => all(orchard.view).find((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).startsWith('walk-'));
const held = (art: Art, prefix: RegExp): readonly string[] => [...ALL].filter((name) => prefix.test(name) && (art.skies.get(name) ?? art.walks.get(name)) !== null);
const ALL = [...COMPANIONS.map((who) => `walk-${who}`), ...new Set((['spring', 'summer', 'autumn', 'winter'] as const).flatMap(skyOf))];

// Pixi's store is one for all.
beforeEach(() => { asked = []; refused = new Set(); Assets.reset(); store.clear(); });

it('lets no weather of the run fall on the summer of another orchard', async () => {
  const { orchard } = await make(3), run: GameState = { ...grown(19), sky: 'wet' }, drops = (): number => all(orchard.view).filter((one): one is Graphics => one instanceof Graphics && one.visible).reduce((sum, one) => sum + one.context.instructions.reduce((lines, { action, data }) => lines + (action === 'stroke' ? data.path.instructions.filter(({ action: part }) => part === 'moveTo').length : 0), 0), 0);
  orchard.fit(ROOM); orchard.draw(run, TITLE, FRAME); const wet = drops();
  orchard.draw(run, { ...TITLE, away: true, season: 'summer' }, FRAME); const dry = drops();
  // Some have just landed, and are a splash.
  expect(wet - dry).toBeGreaterThanOrEqual(KINDS.wet.drops / 2);
  const below = { ...PLAIN, evening: true, below: true }; orchard.draw({ ...run, sky: 'fair' }, below, FRAME); const still = drops();
  orchard.draw(run, below, FRAME); expect(drops()).toBeLessThanOrEqual(still);
});
it('holds the land as it was found one season at a time, and lets it go once most blocks are worked on', async () => {
  const run = newGame(9, undefined, 'plenty'), art = await Art.load(() => undefined, skyOf('spring'), 'plenty', ['land-old-spring']), orchard = new Orchard(art, 3), lands = (): string[] => ['spring', 'summer', 'autumn', 'winter'].map((season) => `land-old-${season}`).filter((name) => art.lands.get(name) !== null);
  const ground = (): readonly string[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).includes('-land-')).map(({ texture }) => names(texture));
  orchard.fit(ROOM); await watch(orchard, run, PLAIN, 0.2); expect([ground(), lands()]).toEqual([['plenty-land-old-spring'], ['land-old-spring']]);
  run.season = 1; orchard.draw(run, PLAIN, FRAME); expect(ground()).toEqual(['plenty-land-old-spring']);
  await come(); await watch(orchard, run, PLAIN, 3, () => { expect(gone(orchard)).toEqual([]); }); await come(); expect([ground(), lands()]).toEqual([['plenty-land-old-summer'], ['land-old-summer']]);
  for (const block of run.blocks.slice(0, 11)) block.notes.push({ at: 1, kind: 'rescued', value: 7 });
  await watch(orchard, run, PLAIN, 3, () => { expect(gone(orchard)).toEqual([]); }); await come(); orchard.draw(run, PLAIN, FRAME); expect([ground(), lands(), gone(orchard)]).toEqual([['plenty-land-summer'], [], []]);
});
describe('where nothing may move', () => {
  it.each([['at work', PLAIN, grown(17, 'beagle')], ['in winter', PLAIN, { ...grown(19), sky: 'frost' as const, labour: 2 }], ['behind the title', TITLE, grown(18)], ['in the show', SHOW, newGame(41)]] as const)('the same state gives the same picture, whatever the visit and what moved before: %s', async (_, look, state) => {
    const pictures: string[] = [];
    for (const [seed, before] of [[1, 0], [923, 12], [77_777, 31]] as const) {
      const { orchard } = await make(seed);
      await watch(orchard, grown(16, 'piglet'), PLAIN, before);
      orchard.still = true;
      await watch(orchard, state, look, 0.2);
      const [first, later] = [seen(orchard), (await watch(orchard, state, look, 1), seen(orchard))];
      expect(later).toEqual(first);
      pictures.push(JSON.stringify(first));
      Assets.reset(); store.clear();
    }
    expect(new Set(pictures).size).toBe(1);
    expect(pictures[0]?.length).toBeGreaterThan(2_000);
    expect(pictures[0]).not.toContain('cloud-');
  });
  it.each([0.1, 0.5, 1, 3, 7.5, 8.2])('nothing of the show is left on a run that begins %f seconds into it', async (seconds) => {
    const pictures: string[] = [], state = grown(17, 'beagle');
    for (const before of [0, seconds]) {
      const { orchard } = await make(5);
      await watch(orchard, newGame(41), SHOW, before);
      orchard.still = true;
      // Bare ground first, as a new run has it, and then trees.
      await watch(orchard, newGame(7), PLAIN, 0.2); await watch(orchard, state, PLAIN, 0.2);
      pictures.push(JSON.stringify(seen(orchard)));
      Assets.reset(); store.clear();
    }
    expect(pictures[1]).toBe(pictures[0]);
  });
  it('the animal is there at once, and the grass is off at once', async () => {
    const { orchard } = await make(1); orchard.still = true;
    await watch(orchard, grown(17, 'piglet'), PLAIN, 0.1);
    expect(animal(orchard)).toBeDefined();
    orchard.draw(grown(17, 'piglet'), { ...PLAIN, below: true }, FRAME);
    const bare = seen(orchard); orchard.draw(grown(17, 'piglet'), { ...PLAIN, below: true }, FRAME);
    expect(animal(orchard)).toBeUndefined(); expect(seen(orchard)).toEqual(bare);
  });
});
describe('where things move', () => {
  it('never touches the run', async () => { const state = grown(18), before = structuredClone(state), { orchard } = await make(3); await watch(orchard, state, PLAIN, 60); expect(state).toEqual(before); });
  it('the animal comes, and is away while blocks are picked, the grass is off or the rings are chosen by', async () => {
    const state = grown(17);
    for (const look of [{ open: [1, 2] }, { below: true }, { marked: [3] }, { clues: 'plain' }] as const) {
      const { orchard } = await make(5); let out = false;
      for (let i = 0; i < 40 && !out; i += 1) { await watch(orchard, state, PLAIN, 0.5); out = animal(orchard) !== undefined; }
      expect(out).toBe(true);
      await watch(orchard, state, { ...PLAIN, ...look }, 0.4);
      expect(animal(orchard), JSON.stringify(look)).toBeUndefined();
      Assets.reset(); store.clear();
    }
  });
  it('sets aside the blocks that a job cannot be done on, and none while no job is held', async () => {
    const { orchard } = await make(3), state = grown(17), faint = (): number => all(orchard.view).filter((one) => one instanceof Text && one.visible && one.alpha === 0.5).length;
    for (const block of state.blocks) block.known.ph = { value: 7.4, at: 17, added: 0 };
    orchard.draw(state, { ...PLAIN, below: true }, FRAME); expect(faint()).toBe(0);
    orchard.draw(state, { ...PLAIN, below: true, open: [1, 2], marked: [2] }, FRAME); expect(faint()).toBe(state.blocks.length - 2);
  });
  it.each(['manjimup', 'quercy'] as const)('draws no ring over a block at %s that bears nothing after a fire or a gale, and again once it bears', async (place) => {
    const state = newGame(7, undefined, place), art = await Art.load(() => undefined, skyOf('summer'), place), orchard = new Orchard(art, 3), ringed = (): number => all(orchard.view).filter((one) => one.visible && ((one instanceof Graphics && /^bare-/.test(one.label) && one.context.instructions.length > 0) || (one instanceof Sprite && names(one.texture) === 'brule'))).length;
    state.season = 21; for (const block of state.blocks) Object.assign(block, { tree: 'oak', stock: 'certified', planted: 3, brule: true, barren: 1 });
    orchard.fit(ROOM); for (const clues of ['seen', 'plain'] as const) { for (const block of state.blocks) block.barren = 1; await watch(orchard, state, { ...PLAIN, clues }, 0.1); expect(ringed()).toBe(0); for (const block of state.blocks) block.barren = 0; await watch(orchard, state, { ...PLAIN, clues }, 0.1); expect(ringed()).toBeGreaterThanOrEqual(20); }
  });
  it('flies are a cloud of small gnats, as many on every block and in every view, and no ring of another block lies over them', async () => {
    const state = grown(19); for (const block of state.blocks) { block.flies = true; block.brule = true; }
    const { orchard } = await make(3), flies = (): readonly Container[] => all(orchard.view).filter((one) => one.visible && one.children.length === 15 && one.children.every((child) => child instanceof Graphics));
    const looked: string[] = [];
    for (const clues of ['seen', 'plain'] as const) {
      orchard.still = true;
      await watch(orchard, state, { ...PLAIN, clues }, 0.1);
      const swarms = flies(), order = all(orchard.view), [first] = swarms, rings = order.filter(({ label }) => /^(bare|mark)-/.test(label));
      expect(swarms).toHaveLength(20); expect(rings).toHaveLength(40);
      if (first === undefined) throw new Error('no flies');
      expect(Math.max(...rings.map((one) => order.indexOf(one)))).toBeLessThan(order.indexOf(first));
      // One drawing for all of them.
      expect(new Set(swarms.flatMap(({ children }) => children.slice(1).map((one: unknown) => (one instanceof Graphics ? one.context : null)))).size).toBe(1);
      looked.push(swarms.flatMap((one) => [one.x, one.y, ...one.children.flatMap(({ x, y, scale }) => [x, y, scale.x])]).join());
    }
    expect(looked[0]).toBe(looked[1]);
  });
  it('the animal is among the trees that it walks between, and leaves them in their order', async () => {
    const { orchard } = await make(4), state = grown(17); let among = 0;
    const [trees] = all(orchard.view).filter(({ children }) => children.length === 20 && children.every((one) => one.children.length === 2));
    if (trees === undefined) throw new Error('no trees');
    const order = [...trees.children];
    await watch(orchard, state, PLAIN, 400, () => { const one = animal(orchard); expect(trees.children.filter((child) => child !== one)).toEqual(order); if (one !== undefined && one.parent === trees) { among += 1; for (const [i, tree] of trees.children.entries()) if (tree !== one) expect(tree.y <= one.y).toBe(i < trees.children.indexOf(one)); } });
    expect(among).toBeGreaterThan(50);
  });
  it('holds one season and two while they change, and only the sheet of whoever lives there', async () => {
    const { art, orchard } = await make(2, grown(16));
    for (const season of [16, 17, 18, 19, 20]) {
      await watch(orchard, grown(season, 'beagle'), PLAIN, 3, () => { expect(held(art, /^(sky|hills)/).length).toBeLessThanOrEqual(4); expect(gone(orchard)).toEqual([]); });
      const now = grown(season); expect(held(art, /./)).toEqual(expect.arrayContaining([...skyOf(opensIn(now, false))])); expect(held(art, /./)).toHaveLength(4); expect(held(art, /^walk/)).toEqual(['walk-beagle']);
    }
    await watch(orchard, grown(20, 'piglet'), PLAIN, 1); expect(held(art, /^walk/)).toEqual(['walk-piglet']);
    await watch(orchard, grown(20, null), PLAIN, 1); expect(held(art, /^walk/)).toEqual([]);
  });
  it('does not go on in the middle of a walk when things may move again', async () => {
    const { orchard } = await make(5), state = grown(17);
    for (let i = 0; i < 40 && animal(orchard) === undefined; i += 1) await watch(orchard, state, PLAIN, 0.5);
    await watch(orchard, state, PLAIN, 3); expect(animal(orchard)).toBeDefined();
    orchard.still = true; await watch(orchard, state, PLAIN, 0.1); orchard.still = false; orchard.draw(state, PLAIN, FRAME);
    expect(animal(orchard)).toBeUndefined();
  });
  it('turns the rays of the sun slowly clockwise, from the title on through the seasons and with both suns as one, and not where nothing may move', async () => {
    const { orchard } = await make(2, grown(18)), suns = (): readonly number[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).startsWith('sun-')).map(({ rotation }) => rotation);
    const drawn = vi.spyOn(orchard, 'draw'); let both = 0;
    for (const [season, look, seconds] of [[18, TITLE, 4], [18, PLAIN, 1], [19, PLAIN, 4], [20, PLAIN, 4]] as const) await watch(orchard, grown(season), look, seconds, () => {
      if (suns().length > 1) both += 1;
      // Three quarters of a degree in a second, however the seasons turn.
      for (const angle of suns()) expect(angle).toBeCloseTo((drawn.mock.calls.reduce((all, [, , seconds]) => all + seconds, 0) * 0.75 * Math.PI) / 180, 6);
    });
    expect(both).toBeGreaterThan(10);
    orchard.still = true; orchard.draw(grown(20), PLAIN, FRAME); expect(suns()).toEqual([0]);
  });
  it('shows the sign at the gate as it is told, whatever this orchard has given', async () => {
    const { orchard } = await make(2, grown(18)), sign = (painted: boolean, firstTruffle: number | null): readonly string[] => { orchard.draw({ ...grown(18), firstTruffle }, { ...PLAIN, painted }, FRAME); return all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && /^gate-/.test(names(one.texture))).map(({ texture }) => names(texture)); };
    expect([sign(false, null), sign(true, null), sign(false, 3)]).toEqual([['gate-old'], ['gate-new'], ['gate-old']]);
  });
  it('never lets the sky show through the sun, and never jumps, while the seasons turn', async () => {
    const { orchard } = await make(2, grown(18)), shown = (name: RegExp): readonly Sprite[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && name.test(names(one.texture)));
    /** How much of the disc, the hills and the sky comes from which picture, by what lies over what. A frame is a twentieth of a change, and between two looks there are at most two. */
    const shares = (kind: RegExp): ReadonlyMap<string, number> => { const parts = new Map<string, number>(); let left = 1; for (const one of [...shown(kind)].reverse()) { const name = names(one.texture); parts.set(name, (parts.get(name) ?? 0) + left * one.alpha); left *= 1 - one.alpha; } return parts; };
    let before: ReadonlyMap<string, number>[] = [], both = 0;
    await watch(orchard, grown(18), PLAIN, 0.5);
    // To winter, out of it again in the middle of that, and on through a year.
    for (const [season, seconds] of [[19, 0.4], [20, 2], [21, 0.2], [22, 0.1], [23, 2], [24, 2]] as const) await watch(orchard, grown(season), PLAIN, seconds, () => {
      const now = [/^sun-/, /^hills-/, /^sky-/].map(shares), suns = shown(/^sun-/);
      for (const [i, parts] of now.entries()) {
        expect([...parts.values()].reduce((sum, one) => sum + one, 0)).toBeCloseTo(1);
        for (const name of new Set([...parts.keys(), ...(before[i]?.keys() ?? [])])) if (before.length > 0) expect(Math.abs((parts.get(name) ?? 0) - (before[i]?.get(name) ?? 0)), name).toBeLessThan(0.1);
      }
      // The rays are not drawn twice.
      expect(suns.filter(({ mask }) => !mask)).toHaveLength(1); if (suns.length > 1) both += 1;
      before = now;
    });
    expect(both).toBeGreaterThan(20); expect([...(before[0]?.keys() ?? [])]).toEqual(['sun-spring']);
  });
  it('sends the animal home for a hunt, and lets its sheet go', async () => {
    const { art, orchard } = await make(5), state = grown(17);
    for (let i = 0; i < 40 && animal(orchard) === undefined; i += 1) await watch(orchard, state, PLAIN, 0.5);
    orchard.away(); await come();
    // The orchard is still drawn while the pictures of the hunt are on their way.
    asked = [];
    for (const still of [false, true]) { orchard.still = still; await watch(orchard, state, PLAIN, 1, () => { expect(animal(orchard)).toBeUndefined(); }); expect(held(art, /^walk/)).toEqual([]); }
    expect(asked).toEqual([]);
    orchard.still = false; orchard.home(); await watch(orchard, state, PLAIN, 1); expect(held(art, /^walk/)).toEqual(['walk-cavalier']); expect(animal(orchard)).toBeUndefined();
  });
  it('never draws from a picture that was let go, however fast the seasons go by', async () => {
    const { orchard } = await make(8);
    for (let i = 0; i < 60; i += 1) { orchard.draw(grown(16 + (i * 7) % 5, COMPANIONS[i % 5]), i % 9 === 0 ? SHOW : PLAIN, FRAME * (i % 4)); expect(gone(orchard)).toEqual([]); if (i % 3 === 0) await come(); expect(gone(orchard)).toEqual([]); }
  });
  it('keeps the old sky as long as the new one cannot be had, and asks again', async () => {
    const { orchard } = await make(2, grown(16)); await watch(orchard, grown(16), PLAIN, 0.2);
    refused = new Set(['hills-summer']); asked = [];
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await watch(orchard, grown(17), PLAIN, 0.5);
    const hills = (): readonly string[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible).map(({ texture }) => names(texture)).filter((name) => name.startsWith('hills'));
    expect(hills()).toEqual(['hills-spring']);
    refused.clear(); await new Promise((done) => { setTimeout(done, 5_100); });
    await watch(orchard, grown(17), PLAIN, 2);
    expect(hills()).toEqual(['hills-summer']); expect(asked.filter((name) => name === 'hills-summer').length).toBeGreaterThan(1);
  }, 20_000);
});

it('a cloud hangs over the land, before all that is behind the orchard, and has its shadow below it all the way, whatever tab is open', async () => {
  const { orchard } = await make(3), state = grown(17), room = (bottom: number, top = 90): void => { orchard.fit({ w: 390, h: 844, top, bottom, near: true }); };
  const clouds = (): readonly Sprite[] => all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).startsWith('cloud-'));
  /** They lie on the grass, which cuts them off at its edge. */
  const shadows = (): readonly Container[] => all(orchard.view).filter(({ mask, children }) => Boolean(mask) && children.length > 0).flatMap(({ children }) => children.slice(1).filter(({ visible }) => visible));
  const across = (some: readonly Container[]): readonly number[] => some.map((one) => Math.round(one.getGlobalPosition().x)).sort((a, b) => a - b);
  const TABS = [319, 335, 354], sizes = new Map<Container, number>(); let seen = 0, turn = 0; const see = (): void => {
    const order = all(orchard.view), places = (name: RegExp): readonly number[] => order.flatMap((one, i) => (one instanceof Sprite && name.test(names(one.texture)) ? [i] : []));
    for (const at of clouds().map((one) => order.indexOf(one))) { seen += 1; expect(at).toBeGreaterThan(Math.max(...places(/^(hills|land)-/))); expect(at).toBeLessThan(Math.min(...places(/^(fence|walk|tile|oak|hazel)-/))); }
    expect(across(shadows())).toEqual(across(clouds()));
    // It never changes its size at a stroke.
    for (const one of clouds()) { const was = sizes.get(one); if (was !== undefined) expect(Math.abs(one.scale.x / was - 1)).toBeLessThan(0.25); }
    sizes.clear(); for (const one of clouds()) sizes.set(one, one.scale.x);
    // Another tab every second, with a notch and without.
    turn += 1; if (turn % 32 === 0) { const next = turn / 32; room(TABS[next % 3] ?? 0, next % 2 === 0 ? 90 : 137); }
  };
  room(319); await watch(orchard, state, PLAIN, 120, see); expect(seen).toBeGreaterThan(500);
  // Under the grass there is no shadow to be seen, and so no cloud. Both are there again afterwards.
  room(319); let lifted = 0, back = 0; for (let i = 0; i < 90; i += 1) { await watch(orchard, state, { ...PLAIN, below: true }, 1); lifted += clouds().length + shadows().length; orchard.draw(state, PLAIN, FRAME); back += clouds().length; expect(across(shadows())).toEqual(across(clouds())); }
  expect(lifted).toBe(0); expect(back).toBeGreaterThan(20);
  // Here the orchard reaches up to the header.
  seen = 0; orchard.fit({ w: 360, h: 640, top: 90, bottom: 327, near: true }); await watch(orchard, state, PLAIN, 90, () => { seen += clouds().length + shadows().length; }); expect(seen).toBe(0);
}, 60_000);

describe('the gate in the fence', () => {
  const leaf = (orchard: Orchard): Sprite | undefined => all(orchard.view).find((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).startsWith('fence-gate'));
  const isOpen = (orchard: Orchard): boolean => { const one = leaf(orchard); return one !== undefined && names(one.texture) === 'fence-gate-open'; };
  /** Draws until the companion stands in the open gate. */
  async function atTheGate(state: GameState): Promise<Orchard> { const { orchard } = await make(3); for (let i = 0; i < 120 / FRAME; i += 1) { orchard.draw(state, PLAIN, FRAME); if (i % 8 === 0) await come(); if (isOpen(orchard)) return orchard; } throw new Error('it never opened'); }
  it('opens while the companion passes, shuts behind it, and is one piece with the fence', async () => {
    const { orchard } = await make(3), state = grown(17); let turned = 0, was = false;
    await watch(orchard, state, PLAIN, 60, () => { const now = isOpen(orchard); if (now) expect(animal(orchard)).toBeDefined(); if (now !== was) turned += 1; was = now; });
    expect(turned).toBe(4); expect(was).toBe(false);
    const fence = all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && names(one.texture) === 'fence-front');
    expect(fence).toHaveLength(2);
    // The two halves lie side by side and leave out nothing.
    const [far, near] = fence; if (far === undefined || near === undefined) throw new Error('no fence');
    expect(far.x - far.anchor.x * far.width + far.width).toBeCloseTo(near.x - near.anchor.x * near.width, 5); expect(far.texture.frame.right).toBeCloseTo(near.texture.frame.x, 5); expect(far.texture.frame.x).toBe(0); expect(near.texture.frame.right).toBe(near.texture.source.width);
    orchard.draw(state, { ...PLAIN, below: true }, FRAME);
    for (const one of fence) { expect(leaf(orchard)?.alpha).toBe(one.alpha); expect(leaf(orchard)?.tint).toBe(one.tint); }
    expect(leaf(orchard)?.alpha).toBeLessThan(1);
  });
  it('is not there without a fence', async () => { const { orchard } = await make(3), state = grown(17); state.fence = false; await watch(orchard, state, PLAIN, 60, () => { expect(leaf(orchard)).toBeUndefined(); }); });
  it('is shut where nothing may move', async () => { const { orchard } = await make(3); orchard.still = true; await watch(orchard, grown(17), PLAIN, 0.2); expect(animal(orchard)).toBeDefined(); expect(leaf(orchard)).toBeDefined(); expect(isOpen(orchard)).toBe(false); });
  it('shuts when blocks are picked', async () => { const state = grown(17), orchard = await atTheGate(state); await watch(orchard, state, { ...PLAIN, open: [1, 2] }, 0.3); expect(isOpen(orchard)).toBe(false); });
  it('shuts for a hunt', async () => { const state = grown(17), orchard = await atTheGate(state); orchard.away(); orchard.draw(state, PLAIN, FRAME); expect(leaf(orchard)).toBeDefined(); expect(isOpen(orchard)).toBe(false); });
});

it('takes the tick of a searched block away again, also where its kilos were not known', async () => {
  const { orchard } = await make(3), state = grown(27), draw = (searched: Look['searched']): readonly string[] => { orchard.draw(state, { ...PLAIN, searched }, 0); return seen(orchard); };
  const before = draw(new Map()), ticked = draw(new Map([[4, '']]));
  expect(ticked).not.toEqual(before);
  expect(draw(new Map())).toEqual(before);
});

describe('the lime on the land', () => {
  /** Each block's marks: 1 for a dressing still to be had, 0 for a used one, told apart by their shape. */
  const of = (orchard: Orchard, what: string): readonly Graphics[] => Array.from({ length: 16 }, (_, id) => all(orchard.view).find((one): one is Graphics => one.label === `${what}-${id}` && one instanceof Graphics)).filter((one) => one !== undefined);
  const pips = (orchard: Orchard): readonly string[] => of(orchard, 'pips').map(({ context }) => context.instructions.flatMap(({ action, data }) => ('path' in data ? data.path.instructions.map((one) => [action, Number(one.data[2])] as const) : [])).filter(([action, r]) => (action === 'fill' && r === 4) || (action === 'stroke' && r === 3.3)).map(([action]) => (action === 'fill' ? '1' : '0')).join(''));
  const dusty = (orchard: Orchard): readonly number[] => of(orchard, 'dust').flatMap(({ visible }, id) => (visible ? [id] : []));
  const land = (): GameState => { const state = grown(9); [0, 1, 2].forEach((topped, id) => Object.assign(state.blocks[id] ?? {}, { topped })); [0, 1, 2, 3].forEach((doses, i) => Object.assign(state.blocks[4 + i] ?? {}, { tree: null, stock: null, planted: null, doses })); return state; };
  it('is marked only while lime is held, and only where that kind may go', async () => {
    const { orchard } = await make(3), state = land(), look = (lime: Look['lime']): readonly string[] => { orchard.draw(state, { ...PLAIN, lime }, 0); return pips(orchard).slice(0, 8); };
    expect(look(null)).toEqual(Array(8).fill(''));
    expect(look('top')).toEqual(['11', '10', '00', '11', '', '', '', '']);
    expect(look('lime')).toEqual(['', '', '', '', '111', '110', '100', '000']);
    expect(look(null)).toEqual(Array(8).fill(''));
  });
  it('counts in winter only the one top-up that can still be had this year', async () => {
    const { orchard } = await make(3), state = land(), look = (): readonly string[] => { orchard.draw(state, { ...PLAIN, lime: 'top' }, 0); return pips(orchard).slice(0, 3); };
    Object.assign(state.blocks[1] ?? {}, { limed: true });
    expect(look()).toEqual(['11', '10', '00']);
    state.season = 11;
    expect(look()).toEqual(['10', '00', '00']);
  });
  it('lies where some was put on this season, and is gone when the season ends', async () => {
    const { orchard } = await make(3), state = newGame(7), draw = (): readonly number[] => { orchard.draw(state, PLAIN, 0); return dusty(orchard); };
    expect(of(orchard, 'dust')).toHaveLength(16);
    expect(draw()).toEqual([]);
    apply(state, { type: 'job', job: 'lime', blocks: [3, 5] });
    expect(draw()).toEqual([3, 5]);
    apply(state, { type: 'end' });
    expect(state.phase).not.toBe('work');
    expect(draw()).toEqual([]);
  });
});
it.each([[6, 'young'], [19, 'grown']])('rain in season %i falls on the trees as they are drawn, which are %s, and on none that is gone', async (season) => {
  const { orchard } = await make(3), run: GameState = { ...grown(season), sky: 'wet' }, look = { ...PLAIN, evening: true }, crowns = vi.mocked(crownOf);
  for (const block of run.blocks) { block.planted = 0; if (block.id > 2) { block.tree = null; block.stock = null; } }
  // The trees are dressed by the first look, and measured by the rain a second later.
  const rains = async (): Promise<void> => { await watch(orchard, run, look, 1.2); crowns.mockClear(); await watch(orchard, run, look, 1.2); };
  await rains(); const trees = all(orchard.view).filter((one): one is Sprite => one instanceof Sprite && one.visible && names(one.texture).startsWith('hazel')).map((tree) => ({ w: tree.width * (tree.parent?.scale.x ?? 1), h: tree.height * (tree.parent?.scale.y ?? 1) }));
  expect(trees).toHaveLength(3); expect(crowns).toHaveBeenCalled();
  for (const [box] of crowns.mock.calls) expect(trees.some(({ w, h }) => Math.abs(w - box.w) < 1e-6 && Math.abs(h - box.h) < 1e-6), `${box.w} by ${box.h}`).toBe(true);
  for (const block of run.blocks) { block.tree = null; block.stock = null; } await rains(); expect(crowns).not.toHaveBeenCalled();
});
it('shows what marks a block over all of the farm, and the farm only faintly while blocks are looked at', async () => {
  const { orchard } = await make(3), state = grown(17); Object.assign(state.farm, { places: [{ what: 'hives', since: 4 }, { what: 'shelter', since: 4 }] }); state.farm.boxes = 3; state.farm.jars = 9;
  const order = (): readonly (readonly [Container, number])[] => all(orchard.view).map((one, at) => [one, at] as const), at = (label: string): number => order().find(([one]) => one.label === label)?.[1] ?? NaN, farm = (): Container | undefined => all(orchard.view).find((one) => one.label === 'beside');
  for (let id = 0; id < 20; id += 1) expect(at(`mark-${id}`)).toBeGreaterThan(at('beside') + all(farm() ?? new Container()).length - 1);
  const ids = state.blocks.map(({ id }) => id), faint = (look: Look): number => { orchard.draw(state, look, FRAME); return farm()?.alpha ?? NaN; };
  expect(faint(PLAIN)).toBe(1); for (const look of [{ open: ids }, { open: ids, marked: ids }, { chosen: 19 }, { below: true }]) expect(faint({ ...PLAIN, ...look })).toBeLessThan(0.5);
  orchard.draw(state, { ...PLAIN, open: ids, marked: ids }, FRAME); for (const id of ids) { const mark = all(orchard.view).find((one): one is Graphics => one.label === `mark-${id}` && one instanceof Graphics); expect(mark?.visible).toBe(true); expect(mark?.context.instructions.length).toBeGreaterThan(3); }
});
describe('where a fire can come and truffle is flown out', () => {
  const there = (season: number): GameState => { const state = newGame(5, undefined, 'manjimup'); state.season = season; return state; };
  const part = (orchard: Orchard, label: string): Container => { const one = all(orchard.view).find((each) => each.label === label); if (one === undefined) throw new Error(label); return one; };
  it('has the box in winter alone, and none where nothing is flown', async () => {
    const { orchard } = await make(1), box = part(orchard, 'box');
    const shown = [0, 1, 2, 3].map((season) => { orchard.draw(there(season), PLAIN, FRAME); return box.visible; }); expect(shown).toEqual([false, false, false, true]);
    orchard.draw(there(3), SHOW, FRAME); expect(box.visible).toBe(false); orchard.draw(grown(3), PLAIN, FRAME); expect(box.visible).toBe(false);
  });
});

it('has the traps on the land while they are out, in front of their trees, and not where Dr Pip lifts the grass', async () => {
  const state = newGame(3, undefined, 'teruel'); state.season = 3; if (state.beetles !== null) Object.assign(state.beetles, { traps: [5, 7], spare: 2 }); const { orchard } = await make(1, state);
  const out = (look: Look): readonly number[] => { orchard.draw(state, look, FRAME); return state.blocks.map(({ id }) => id).filter((id) => all(orchard.view).find((one) => one.label === `trap-${id}`)?.visible); };
  expect(out({ ...PLAIN })).toEqual([5, 7]); expect(out({ ...PLAIN, below: true })).toEqual([]); state.season = 4; expect(out({ ...PLAIN })).toEqual([]);
});
