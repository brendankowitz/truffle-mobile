/** Where the blocks lie on the picture of the land. Kept apart from Pixi, so that it can be tested. */
import { ACROSS, ALONG, BLOCKS, GROUND, type PlaceId } from '@game/content';
import type { Block } from '@game/state';

export interface Point { readonly x: number; readonly y: number }
/** The screen, how much of it is covered at the top and at the bottom, and whether the blocks are there to be tapped. */
export interface Room { readonly w: number; readonly h: number; readonly top: number; readonly bottom: number; readonly near: boolean; /** What of the bottom goes with the tile that stands in for the farm stand, where that is shown. */ readonly spare?: number; /** The opening that the land has to lie in, as on the title. */ readonly frame?: Frame | null }
export interface Frame extends Point { readonly w: number; readonly h: number }
/** Half a block on the board, in pixels of the picture. */
export const HALF = { w: 42, h: 26 } as const;
export const SLAB = { w: 486, h: 440 } as const;
/** The corners of the grass on the slab, from the back clockwise. */
export const GRASS: readonly number[] = [18, -150, 239, -12, -21, 149, -239, 12];
/** All the blocks together, from corner to corner. */
export const BOARD = { w: (ACROSS + ALONG) * HALF.w, h: (ACROSS + ALONG) * HALF.h } as const;
/** How high a block has to be on the screen for a thumb, with a hair to spare. It is always wider than that. */
const THUMB = 44.5;
/** What is left free between the blocks and whatever is round them, and how far the trees at the back stand up above their blocks, in pixels of the picture. */
const GAP = 4, CROWN = 46;

/**
 * Where the land goes on a screen, between what covers the top of it and the bottom: its middle and its scale. All of
 * the slab, if a thumb can then hit a block. If not, and if blocks are there to be hit (`near`), the edges of the slab
 * run off the screen, but never a block: where even that is too little room, the blocks are as large as they can be.
 */
export function fitOf({ w, h, top, bottom, near, frame }: Room): Point & { readonly scale: number } {
  // All of the land, from the trees at the back to the tip in front, and more sky than earth where there is room. app.css lays the flat pictures of `.scene` down by the same numbers.
  if (frame !== undefined && frame !== null) { const scale = Math.min(frame.w / 500, frame.h / 428); return { x: frame.x + frame.w / 2, y: frame.y + Math.min(frame.h * 0.55 - 6 * scale, frame.h - 214 * scale), scale }; }
  const free = Math.max(80, h - top - bottom), whole = Math.min(w / SLAB.w, Math.max(120, free) / (SLAB.h - 40), 1.9), most = Math.min((w - 2 * GAP) / BOARD.w, (free - 2 * GAP) / BOARD.h);
  const scale = near ? Math.max(whole, Math.min(most, THUMB / (2 * HALF.h))) : whole, half = (BOARD.h / 2) * scale;
  // What room is left over goes to the trees at the back and the button up there, before the bare earth in front.
  return { x: w / 2, y: top + Math.max(free / 2, Math.min(free - GAP - half, CROWN * scale + half)), scale };
}

export function placeOf(id: number): Point {
  const x = (id % ACROSS) - (ACROSS - 1) / 2, y = (ALONG - 1) / 2 - Math.floor(id / ACROSS);
  return { x: (x + y) * HALF.w, y: (x - y) * HALF.h };
}
/** How many dressings of this kind a block has in all, and how many of them it can still have. None where that kind may not go. A season takes one kind of lime once, and the count starts again in spring, so no more are left than there are seasons to come. */
export function limeOn({ tree, doses, topped, limed }: Block, job: 'lime' | 'top', season: number): { readonly of: number; readonly left: number } {
  if ((tree === null) !== (job === 'lime')) return { of: 0, left: 0 };
  if (job === 'lime') return { of: GROUND.doses, left: Math.max(0, GROUND.doses - doses) };
  return { of: GROUND.topUps, left: Math.max(0, Math.min(GROUND.topUps - topped, 4 - (season % 4) - (limed ? 1 : 0))) };
}
/** The block under a point of the picture, or null beside them all. */
export function blockAt({ x, y }: Point): number | null {
  const a = x / HALF.w, b = y / HALF.h, across = Math.round((a + b) / 2 + (ACROSS - 1) / 2), along = Math.round((ALONG - 1) / 2 - (a - b) / 2);
  if (across < 0 || across >= ACROSS || along < 0 || along >= ALONG) return null;
  return along * ACROSS + across;
}
/** Where a label for a point goes on a screen `w` wide: this much of its own width to the left of it. At the edges it leans inwards, so it never leaves the screen. */
export const leanOf = (x: number, w: number): number => Math.max(0, Math.min(1, x / w));
/** How high a label is with large text and its gap, and how far down the button under the header reaches. */
const LABEL = 46, BUTTON = 56;
/** Whether the label of a block goes under it, for the room there is above the block and beneath it. Above it would lie over the header or the button there. Without any room beneath, only the header counts. */
export const goesUnder = (above: number, beneath: number): boolean => above < LABEL || (above < LABEL + BUTTON && beneath >= LABEL);
/** Where a block is on the screen: its middle, how far it is from there to its top corner, and whether its label goes under it. */
export interface Spot extends Point { readonly up: number; readonly under: boolean }
export function spotIn({ x, y, scale }: Point & { readonly scale: number }, { h, top, bottom }: Room, id: number): Spot {
  const at = placeOf(id), mid = y + at.y * scale, up = HALF.h * scale;
  return { x: x + at.x * scale, y: mid, up, under: goesUnder(mid - up - top, h - bottom - mid - up) };
}
/** The three pictures of roots are white. This is which one, and in what colour, for a share of black truffle in percent. */
export const rootsOf = (share: number): { readonly name: string; readonly tint: number } => (share < 34 ? { name: 'roots-0', tint: 0xd9b98a } : share < 62 ? { name: 'roots-1', tint: 0xc7cf7a } : { name: 'roots-2', tint: 0x9fd27a });
/** From the back to the front, so that nearer trees are drawn over those behind. */
export const BACK_TO_FRONT: readonly number[] = Array.from({ length: BLOCKS }, (_, id) => id).sort((a, b) => placeOf(a).y - placeOf(b).y);
/** Names as on Dr Pip's map: a letter for the row and a number along it. */
export const nameOf = (id: number): string => `${'ABCDE'[Math.floor(id / ACROSS)] ?? '?'}${(id % ACROSS) + 1}`;
/** How large a wild animal is on the land, which is also what a finger has to hit, and how high its name is above it. Both in pixels of the screen. */
export const PERCH = { size: 50, name: 26 } as const;
export interface Perch extends Point { readonly named: boolean; /** How large the land is there. */ readonly scale: number; /** How much room there is between it and the header. */ readonly above: number }
/** The post that holds up the branch of a bird: how wide it is, how far its foot is in front of the bird's place, and how far its top is behind it, where the branch lies across. The bird is drawn a little lower with it than what a finger hits. In pixels of the screen, as 4 by 5 like its picture, and all of it on the grass. */
export const POST = { wide: 14, foot: 11, under: 6.5, drop: 4 } as const;
/** How far the long ones are drawn to the right and down from what a finger hits, as a tail or a rump would hang over the edge of the land. That cannot move with them, or it would cover a block. The quenda's nose is at the fence already, so it goes less far. In pixels of the screen. */
export const TAIL = { kangaroo: { right: 6, down: 6 }, quenda: { right: 3, down: 2.5 } } as const;
/** How far down whoever stands on the ground is drawn at Plenty: the edge of the land is drawn lower there than elsewhere, and on a small screen they would stand beside it. */
export const DIP = 4;
/** The same at Gisborne, Manjimup and Quercy. The smaller the land is on the screen, the nearer to its edge they stand: by 9 pixels on the smallest phone, by 2 or 3 on most, and not at all on a tablet. */
export const dipOf = (scale: number): number => Math.max(0, Math.min(10, (0.9 - scale) * 55));
/** How much further down the wide ones are drawn: the edge goes down to the left, and the tuft by the deer and the foot of the second duck would still be past it. And how far at most in all, or the tuft by the ducks would be on the fence of a small screen. In pixels of the screen. */
const WIDE: Readonly<Record<string, { readonly more: number; readonly most: number }>> = { deer: { more: 4, most: 14 }, shelduck: { more: 4, most: 8 } };
/** What is seen of the harrier on the land of Manjimup: the grass round its post is wider than the strip between the edge and the rails, so that of its two ends nothing is shown. As shares of its picture, for CSS. */
export const TUFT = 'polygon(0 0, 100% 0, 100% 58%, 70% 66%, 66% 84%, 63% 100%, 34% 100%, 30% 84%, 26% 72%, 20% 62%, 0 58%)';
/** How far to the right and down from what a finger hits an animal on the ground is drawn, so that it stands on the land as that is drawn at each place. At North Canterbury it does so by itself. */
export function standsAt(place: PlaceId, kind: string, scale: number): { readonly right: number; readonly down: number } {
  if (kind === 'kangaroo' || kind === 'quenda') return TAIL[kind];
  if (place === 'canterbury') return { right: 0, down: 0 };
  if (place === 'plenty') return { right: 0, down: DIP };
  const { more, most } = WIDE[kind] ?? { more: 0, most: 10 };
  return { right: 0, down: Math.min(most, dipOf(scale) + more) };
}
/** How large whoever stands on the ground is drawn, as a share of what a finger hits, which stays as it is. On the smallest phone in large text the land is so small that a stone or a tuft of grass would hang over its edge. It is smaller to the left and at the top, where the edge is. */
export const sharesOf = (scale: number): number => Math.min(1, 0.6 + 0.55 * scale);
/** Where its feet are on the screen: on the grass behind the blocks, as far to the left as the screen shows it and as the grass has room for a post, and never so that it covers a block. Without its name (`named`) where that would lie over the header, and null where there is no land to see, or not enough of it for a finger. */
export function perchOf(room: Room): Perch | null {
  const { x, y, scale } = fitOf(room), half = PERCH.size / 2, [backX = 0, backY = 0] = GRASS, leftX = GRASS[6] ?? 0, leftY = GRASS[7] ?? 0;
  if (!(scale > 0)) return null;
  const at = Math.max((leftX + 40) * scale + x, half + 6), along = ((at - x) / scale - leftX) / (backX - leftX);
  let feet = y + (leftY + (backY - leftY) * along + 24) * scale;
  const covers = (across: number, down: number): boolean => blockAt({ x: (across - x) / scale, y: (down - y) / scale }) !== null;
  // Any of its edges, as a block can be smaller than it.
  const steps = Array.from({ length: 11 }, (_, i) => i * PERCH.size / 10);
  // Above the land there is no block, so that it ends there whatever happens.
  while (feet > y - SLAB.h * scale && steps.some((step) => covers(at - half + step, feet) || covers(at + half, feet - step) || covers(at - half, feet - step))) feet -= 1;
  const above = feet - PERCH.size - room.top;
  return above < 0 || feet > room.h - room.bottom ? null : { x: at, y: feet, named: above >= PERCH.name, above, scale };
}
/** Who lies by the wall: on open grass left of the last bush and in front of it, between the blocks and the edge of the land. His picture by its left side and its feet, on the land and as large as the land is, and the part of it that he fills. */
export const LAIR = { x: 168.9, y: 13.4, w: 30, h: 19.6, filled: { left: 0.087, right: 0.975, top: 0.29, bottom: 0.92 } } as const;
/** The least that a finger gets to hit, in pixels of the screen. */
export const FINGER = 44;
/** His picture on the screen, and the left and the top of what takes his tap: that goes to the right and down from him, as no block is on those sides. */
export interface Lair { readonly left: number; readonly top: number; readonly w: number; readonly h: number; readonly at: Point }
/** Null where he would lie under the header or the button there, under the jobs or off the screen. */
export function lairOf(room: Room): Lair | null {
  const { x, y, scale } = fitOf(room), left = LAIR.x * scale + x, top = (LAIR.y - LAIR.h) * scale + y, w = LAIR.w * scale, h = LAIR.h * scale, at = { x: left + LAIR.filled.left * w, y: top + LAIR.filled.top * h };
  if (!(scale > 0) || at.y < room.top + BUTTON || at.y + FINGER > room.h - room.bottom || at.x + FINGER > room.w) return null;
  return { left, top, w, h, at };
}
/** Where the fence stands, as `land.py` draws it, in blocks from the middle: closer behind the orchard than in front of it, so that as much bare grass is seen before the rails on all four sides. */
export const FENCE = { back: { a: -(ACROSS / 2 + 0.063), b: ALONG / 2 + 0.063 }, front: { a: ACROSS / 2 + 0.206, b: -(ALONG / 2 + 0.206) } } as const;
/** What stands beside the orchard: the stand and the two places, on the strip outside the fence in front, on the right. The stand is the nearest, and its front legs are at the edge of the ground. */
export const BESIDE: readonly Point[] = [{ along: 0, x: 12, y: 98.4 }, { along: 1.5, x: 10.5, y: 97.5 }, { along: 3, x: 10.5, y: 97.5 }].map(({ along, x, y }) => ({ x: (0.86 + along - 0.5) * HALF.w - HALF.w / 2 + x, y: (0.86 - along) * HALF.h + y }));
/** How far each reaches to the sides and up from its foot. */
const REACH = [{ aside: 22, up: 42 }, { aside: 17, up: 26 }, { aside: 17, up: 26 }] as const;
/** How far out from the middle of a block, of the way to its edge, things may take a tap that goes over it, and how far to the side. Straight above and below its middle all of it is the block's, as that is where a thumb needs its height. */
const EDGE = 0.7, SIDE = 0.3;
/** How much more of the bare grass round them takes a tap, and the least height in pixels that a finger is given, as for a button. */
const ROUND = 14;
/** Which of the first `many` of them is under a point of the picture, or null: before the places are there, only the stand is. They stand up over the outermost corners of the blocks behind them, and there the thing that is seen takes the tap. Further in it is the block's. */
export function besideAt(point: Point, many: number = BESIDE.length): number | null {
  const id = blockAt(point);
  if (id !== null) { const { x, y } = placeOf(id), aside = Math.abs(point.x - x) / HALF.w; if (aside < SIDE || aside + Math.abs(point.y - y) / HALF.h < EDGE) return null; }
  // On the bare grass a little more, for a thumb.
  const far = BESIDE.slice(0, many).map(({ x, y }, at) => { const { aside, up } = REACH[at] ?? REACH[1], more = id === null ? ROUND : 0; return Math.abs(point.x - x) <= aside + more && point.y <= y + 8 + more && point.y >= y - up ? Math.hypot(point.x - x, point.y - y + up / 2) : Infinity; }), least = Math.min(...far);
  return least === Infinity ? null : far.indexOf(least);
}
/** Whether a finger can get at the stand: it is drawn large enough to be hit, all of it is between the header and what covers the bottom, and none of it is off the screen. It is judged by the room that there is without the tile, so that the answer is the same with it and without. */
export function standFree({ spare = 0, ...rest }: Room): boolean {
  const room = { ...rest, bottom: rest.bottom - spare };
  const { x, y, scale } = fitOf(room), [stand = { x: 0, y: 0 }] = BESIDE, { aside, up } = REACH[0], foot = y + (stand.y + 8) * scale, middle = x + stand.x * scale, below = room.h - room.bottom - foot;
  return (up + 8) * scale + Math.min(ROUND * scale, below) >= FINGER && below >= 0 && foot - (up + 8) * scale >= room.top && middle - aside * scale >= 0 && middle + aside * scale <= room.w;
}
