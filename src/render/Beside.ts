/** The farm stand, and what stands on the two places beside the orchard. */
import { Container, Graphics, Sprite } from 'pixi.js';
import { FARM, seasonOf, type Thing } from '@game/content';
import { isGrown } from '@game/farm';
import type { GameState } from '@game/state';
import type { Art } from './art';
import { sheepAt } from './flock';
import { BESIDE, HALF } from './layout';

const INK = 0x231b18, PAPER = 0xf6eeda, WOOD = 0xb98a5a;
/** The trough is a little up the strip, and the sheep have the rest. */
const TROUGH = 0.25;
/** Two pegs and a string, where there is room for something. */
function pegs(): Graphics {
  const to = new Graphics().moveTo(-18, 6).quadraticCurveTo(0, 2, 18, -16).stroke({ color: PAPER, width: 1.6 });
  for (const [x, y] of [[-18, 10], [18, -12]] as const) to.rect(x - 1.8, y - 11, 3.6, 13).fill(WOOD).stroke({ color: INK, width: 1.2, join: 'round' });
  return to;
}
interface Spot { readonly all: Container; readonly thing: Sprite; readonly pegs: Graphics; readonly sheep: readonly Sprite[]; readonly bees: Graphics }
const pictureOf = (state: GameState, what: Thing): string => (what === 'hives' ? `farm-hive-${state.farm.boxes}` : what === 'sheep' ? 'farm-trough' : `farm-shelter-${isGrown(state) ? 'grown' : 'young'}`);
export class Beside {
  readonly view = new Container({ label: 'beside' });
  readonly #art: Art; readonly #spots: readonly Spot[];
  constructor(art: Art) {
    this.#art = art;
    this.#spots = BESIDE.map(({ x, y }) => { const all = new Container(), spot = { all, thing: new Sprite(), pegs: pegs(), sheep: [new Sprite(), new Sprite()], bees: new Graphics() }; all.position.set(x, y); all.addChild(spot.pegs, spot.thing, ...[...spot.sheep].reverse(), spot.bees); return spot; });
    // The nearest is drawn last.
    this.view.addChild(...this.#spots.map(({ all }) => all).reverse());
  }
  draw(state: GameState, { shown, faint, still, time }: { readonly shown: boolean; /** While somebody looks at the blocks themselves, some of which lie behind it. */ readonly faint: boolean; readonly still: boolean; readonly time: number }): void {
    this.view.visible = shown; this.view.alpha = faint ? 0.35 : 1;
    if (!shown) return;
    const { places, jars } = state.farm, goods = jars > 0 || Object.keys(state.wild.photos).length > 0;
    this.#spots.forEach(({ thing, pegs, sheep, bees }, i) => {
      const what = i === 0 ? null : places[i - 1]?.what ?? null, along = what === 'sheep' ? TROUGH : 0;
      pegs.visible = i > 0 && what === null && state.season >= FARM.from; thing.visible = i === 0 || what !== null;
      if (thing.visible) { this.#art.dress(thing, what === null ? `farm-stand-${goods ? 'goods' : 'empty'}` : pictureOf(state, what)); thing.position.set(along * HALF.w, -along * HALF.h); }
      sheep.forEach((one, which) => { one.visible = what === 'sheep'; if (!one.visible) return; const { picture, along: on } = sheepAt(which === 0 ? 0 : 1, time); this.#art.dress(one, picture); one.position.set(on * HALF.w, -on * HALF.h); });
      // Few of them in winter, and none where nothing may move.
      bees.clear();
      if (what !== 'hives' || still) return;
      for (let bee = 0; bee < (seasonOf(state.season) === 'winter' ? 1 : 6); bee += 1) { const t = time * (0.9 + bee * 0.13) + bee * 2.1; bees.circle(Math.sin(t) * (8 + bee * 2), -14 + Math.sin(t * 1.7 + bee) * 9, 1.1); }
      bees.fill(INK);
    });
  }
}
