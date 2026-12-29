/** The farm stand, and what stands on the two places beside the orchard. Until there is a picture of a thing it is drawn by hand. */
import { Container, Graphics, Sprite } from 'pixi.js';
import { FARM, seasonOf, type Thing } from '@game/content';
import { isGrown } from '@game/farm';
import type { GameState } from '@game/state';
import type { Art } from './art';
import { FRAMES } from './framed';
import { BESIDE } from './layout';

const INK = 0x231b18, PAPER = 0xf6eeda, WOOD = 0xb98a5a, DARK = 0x8a6240, RED = 0xc5452f, HONEY = 0xdd8f1f, LEAF = 0x8fa95c, LINE = { color: INK, width: 1.6, join: 'round' } as const;
const BOXES = [0xf3e6c4, 0xa9c6c4, 0xefcf7c] as const;
/** By their names, as the pictures are called. */
const DRAWN: Readonly<Record<string, (to: Graphics) => void>> = {
  'farm-stand-empty': (to) => { stand(to); },
  'farm-stand-goods': (to) => { stand(to); for (const x of [-15, -7, 1]) to.roundRect(x, -23, 6, 8, 2).fill(HONEY).stroke({ ...LINE, width: 1.1 }); to.rect(11, -22, 8, 6).fill(PAPER).stroke({ ...LINE, width: 1.1 }); },
  'farm-hive-1': (to) => { hive(to, 1); }, 'farm-hive-2': (to) => { hive(to, 2); }, 'farm-hive-3': (to) => { hive(to, 3); },
  'farm-trough': (to) => { to.poly([-14, -6, 14, -6, 11, 4, -11, 4]).fill(0x9aa5a6).stroke(LINE).ellipse(0, -6, 13, 3).fill(0x79aebd).stroke({ ...LINE, width: 1.1 }); },
  'farm-sheep-graze-left': (to) => { to.moveTo(-6, -2).lineTo(-6, 5).moveTo(6, -2).lineTo(6, 5).stroke({ color: 0x7d6a58, width: 2.4 }).ellipse(0, -6, 11, 7.5).fill(PAPER).stroke(LINE).ellipse(-12, -1, 4, 5).fill(0xe4d3ba).stroke({ ...LINE, width: 1.3 }); },
  'farm-shelter-young': (to) => { for (const x of [-20, 0, 20]) to.moveTo(x, 2 - x * 0.62).lineTo(x, -12 - x * 0.62).stroke({ color: DARK, width: 2 }).ellipse(x, -15 - x * 0.62, 5, 8).fill(LEAF).stroke(LINE); },
  'farm-shelter-grown': (to) => { for (const x of [20, 0, -20]) to.moveTo(x, 2 - x * 0.62).lineTo(x, -16 - x * 0.62).stroke({ color: DARK, width: 3 }).ellipse(x, -28 - x * 0.62, 11, 20).fill(LEAF).stroke(LINE); },
  'farm-pegs': (to) => { to.moveTo(-18, 6).quadraticCurveTo(0, 2, 18, -16).stroke({ color: PAPER, width: 1.6 }); for (const [x, y] of [[-18, 10], [18, -12]] as const) to.rect(x - 1.8, y - 11, 3.6, 13).fill(WOOD).stroke({ ...LINE, width: 1.2 }); },
};
function stand(to: Graphics): void {
  to.rect(-20, -36, 3, 40).rect(17, -36, 3, 40).fill(DARK).stroke({ ...LINE, width: 1 }).rect(-22, -15, 44, 17).fill(WOOD).stroke(LINE).rect(-24, -18, 48, 4).fill(0xdcb98a).stroke(LINE);
  for (let i = 0; i < 6; i += 1) to.poly([-20 + i * 6.7, -44, -13.3 + i * 6.7, -44, -12 + i * 8, -32, -24 + i * 8 + 4, -32]).fill(i % 2 ? PAPER : RED);
  to.poly([-20, -44, 20, -44, 28, -32, -24, -32]).stroke(LINE);
}
function hive(to: Graphics, boxes: number): void {
  for (let i = 0; i < boxes; i += 1) to.rect(-12, -8 - i * 9, 24, 9).fill(BOXES[i] ?? PAPER).stroke(LINE).rect(-3, -5 - i * 9, 6, 2).fill(INK);
  to.rect(-14, -4 - boxes * 9 + 1, 28, 4).fill(0xa4abab).stroke(LINE).rect(-9, 1, 18, 2).fill(INK);
}

interface Spot { readonly at: Container; readonly bees: Graphics; shown: string }
/** The pictures of a thing, and where each lies about the middle of its place. */
function picturesOf(state: GameState, what: Thing | null): readonly (readonly [name: string, x: number, y: number])[] {
  switch (what) {
    case null: return [['farm-pegs', 0, 0]];
    case 'hives': return [[`farm-hive-${state.farm.boxes}`, 0, 0]];
    case 'sheep': return [['farm-trough', 12, -9], ['farm-sheep-graze-left', -4, -2], ['farm-sheep-graze-left', -15, 9]];
    case 'shelter': return [[isGrown(state) ? 'farm-shelter-grown' : 'farm-shelter-young', 0, 0]];
  }
}
export class Beside {
  readonly view = new Container();
  readonly #art: Art; readonly #spots: readonly Spot[];
  constructor(art: Art) {
    this.#art = art;
    this.#spots = BESIDE.map(({ x, y }) => { const all = new Container(), at = new Container(), bees = new Graphics(); all.position.set(x, y); all.addChild(at, bees); return { all, at, bees, shown: '' }; }).map(({ all, ...spot }) => { this.view.addChildAt(all, 0); return spot; });
  }
  draw(state: GameState, { shown, below, still, time }: { readonly shown: boolean; readonly below: boolean; readonly still: boolean; readonly time: number }): void {
    this.view.visible = shown; this.view.alpha = below ? 0.35 : 1;
    if (!shown) return;
    const { places, jars } = state.farm, early = state.season < FARM.from, goods = jars > 0 || Object.keys(state.wild.photos).length > 0;
    this.#spots.forEach((spot, i) => {
      const place = i === 0 ? null : places[i - 1] ?? null, what = place?.what ?? null;
      this.#dress(spot, i === 0 ? [[goods ? 'farm-stand-goods' : 'farm-stand-empty', 0, 0]] : early ? [] : picturesOf(state, what));
      // Few of them in winter, and none where nothing may move.
      spot.bees.clear();
      if (what !== 'hives' || still) return;
      const bees = seasonOf(state.season) === 'winter' ? 1 : 6;
      for (let bee = 0; bee < bees; bee += 1) { const t = time * (0.9 + bee * 0.13) + bee * 2.1; spot.bees.circle(Math.sin(t) * (8 + bee * 2), -14 + Math.sin(t * 1.7 + bee) * 9, 1.1); }
      spot.bees.fill(INK);
    });
  }
  #dress(spot: Spot, pictures: ReturnType<typeof picturesOf>): void {
    const names = JSON.stringify(pictures);
    if (names === spot.shown) return;
    spot.shown = names;
    for (const old of spot.at.removeChildren()) old.destroy();
    for (const [name, x, y] of pictures) {
      const one = Object.hasOwn(FRAMES, name) ? this.#art.dress(new Sprite(), name) : new Graphics();
      if (one instanceof Graphics) DRAWN[name]?.(one);
      one.position.set(x, y); spot.at.addChild(one);
    }
  }
}
