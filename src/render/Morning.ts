/** A winter morning seen from above: the rows, the dog, and what the wind carries. */
import { Container, Graphics, Sprite, TilingSprite } from 'pixi.js';
import { FIELD, type Hunt, type Spot } from '@game/hunt';
import type { Tree } from '@game/content';
import { DOG_FRAMES, HEADINGS, type Art, type DogName } from './art';
import type { Point } from './layout';

const INK = 0x231b18, PAPER = 0xf4eedd;
interface Fleck { x: number; y: number; readonly size: number; readonly drift: number }

export class Morning {
  readonly view = new Container();
  readonly #art: Art; readonly #who: DogName;
  readonly #field = new Container(); readonly #things = new Container();
  readonly #ground: TilingSprite; readonly #marks = new Graphics(); readonly #air = new Graphics(); readonly #dog = new Sprite();
  readonly #flecks: Fleck[];
  #scale = 3.9;
  #room = { w: 390, h: 844, top: 0 };
  #time = 0; #heading = -Math.PI / 2; #frame = 0; #last: Spot;
  still = false;

  constructor(art: Art, hunt: Hunt, trees: Tree, who: DogName) {
    this.#art = art; this.#who = who; this.#last = { x: hunt.dog.x, y: hunt.dog.y };
    this.#ground = new TilingSprite({ texture: art.texture('hunt-ground'), width: 390, height: 844 }); this.#ground.tileScale.set(0.5);
    this.#flecks = Array.from({ length: 26 }, (_, i) => ({ x: (i * 37.7) % FIELD.w, y: (i * 61.3) % FIELD.h, size: 1 + (i % 3) * 0.5, drift: 6 + (i % 5) * 1.6 }));
    for (const { x, y } of hunt.trees) { const tree = art.sprite(`hunt-${trees}`); tree.position.set(x, y); tree.scale.set(0.34 / this.#scale); tree.zIndex = y; this.#things.addChild(tree); }
    this.#dog.anchor.set(0.5, 66 / 104); this.#things.sortableChildren = true; this.#things.addChild(this.#dog);
    this.#field.addChild(this.#marks, this.#things, this.#air); this.view.addChild(this.#ground, this.#field);
  }
  fit(w: number, h: number, top: number, bottom: number): void {
    this.#room = { w, h, top };
    const free = h - top - bottom; this.#scale = Math.min(w / FIELD.w, free / FIELD.h);
    this.#ground.width = w; this.#ground.height = h;
    this.#field.scale.set(this.#scale); this.#field.position.set((w - FIELD.w * this.#scale) / 2, top + (free - FIELD.h * this.#scale) / 2);
    for (const child of this.#things.children) if (child !== this.#dog) child.scale.set(0.36 / 3.9);
    this.#dog.scale.set(0.56 / 3.9);
  }
  toField({ x, y }: Point): Spot { const { position } = this.#field; return { x: (x - position.x) / this.#scale, y: (y - position.y) / this.#scale }; }

  draw(hunt: Hunt, lead: Spot | null, seconds: number): void {
    this.#time += seconds;
    const { dog } = hunt, moved = Math.sqrt((dog.x - this.#last.x) ** 2 + (dog.y - this.#last.y) ** 2); this.#last = { x: dog.x, y: dog.y };
    if (moved > 0.01) { const want = Math.atan2(dog.dy, dog.dx), off = Math.atan2(Math.sin(want - this.#heading), Math.cos(want - this.#heading)); this.#heading += off * Math.min(1, seconds * 9); }
    // Legs go as fast as the ground does. A tail goes as fast as the nose is sure.
    this.#frame += dog.mood === 'trot' ? moved * 0.55 : dog.mood === 'sniff' ? seconds * (5 + 16 * hunt.scent) : seconds * (dog.mood === 'dig' ? 9 : 5);
    this.#dog.texture = this.#art.dog(this.#who, dog.mood, (this.#heading / (Math.PI * 2)) * HEADINGS, Math.floor(this.#frame) % DOG_FRAMES[dog.mood]);
    this.#dog.position.set(dog.x, dog.y); this.#dog.zIndex = dog.y;
    this.#marks.clear();
    for (const { x, y, found } of hunt.truffles) if (found) this.#marks.ellipse(x, y, 3.4, 2.2).fill(0x4a3326).stroke({ color: INK, width: 0.5 });
    if (lead !== null && dog.mood !== 'sit') this.#marks.moveTo(dog.x, dog.y - 3).quadraticCurveTo((dog.x + lead.x) / 2, (dog.y + lead.y) / 2 + 4, lead.x, lead.y).stroke({ color: INK, width: 0.7, alpha: 0.75 }).circle(lead.x, lead.y, 5).stroke({ color: PAPER, width: 1 }).circle(lead.x, lead.y, 5.7).stroke({ color: INK, width: 0.4 });
    if (dog.mood === 'sit') { const p = 0.5 + 0.5 * Math.sin(this.#time * 5); this.#marks.circle(dog.x, dog.y - 1, 11 + (this.still ? 0 : p * 2)).stroke({ color: PAPER, width: 1.4 }).circle(dog.x, dog.y - 1, 12.4 + (this.still ? 0 : p * 2)).stroke({ color: INK, width: 0.5 }); }
    this.#air.clear();
    if (this.still) return;
    for (const fleck of this.#flecks) {
      fleck.x += hunt.wind.x * fleck.drift * seconds; fleck.y += hunt.wind.y * fleck.drift * seconds;
      if (fleck.x > FIELD.w + 4) fleck.x = -4; if (fleck.x < -4) fleck.x = FIELD.w + 4; if (fleck.y > FIELD.h + 4) fleck.y = -4;
      const wave = Math.sin(this.#time * 1.4 + fleck.x * 0.2) * 1.2, long = 3 + fleck.size * 2;
      this.#air.moveTo(fleck.x, fleck.y + wave).quadraticCurveTo(fleck.x + hunt.wind.x * long * 0.5, fleck.y + wave - 1, fleck.x + hunt.wind.x * long, fleck.y + wave + hunt.wind.y * long).stroke({ color: 0xffffff, width: 0.45, alpha: 0.75 });
    }
  }
  get size(): { readonly w: number; readonly h: number } { return this.#room; }
}
