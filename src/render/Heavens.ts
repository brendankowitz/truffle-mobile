/** The sky behind the land: its back, the sun, the clouds, and the hills in front of them. One season's pictures are here, and two while one turns into the next. */
import { Container, Sprite, Texture } from 'pixi.js';
import type { Season } from '@game/content';
import type { Cloud } from './air';
import type { Art } from './art';
import type { Sun } from './day';
import { fitOf, type Room } from './layout';

/** The size of the pictures, and how far down the hills begin once their empty top was cut off. */
const SKY = { w: 1040, h: 1500 };
/** Where the middle of the sun is when it touches the hills. On the screen: how far it stays below the header at its highest, and at the title, whose words have no card behind them. */
const HORIZON = 505, CLEAR = 34, WORDS = 66;
/** The cloud pictures are drawn for the whole picture, of which a phone shows two thirds. */
const CLOUD = 0.62;

export const skyOf = (season: Season): readonly string[] => [`sky-${season}-back`, `sun-${season === 'winter' ? 'winter' : 'spring'}`, `hills-${season}`];
interface Part { readonly back: Sprite; readonly sun: Sprite; readonly hills: Sprite }
const part = (): Part => ({ back: new Sprite(), sun: new Sprite(), hills: new Sprite() });

export class Heavens {
  readonly view = new Container();
  readonly #art: Art;
  readonly #now = part(); readonly #was = part();
  readonly #clouds: readonly Sprite[] = Array.from({ length: 3 }, () => new Sprite());
  #season: Season | null = null; #old: Season | null = null;
  #left = 0;
  /** Where the sun rises and sets on the pictures. */
  #low = HORIZON;
  #room: Room = { w: 390, h: 844, top: 0, bottom: 0, near: false };

  constructor(art: Art) {
    this.#art = art;
    for (const cloud of this.#clouds) cloud.anchor.set(0.5);
    // The one before lies over the new one, and fades.
    this.view.addChild(this.#now.back, this.#was.back, this.#now.sun, this.#was.sun, ...this.#clouds, this.#now.hills, this.#was.hills);
    this.#fade();
  }
  fit(room: Room): void {
    this.#room = room;
    const { w, h, top } = room, y = Math.min(0, top * 0.4 - 90), scale = Math.max(w / SKY.w, (h * 1.04) / SKY.h, (h - y) / SKY.h);
    this.view.scale.set(scale); this.view.position.set((w - SKY.w * scale) / 2, y);
    // Where the land reaches higher than the hills, the sun would spend half of the day behind it.
    const land = fitOf(room); this.#low = Math.min(HORIZON, this.#to(0, land.y - 20 * land.scale).y);
  }
  /** `turns` is how many seconds one season takes to turn into the next, and `words` whether the title stands there. */
  draw(season: Season, sun: Sun, clouds: readonly Cloud[], seconds: number, turns: number, words: boolean): void {
    const { skies } = this.#art;
    if (season !== this.#season && skies.has(skyOf(season))) {
      this.#old = this.#season; this.#season = season;
      for (const key of ['back', 'sun', 'hills'] as const) this.#was[key].texture = this.#now[key].texture;
      this.#was.sun.anchor.copyFrom(this.#now.sun.anchor); this.#was.hills.position.copyFrom(this.#now.hills.position);
      this.#wear(season);
      this.#left = this.#old === null ? 0 : 1;
    } else this.#left = Math.max(0, turns === 0 ? 0 : this.#left - seconds / turns);
    this.#fade();
    skies.hold([...new Set([...(this.#season === null ? [] : skyOf(this.#season)), ...(this.#old === null ? [] : skyOf(this.#old)), ...skyOf(season)])]);
    this.#place(sun, words); this.#drift(clouds, words);
  }
  #wear(season: Season): void {
    const [back = '', sun = '', hills = ''] = skyOf(season), { skies } = this.#art, disc = skies.get(sun) ?? Texture.EMPTY, at = this.#art.frameOf(sun), low = this.#art.frameOf(hills);
    this.#now.back.texture = skies.get(back) ?? Texture.EMPTY; this.#now.hills.texture = skies.get(hills) ?? Texture.EMPTY; this.#now.sun.texture = disc;
    this.#now.hills.position.set(low.left, low.top); this.#now.sun.anchor.set((at.w / 2 - at.left) / disc.width, (at.h / 2 - at.top) / disc.height);
  }
  #fade(): void {
    // Its pictures may be gone in a moment.
    if (this.#left === 0 && this.#old !== null) { this.#old = null; for (const one of Object.values(this.#was) as Sprite[]) one.texture = Texture.EMPTY; }
    for (const one of [this.#was.back, this.#was.hills]) { one.visible = this.#old !== null; one.alpha = this.#left; }
  }
  /** From the screen to the pictures. */
  #to(x: number, y: number): { readonly x: number; readonly y: number } { const { scale, position } = this.view; return { x: (x - position.x) / scale.x, y: (y - position.y) / scale.y }; }
  #place({ x, y }: Sun, words: boolean): void {
    const { w, top } = this.#room, high = this.#to(x * w, top + (words ? WORDS : CLEAR)), at = { x: high.x, y: this.#low - y * Math.max(40, this.#low - high.y) };
    // The rays would still stand over the hills when the sun is well behind them.
    const seen = Math.max(0, Math.min(1, 1 + y / 0.35));
    for (const [one, share] of [[this.#now.sun, this.#old === null ? 1 : 1 - this.#left], [this.#was.sun, this.#left]] as const) { one.position.copyFrom(at); one.alpha = seen * share; one.visible = one.alpha > 0; }
  }
  #drift(clouds: readonly Cloud[], words: boolean): void {
    const { w, top } = this.#room, { scale } = this.view;
    for (const [i, one] of this.#clouds.entries()) {
      const cloud = clouds[i];
      one.visible = cloud !== undefined;
      if (cloud === undefined) continue;
      // Its outline must not run through the title.
      const above = this.#to(0, top + (words ? WORDS : 24)).y;
      one.texture = this.#art.texture(`cloud-${String(cloud.picture)}`); one.scale.set(cloud.size * CLOUD * Math.min(1.6, Math.max(1, w / SKY.w / scale.x)));
      one.position.set(this.#to(cloud.x * w, 0).x, above + cloud.y * Math.max(30, HORIZON - 70 - above));
    }
  }
}
