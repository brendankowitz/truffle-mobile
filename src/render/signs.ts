/** What stands on a patch of the board for somebody to go by: a cloud of flies, and the outline of one that can be tapped. */
import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { HALF } from './layout';

export const INK = 0x231b18, PAPER = 0xf4eedd;
const HAZE = 0xe8d5a8, OCHRE = 0xe0a030, LEAF = 0x4f7a3a;

/**
 * Flies are gnats in a loose cloud: so many for every block that has any, so that nothing tells how much lies there. Each wanders its
 * own way and now and then breaks out. All of it follows from the time and the block, so a still picture is the same on every visit.
 */
const GNATS = 14, GNAT = 0x2d211b;
export const CLOUD = { w: 17, h: 10, up: 12 } as const;
export const swarm = (flies: Container, time: number, id: number): void => {
  flies.children.slice(-GNATS).forEach((fly, i) => {
    // Evenly strewn to begin with, by the golden angle, the block's own way round.
    const out = Math.sqrt((i + 0.5) / GNATS), round = i * 2.39996 + id * 1.3, t = time + id * 1.7, away = 1 + 0.6 * Math.max(0, Math.sin(t * 0.31 + i * 1.9)) ** 20;
    fly.position.set((Math.cos(round) * out * CLOUD.w + Math.sin(t * (1.6 + (i % 5) * 0.28) + i * 2.4) * 3.8) * away, (Math.sin(round) * out * CLOUD.h + Math.sin(t * (2 + (i % 4) * 0.31) + i * 1.1) * 2.6) * away);
  });
};
/** Makes the clouds of one board. The gnat and the haze are drawn once, for all of them. */
export function swarms(): (id: number) => Container {
  // A silhouette in one ink: a dot, and wings that are bumps on it. Behind the cloud a pale haze, without which dark ground would swallow it.
  const fly = new GraphicsContext().ellipse(-1.3, 0.3, 1.1, 0.75).ellipse(1.3, 0.3, 1.1, 0.75).ellipse(0, 0, 1.35, 1.85).fill(GNAT), haze = new GraphicsContext();
  for (const part of [1.4, 1.25, 1.1, 0.95, 0.8, 0.65]) haze.ellipse(0, 0, CLOUD.w * part, CLOUD.h * part).fill({ color: HAZE, alpha: 0.07 });
  return (id) => {
    const flies = new Container(); flies.addChild(new Graphics(haze));
    for (let i = 0; i < GNATS; i += 1) { const one = new Graphics(fly); one.scale.set([0.62, 0.77, 0.92][i % 3] ?? 1); one.rotation = i * 2.4; flies.addChild(one); }
    swarm(flies, 0, id);
    return flies;
  };
}

export function drawMark(mark: Graphics, { below, open, shut, marked, chosen, searched, focused, empty }: { readonly below: boolean; readonly open: boolean; readonly shut: boolean; readonly marked: boolean; readonly chosen: boolean; readonly searched: boolean; readonly focused: boolean; readonly empty: boolean }): void {
  const w = HALF.w - 2.5, h = HALF.h - 1.6, shape = [0, -h, w, 0, 0, h, -w, 0];
  mark.clear();
  // Dark turned earth under the word, so that it is not told by colour alone. What a job cannot be done on lies in the same shade.
  if (searched || shut) mark.poly(shape).fill({ color: INK, alpha: 0.5 });
  if (marked) {
    mark.poly(shape).fill({ color: OCHRE, alpha: 0.55 }).stroke({ color: INK, width: 3 }).poly(shape).stroke({ color: 0xffe2a0, width: 1.4 });
    mark.circle(0, 0, 10).fill(PAPER).stroke({ color: INK, width: 2 }).moveTo(-4.5, 0.5).lineTo(-1, 4).lineTo(5, -4).stroke({ color: LEAF, width: 3 });
  } else if (open) mark.poly(shape).fill({ color: PAPER, alpha: 0.3 }).stroke({ color: INK, width: 3.4 }).poly(shape).stroke({ color: PAPER, width: 1.8 });
  else if (chosen) mark.poly(shape).fill({ color: OCHRE, alpha: 0.4 }).stroke({ color: INK, width: 5 }).poly(shape).stroke({ color: 0xffe2a0, width: 2.6 });
  else if (below) mark.poly(shape).stroke({ color: 0x8a6a50, width: 1.2, alpha: 0.8 });
  else if (empty) mark.poly(shape).stroke({ color: INK, width: 1.2, alpha: 0.4 });
  if (focused) { const round = shape.map((one) => one * 1.12); mark.poly(round).stroke({ color: INK, width: 7 }).poly(round).stroke({ color: PAPER, width: 3.4 }); }
}
