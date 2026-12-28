/**
 * Clouds, gusts and what they carry. All of it follows from a seed and the time, and never from the orchard, so it tells nothing.
 * The one exception is winter, whose weather the player sees anyway: no gust blows on a still day, or it would seem to be another.
 */
import { createRng, mixSeed } from '@game/rng';
import type { Season } from '@game/content';
import type { Sky } from '@game/state';
import { BOARD, fitOf, type Point, type Room } from './layout';

/** The wind of a visit blows one way: to the right, or to the left. */
export const windOf = (seed: number): 1 | -1 => (createRng(mixSeed(seed, 5)).next() < 0.5 ? 1 : -1);
/** The chances of the `turn`th stretch of time. */
const chances = (seed: number, kind: number, turn: number): (() => number) => { const rng = createRng(mixSeed(mixSeed(seed, kind), turn)); return () => rng.next(); };
const smooth = (share: number): number => { const s = Math.max(0, Math.min(1, share)); return s * s * (3 - 2 * s); };

/** `x` and `y` are shares of the screen's width and of the free sky. `lane` is how far down the land its shadow goes, in pixels of the land's picture, and `dark` how dark that is. */
export interface Cloud { readonly key: number; readonly picture: 0 | 1 | 2 | 3; readonly x: number; readonly y: number; readonly size: number; readonly lane: number; readonly dark: number }
const CLOUD_EVERY = 90, SLOWEST = 75;
/** The clouds of a moment: none, one, or at times two. */
export function cloudsAt(seed: number, time: number): readonly Cloud[] {
  const now = Math.floor(time / CLOUD_EVERY), clouds: Cloud[] = [], wind = windOf(seed);
  // One may still be on its way that set out two stretches ago.
  for (let turn = now - 2; turn <= now; turn += 1) {
    const chance = chances(seed, 1, turn), comes = chance() < 0.65, start = (turn + chance() * 0.6) * CLOUD_EVERY, takes = SLOWEST - chance() * 25, picture = Math.floor(chance() * 4) as Cloud['picture'], y = chance(), size = 0.8 + chance() * 0.4, lane = (chance() - 0.5) * BOARD.h * 0.5, share = (time - start) / takes;
    if (!comes || share <= 0 || share >= 1) continue;
    // It comes and goes beyond the edge of the screen, and its shadow with it, faintly.
    clouds.push({ key: turn, picture, x: 0.5 + wind * (share - 0.5) * 2, y, size, lane, dark: 0.16 * smooth(share * 5) * smooth((1 - share) * 5) });
  }
  return clouds;
}
/** How far things stand up above the middle of the land, in pixels of its picture: the poplars, and the highest that a tree in the orchard ever is. */
export const POPLARS = 208, ORCHARD = 147;
/** The cloud pictures are drawn large. On the screen: what is left free under the header, or under the title's words, and the least room for a cloud. */
const CLOUD = 0.46, UNDER = 4, LEAST = 22;
/** How much of a cloud may reach down in front of the hills, where there is a choice. With more it would seem to lie on them. */
const DIP = 0.4;
/** Where a cloud hangs over the picture of the land, by its middle, and how big its own picture is drawn there. Its shadow is right below it, and `wide` is how wide that is. */
export interface Drift extends Point { readonly scale: number; readonly shadow: Point & { readonly wide: number; readonly alpha: number } }
/**
 * A cloud hangs over our land, in front of the hills, the poplars and the buildings, and its shadow is right below it all
 * the way. It keeps above the poplars where it can, and never comes down to the orchard. Between that and the header it is
 * made smaller if need be, and where there is no room there is no cloud, or its shadow would come from nowhere.
 * `picture` is the size of its picture, and `crest` how far down the screen the hills begin.
 */
export function driftOf(cloud: Cloud, picture: { readonly w: number; readonly h: number }, room: Room, crest: number): Drift | null {
  const land = fitOf(room), top = room.top + UNDER, free = land.y - ORCHARD * land.scale - top;
  if (free < LEAST) return null;
  const high = Math.min(picture.h * CLOUD * cloud.size * land.scale, free), low = Math.max(top + high, Math.min(crest + DIP * high, land.y - POPLARS * land.scale)), scale = high / picture.h / land.scale, x = (cloud.x * room.w - land.x) / land.scale;
  return { x, y: (top + high / 2 + cloud.y * (low - top - high) - land.y) / land.scale, scale, shadow: { x, y: cloud.lane, wide: picture.w * scale * 1.2, alpha: cloud.dark } };
}

const GUST_EVERY = 45, SPEED = 130, BENDS = 3.2;
/** Where the front of a gust starts, on the side that it comes from. */
const EDGE = BOARD.w / 2 + 30;
interface Gust { readonly turn: number; readonly age: number; readonly force: number }
/** The gust that is under way, if there is one. */
function gustAt(seed: number, time: number): Gust | null {
  const turn = Math.floor(time / GUST_EVERY), chance = chances(seed, 2, turn), blows = chance() < 0.7, start = (turn + chance() * 0.7) * GUST_EVERY, age = time - start, force = 0.7 + chance() * 0.3;
  return blows && age > 0 && age < (2 * EDGE) / SPEED + BENDS ? { turn, age, force } : null;
}
/** Whether there is wind at all, and what it carries. Only winter looks at the weather, which is no secret then. */
export function airOf(season: Season, sky: Sky): { readonly gusts: boolean; readonly carries: Bit['kind'] | null } {
  if (season === 'winter') return { gusts: sky !== 'still', carries: sky === 'frost' ? 'snow' : null };
  return { gusts: true, carries: season === 'spring' ? 'petal' : season === 'autumn' ? 'leaf' : null };
}
/** How far trees lean when a gust is on them, by their size: whips far, full ones a little. */
const GIVES = [0.3, 0.2, 0.12, 0.07] as const;
/** How far a tree at a place leans, in radians, to the right when above 0. It bends when the front reaches it, and swings back. */
export function leanAt(seed: number, time: number, at: Point, size: number): number {
  const gust = gustAt(seed, time), wind = windOf(seed);
  if (gust === null) return 0;
  const since = gust.age - (EDGE + wind * at.x) / SPEED;
  if (since <= 0 || since >= BENDS) return 0;
  return wind * gust.force * (GIVES[Math.max(0, Math.min(3, size))] ?? 0) * smooth(since / 0.5) * (1 - smooth(since / BENDS)) * (0.75 + 0.25 * Math.cos(since * 6));
}
/** A place on the picture of the land. */
export interface Bit extends Point { readonly kind: 'petal' | 'leaf' | 'snow'; readonly turn: number; readonly size: number; readonly alpha: number }
const BITS = 9;
/** What flies along with a gust, just behind its front. */
export function bitsAt(seed: number, time: number, kind: Bit['kind'] | null): readonly Bit[] {
  const gust = gustAt(seed, time), wind = windOf(seed);
  if (gust === null || kind === null) return [];
  const chance = chances(seed, 3, gust.turn), all = (2 * EDGE) / SPEED + BENDS;
  return Array.from({ length: BITS }, (_, i) => {
    const late = chance() * 1.6, lane = (chance() - 0.5) * BOARD.h * 0.85, pace = SPEED * (0.8 + chance() * 0.25), swing = 4 + chance() * 8, spin = 2 + chance() * 4, size = 0.8 + chance() * 0.5, age = gust.age - late;
    return { kind, x: wind * (age * pace - EDGE), y: lane - 18 + Math.sin(age * 2.3 + i) * swing, turn: wind * age * spin + i, size, alpha: smooth(age * 2) * smooth((all - gust.age) / 0.8) };
  }).filter(({ alpha }) => alpha > 0);
}

export interface Butterfly extends Point { readonly pose: 0 | 1; /** Which way it faces. */ readonly side: 1 | -1; readonly alpha: number }
const FLIGHT_EVERY = 80, FLIGHT = 16;
/** In the two warm seasons one crosses the orchard now and then. It never settles, or somebody would dig there. */
export function butterflyAt(seed: number, time: number, season: Season): Butterfly | null {
  if (season !== 'spring' && season !== 'summer') return null;
  const turn = Math.floor(time / FLIGHT_EVERY), chance = chances(seed, 4, turn), comes = chance() < 0.6, share = (time - (turn + chance() * 0.75) * FLIGHT_EVERY) / FLIGHT, side = chance() < 0.5 ? 1 : -1, lane = (chance() - 0.5) * BOARD.h * 0.5, wave = 14 + chance() * 12;
  if (!comes || share <= 0 || share >= 1) return null;
  return { x: side * (share - 0.5) * BOARD.w * 0.9, y: lane - 30 + Math.sin(share * 13) * wave + Math.sin(share * 47) * 4, pose: Math.floor(time * 7) % 2 === 0 ? 0 : 1, side, alpha: smooth(share * 10) * smooth((1 - share) * 10) };
}
