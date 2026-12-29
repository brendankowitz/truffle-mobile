/** Which pictures of a hunt the art holds, and that it holds none at home. Pixi itself loads and unloads here. Only the pictures from the net are made up. */
import { Assets, Texture } from 'pixi.js';
import { beforeEach, expect, it, vi } from 'vitest';
import { Art, DOG_FRAMES, type DogName, type Mood } from './art';
import { give, pictures, take } from './store';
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
beforeEach(async () => { held = false; Assets.reset(); pictures.clear(); art = await Art.load(() => undefined); await art.hunt('beagle'); await art.hunt('mudge'); asked = []; });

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
it('leaves alone a sheet that something else had asked for, until that gives it back too', async () => {
  const other = await take(urlOf('dog-piglet-sit')), { source } = other;
  await art.hunt('piglet');
  const own = art.dog('piglet', 'trot', 0, 0), shared = art.dog('piglet', 'sit', 0, 0);
  await art.hunt('biscotti');
  expect([own.destroyed, shared.destroyed, other.destroyed, other.source.destroyed]).toEqual([true, true, false, false]);
  expect(here('piglet')).toEqual(NONE);
  await give([urlOf('dog-piglet-sit')]); expect(source.destroyed).toBe(true);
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
  const other = await take(urlOf('dog-piglet-sit'));
  await art.hunt('piglet');
  art.home(); await quiet();
  expect([here('piglet'), left(), other.source.destroyed]).toEqual([NONE, ['dog-piglet-sit'], false]);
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
  const wait = expect(Art.load(() => undefined, [], 'plenty', ['land-old-spring'])).rejects.toThrow(), url = (name: string): string => urlOf(`plenty-${name}`);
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
  const next = await Art.load(() => undefined, [], 'plenty'); held = true; asked = [];
  art.walks.hold(['walk-mudge']); await quiet(); const closing = art.close(); await quiet();
  next.walks.hold(['walk-mudge']); await quiet(); expect(asked.map(({ name }) => name)).toEqual(['walk-mudge']);
  await come(); await closing; await quiet();
  expect(next.walks.has(['walk-mudge'])).toBe(true); expect(next.walks.get('walk-mudge')?.source.destroyed).toBe(false);
});

/** The orchard that is on after this one has been left, however far its hunt has come. */
const moveOn = async (): Promise<{ next: Art; closing: Promise<void> }> => { const next = await Art.load(() => undefined, [], 'plenty'), closing = art.close(); await quiet(); return { next, closing }; };
const HUNT = [...ROWS, ...sheetsOf('mudge')], alive = (one: Art): boolean[] => HUNT.map((name) => one.texture(name) !== Texture.EMPTY && !one.texture(name).source.destroyed), stored = (): string[] => HUNT.filter((name) => Assets.cache.has(urlOf(name)));
it('hands the animal of a hunt on to the next orchard while its sheets are still on their way, and that one frees them at home', async () => {
  art.home(); await quiet(); held = true; void art.hunt('mudge'); await quiet(); const late = asked.splice(0); held = false;
  const { next, closing } = await moveOn(); held = true; asked = []; const out = next.hunt('mudge'); await quiet();
  for (const one of late) one.come();
  await come(); await out; await closing; await quiet(); expect(alive(next)).not.toContain(false);
  next.home(); await quiet(); expect(stored()).toEqual([]);
});
it('hands it on as well when they are all here', async () => {
  const next = await Art.load(() => undefined, [], 'plenty'); await next.hunt('mudge'); await art.close(); await quiet(); expect(alive(next)).not.toContain(false);
  next.home(); await quiet(); expect(stored()).toEqual([]);
});
it('fetches it afresh for the next orchard when it asks while the old one is just freeing it', async () => {
  const next = await Art.load(() => undefined, [], 'plenty'), unload = Assets.unload.bind(Assets); let go = (): void => undefined; asked = [];
  const slow = vi.spyOn(Assets, 'unload').mockImplementation(async (names) => { await new Promise<void>((done) => { const before = go; go = () => { before(); done(); }; }); await unload(names); });
  const closing = art.close(); await quiet(); const out = next.hunt('mudge'); await quiet(); expect(under()).toEqual([]);
  slow.mockRestore(); go(); await closing; await out; expect(under()).toEqual(sheetsOf('mudge')); expect(alive(next)).not.toContain(false);
});
it('lets the next orchard out with another animal, although a sheet of the one before never comes', async () => {
  held = true; void art.hunt('piglet'); await quiet(); for (const one of asked) if (ROWS.includes(one.name)) one.come();
  held = false;
  const orchard = sheet('land-summer').source, { next } = await moveOn(); await next.hunt('mudge'); expect(alive(next)).not.toContain(false);
  // Nor does the rest of the old orchard wait for it.
  expect(orchard.destroyed).toBe(true);
});
it('leaves the next orchard out with the animal when a sheet of it fails for both, and both try again', async () => {
  art.home(); await quiet(); held = true; const first = expect(art.hunt('mudge')).rejects.toThrow('no net'); await quiet(); const late = asked.splice(0); held = false;
  const { next, closing } = await moveOn(); held = true; const out = expect(next.hunt('mudge')).rejects.toThrow('no net'); await quiet();
  for (const one of late) if (one.name === 'dog-mudge-sit') one.onerror(new Error('no net')); else one.come();
  await quiet(); await come('dog-mudge-sit'); await first; await out; await closing; held = false; asked = [];
  await next.hunt('mudge'); expect(alive(next)).not.toContain(false); next.home(); await quiet(); expect(stored()).toEqual([]);
});

/** Two hundred ways through it, the same ones each time. */
it('has all that is in use and keeps nothing else, in whatever order places change, hunts begin and end, and pictures come, fail or stay away', async () => {
  art.home(); await art.close(); await quiet(); expect(pictures.size).toBe(0);
  for (let seed = 1; seed <= 200; seed += 1) {
    const late: Picture[] = []; let n = seed, on = await Art.load(() => undefined), out: DogName | null = null, ready = false, turn = 0;
    const roll = (of: number): number => { n = (n * 48_271) % 2_147_483_647; return n % of; }, steps: string[] = [], closing: Promise<void>[] = [], after = async (): Promise<void> => { for (let i = 0; i < 40; i += 1) await Promise.resolve(); };
    const check = (): void => { if (out !== null && ready) for (const name of [...ROWS, ...sheetsOf(out)]) expect([on.texture(name) === Texture.EMPTY, on.texture(name).source.destroyed], `${String(seed)}: ${steps.join(', ')}: ${name}`).toEqual([false, false]); expect(on.texture('gate-old').source.destroyed, `${String(seed)}: ${steps.join(', ')}`).toBe(false); };
    held = true;
    for (let i = 0; i < 14; i += 1) {
      const what = roll(6);
      if (what === 0) { held = false; const old = on; on = await Art.load(() => undefined, [], old.place === 'plenty' ? 'gisborne' : 'plenty'); closing.push(old.close()); held = true; out = null; turn += 1; steps.push(on.place); }
      else if (what <= 2) { const who = (['mudge', 'piglet', 'biscotti'] as const)[roll(3)] ?? 'mudge', mine = turn += 1; out = who; ready = false; steps.push(who); on.hunt(who).then(() => { if (mine === turn) ready = true; }, () => { if (mine === turn) out = null; }); }
      else if (what === 3) { on.home(); out = null; turn += 1; steps.push('home'); }
      else { late.push(...asked.splice(0)); const some = late.splice(roll(late.length + 1), 1 + roll(5)); for (const one of some) if (what === 5 && roll(3) === 0) one.onerror(new Error('no net')); else one.come(); steps.push(`${String(some.length)} come`); }
      await after(); check();
    }
    // Whatever was still missing comes in the end.
    held = false; late.push(...asked.splice(0)); for (const one of late) one.come();
    await quiet(); check(); if (out !== null) expect(ready, steps.join(', ')).toBe(true);
    on.home(); await quiet(); expect([...pictures.keys()].filter((url) => /dog-|hunt-/.test(url)), steps.join(', ')).toEqual([]);
    await Promise.all([...closing, on.close()]); expect(pictures.size, steps.join(', ')).toBe(0); expect(HUNT.filter((name) => Assets.cache.has(urlOf(name)))).toEqual([]); asked = [];
  }
}, 60_000);
