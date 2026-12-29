/** Pictures that are only here while they are needed. Whoever stops asking for one must not draw it any more. */
import { Assets, Rectangle, Texture } from 'pixi.js';
import type { PlaceId } from '@game/content';
import { pictureOf, urlOf } from './urls';

/** After a picture could not be had. */
const AGAIN = 5_000;

export class Shelf {
  #wanted: readonly string[] = [];
  readonly #here = new Map<string, Texture>(); readonly #cut = new Map<string, Texture>();
  #busy = false;
  /** Whether somebody else goes on using an address, once this shelf is given up. */
  #kept: (url: string) => boolean = () => false; #done: Promise<void> = Promise.resolve();
  /** Whose own pictures it has, where there are any. They go by the shared names here. */
  readonly #place: PlaceId;
  constructor(place: PlaceId = 'gisborne') { this.#place = place; }
  /** Ends the pause after a failure, while there is one. */
  #wake: () => void = () => undefined;
  /** Says which pictures to have, and no others. They come one after another, each as soon as it can. What this place has no picture for is not asked for. */
  hold(asked: readonly string[]): void {
    const names = asked.filter((name) => this.#url(name) !== '');
    if (names.length === this.#wanted.length && names.every((name, i) => name === this.#wanted[i])) return;
    this.#wanted = names;
    // What is asked for now has not failed yet, or is worth another try.
    this.#wake();
    if (!this.#busy) this.#done = this.#tidy();
  }
  /** Settles when what is wanted is here, or could not be had. */
  async first(names: readonly string[]): Promise<void> { this.#wanted = names; await this.#tidy(true); }
  /** The addresses of all that it has or is still to have. */
  get urls(): readonly string[] { return [...new Set([...this.#here.keys(), ...this.#wanted])].map((name) => this.#url(name)); }
  /** Gives everything back but what is in use elsewhere. Nothing may draw it any more. */
  async close(kept: (url: string) => boolean): Promise<void> { this.#kept = kept; this.hold([]); await this.#done.catch(() => undefined); }
  #url(name: string): string { return urlOf(pictureOf(this.#place, name)); }
  get(name: string): Texture | null { return this.#here.get(name) ?? null; }
  has(names: readonly string[]): boolean { return names.every((name) => this.#here.has(name)); }
  /** One square of a sheet, or null while that is not here. */
  frame(name: string, column: number, row: number, size: number): Texture | null {
    const sheet = this.#here.get(name), key = `${name}:${String(column)}:${String(row)}`;
    if (sheet === undefined) return null;
    let frame = this.#cut.get(key);
    if (frame === undefined) { frame = new Texture({ source: sheet.source, frame: new Rectangle(column * size, row * size, size, size) }); this.#cut.set(key, frame); }
    return frame;
  }
  /** One thing after another: Pixi hands out a picture that is just being unloaded as if it would stay. Old ones go before new ones come. */
  async #tidy(once = false): Promise<void> {
    if (this.#busy) return;
    this.#busy = true;
    try {
      for (;;) {
        const gone = [...this.#here.keys()].find((name) => !this.#wanted.includes(name)), next = this.#wanted.find((name) => !this.#here.has(name));
        if (gone !== undefined) {
          for (const [key, frame] of this.#cut) if (key.startsWith(`${gone}:`)) { frame.destroy(); this.#cut.delete(key); }
          this.#here.delete(gone);
          if (!this.#kept(this.#url(gone))) await Assets.unload(this.#url(gone));
        } else if (next !== undefined) {
          try { this.#here.set(next, await Assets.load<Texture>(this.#url(next))); } catch (error) { if (once) throw error; await new Promise<void>((done) => { const pause = setTimeout(done, AGAIN); this.#wake = () => { clearTimeout(pause); done(); }; }); }
        } else return;
      }
    } finally { this.#busy = false; }
  }
}
