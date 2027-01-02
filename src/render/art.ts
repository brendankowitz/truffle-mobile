/** The baked pictures: where they are, and how to place them. */
import { Rectangle, Sprite, Texture } from 'pixi.js';
import type { Companion, PlaceId } from '@game/content';
import { FRAMES, kindOf, type Kind } from './framed';
import { Shelf } from './shelf';
import { give, take } from './store';
import { pictureOf, urlOf } from './urls';

export type Mood = 'trot' | 'sniff' | 'sit' | 'dig';
export type DogName = Companion | 'biscotti';
export const HEADINGS = 16, DOG_FRAMES: Readonly<Record<Mood, number>> = { trot: 6, sniff: 6, sit: 2, dig: 2 };
const DOG_PIXELS = 208;

/** The faces, icons and dogs' portraits are for the panels, which fetch them as pages do. The rows and the dog of a hunt come when there is one, and skies and walks by the shelf. */
const FIRST = Object.keys(FRAMES).filter((name) => /^(land|fence|irrigation|tile|brule|gate|roots|hazel|oak|cloud|petal|leaf|butterfly|farm)/.test(name));
/** And what a place has of its own that has no counterpart among those. Its land as it was found, or mown, is on a shelf, as it is large and seldom there. */
const ownOf = (place: PlaceId): string[] => Object.keys(FRAMES).filter((name) => name.startsWith(`${place}-`)).map((name) => name.slice(place.length + 1)).filter((name) => /^(tile-|trap-\d|pond|old-|crate|(hazel|oak)-\d-scorched|oak-(old|kept|prop|gale)-|oak-[a-z]+$)/.test(name));
const ROWS = Object.keys(FRAMES).filter((name) => name.startsWith('hunt'));
const huntOf = (who: DogName): string[] => [...ROWS, ...(Object.keys(DOG_FRAMES) as Mood[]).map((mood) => `dog-${who}-${mood}`)];

/** Puts a picture on a sprite so that the picture's own point lies at (0, 0), whatever was trimmed off it. */
export function lay(sprite: Sprite, texture: Texture, [left, top]: readonly number[], { fine, x, y }: Kind): Sprite {
  sprite.texture = texture;
  sprite.anchor.set((x * fine - (left ?? 0)) / texture.width, (y * fine - (top ?? 0)) / texture.height);
  sprite.scale.set(1 / fine);
  return sprite;
}

export class Art {
  /** The sky of the season, and the walking sheet of whoever lives here. */
  readonly skies: Shelf; readonly walks: Shelf;
  /** The land as it was found or with its strip mown, of the season and of the one before it while that goes. */
  readonly lands: Shelf;
  /** Whose own pictures are taken, where there are any. All else here goes by the shared names. */
  readonly place: PlaceId;
  readonly #textures = new Map<string, Texture>();
  readonly #dogs = new Map<string, Texture>();
  /** The animal that was asked for last, or null once everybody is home, and the one whose hunt is here, with all its pictures. */
  #wanted: DogName | null = null; #here: DogName | null = null;
  /** The sheets that the hunt asked for, whether they are here or still on their way. */
  #own: readonly string[] = [];
  /** Settles when no sheet is on its way any more, and when the last change of animals is over. */
  #coming: Promise<unknown> = Promise.resolve(); #changed: Promise<void> = Promise.resolve();
  private constructor(place: PlaceId) { this.place = place; this.skies = new Shelf(place); this.walks = new Shelf(place); this.lands = new Shelf(place); }
  /** `sky` and `land` are what the first picture needs of the shelves. If anything fails, all that came is given back. */
  static async load(progress: (done: number) => void, sky: readonly string[] = [], place: PlaceId = 'gisborne', land: readonly string[] = []): Promise<Art> {
    const art = new Art(place);
    const ends = await Promise.allSettled([art.#fetch([...FIRST, ...ownOf(place)], progress), art.skies.first(sky), art.lands.first(land)]), failed = ends.find((end) => end.status === 'rejected');
    if (failed !== undefined) { await art.close(); throw failed.reason; }
    return art;
  }
  /** Gives everything back. Nothing may draw it any more. What another orchard has asked for too stays for that one. A sheet of a hunt that is still on its way goes when it comes, and nothing else waits for it. */
  async close(): Promise<void> {
    this.home();
    const names = [...this.#textures.keys()].filter((name) => !this.#own.includes(name));
    for (const name of names) this.#textures.delete(name);
    await Promise.all([give(names.map((name) => this.#url(name))), this.skies.close(), this.walks.close(), this.lands.close(), this.#changed]);
  }
  /**
   * Fetches what a hunt with this animal needs, and frees the one before it: six animals at once are more than a phone has room
   * for. Nothing may draw that one any more. A call that a later one overtakes ends well, but perhaps without its pictures.
   */
  hunt(who: DogName): Promise<void> { return this.#next(who); }
  /** Frees all that the last hunt fetched, however far it came. Nothing may draw it any more. Whoever goes out again at once finds it still here. */
  home(): void { if (this.#wanted !== null) void this.#next(null).catch(() => undefined); }
  /** One change after another, so that two animals are never on their way at once. */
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
    this.#own = names;
    const sheets = names.map((name) => this.#fetch([name], () => undefined));
    this.#coming = Promise.allSettled(sheets);
    await Promise.all(sheets);
    this.#here = who;
  }
  /** The cut-out frames are ours to drop. */
  async #free(): Promise<void> {
    // A sheet that came after this would stay for good.
    await this.#coming;
    const names = this.#own.filter((name) => this.#textures.has(name));
    this.#here = null; this.#own = [];
    for (const frame of this.#dogs.values()) frame.destroy();
    this.#dogs.clear();
    for (const name of names) this.#textures.delete(name);
    await give(names.map((name) => this.#url(name)));
  }
  async #fetch(names: readonly string[], progress: (done: number) => void): Promise<void> {
    let done = 0;
    // It fails only once nothing is on its way any more, so that all that came can be freed.
    const failed = (await Promise.allSettled(names.map(async (name) => { this.#textures.set(name, await take(this.#url(name))); done += 1; progress(done / names.length); }))).find((end) => end.status === 'rejected');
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
    return lay(sprite, this.texture(name), this.#frame(name), kindOf(name));
  }
  dog(who: DogName, mood: Mood, heading: number, frame: number): Texture {
    const row = ((Math.round(heading) % HEADINGS) + HEADINGS) % HEADINGS, column = frame % DOG_FRAMES[mood], key = `${who}-${mood}-${row}-${column}`, sheet = this.texture(`dog-${who}-${mood}`);
    let texture = this.#dogs.get(key);
    if (texture === undefined) { texture = new Texture({ source: sheet.source, frame: new Rectangle(column * DOG_PIXELS, row * DOG_PIXELS, DOG_PIXELS, DOG_PIXELS) }); if (sheet !== Texture.EMPTY) this.#dogs.set(key, texture); }
    return texture;
  }
}
