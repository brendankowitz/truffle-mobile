// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { PLACE_IDS } from '@game/content';
import { isOpen, newProfile } from '@progress/profile';
import { Keeper, type Release } from './release';

const HOME = 'https://site.test/truffle-mobile/', FAMILY = 'trufflewick /truffle-mobile/ ';
const release = (version: string, ...hashed: string[]): Release => ({ version, files: Object.fromEntries(['index.html', 'icon-192.png', ...hashed.map((name) => `assets/${name}`)].map((file) => [file, `sha256-${version}`])) });
const OLD = release('one', 'code-a.js', 'rock.webp'), NEW = release('two', 'code-b.js', 'rock.webp');

/** A browser's caches, as far as they are used here. `room` is how many files still fit. */
class Shelf {
  readonly all = new Map<string, Map<string, Response>>();
  room = Infinity;
  keys = (): Promise<string[]> => Promise.resolve([...this.all.keys()]);
  delete = (name: string): Promise<boolean> => Promise.resolve(this.all.delete(name));
  open = (name: string): Promise<Cache> => {
    const held = this.all.get(name) ?? new Map<string, Response>();
    this.all.set(name, held);
    return Promise.resolve({
      keys: () => Promise.resolve([...held.keys()].map((url) => ({ url }))),
      delete: (url: string) => Promise.resolve(held.delete(url)),
      match: (url: string) => Promise.resolve(held.get(url)?.clone()),
      put: (url: string, answer: Response) => {
        if (this.room <= 0) return Promise.reject(new DOMException('Full', 'QuotaExceededError'));
        this.room -= 1;
        held.set(url, answer);
        return Promise.resolve();
      },
    } as unknown as Cache);
  };
}
/** The site as one release, in which every file says which release it is from. `cut` is a file at which the net goes away. */
const net = (version: string, cut?: string) => vi.fn((asked: RequestInfo | URL) => {
  const url = asked instanceof Request ? asked.url : asked.toString();
  return cut !== undefined && url.endsWith(cut) ? Promise.reject(new TypeError('No net')) : Promise.resolve(new Response(`${version} ${url.slice(HOME.length)}`));
});
/** The files it was asked for. */
const askedOf = ({ mock }: ReturnType<typeof net>): string[] => mock.calls.map(([url]) => (url as string).slice(HOME.length)).sort();
const gone = (): Promise<Response> => Promise.reject(new TypeError('No net'));
const keeper = (shelf: Shelf, which: Release, fetcher: typeof fetch): Keeper => new Keeper(HOME, which, shelf as unknown as CacheStorage, fetcher);
const read = async (from: Keeper, file: string): Promise<string> => (await from.answer(new Request(HOME + file), file)).text();

describe('what the worker answers', () => {
  const here = keeper(new Shelf(), OLD, gone), asked = (url: string, mode: RequestMode = 'cors', method = 'GET'): string | null => here.fileFor({ url, mode, method });
  it('is the page and its files, wherever the game is put', () => {
    expect(asked(HOME, 'navigate')).toBe('index.html');
    expect(asked(`${HOME}?from=home`, 'navigate')).toBe('index.html');
    expect(asked(`${HOME}assets/rock.webp`)).toBe('assets/rock.webp');
    expect(asked(`${HOME}icon-192.png`)).toBe('icon-192.png');
  });
  it('is nothing for other sites, other pages, other games, or the link that starts afresh', () => {
    expect(asked('https://elsewhere.test/assets/rock.webp')).toBeNull();
    expect(asked('https://site.test/another-game/', 'navigate')).toBeNull();
    expect(asked(`${HOME}notes.html`, 'navigate')).toBeNull();
    expect(asked(`${HOME}sw.js`)).toBeNull();
    expect(asked(HOME, 'cors', 'POST')).toBeNull();
    expect(asked(`${HOME}?fresh`, 'navigate')).toBeNull();
  });
});

describe('a release', () => {
  it('plays without a net once it has all been fetched', async () => {
    const shelf = new Shelf();
    await keeper(shelf, OLD, net('one')).fill();
    for (const file of Object.keys(OLD.files)) expect(await read(keeper(shelf, OLD, gone), file)).toBe(`one ${file}`);
  });
  it('has every file checked, and its page never taken from the browser\'s own store', async () => {
    const site = net('one');
    await keeper(new Shelf(), OLD, site).fill();
    expect(site).toHaveBeenCalledWith(`${HOME}index.html`, expect.objectContaining({ integrity: 'sha256-one', cache: 'no-cache' }));
    expect(site).toHaveBeenCalledWith(`${HOME}assets/rock.webp`, expect.objectContaining({ integrity: 'sha256-one' }));
  });
  it('goes on where it was when the net went away', async () => {
    const shelf = new Shelf(), again = net('one');
    await expect(keeper(shelf, OLD, net('one', 'rock.webp')).fill()).rejects.toThrow('No net');
    await keeper(shelf, OLD, again).fill();
    expect(askedOf(again)).toEqual(['assets/rock.webp']);
  });
  it('is made whole again where the phone has lost some of it, as far as the net allows', async () => {
    const shelf = new Shelf(), site = net('one', 'index.html');
    await keeper(shelf, OLD, net('one')).fill();
    for (const file of ['index.html', 'icon-192.png']) shelf.all.get(`${FAMILY}one`)?.delete(HOME + file);
    await keeper(shelf, OLD, site).mend();
    expect(new Set(askedOf(site))).toEqual(new Set(['icon-192.png', 'index.html']));
    expect(await read(keeper(shelf, OLD, gone), 'icon-192.png')).toBe('one icon-192.png');
  });
  it('comes from the net where the phone does not answer, or from the phone after all if there is no net', async () => {
    vi.useFakeTimers();
    let wake = (): void => undefined;
    const shelf = new Shelf(), awake = new Promise<void>((ready) => { wake = ready; });
    await keeper(shelf, OLD, net('one')).fill();
    const slow = { keys: shelf.keys, open: (name: string) => awake.then(() => shelf.open(name)) } as unknown as Shelf;
    const online = read(keeper(slow, OLD, () => Promise.resolve(new Response('two id="entry-failed"'))), 'index.html'), offline = read(keeper(slow, OLD, gone), 'index.html');
    await vi.advanceTimersByTimeAsync(3000);
    expect(await online).toBe('two id="entry-failed"');
    wake();
    expect(await offline).toBe('one index.html');
    vi.useRealTimers();
  });
  it('does not take an error or a sign-in page for a kept file that is only slow', async () => {
    vi.useFakeTimers();
    const shelf = new Shelf(), missing = () => Promise.resolve(new Response('Gone', { status: 404 })), wifi = () => Promise.resolve(new Response('Sign in', { headers: { 'content-type': 'text/html; charset=utf-8' } }));
    await keeper(shelf, OLD, net('one')).fill();
    const slow = { keys: shelf.keys, open: (name: string) => new Promise((ready) => { setTimeout(ready, 5000); }).then(() => shelf.open(name)) } as unknown as Shelf;
    const answers = Promise.all([read(keeper(slow, OLD, missing), 'index.html'), read(keeper(slow, OLD, wifi), 'assets/rock.webp'), read(keeper(slow, OLD, wifi), 'index.html')]);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(await answers).toEqual(['one index.html', 'one assets/rock.webp', 'one index.html']);
    vi.useRealTimers();
    expect(await read(keeper(new Shelf(), OLD, missing), 'index.html')).toBe('Gone');
  });
  it('is what the net said, good or bad, where the phone never answers', async () => {
    vi.useFakeTimers();
    const dead = { keys: () => new Promise(() => undefined), open: () => new Promise(() => undefined) } as unknown as Shelf;
    const answer = read(keeper(dead, OLD, () => Promise.resolve(new Response('Gone', { status: 404 }))), 'index.html');
    await vi.advanceTimersByTimeAsync(15_000);
    expect(await answer).toBe('Gone');
    vi.useRealTimers();
  });
  it('is asked for once more, past the browser\'s own store, when a file is not what it should be', async () => {
    const shelf = new Shelf(), good = net('one');
    const spoilt = vi.fn((url: RequestInfo | URL, how?: RequestInit) => (how?.cache === 'reload' ? good(url) : Promise.reject(new TypeError('Wrong hash'))));
    await keeper(shelf, OLD, spoilt).fill();
    expect(await read(keeper(shelf, OLD, gone), 'assets/code-a.js')).toBe('one assets/code-a.js');
  });
  it('leaves nothing on a phone that is full', async () => {
    const shelf = new Shelf();
    shelf.room = 2;
    await expect(keeper(shelf, OLD, net('one')).fill()).rejects.toThrow('Full');
    expect(shelf.all.size).toBe(0);
  });
  it('is asked of the net where the phone has lost it', async () => {
    expect(await read(keeper(new Shelf(), OLD, net('one')), 'index.html')).toBe('one index.html');
    const broken = { keys: () => Promise.reject(new Error('Broken')), open: () => Promise.reject(new Error('Broken')) } as unknown as Shelf;
    expect(await read(keeper(broken, OLD, net('one')), 'assets/rock.webp')).toBe('one assets/rock.webp');
  });
});

describe('a new release', () => {
  async function both(): Promise<Shelf> {
    const shelf = new Shelf();
    await keeper(shelf, OLD, net('one')).fill();
    await keeper(shelf, NEW, net('two')).fill();
    return shelf;
  }
  it('fetches only what has changed', async () => {
    const shelf = new Shelf(), site = net('two');
    await keeper(shelf, OLD, net('one')).fill();
    await keeper(shelf, NEW, site).fill();
    expect(askedOf(site)).toEqual(['assets/code-b.js', 'icon-192.png', 'index.html']);
  });
  it('is never mixed with the old one, whichever of them is at work', async () => {
    const shelf = await both();
    expect(await read(keeper(shelf, OLD, gone), 'index.html')).toBe('one index.html');
    expect(await read(keeper(shelf, NEW, gone), 'index.html')).toBe('two index.html');
  });
  it('still has the files of the old one for a window that is open on it', async () => {
    expect(await read(keeper(await both(), NEW, gone), 'assets/code-a.js')).toBe('one assets/code-a.js');
  });
  it('clears away the old one, which never clears away the new one', async () => {
    const shelf = await both();
    shelf.all.set('another game', new Map());
    await keeper(shelf, OLD, gone).tidy();
    expect([...shelf.all.keys()]).toEqual([`${FAMILY}one`, `${FAMILY}two`, 'another game']);
    await keeper(shelf, NEW, gone).tidy();
    expect([...shelf.all.keys()]).toEqual([`${FAMILY}two`, 'another game']);
  });
  it('can take everything of ours away again', async () => {
    const shelf = await both();
    shelf.all.set('another game', new Map());
    await keeper(shelf, NEW, gone).leave();
    expect([...shelf.all.keys()]).toEqual(['another game']);
  });
});

describe('music and voices', () => {
  const SOUNDS = 'trufflewick-sound /truffle-mobile/', one = { ...OLD, sounds: { 'sound/a.mp3?v=1': 'sha256-a', 'sound/b.mp3?v=1': 'sha256-b' } }, two = { ...NEW, sounds: { 'sound/a.mp3?v=1': 'sha256-a', 'sound/b.mp3?v=2': 'sha256-c' } };
  const heard = async (from: Keeper, file: string): Promise<string> => (await from.sound(file)).text(), kept = (shelf: Shelf): string[] => [...(shelf.all.get(SOUNDS)?.keys() ?? [])].map((url) => url.slice(HOME.length)).sort();
  it('are known by their address, also those of another release', () => {
    const here = keeper(new Shelf(), one, gone), asked = (url: string, method = 'GET'): string | null => here.soundFor({ url, method });
    expect(asked(`${HOME}sound/a.mp3?v=1`)).toBe('sound/a.mp3?v=1');
    for (const url of [`${HOME}sound/a.mp3`, `${HOME}sound/LICENSE.txt?v=1`, 'https://elsewhere.test/sound/a.mp3?v=1', HOME]) expect(asked(url)).toBeNull();
    expect(asked(`${HOME}sound/a.mp3?v=1`, 'POST')).toBeNull();
    expect(asked(`${HOME}sound/b.mp3?v=2`)).toBe('sound/b.mp3?v=2');
  });
  it('are not waited for by a release', async () => {
    const site = net('one');
    await keeper(new Shelf(), one, site).fill();
    expect(askedOf(site).filter((file) => file.startsWith('sound/'))).toEqual([]);
  });
  it('play without a net once they were fetched, each checked and only once', async () => {
    const shelf = new Shelf(), site = net('one'), here = keeper(shelf, one, site);
    await Promise.all([here.keepSounds(), heard(here, 'sound/a.mp3?v=1'), heard(here, 'sound/a.mp3?v=1')]);
    expect(askedOf(site)).toEqual(['sound/a.mp3?v=1', 'sound/b.mp3?v=1']);
    expect(site).toHaveBeenCalledWith(`${HOME}sound/a.mp3?v=1`, expect.objectContaining({ integrity: 'sha256-a' }));
    expect(await heard(keeper(shelf, one, gone), 'sound/b.mp3?v=1')).toBe('one sound/b.mp3?v=1');
  });
  it('are fetched by a new release only where they have changed, and the old ones go with the old release', async () => {
    const shelf = new Shelf(), site = net('two');
    await keeper(shelf, one, net('one')).fill(); await keeper(shelf, one, net('one')).keepSounds();
    await keeper(shelf, two, net('two')).fill();
    await keeper(shelf, one, gone).tidy();
    await keeper(shelf, two, site).keepSounds();
    expect(askedOf(site)).toEqual(['sound/b.mp3?v=2']);
    await keeper(shelf, two, gone).tidy();
    expect(kept(shelf)).toEqual(['sound/a.mp3?v=1', 'sound/b.mp3?v=2']);
    await keeper(shelf, two, gone).leave();
    expect(shelf.all.size).toBe(0);
  });
  it('play on in a window of the old release, without a net too, after another window has taken the new one', async () => {
    const shelf = new Shelf(), site = net('two');
    await keeper(shelf, one, net('one')).keepSounds();
    expect(await heard(keeper(shelf, two, gone), 'sound/b.mp3?v=1')).toBe('one sound/b.mp3?v=1');
    shelf.all.delete(SOUNDS);
    expect(await heard(keeper(shelf, two, site), 'sound/b.mp3?v=1')).toBe('two sound/b.mp3?v=1');
    expect(kept(shelf)).toEqual([]);
    await heard(keeper(shelf, two, site), 'sound/b.mp3?v=2');
    expect(site).toHaveBeenLastCalledWith(`${HOME}sound/b.mp3?v=2`, expect.objectContaining({ integrity: 'sha256-c' }));
  });
  it('of a later release stay as long as it does, after going back to an old one', async () => {
    const shelf = new Shelf();
    for (const which of [one, two]) { await keeper(shelf, which, net(which.version)).fill(); await keeper(shelf, which, net(which.version)).keepSounds(); }
    await keeper(shelf, one, gone).tidy();
    expect(kept(shelf)).toEqual(['sound/a.mp3?v=1', 'sound/b.mp3?v=1', 'sound/b.mp3?v=2']);
    await keeper(shelf, two, gone).tidy();
    expect(kept(shelf)).toEqual(['sound/a.mp3?v=1', 'sound/b.mp3?v=2']);
  });
  it('are heard, though not kept, on a phone that is full, and go without one that is missing', async () => {
    const shelf = new Shelf(); shelf.room = 0;
    expect(await heard(keeper(shelf, one, net('one')), 'sound/a.mp3?v=1')).toBe('one sound/a.mp3?v=1');
    const missing = keeper(new Shelf(), one, (url) => (typeof url === 'string' && url.includes('/a.mp3') ? Promise.resolve(new Response('Gone', { status: 404 })) : net('one')(url))), kepts = new Shelf();
    expect((await missing.sound('sound/a.mp3?v=1')).status).toBe(404);
    await keeper(kepts, one, net('one', 'a.mp3?v=1')).keepSounds();
    expect(kept(kepts)).toEqual(['sound/b.mp3?v=1']);
  });
  it('make room for the game itself', async () => {
    const shelf = new Shelf();
    await keeper(shelf, one, net('one')).keepSounds(); shelf.room = 1;
    await expect(keeper(shelf, one, net('one')).fill()).rejects.toThrow('Full');
    expect(shelf.all.size).toBe(0);
  });
  it('go before a new release that would not fit beside them, which then comes at once', async () => {
    const shelf = new Shelf(), drop = shelf.delete;
    await keeper(shelf, one, net('one')).fill(); await keeper(shelf, one, net('one')).keepSounds();
    shelf.room = 2; shelf.delete = (name) => { if (name === SOUNDS) shelf.room += 2; return drop(name); };
    await keeper(shelf, two, net('two')).fill();
    expect([...shelf.all.keys()]).toEqual([`${FAMILY}one`, `${FAMILY}two`]);
    expect(await read(keeper(shelf, two, gone), 'index.html')).toBe('two index.html');
  });
  it('come from the net after three seconds where the storage hangs', async () => {
    vi.useFakeTimers();
    const shelf = new Shelf(); shelf.open = () => new Promise(() => undefined);
    const answer = heard(keeper(shelf, one, net('one')), 'sound/a.mp3?v=1');
    await vi.advanceTimersByTimeAsync(3000);
    expect(await Promise.race([answer, Promise.resolve('nothing')])).toBe('one sound/a.mp3?v=1');
    vi.useRealTimers();
  });
  it('are fetched in vain once at most by each start on a phone that has room for some', async () => {
    const shelf = new Shelf(), many = { ...OLD, sounds: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`sound/${i}.mp3?v=1`, 'sha256-a'])) }, first = net('one'), next = net('one');
    shelf.room = 3;
    await keeper(shelf, many, first).keepSounds(); await keeper(shelf, many, next).keepSounds();
    expect([askedOf(first).length, askedOf(next)]).toEqual([4, ['sound/3.mp3?v=1']]);
    expect(await heard(keeper(shelf, many, net('one')), 'sound/7.mp3?v=1')).toBe('one sound/7.mp3?v=1');
  });
});

describe('the pictures of a place that is not open from the first', () => {
  const PLACES = 'trufflewick-places /truffle-mobile/', SOUNDS = 'trufflewick-sound /truffle-mobile/', HILL = 'assets/bay-hill-a.webp', TREE = 'assets/bay-tree-a.webp', NEWER = 'assets/bay-tree-b.webp';
  const one = { ...OLD, places: { bay: { [HILL]: 'sha256-h', [TREE]: 'sha256-t' } } }, two = { ...NEW, places: { bay: { [HILL]: 'sha256-h', [NEWER]: 'sha256-u' } } };
  const kept = (shelf: Shelf): string[] => [...shelf.all.get(PLACES)?.keys() ?? []].map((url) => url.slice(HOME.length)).sort();
  it('are not fetched with the game, but for whoever gets there, checked and only once', async () => {
    const shelf = new Shelf(), site = net('one'), here = keeper(shelf, one, site);
    await here.fill(); expect([askedOf(site), kept(shelf)]).toEqual([Object.keys(OLD.files).sort(), []]); site.mockClear();
    await here.keepPlace('bay'); await here.keepPlace('bay'); await here.keepPlace('nowhere'); await here.keepPlace('constructor');
    expect(askedOf(site)).toEqual([HILL, TREE]); expect(site).toHaveBeenCalledWith(HOME + HILL, expect.objectContaining({ integrity: 'sha256-h' }));
    expect(await read(keeper(shelf, one, gone), TREE)).toBe(`one ${TREE}`);
  });
  it('are fetched once when they are asked for again while they are on their way, and again after that has failed', async () => {
    const shelf = new Shelf(), site = net('one'), here = keeper(shelf, one, site);
    await Promise.all([here.keepPlace('bay'), here.keepPlace('bay')]); expect(askedOf(site)).toEqual([HILL, TREE]);
    const late = net('one'), cut = keeper(new Shelf(), one, late); late.mockImplementationOnce(gone);
    await cut.keepPlace('bay'); await cut.keepPlace('bay'); expect(askedOf(late)).toEqual([HILL, HILL, TREE]);
  });
  it('come from the net until they are kept, and go on where they were when it went away', async () => {
    const shelf = new Shelf(), again = net('one');
    expect(await read(keeper(shelf, one, net('one')), TREE)).toBe(`one ${TREE}`);
    await keeper(shelf, one, net('one', 'bay-tree-a.webp')).keepPlace('bay'); expect(kept(shelf)).toEqual([HILL]);
    await keeper(shelf, one, again).keepPlace('bay'); expect(askedOf(again)).toEqual([TREE]);
  });
  it('of a place stop at the first that cannot be had, as the next try fetches the rest', async () => {
    const site = net('one', 'bay-hill-a.webp'), shelf = new Shelf(); await keeper(shelf, one, site).keepPlace('bay'); expect(kept(shelf)).toEqual([]); expect(new Set(askedOf(site))).toEqual(new Set([HILL]));
  });
  it('of the animal that is here come before the others, also when another comes by meanwhile', async () => {
    const WILD = ['ruru-a', 'ruru-b', 'tui-a', 'tui-b', 'weka-a', 'weka-b'].map((name) => `assets/wild-${name}.webp`), wild = { ...OLD, places: { wild: Object.fromEntries(WILD.map((file) => [file, 'sha256-x'])) } }, order: string[] = [], one = net('one');
    const here = keeper(new Shelf(), wild, (...asked) => { order.push((asked[0] as string).replace(/^.*wild-(.*)\.webp$/, '$1')); here.first = 'wild-tui-'; return one(asked[0]); });
    here.first = 'wild-weka-'; await here.keepPlace('wild'); expect(order).toEqual(['weka-a', 'tui-a', 'tui-b', 'ruru-a', 'ruru-b', 'weka-b']);
  });
  it('of the animals come one by one, past any that cannot be had, but not once the phone is full', async () => {
    const WILD = ['a', 'b', 'c'].map((name) => `assets/wild-${name}.webp`), wild = { ...OLD, places: { wild: Object.fromEntries(WILD.map((file) => [file, 'sha256-x'])) } }, shelf = new Shelf();
    await keeper(shelf, wild, net('one', 'wild-b.webp')).keepPlace('wild'); expect(kept(shelf)).toEqual([WILD[0], WILD[2]]);
    const later = net('one'); await keeper(shelf, wild, later).keepPlace('wild'); expect(askedOf(later)).toEqual([WILD[1]]); expect(kept(shelf)).toEqual(WILD);
    const full = new Shelf(), site = net('one'); full.room = 0; await keeper(full, wild, site).keepPlace('wild'); expect(askedOf(site)).toEqual([WILD[0]]);
  });
  it('that have changed come with a new release, for whoever has been there, and the old ones go with the old release', async () => {
    const shelf = new Shelf(), site = net('two');
    await keeper(shelf, one, net('one')).fill(); await keeper(shelf, one, net('one')).keepPlace('bay');
    await keeper(shelf, two, site).fill(); expect(askedOf(site)).toContain(NEWER); expect(askedOf(site)).not.toContain(HILL);
    await keeper(shelf, one, gone).tidy(); expect(kept(shelf)).toEqual([HILL, TREE, NEWER].sort());
    await keeper(shelf, two, gone).tidy(); expect(kept(shelf)).toEqual([HILL, NEWER].sort());
    await keeper(shelf, two, gone).leave(); expect(shelf.all.size).toBe(0);
  });
  it('bring the voices and the song of the place with them, which nobody else fetches', async () => {
    const shelf = new Shelf(), site = net('one'), here = keeper(shelf, { ...one, sounds: { 'sound/music-bay.mp3?v=1': 'sha256-m', 'sound/voice-bay-won.mp3?v=1': 'sha256-v', 'sound/voice-won.mp3?v=1': 'sha256-w', 'sound/music-bayou.mp3?v=1': 'sha256-b' } }, site);
    await here.keepSounds(); expect(askedOf(site)).toEqual(['sound/music-bayou.mp3?v=1', 'sound/voice-won.mp3?v=1']); site.mockClear();
    await here.keepPlace('bay'); expect(askedOf(site)).toEqual([HILL, TREE, 'sound/music-bay.mp3?v=1', 'sound/voice-bay-won.mp3?v=1']);
  });
  it('hold up no release when they cannot be had', async () => {
    const shelf = new Shelf();
    await keeper(shelf, one, net('one')).keepPlace('bay'); await keeper(shelf, two, net('two', 'bay-tree-b.webp')).fill();
    expect(await read(keeper(shelf, two, gone), 'index.html')).toBe('two index.html');
  });
  it('hold up no release when a request for them is never answered, and are not whole for it', async () => {
    vi.useFakeTimers();
    try {
      const shelf = new Shelf(), site = net('two'); let filled = false; await keeper(shelf, one, net('one')).keepPlace('bay');
      const hangs: typeof fetch = (asked) => (asked as string).endsWith(NEWER) ? new Promise<Response>(() => undefined) : site(asked);
      const work = keeper(shelf, two, hangs).fill().then(() => { filled = true; }); await vi.advanceTimersByTimeAsync(9_000); expect(filled).toBe(false);
      await vi.advanceTimersByTimeAsync(1_000); expect(filled).toBe(true); await work;
      expect(await read(keeper(shelf, two, gone), 'index.html')).toBe('two index.html'); expect(kept(shelf)).toEqual([HILL, TREE]);
      // The page asks for the place when it starts, and only what is missing is fetched.
      const later = net('two'); await keeper(shelf, two, later).keepPlace('bay'); expect(askedOf(later)).toEqual([NEWER]); expect(kept(shelf)).toEqual([HILL, TREE, NEWER].sort());
    } finally { vi.useRealTimers(); }
  });
  it('go before a new release that does not fit beside them, after the sounds, and come back when there is room', async () => {
    const shelf = new Shelf(), drop = shelf.delete, given: string[] = [], old = keeper(shelf, one, net('one'));
    await old.fill(); await old.keepPlace('bay'); await old.keepSounds();
    shelf.room = 2; shelf.delete = (name) => { given.push(name); if (name === PLACES) shelf.room += 2; return drop(name); };
    await keeper(shelf, two, net('two')).fill();
    expect([given, kept(shelf)]).toEqual([[SOUNDS, PLACES], []]);
    expect(await read(keeper(shelf, two, gone), 'index.html')).toBe('two index.html');
    // The title asks for every place that is open, whatever was kept of it.
    shelf.room = Infinity; await keeper(shelf, two, net('two')).keepPlace('bay'); expect(kept(shelf)).toEqual([HILL, NEWER].sort());
  });
  it('stay where it is enough that the sounds go', async () => {
    const shelf = new Shelf(), drop = shelf.delete, old = keeper(shelf, { ...one, sounds: { 'sound/a.mp3?v=1': 'sha256-a' } }, net('one'));
    await old.fill(); await old.keepPlace('bay'); await old.keepSounds();
    shelf.room = 2; shelf.delete = (name) => { if (name === SOUNDS) shelf.room += 2; return drop(name); };
    await keeper(shelf, two, net('two')).fill();
    expect(kept(shelf)).toContain(HILL);
  });
  it('are kept for one animal that moves without the others, and its changed strip comes with the next release', async () => {
    const strips = (sum: string): NonNullable<Release['places']> => ({ 'moving-weka': { [`assets/moving-weka-strip-${sum}.webp`]: 'sha256-w', [`assets/moving-weka-strip-${sum}.json`]: 'sha256-w' }, 'moving-tui': { [`assets/moving-tui-strip-${sum}.webp`]: 'sha256-t' } }), shelf = new Shelf();
    await keeper(shelf, { ...OLD, places: strips('a') }, net('one')).keepPlace('moving-weka'); expect(kept(shelf)).toEqual(['assets/moving-weka-strip-a.json', 'assets/moving-weka-strip-a.webp']);
    const site = net('two'); await keeper(shelf, { ...NEW, places: strips('b') }, site).fill(); expect(askedOf(site).filter((file) => file.includes('moving-'))).toEqual(['assets/moving-weka-strip-b.json', 'assets/moving-weka-strip-b.webp']);
  });
  it('are listed apart by the build for every place that is locked at first', () => {
    const listed = /LATER: readonly string\[\] = \[([^\]]*)\]/.exec(readFileSync('vite.config.ts', 'utf8'))?.[1];
    expect(listed).toBe(PLACE_IDS.filter((place) => !isOpen(newProfile(), place)).map((place) => `'${place}'`).join(', '));
  });
});
