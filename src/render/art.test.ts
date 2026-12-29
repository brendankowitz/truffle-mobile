/** Which pictures of a hunt the art holds, and that it holds none at home. Pixi itself loads and unloads here. Only the pictures from the net are made up. */
import { Assets, Texture } from 'pixi.js';
import { beforeEach, expect, it, vi } from 'vitest';
import { Art, DOG_FRAMES, type DogName, type Mood } from './art';
import { urlOf } from './urls';

/** Every picture that was asked for, in order, and whether it comes by itself. */
let asked: Picture[] = [], held = false;
class Picture {
  onload: () => void = () => undefined; onerror: (why: Error) => void = () => undefined; crossOrigin = ''; complete = false; width = 0; height = 0; #src = '';
  get src(): string { return this.#src; }
  set src(url: string) { this.#src = url; if (url.startsWith('data:')) { queueMicrotask(() => { this.onload(); }); return; } asked.push(this); if (!held) queueMicrotask(() => { this.come(); }); }
  come(): void { [this.width, this.height] = this.name.startsWith('dog-') ? [1248, 3328] : [768, 768]; this.onload(); }
  get name(): string { return /([^/]*)\.webp/.exec(this.#src)?.[1] ?? ''; }
}
vi.stubGlobal('Image', Picture);

const ROWS = ['hunt-ground', 'hunt-hazel', 'hunt-oak'], MOODS = Object.keys(DOG_FRAMES) as Mood[], sheetsOf = (who: DogName): string[] => MOODS.map((mood) => `dog-${who}-${mood}`);
const sheet = (name: string): Texture => art.texture(name), here = (who: DogName): boolean[] => MOODS.map((mood) => sheet(`dog-${who}-${mood}`) !== Texture.EMPTY);
/** The sheets that were asked for since the last look. */
const news = (): string[] => { const names = under(); asked = []; return names; };
/** The sheets among what is asked for. */
const under = (): string[] => asked.map(({ name }) => name).filter((name) => name.startsWith('dog-'));
/** Long enough for all that does not wait for a picture. */
const quiet = async (): Promise<void> => { await new Promise((done) => { setTimeout(done, 5); }); };
/** Lets everything come that is under way, except for what is named. */
const come = async (but?: string): Promise<void> => { for (const one of asked.splice(0)) if (one.name === but) one.onerror(new Error('no net')); else one.come(); await quiet(); };
const ALL = [true, true, true, true], NONE = [false, false, false, false];
let art: Art;
// Pixi's store is one for all, and would still hold the animals of the test before.
beforeEach(async () => { held = false; Assets.reset(); art = await Art.load(() => undefined); await art.hunt('beagle'); await art.hunt('mudge'); asked = []; });

it('fetches the rows and four sheets, and the same animal again asks for nothing', async () => {
  await art.hunt('mudge');
  expect(asked).toEqual([]);
  await art.hunt('biscotti');
  expect(asked.map(({ name }) => name).sort()).toEqual([...sheetsOf('biscotti'), ...ROWS].sort());
  for (const name of ROWS) expect([sheet(name) === Texture.EMPTY, sheet(name).source.destroyed], name).toEqual([false, false]);
});
it('frees the animal before: its pictures, what the graphics card has of them, and the frames cut from them', async () => {
  const sources = sheetsOf('mudge').map((name) => sheet(name).source), frame = art.dog('mudge', 'trot', 3, 2), unloaded = vi.fn();
  // This is what tells the renderer to delete its texture.
  for (const source of sources) source.once('unload', unloaded);
  await art.hunt('biscotti');
  expect([here('mudge'), here('biscotti')]).toEqual([NONE, ALL]);
  expect(sources.map(({ destroyed, resource }) => [destroyed, resource as unknown])).toEqual(sources.map(() => [true, null]));
  expect(unloaded).toHaveBeenCalledTimes(4);
  expect(frame.destroyed).toBe(true);
  // Back again it is cut from the new sheet.
  await art.hunt('mudge');
  expect(news()).toEqual([...sheetsOf('biscotti'), ...sheetsOf('mudge')]);
  expect(art.dog('mudge', 'trot', 3, 2).source).toBe(sheet('dog-mudge-trot').source);
  expect(sheet('dog-mudge-trot').source.destroyed).toBe(false);
});
it('leaves alone a sheet that something else had asked for, and the frames cut from it', async () => {
  const other = await Assets.load<Texture>(urlOf('dog-piglet-sit'));
  await art.hunt('piglet');
  const own = art.dog('piglet', 'trot', 0, 0), shared = art.dog('piglet', 'sit', 0, 0);
  await art.hunt('biscotti');
  expect([own.destroyed, shared.destroyed, other.destroyed, other.source.destroyed]).toEqual([true, false, false, false]);
  expect(here('piglet')).toEqual(MOODS.map((mood) => mood === 'sit'));
});
it('has freed one animal before it asks for the next', async () => {
  const { source } = sheet('dog-mudge-dig');
  held = true;
  const wait = art.hunt('piglet');
  await quiet();
  expect(under()).toEqual(sheetsOf('piglet'));
  expect([source.destroyed, here('mudge')]).toEqual([true, NONE]);
  await come(); await wait;
});
it('ends with the animal that was asked for last, and with no other, when the first is still on its way', async () => {
  held = true;
  const waits = [art.hunt('cavalier')];
  await quiet();
  waits.push(art.hunt('dachshund'), art.hunt('biscotti'));
  const late = [...asked];
  await quiet();
  // Two animals are never on their way at once, and one that nobody waits for any more is not fetched at all.
  expect(news()).toEqual(sheetsOf('cavalier'));
  for (const one of late) one.come();
  await quiet();
  expect(under()).toEqual(sheetsOf('biscotti'));
  await come(); await Promise.all(waits);
  expect([here('cavalier'), here('dachshund'), here('biscotti')]).toEqual([NONE, NONE, ALL]);
});
it('keeps an animal that is asked for again while it loads, also after another in between', async () => {
  held = true;
  const waits = [art.hunt('cavalier')];
  await quiet();
  waits.push(art.hunt('cavalier'), art.hunt('biscotti'), art.hunt('cavalier'));
  const late = [...asked];
  await quiet();
  expect(news()).toEqual(sheetsOf('cavalier'));
  for (const one of late) one.come();
  await Promise.all(waits);
  expect([here('cavalier'), here('biscotti'), asked.length]).toEqual([ALL, NONE, 0]);
  expect(sheetsOf('cavalier').map((name) => sheet(name).source.destroyed)).toEqual(NONE);
});
it('says at once when a sheet cannot be had, and next time fetches all four afresh', async () => {
  held = true;
  const wait = art.hunt('cavalier'), said = expect(wait).rejects.toThrow('no net');
  await quiet();
  const slow = asked.pop();
  await come('dog-cavalier-sniff');
  // The last one is still on its way.
  await said;
  const again = art.hunt('cavalier');
  await quiet();
  expect(asked).toEqual([]);
  slow?.come(); await quiet();
  // All four again, those that came included.
  expect(under()).toEqual(sheetsOf('cavalier'));
  expect(here('cavalier')).toEqual(NONE);
  await come(); await again;
  expect(here('cavalier')).toEqual(ALL);
  expect(sheetsOf('cavalier').map((name) => sheet(name).source.destroyed)).toEqual(NONE);
});
it('fetches the animal before afresh when the one after it could not be had', async () => {
  const freed = sheetsOf('mudge').map((name) => sheet(name).source);
  held = true;
  const said = expect(art.hunt('biscotti')).rejects.toThrow('no net');
  await quiet(); await come('dog-biscotti-sit'); await said;
  held = false;
  await art.hunt('mudge');
  expect(news()).toEqual(sheetsOf('mudge'));
  expect(here('mudge')).toEqual(ALL);
  for (const { source } of sheetsOf('mudge').map(sheet)) expect([source.destroyed, freed.includes(source)]).toEqual([false, false]);
});

/** Everything of a hunt that is still held, and whatever the store still has of it. */
const left = (): string[] => [...ROWS, ...(['mudge', 'biscotti', 'cavalier', 'piglet'] as const).flatMap(sheetsOf)].filter((name) => sheet(name) !== Texture.EMPTY || Assets.cache.has(urlOf(name)));
it('holds nothing of the hunt at home, and everything afresh when somebody goes out again', async () => {
  const sources = [...ROWS, ...sheetsOf('mudge')].map((name) => sheet(name).source), frame = art.dog('mudge', 'trot', 3, 2), orchard = sheet('gate-old').source;
  art.home(); await quiet();
  expect([left(), frame.destroyed, sources.map(({ destroyed, resource }) => [destroyed, resource as unknown])]).toEqual([[], true, sources.map(() => [true, null])]);
  expect(orchard.destroyed).toBe(false);
  await art.hunt('mudge');
  expect(news()).toEqual(sheetsOf('mudge'));
  expect(left().sort()).toEqual([...ROWS, ...sheetsOf('mudge')].sort());
  expect([...ROWS, ...sheetsOf('mudge')].map((name) => sheet(name).source.destroyed)).not.toContain(true);
});
it('leaves alone at home what something else had asked for', async () => {
  const other = await Assets.load<Texture>(urlOf('dog-piglet-sit'));
  await art.hunt('piglet');
  art.home(); await quiet();
  expect([left(), other.source.destroyed]).toEqual([['dog-piglet-sit'], false]);
});
it('frees what still came after somebody had gone home', async () => {
  art.home(); await quiet(); held = true;
  const wait = art.hunt('cavalier');
  await quiet();
  art.home(); await quiet();
  await come(); await wait; await quiet();
  expect(left()).toEqual([]);
});
it('frees at home what came of a hunt that could not open, the last sheet included', async () => {
  art.home(); await quiet(); held = true;
  const said = expect(art.hunt('cavalier')).rejects.toThrow('no net');
  await quiet();
  const slow = asked.pop();
  await come('dog-cavalier-sniff'); await said;
  art.home(); slow?.come(); await quiet();
  expect(left()).toEqual([]);
});
it('keeps everything for whoever goes home and out again at once', async () => {
  const { source } = sheet('dog-mudge-trot');
  art.home();
  await art.hunt('mudge'); await quiet();
  expect([asked.length, source.destroyed, here('mudge')]).toEqual([0, false, ALL]);
});
it('opens a hunt while the last one is still being freed only once that is done', async () => {
  const unload = Assets.unload.bind(Assets), order: string[] = [];
  let go = (): void => undefined;
  const slow = vi.spyOn(Assets, 'unload').mockImplementation(async (names) => { order.push('frees'); await new Promise<void>((done) => { go = done; }); await unload(names); order.push('freed'); });
  art.home(); await quiet();
  const wait = art.hunt('mudge').then(() => { order.push('here'); });
  await quiet();
  expect([order, asked.length]).toEqual([['frees'], 0]);
  slow.mockRestore(); go(); await wait;
  expect(order).toEqual(['frees', 'freed', 'here']);
  expect([here('mudge'), sheetsOf('mudge').map((name) => sheet(name).source.destroyed)]).toEqual([ALL, NONE]);
});
it('of a place that comes only in part gives back what did come, but for what the place before draws from', async () => {
  held = true;
  const wait = expect(Art.load(() => undefined, [], 'plenty', ['land-old-spring'], () => art)).rejects.toThrow(), url = (name: string): string => urlOf(`plenty-${name}`);
  await quiet();
  const [first, ...rest] = asked.splice(0); if (first === undefined) throw new Error('nothing was asked for');
  first.onerror(new Error('no net')); await quiet();
  // What is still on its way comes after the failure, and must not stay either.
  held = false; for (const one of rest) one.come();
  await wait; await quiet();
  const names = [first, ...rest].map(({ name }) => name); expect(names.length).toBeGreaterThan(10);
  expect(names.filter((name) => Assets.cache.has(urlOf(name)))).toEqual([]); expect(Assets.cache.has(url('land-old-spring'))).toBe(false);
  expect([sheet('gate-old').source.destroyed, sheet('land-summer').source.destroyed]).toEqual([false, false]);
});
it('gives back no picture that the next place has asked for while it was still on its way here', async () => {
  const next = await Art.load(() => undefined, [], 'plenty', [], () => art); held = true; asked = [];
  art.walks.hold(['walk-mudge']); await quiet(); const closing = art.close(() => next); await quiet();
  next.walks.hold(['walk-mudge']); await quiet(); expect(asked.map(({ name }) => name)).toEqual(['walk-mudge']);
  await come(); await closing; await quiet();
  expect(next.walks.has(['walk-mudge'])).toBe(true); expect(next.walks.get('walk-mudge')?.source.destroyed).toBe(false);
});
