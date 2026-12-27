/** The orchard behind the title before there is a run: it grows up in a minute and a half, and begins again. It shows no lime, no water and no rings, so it gives no advice. */
import { BLOCKS, COMPANIONS, SEASONS, type Companion, type Season } from '@game/content';
import type { Sky } from '@game/state';
import { placeOf } from './layout';
import { showSun, type Sun } from './day';

/** One picture turning into another: `turn` is how much there is of `now`. Nothing at all is null. */
export interface Change<Picture> { readonly was: Picture; readonly now: Picture; readonly turn: number }
export interface Show { readonly season: Change<Season>; /** One for each block. */ readonly trees: readonly Change<string | null>[]; readonly sun: Sun; readonly sky: Sky; readonly who: Companion; /** Which size the trees of each block have, for the wind. */ readonly size: number }

/** The size of the trees in each season that is shown, from an autumn with bare ground to one with full trees. */
const SIZES = [null, 0, 0, 1, 1, 2, 2, 3, 3, 3, 3, 3, 3] as const;
/** Seconds in a season, and in one round. */
const LASTS = 7;
export const ROUND = LASTS * SIZES.length;
/** It opens in a summer with full trees. Where nothing moves it is always this golden evening. */
export const OPENS = LASTS * 7, STILL = LASTS * (SIZES.length - 0.4);
const seasonIn = (part: number): Season => SEASONS[(2 + part) % 4] ?? 'autumn';
function treeIn(part: number, id: number): string | null {
  const size = SIZES[part] ?? null;
  return size === null ? null : `${id % 3 === 1 ? 'oak' : 'hazel'}-${String(size)}-${seasonIn(part)}`;
}
/** Trees turn one after another, from the left, so that there is never a cut. */
const waits = (id: number): number => ((placeOf(id).x + 150) / 300) * 1.8;

/** `first` is who comes in the first round. The others follow in turn. */
export function showAt(time: number, first = 0): Show {
  const round = Math.floor(time / ROUND), into = time - round * ROUND, part = Math.min(SIZES.length - 1, Math.floor(into / LASTS)), since = into - part * LASTS, before = part === 0 ? SIZES.length - 1 : part - 1, turned = (late: number, takes: number): number => Math.max(0, Math.min(1, (since - late) / takes));
  return {
    season: { was: seasonIn(before), now: seasonIn(part), turn: turned(0, 2.4) },
    trees: Array.from({ length: BLOCKS }, (_, id) => ({ was: treeIn(before, id), now: treeIn(part, id), turn: turned(waits(id), 0.9) })),
    sun: showSun(into / ROUND), sky: seasonIn(part) === 'winter' ? 'frost' : 'fair', who: COMPANIONS[(round + first) % COMPANIONS.length] ?? 'mudge', size: SIZES[part] ?? 0,
  };
}
