/** The baked pictures: where they are, and how to place them. */
import { Assets, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Companion, PlaceId } from '@game/content';
import { FRAMES, kindOf } from './framed';
import { Shelf } from './shelf';
import { pictureOf, urlOf } from './urls';

export type Mood = 'trot' | 'sniff' | 'sit' | 'dig';
export type DogName = Companion | 'biscotti';
export const HEADINGS = 16, DOG_FRAMES: Readonly<Record<Mood, number>> = { trot: 6, sniff: 6, sit: 2, dig: 2 };
const DOG_PIXELS = 208;

/** The faces, icons and dogs' portraits are for the panels, which fetch them as pages do. The rows and the dog of a hunt come when there is one, and skies and walks by the shelf. */
const FIRST = Object.keys(FRAMES).filter((name) => /^(land|fence|irrigation|tile|brule|gate|roots|hazel|oak|cloud|petal|leaf|butterfly)/.test(name));
/** And what a place has of its own that has no counterpart among those. Its land as it was found is on a shelf, as it is large and goes for good. */
const ownOf = (place: PlaceId): string[] => Object.keys(FRAMES).filter((name) => name.startsWith(`${place}-`)).map((name) => name.slice(place.length + 1)).filter((name) => /^(tile-old|old-)/.test(name));
const ROWS = Object.keys(FRAMES).filter((name) => name.startsWith('hunt'));
const huntOf = (who: DogName): string[] => [...ROWS, ...(Object.keys(DOG_FRAMES) as Mood[]).map((mood) => `dog-${who}-${mood}`)];

export class Art {
  /** The sky of the season, and the walking sheet of whoever lives here. */
  readonly skies: Shelf; readonly walks: Shelf;
  /** The land as it was found, of the season and of the one before it while that goes. */
  readonly lands: Shelf;
  /** Whose own pictures are taken, where there are any. All else here goes by the shared names. */
  readonly place: PlaceId;
  readonly #textures = new Map<string, Texture>();
  readonly #dogs = new Map<string, Texture>();
  /** The animal that was asked for last, or null once everybody is home, and the one whose hunt is here, with all its pictures. */
  #wanted: DogName | null = null; #here: DogName | null = null;
  /** The sheets that a hunt fetched, and so may free. One that was there before belongs to whoever asked for it. A sheet that something else is still loading counts as the hunt's. */
  #own: readonly string[] = [];
  /** Settles when no sheet is on its way any more, and when the last change of animals is over. */
  #coming: Promise<unknown> = Promise.resolve(); #changed: Promise<void> = Promise.resolve();
  private constructor(place: PlaceId) { this.place = place; this.skies = new Shelf(place); this.walks = new Shelf(place); this.lands = new Shelf(place); }
  /** `sky` and `land` are what the first picture needs of the shelves. If anything fails, all that came is freed but what `now`, the one that is on by then, draws from. */
  static async load(progress: (done: number) => void, sky: readonly string[] = [], place: PlaceId = 'gisborne', land: readonly string[] = [], now: () => Art | null = () => null): Promise<Art> {
    const art = new Art(place);
    const ends = await Promise.allSettled([art.#fetch([...FIRST, ...ownOf(place)], progress), art.skies.first(sky), art.lands.first(land)]), failed = ends.find((end) => end.status === 'rejected');
    if (failed !== undefined) { await art.close(now); throw failed.reason; }
    return art;
  }
  /** Whether it has the picture of that address, or is still to have it. */
  uses(url: string): boolean { return [...this.#textures.keys()].some((name) => this.#url(name) === url) || [this.skies, this.walks, this.lands].some((shelf) => shelf.urls.includes(url)); }
  /** Frees everything that the one which is on does not use too. Nothing may draw it any more. That one is asked each time, as it goes on asking for pictures of its own meanwhile. */
  async close(now: () => Art | null): Promise<void> {
    this.home();
    await this.#changed;
    const kept = (url: string): boolean => now()?.uses(url) === true, gone = [...this.#textures.keys()].map((name) => this.#url(name)).filter((url) => !kept(url));
    this.#textures.clear();
    await Promise.all([Assets.unload(gone), this.skies.close(kept), this.walks.close(kept), this.lands.close(kept)]);
  }
  /**
   * Fetches what a hunt with this animal needs, and frees the one before it: six animals at once are more than a phone has room
   * for. Nothing may draw that one any more. A call that a later one overtakes ends well, but perhaps without its pictures.
   */
  hunt(who: DogName): Promise<void> { return this.#next(who); }
  /** Frees all that the last hunt fetched, however far it came. Nothing may draw it any more. Whoever goes out again at once finds it still here. */
  home(): void { if (this.#wanted !== null) void this.#next(null).catch(() => undefined); }
  /** One change after another. Pixi hands out a sheet that is just being unloaded as if it would stay. */
  #next(who: DogName | null): Promise<void> {
    this.#wanted = who;
    const change = this.#changed.then(() => this.#change(who));
    // Sheets that came before another failed stay until the next change, which starts by freeing them.
    this.#changed = change.catch(() => undefined);
    return change;
  }
  async #change(who: DogName | null): Promise<void> {
    if (who !== this.#wanted || (who !== null && who === this.#here)) return;
    await this.#free();
    if (who === null || who !== this.#wanted) return;
    const names = huntOf(who);
    this.#own = names.filter((name) => !Assets.cache.has(this.#url(name)));
    const sheets = names.map((name) => this.#fetch([name], () => undefined));
    this.#coming = Promise.allSettled(sheets);
    await Promise.all(sheets);
    this.#here = who;
  }
  /** Unloading drops the decoded picture and the texture on the graphics card. The cut-out frames are ours to drop. */
  async #free(): Promise<void> {
    // A sheet that came after this would stay for good.
    await this.#coming;
    const names = this.#own.filter((name) => this.#textures.has(name)), sources = names.map((name) => this.texture(name).source);
    this.#here = null; this.#own = [];
    for (const [key, frame] of this.#dogs) if (sources.includes(frame.source)) { frame.destroy(); this.#dogs.delete(key); }
    for (const name of names) this.#textures.delete(name);
    await Assets.unload(names.map((name) => this.#url(name)));
  }
  async #fetch(names: readonly string[], progress: (done: number) => void): Promise<void> {
    let done = 0;
    // It fails only once nothing is on its way any more, so that all that came can be freed.
    const failed = (await Promise.allSettled(names.map(async (name) => { this.#textures.set(name, await Assets.load<Texture>(this.#url(name))); done += 1; progress(done / names.length); }))).find((end) => end.status === 'rejected');
    if (failed !== undefined) throw failed.reason;
  }
  #url(name: string): string { return urlOf(pictureOf(this.place, name)); }
  #frame(name: string): readonly [number, number, number, number] { return FRAMES[pictureOf(this.place, name)] ?? [0, 0, 1, 1]; }
  texture(name: string): Texture { return this.#textures.get(name) ?? this.lands.get(name) ?? Texture.EMPTY; }
  /** Where a trimmed picture lay, and how big it was before. */
  frameOf(name: string): { readonly left: number; readonly top: number; readonly w: number; readonly h: number } { const [left, top, w, h] = this.#frame(name); return { left, top, w, h }; }
  /** A sprite whose own point lies at (0, 0). */
  sprite(name: string): Sprite { return this.dress(new Sprite(), name); }
  dress(sprite: Sprite, name: string): Sprite {
    const texture = this.texture(name), [left, top] = this.#frame(name), { fine, x, y } = kindOf(name);
    sprite.texture = texture;
    sprite.anchor.set((x * fine - left) / texture.width, (y * fine - top) / texture.height);
    sprite.scale.set(1 / fine);
    return sprite;
  }
  dog(who: DogName, mood: Mood, heading: number, frame: number): Texture {
    const row = ((Math.round(heading) % HEADINGS) + HEADINGS) % HEADINGS, column = frame % DOG_FRAMES[mood], key = `${who}-${mood}-${row}-${column}`, sheet = this.texture(`dog-${who}-${mood}`);
    let texture = this.#dogs.get(key);
    if (texture === undefined) { texture = new Texture({ source: sheet.source, frame: new Rectangle(column * DOG_PIXELS, row * DOG_PIXELS, DOG_PIXELS, DOG_PIXELS) }); if (sheet !== Texture.EMPTY) this.#dogs.set(key, texture); }
    return texture;
  }
}
