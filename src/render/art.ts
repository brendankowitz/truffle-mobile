/** The baked pictures: where they are, and how to place them. */
import { Assets, Rectangle, Sprite, Texture } from 'pixi.js';
import type { Companion } from '@game/content';
import frames from '../../design/art/frames.json';
import { urlOf } from './urls';

/** What a trimmed picture lost: where it lay in its frame, and how big that frame was. */
const FRAMES = frames as unknown as Readonly<Record<string, readonly [number, number, number, number]>>;

/** Pixels in a picture for one on the board, and the point that stands on the board's own. */
interface Kind { readonly fine: number; readonly x: number; readonly y: number }
const LAND: Kind = { fine: 2, x: 250, y: 236 }, TILE: Kind = { fine: 3, x: 46, y: 30 }, TREE: Kind = { fine: 3, x: 52, y: 82 }, HUNT: Kind = { fine: 3, x: 75, y: 150 };
function kindOf(name: string): Kind {
  if (/^(land|fence|irrigation)/.test(name)) return LAND;
  if (/^(tile|brule)/.test(name)) return TILE;
  if (name.startsWith('gate')) return { fine: 3, x: 75, y: 84 };
  if (name.startsWith('roots')) return { fine: 4, x: 46, y: 38 };
  return name.startsWith('hunt') ? HUNT : TREE;
}

export type Mood = 'trot' | 'sniff' | 'sit' | 'dig';
export type DogName = Companion | 'biscotti';
export const HEADINGS = 16, DOG_FRAMES: Readonly<Record<Mood, number>> = { trot: 6, sniff: 6, sit: 2, dig: 2 };
const DOG_PIXELS = 208;

/** The faces, icons and dogs' portraits are for the panels, which fetch them as pages do. The dogs of a hunt come when there is one. */
const FIRST = Object.keys(FRAMES).filter((name) => /^(land|fence|irrigation|tile|brule|gate|roots|sky|hazel|oak)/.test(name));
const LATER = Object.keys(FRAMES).filter((name) => /^(hunt|dog)/.test(name));

export class Art {
  readonly #textures = new Map<string, Texture>();
  readonly #dogs = new Map<string, Texture>();
  static async load(progress: (done: number) => void): Promise<Art> {
    const art = new Art();
    await art.#fetch(FIRST, progress);
    return art;
  }
  async hunt(): Promise<void> { await this.#fetch(LATER.filter((name) => !this.#textures.has(name)), () => undefined); }
  async #fetch(names: readonly string[], progress: (done: number) => void): Promise<void> {
    let done = 0;
    await Promise.all(names.map(async (name) => { this.#textures.set(name, await Assets.load<Texture>(urlOf(name))); done += 1; progress(done / names.length); }));
  }
  texture(name: string): Texture { return this.#textures.get(name) ?? Texture.EMPTY; }
  /** A sprite whose own point lies at (0, 0). */
  sprite(name: string): Sprite { return this.dress(new Sprite(), name); }
  dress(sprite: Sprite, name: string): Sprite {
    const texture = this.texture(name), [left, top] = FRAMES[name] ?? [0, 0, 1, 1], { fine, x, y } = kindOf(name);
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
