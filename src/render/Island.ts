/** One evening on the island that smells of cabbage. It shows what `seen` tells, and never changes it. Only the build with the island in it has this file: see `src/app/apart.ts`. */
import { Container, Graphics, Sprite, Texture } from 'pixi.js';
import type { Buried, Seen, Side } from '@game/island';
import { HALF, BACK_TO_FRONT, fitOf, placeOf, spotIn, type Point, type Room, type Spot } from './layout';
import { lay, type DogName } from './art';
import { FRAMES, kindOf, type Kind } from './framed';
import { skyFit } from './Heavens';
import { CLOUD, drawMark, INK, PAPER, swarm, swarms } from './signs';
import { give, take } from './store';
import { urlOf } from './urls';

const URLS = import.meta.glob<string>('../../design/art/cabbage-*.webp', { eager: true, query: '?url', import: 'default' });
/** Its own pictures go without the first part of their names, and the others are those of the orchards. */
const OWN = ['land', 'fence-back', 'sky-back', 'hills', 'patch-1', 'hole-1', 'spade-1', 'steam', 'gust', 'puffins-left', 'puffins-ahead', 'puffins-right'], SHARED = ['tile-planted', 'brule', 'fence-front', 'fence-gate-shut'];
const LOOKS: Readonly<Record<Side, string>> = { left: 'puffins-left', middle: 'puffins-ahead', right: 'puffins-right' };
const POT = { x: -117.6, y: -74.9 }, WALL = { x: 152, y: -73.8 }, BESIDE_THE_POT = { x: -152, y: -31.7 };
const KINDS: Readonly<Record<string, Kind>> = { steam: { fine: 2, x: 18, y: 159 }, gust: { fine: 2, x: 18, y: 119 }, puffins: { fine: 3, x: 62, y: 72 }, lie: { fine: 2, x: 26, y: 36 } };
const kind = (name: string): Kind => KINDS[/^[a-z]+/.exec(name)?.[0] ?? ''] ?? kindOf(name);
const addressOf = (name: string): string => URLS[`../../design/art/cabbage-${name}.webp`] ?? urlOf(name);
const frameOf = (name: string): readonly number[] => FRAMES[`cabbage-${name}`] ?? FRAMES[name] ?? [0, 0, 1, 1];

/** What there is to see, and what the player is doing with it. */
export interface Sight {
  readonly seen: Seen;
  /** Whether the wind may carry flies farther than one patch. */
  readonly gust: boolean;
  /** Where everything lay, once the field is over. */
  readonly answer: readonly Buried[] | null;
  readonly chosen: number | null;
  /** The patches that the signs on the chosen one speak of. */
  readonly spoken: readonly number[];
  /** The patch that the keys are on. */
  readonly focused: number | null;
}
interface Patch { readonly plant: Sprite; readonly spoken: Graphics; readonly ring: Sprite; readonly bare: Graphics; readonly haze: Graphics; readonly flies: Container; readonly found: Graphics; readonly mark: Graphics }

/** The ring goes round all five cabbages of a patch, on the turf between them and those next door. */
const RING = { w: HALF.w * 0.8, h: HALF.h * 0.8, wide: 1.12 } as const, STRAW = 0xf0c886;
/** What a sign speaks of: a light on the turf with a thin edge, quieter than the frame of the patch that is chosen. */
const light = (): Graphics => { const w = HALF.w - 4, h = HALF.h - 2.5; return new Graphics().poly([0, -h, w, 0, 0, h, -w, 0]).fill({ color: PAPER, alpha: 0.34 }).stroke({ color: PAPER, width: 1.6, alpha: 0.95 }); };
/** A paler haze under the flies than in an orchard, as here they often stand over the brown of a ring. */
const mist = (): Graphics => { const one = new Graphics(); for (const part of [1.3, 1.15, 1, 0.85, 0.7]) one.ellipse(0, 0, CLOUD.w * part, CLOUD.h * part).fill({ color: PAPER, alpha: 0.13 }); return one; };
/** How high above the middle of the field the steam reaches. */
const STEAM = 228;
/** Where the way from the middle of a ring to `from` crosses it. */
const edgeOf = ({ x, y }: Point, from: Point): Point => { const a = from.x - x, b = from.y - y, far = Math.sqrt((a / RING.w) ** 2 + (b / RING.h) ** 2); return { x: x + a / far, y: y + b / far }; };
/** One truffle, as it lies beside its hole or under the turf. */
const truffle = (on: Graphics, x: number, y: number, size = 1): Graphics => on.ellipse(x, y, 8 * size, 6.4 * size).fill(PAPER).ellipse(x, y, 6.2 * size, 4.9 * size).fill(INK).circle(x - 2.2 * size, y - 1.4 * size, 1 * size).circle(x + 1.6 * size, y - 1.9 * size, 0.9 * size).circle(x + 0.2 * size, y + 1.2 * size, 1 * size).fill(0x7a6152);

export class Island {
  readonly view = new Container();
  readonly #textures: ReadonlyMap<string, Texture>;
  readonly #sky = new Container(); readonly #world = new Container();
  readonly #steam = new Sprite(); readonly #puffins = new Sprite(); readonly #companion: Sprite; readonly #lines = new Graphics();
  readonly #patches: Patch[] = [];
  #room: Room = { w: 390, h: 844, top: 0, bottom: 0, near: true };
  #drawn = { x: 0, y: 0, scale: 1 };
  #time = 0; #shown = '';
  still = false;

  /** Fetches the pictures. If one cannot be had, it says so at once, and gives back the others, also those that are still on their way. `who` lies beside the pot. */
  static async load(who: DogName): Promise<Island> {
    const coming = [...OWN, ...SHARED, `lie-${who}`].map((name) => ({ name, one: take(addressOf(name)) }));
    try { return new Island(new Map(await Promise.all(coming.map(async ({ name, one }) => [name, await one] as const))), who); }
    catch (error) { for (const { name, one } of coming) one.then(() => give([addressOf(name)])).catch(() => undefined); throw error; }
  }
  /** Goes for good, with its pictures. */
  async close(): Promise<void> { this.view.destroy({ children: true }); await give([...this.#textures.keys()].map(addressOf)); }

  private constructor(textures: ReadonlyMap<string, Texture>, who: DogName) {
    this.#textures = textures;
    const sea = new Sprite(this.#texture('hills')), [left = 0, top = 0] = frameOf('hills'), tiles = new Container(), lights = new Container(), floor = new Container(), plants = new Container(), hazes = new Container(), marks = new Container(), clouds = new Container(), newSwarm = swarms();
    sea.position.set(left, top); this.#sky.addChild(new Sprite(this.#texture('sky-back')), sea);
    for (const id of BACK_TO_FRONT) {
      const { x, y } = placeOf(id), tile = this.#sprite('tile-planted'), ring = this.#sprite('brule'), bare = new Graphics(), plant = this.#sprite('patch-1'), mark = new Graphics(), found = new Graphics(), flies = newSwarm(id), haze = mist(), spoken = light();
      ring.scale.set(ring.scale.x * RING.wide);
      for (const [color, width] of [[INK, 5.4], [STRAW, 3]] as const) bare.ellipse(0, 0, RING.w, RING.h).stroke({ color, width });
      for (const [one, name] of [[tile, 'tile'], [spoken, 'spoken'], [ring, 'ring'], [plant, 'plant'], [mark, 'mark'], [haze, 'haze'], [flies, 'flies'], [found, 'found']] as const) one.label = `${name}-${String(id)}`;
      for (const one of [tile, spoken, ring, bare, plant, mark, found]) one.position.set(x, y);
      for (const one of [haze, flies]) one.position.set(x, y - CLOUD.up);
      tiles.addChild(tile); lights.addChild(spoken); floor.addChild(ring, bare); hazes.addChild(haze); plants.addChild(plant); marks.addChild(mark, found); clouds.addChild(flies);
      this.#patches[id] = { plant, spoken, ring, bare, haze, flies, found, mark };
    }
    this.#companion = this.#sprite(`lie-${who}`); this.#companion.position.copyFrom(BESIDE_THE_POT); this.#steam.position.copyFrom(POT); this.#puffins.position.copyFrom(WALL);
    this.#steam.label = 'steam'; this.#puffins.label = 'puffins'; this.#companion.label = 'companion'; this.#lines.label = 'lines';
    this.#world.addChild(this.#sprite('land'), this.#sprite('fence-back'), this.#steam, this.#companion, tiles, lights, floor, plants, this.#sprite('fence-front'), this.#sprite('fence-gate-shut'), hazes, marks, this.#lines, clouds, this.#puffins);
    this.view.addChild(this.#sky, this.#world);
    this.#world.onRender = () => { this.#drawn = { x: this.#world.x, y: this.#world.y, scale: this.#world.scale.x }; };
  }
  #texture(name: string): Texture { return this.#textures.get(name) ?? Texture.EMPTY; }
  #dress(sprite: Sprite, name: string): Sprite { return lay(sprite, this.#texture(name), frameOf(name), kind(name)); }
  #sprite(name: string): Sprite { return this.#dress(new Sprite(), name); }

  /** The patches are always there to be tapped. */
  fit(room: Room): void {
    this.#room = { ...room, near: true, frame: null };
    const land = fitOf(this.#room), sky = skyFit(this.#room), { h, top, bottom } = this.#room;
    // Lower than an orchard where it can be, as the steam goes up from the pot: until all of that is under the top, or the lowest patch comes to the panel.
    const y = Math.max(land.y, top + Math.min(h - top - bottom - 4 - 4.5 * HALF.h * land.scale, STEAM * land.scale));
    this.#world.scale.set(land.scale); this.#world.position.set(land.x, y); this.#sky.scale.set(sky.scale); this.#sky.position.set(sky.x, sky.y);
  }
  toLand({ x, y }: Point): Point { const { x: left, y: top, scale } = this.#drawn; return { x: (x - left) / scale, y: (y - top) / scale }; }
  spotOf(id: number): Spot { const { x, y, scale } = this.#world; return spotIn({ x, y, scale: scale.x }, this.#room, id); }

  draw(sight: Sight, seconds: number): void {
    this.#time = this.still ? 0 : this.#time + seconds;
    const shown = JSON.stringify(sight); if (shown !== this.#shown) { this.#shown = shown; this.#show(sight); }
    for (const [id, { flies }] of this.#patches.entries()) if (flies.visible) swarm(flies, this.#time, id);
    // The steam sways about the pot, and whoever lies there breathes. Everything else stands still, so that nothing draws the eye but what tells something.
    this.#steam.skew.x = Math.sin(this.#time * 0.7) * 0.025; this.#companion.scale.y = this.#companion.scale.x * (1 + Math.sin(this.#time * 1.6) * 0.012);
  }
  #show({ seen: { holes, rings, flies, puffins }, gust, answer, chosen, spoken, focused }: Sight): void {
    this.#dress(this.#steam, gust ? 'gust' : 'steam');
    this.#puffins.visible = puffins !== null; if (puffins !== null) this.#dress(this.#puffins, LOOKS[puffins]);
    const swarmsAt = answer === null ? flies : answer.map((one) => one.flies);
    for (const [id, patch] of this.#patches.entries()) {
      const hole = holes.find(({ at }) => at === id);
      this.#dress(patch.plant, hole === undefined ? 'patch-1' : hole.by === 'you' ? 'hole-1' : 'spade-1');
      patch.spoken.visible = id !== chosen && spoken.includes(id);
      patch.ring.visible = rings.includes(id); patch.bare.visible = patch.ring.visible; patch.flies.visible = swarmsAt.includes(id); patch.haze.visible = patch.flies.visible;
      // That haze lies over the lines of the answer, and the other one under them.
      const [haze] = patch.flies.children; if (haze !== undefined) haze.visible = answer === null;
      // It lies beside its hole once it is out, and at the end where the lines begin.
      patch.found.clear(); if (hole?.truffle === true && hole.torn !== null && answer === null) truffle(patch.found, 0, 11);
      drawMark(patch.mark, { below: false, open: false, shut: false, marked: false, chosen: chosen === id, searched: false, focused: focused === id, empty: false });
    }
    this.#answer(answer ?? [], holes.map(({ at }) => at));
  }
  /** From each truffle a band to its ring, in the colour of the ring, and a thin pale bow to its flies, out over the sea behind the puffins where they went there. */
  #answer(answer: readonly Buried[], dug: readonly number[]): void {
    const lines = this.#lines; lines.clear();
    for (const { at, ring } of answer) if (ring !== at) { const from = placeOf(at), to = edgeOf(placeOf(ring), from); for (const [color, width] of [[INK, 8], [STRAW, 4.6]] as const) lines.moveTo(from.x, from.y).lineTo(to.x, to.y).stroke({ color, width, cap: 'round' }); }
    for (const { at, flies } of answer) {
      const from = placeOf(at), up = flies === null ? { x: from.x + 2 * HALF.w, y: from.y - 2 * HALF.h } : placeOf(flies), to = { x: up.x, y: up.y - CLOUD.up };
      for (const [color, width] of [[INK, 4.4], [PAPER, 2.2]] as const) lines.moveTo(from.x, from.y).quadraticCurveTo((from.x + to.x) / 2 - 8, (from.y + to.y) / 2 - 30, to.x, to.y).stroke({ color, width, cap: 'round' });
    }
    for (const { at } of answer) { const { x, y } = placeOf(at); truffle(lines, x, y, dug.includes(at) ? 1 : 1.5); }
  }
}
