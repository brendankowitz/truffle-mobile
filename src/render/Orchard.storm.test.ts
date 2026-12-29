/** Whether the rain of a storm meets the trees as they are drawn. */
import { Container, Sprite } from 'pixi.js';
import { expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { BACK_TO_FRONT, placeOf } from './layout';
import type { Shower, Stand } from './rain';

const { told } = vi.hoisted((): { told: { shower?: Shower } } => ({ told: {} }));
vi.mock('./rain', async (original) => { const real = await original<typeof import('./rain')>(); return { ...real, dropAt: (...by: Parameters<typeof real.dropAt>) => { told.shower = by[2]; return real.dropAt(...by); } }; });
vi.stubGlobal('Image', class { onload = (): void => undefined; crossOrigin = ''; complete = false; width = 768; height = 768; set src(_: string) { queueMicrotask(() => { this.onload(); }); } });
import { Art } from './art';
import { skyOf } from './Heavens';
import { Orchard, PLAIN } from './Orchard';

const FRAME = 1 / 32, AHEAD = 0.75;
const all = (of: Container): readonly Container[] => [of, ...of.children.flatMap((one) => all(one))];
/** The middle of a crown to the side, as the rain is told of it, for each block from the front to the back. */
const crowns = (ahead: number): readonly number[] => (told.shower?.ground?.stands(ahead) ?? []).slice(0, BACK_TO_FRONT.length).map(({ from, to }: Stand) => (from + to) / 2);

it('tells the rain of each tree as it stands, now and when a drop will land, also while the storm comes up', async () => {
  const state: GameState = newGame(7); state.season = 19; state.sky = 'storm'; for (const block of state.blocks) { block.tree = 'hazel'; block.stock = 'certified'; block.planted = 3; }
  const orchard = new Orchard(await Art.load(() => undefined, skyOf('winter')), 3); orchard.fit({ w: 390, h: 844, top: 90, bottom: 400, near: false });
  /** The same, from the trees as they are drawn: their middle in the picture, moved as Pixi moves it. */
  const drawn = (): readonly number[] => [...BACK_TO_FRONT].reverse().map((id) => {
    const at = placeOf(id), stand = all(orchard.view).find((one) => one.children.length === 2 && one.children[1] instanceof Sprite && one.children[1].visible && one.x === at.x && one.y === at.y), tree = stand?.children[1];
    if (stand === undefined || !(tree instanceof Sprite)) throw new Error('no tree');
    return at.x + (0.5 - tree.anchor.x) * tree.width * stand.scale.x + Math.tan(stand.skew.x) * (0.4 - tree.anchor.y) * tree.height * stand.scale.y;
  });
  const guessed: (readonly number[])[] = []; let most = 0;
  for (let i = 0; i < 15 / FRAME; i += 1) {
    orchard.draw(state, { ...PLAIN, evening: true }, FRAME); const now = drawn(), early = guessed[i - AHEAD / FRAME]; guessed.push(crowns(AHEAD));
    crowns(0).forEach((x, k) => { expect(x).toBeCloseTo(now[k] ?? NaN, 1); }); early?.forEach((x, k) => { expect(x).toBeCloseTo(now[k] ?? NaN, 1); });
    most = Math.max(most, ...now.map((x, k) => Math.abs(x - placeOf([...BACK_TO_FRONT].reverse()[k] ?? 0).x)));
  }
  expect(most).toBeGreaterThan(4);
});
