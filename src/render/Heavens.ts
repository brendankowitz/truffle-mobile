/** The sky behind the land: its back, the sun, and the hills in front of it. One season's pictures are here, and two while one turns into the next. */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Season } from '@game/content';
import type { Art } from './art';
import type { Sun } from './day';
import { fitOf, type Point, type Room } from './layout';

/** The size of the pictures, and how far down the hills begin once their empty top was cut off. */
const SKY = { w: 1040, h: 1500 };
/** Where the middle of the sun is when it touches the hills. On the screen: how far it stays below the header at its highest, and at the title, whose words have no card behind them. */
const HORIZON = 505, CLEAR = 34, WORDS = 66;
/** The disc of the sun, up to the middle of its outline. The rays around it can be seen through, and are the same in all seasons. */
const DISC = 105;
/** How far the rays turn in a second: once round, clockwise, in eight minutes. */
const TURN = (2 * Math.PI) / 480;

export const skyOf = (season: Season): readonly string[] => [`sky-${season}-back`, `sun-${season === 'winter' ? 'winter' : 'spring'}`, `hills-${season}`];
/** Where the pictures of a sky go on a screen. */
export function skyFit({ w, h, top }: Room): Point & { readonly scale: number } { const y = Math.min(0, top * 0.4 - 90), scale = Math.max(w / SKY.w, (h * 1.04) / SKY.h, (h - y) / SKY.h); return { x: (w - SKY.w * scale) / 2, y, scale }; }
interface Part { readonly back: Sprite; readonly sun: Sprite; readonly hills: Sprite }
const part = (): Part => ({ back: new Sprite(), sun: new Sprite(), hills: new Sprite() });

export class Heavens {
  readonly view = new Container();
  readonly #art: Art;
  readonly #now = part(); readonly #was = part();
  readonly #disc = new Graphics().circle(0, 0, DISC).fill(0xffffff);
  #season: Season | null = null; #old: Season | null = null;
  #left = 0;
  /** One angle for both suns, or the rays would jump with the season. */
  #angle = 0;
  /** Where the sun rises and sets on the pictures. */
  #low = HORIZON;
  #room: Room = { w: 390, h: 844, top: 0, bottom: 0, near: false };

  constructor(art: Art) {
    this.#art = art;
    // The one before lies over the new one, and fades. Of the sun that is only the disc: rays over rays would be brighter.
    this.#was.sun.mask = this.#disc;
    this.view.addChild(this.#now.back, this.#was.back, this.#now.sun, this.#was.sun, this.#disc, this.#now.hills, this.#was.hills);
    this.#fade();
  }
  fit(room: Room): void {
    this.#room = room;
    const { x, y, scale } = skyFit(room); this.view.scale.set(scale); this.view.position.set(x, y);
    // Where the land reaches higher than the hills, the sun would spend half of the day behind it.
    const land = fitOf(room); this.#low = Math.min(HORIZON, this.#to(0, land.y - 20 * land.scale).y);
  }
  /** How far down the screen the hills begin. */
  get crest(): number { return this.view.y + this.#now.hills.y * this.view.scale.y; }
  /** `turns` is how many seconds one season takes to turn into the next, or 0 where nothing may move, and `words` whether the title stands there. */
  draw(season: Season, sun: Sun, seconds: number, turns: number, words: boolean): void {
    const { skies } = this.#art;
    this.#angle = turns === 0 ? 0 : (this.#angle + seconds * TURN) % (2 * Math.PI);
    this.#left = turns === 0 ? 0 : Math.max(0, this.#left - seconds / turns);
    // One change ends before the next begins, or the sky would jump.
    const next = this.#left === 0 ? season : this.#season;
    if (next !== null && next !== this.#season && skies.has(skyOf(next))) {
      this.#old = this.#season; this.#season = next;
      for (const key of ['back', 'sun', 'hills'] as const) this.#was[key].texture = this.#now[key].texture;
      this.#was.sun.anchor.copyFrom(this.#now.sun.anchor); this.#was.hills.position.copyFrom(this.#now.hills.position);
      this.#wear(next);
      this.#left = this.#old === null || turns === 0 ? 0 : 1;
    }
    this.#fade();
    skies.hold([...new Set([...(this.#season === null ? [] : skyOf(this.#season)), ...(this.#old === null ? [] : skyOf(this.#old)), ...(next === null ? [] : skyOf(next))])]);
    this.#place(sun, words);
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
    // The new one is whole at once, or the sky would show through the disc. Behind the hills both are gone.
    for (const [one, share] of [[this.#now.sun, 1], [this.#was.sun, this.#old === null ? 0 : this.#left]] as const) { one.position.copyFrom(at); one.rotation = this.#angle; one.alpha = seen * share; one.visible = one.alpha > 0; }
    this.#disc.position.copyFrom(at); this.#disc.visible = this.#was.sun.visible;
  }
}
