/** The wild animals as they move: which frame is to be seen when. All of it follows from the clock of the camera, so that the rules and the picture never part. */
import { PHOTO } from '@game/content';
import type { Moment } from '@game/photo';
import { numbersOf, urlOf } from '@render/urls';
import { STAYS, type Camera, type Sitter } from './camera';
import { poseOf, type Pose } from './wild';

/** Left, top, width and height in the strip, and where it goes, from the left top of the square of a still. */
export type Cell = readonly [number, number, number, number, number, number];
type Steps = readonly (readonly [string, number])[];
/** The numbers beside a strip, as `tools/models/moving.py` writes them. */
export interface Strip {
  /** Seconds of one step. */ readonly tick: number; /** How large the square of a still is in the pixels of the strip. */ readonly size: number;
  readonly ground: readonly [number, number, number, number];
  /** The first cell is drawn. Each that follows clears its rectangle and takes its place. */ readonly frames: Readonly<Record<string, readonly Cell[]>>;
  readonly rests: Readonly<Record<Pose, { readonly small: readonly Steps[] }>>;
  /** From one pose to another, a step for each frame. Played backwards it is the way back. */ readonly ways: Readonly<Record<string, readonly string[]>>;
}
/** No way takes longer than half a second. By the time that a tap counts for the new moment, it is more than half done. */
export const LONGEST = 7;
/** The steps of a pause between two small movements: in the camera, and on the land, where it is there all season. */
const PAUSES = [3, 6, 2, 5] as const, QUIET = [70, 95, 60, 115] as const;

/** The frames from one pose to another, over as few others as there can be. */
export function wayOf({ ways }: Strip, from: Pose, to: Pose): readonly string[] {
  const seen = new Set<string>([from]), roads: { readonly at: string; readonly by: readonly string[] }[] = [{ at: from, by: [] }];
  for (const { at, by } of roads) {
    if (at === to) return by.length <= LONGEST ? by : Array.from({ length: LONGEST }, (_, i) => by[Math.round(i * (by.length - 1) / (LONGEST - 1))] ?? to);
    for (const [name, frames] of Object.entries(ways)) for (const [a, b, over] of [[...name.split('>'), frames], [...name.split('>').reverse(), [...frames].reverse()]] as [string, string, readonly string[]][]) if (a === at && !seen.has(b)) { seen.add(b); roads.push({ at: b, by: [...by, ...over] }); }
  }
  return [];
}
const poseIn = (moments: readonly Moment[], at: number): Pose => poseOf(moments[Math.min(at, PHOTO.moments - 1)] as Moment);
const long = (steps: Steps): number => steps.reduce((sum, [, n]) => sum + n, 0);
/** A rest: the still, and now and then a small movement. None begins that would not be over before the next moment, so that every way sets out from the still. */
function restOf({ rests }: Strip, pose: Pose, step: number, left: number, turn: number): string {
  const { small } = rests[pose];
  for (let from = 0, i = turn; ; i += 1) {
    from += PAUSES[i % PAUSES.length] ?? 3;
    const next = small.map((_, j) => small[(i + j) % small.length] ?? []).find((one) => from + long(one) <= left);
    if (step < from || next === undefined) return pose;
    for (const [frame, n] of next) { if (step < from + n) return frame; from += n; }
  }
}
/** What is to be seen so many seconds after the animal went over from one moment to another. */
export function frameOf(strip: Strip, moments: readonly Moment[], from: number, at: number, since: number): string {
  const pose = poseIn(moments, at), way = wayOf(strip, poseIn(moments, from), pose);
  // A hair more, as the seconds are a sum of many small ones.
  const step = Math.floor(since / strip.tick + 1e-6);
  return way[step] ?? restOf(strip, pose, step - way.length, Math.floor(STAYS / strip.tick + 1e-6) - way.length, at);
}
/** On the land: mostly the still, and every few seconds a small movement. Another animal begins elsewhere in the same round. */
export function restingOf({ rests, tick }: Strip, seconds: number, seed: number): string {
  const { small } = rests.face, round = Math.max(1, small.length) * QUIET.length;
  const parts = Array.from({ length: round }, (_, i): Steps => [['face', QUIET[i % QUIET.length] ?? 90], ...small[i % Math.max(1, small.length)] ?? []]).flat();
  let step = (Math.floor(seconds / tick) + seed % 60) % long(parts);
  for (const [frame, n] of parts) { if (step < n) return frame; step -= n; }
  return 'face';
}
const ease = (t: number): number => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
/** How long the camera takes to swing, and for a step nearer. */
const SWING = 0.55, STEP = 0.6;
/** The moment from which on it has been half out of the frame, which says at which edge: it stays at the same one until all of it is in again. */
export function sideOf(moments: readonly Moment[], at: number): number {
  let first = at;
  while (moments[first]?.whole === false && moments[first - 1]?.whole === false) first -= 1;
  return first;
}
/** -1 for the left edge, 1 for the right, and 0 where all of it is in the frame. */
const edgeOf = (moments: readonly Moment[], at: number): -1 | 0 | 1 => (moments[at]?.whole !== false ? 0 : sideOf(moments, at) % 2 === 0 ? -1 : 1);

/** A frame, how far the camera has swung past the animal to either side, and how much of the step nearer is done. */
export interface Sight { readonly frame: string; readonly swing: number; readonly near: number }
/** What the camera sees now. */
export function sightOf({ numbers }: Moving, { moments, at, clock: { from, since, close }, nearer }: Camera): Sight {
  const last = Math.min(at, PHOTO.moments - 1), was = edgeOf(moments, from);
  return { frame: frameOf(numbers, moments, from, last, since), swing: was + (edgeOf(moments, last) - was) * ease(since / SWING), near: nearer === null ? 0 : ease(close / STEP) };
}
/** What is in the picture: the very frame that was seen, and where the tap was meant for the moment before, the pose of that one. Camera and nearness have come to rest, as the marks say. */
export function printOf({ numbers }: Moving, { moments, at, clock: { from, since }, nearer }: Camera, shot: number): Sight {
  return { frame: shot === at ? frameOf(numbers, moments, from, at, since) : poseIn(moments, shot), swing: edgeOf(moments, shot), near: nearer === null ? 0 : 1 };
}

/** An animal that is ready to move. */
export interface Moving {
  readonly kind: Sitter; readonly numbers: Strip; readonly cells: CanvasImageSource; readonly ground: CanvasImageSource;
  /** Left, top, width and height of all that is ever drawn, from the left top of the square of a still. */
  readonly room: readonly [number, number, number, number];
}
export function roomOf({ frames, ground }: Strip): Moving['room'] {
  const all = [[0, 0, ...ground.slice(2), ...ground.slice(0, 2)], ...Object.values(frames).flat()], ends = (from: number): readonly [number, number] => [Math.min(...all.map((cell) => cell[from + 4] ?? 0)), Math.max(...all.map((cell) => (cell[from + 4] ?? 0) + (cell[from + 2] ?? 0)))];
  const [left, right] = ends(0), [top, bottom] = ends(1);
  return [left, top, right - left, bottom - top];
}
/** Draws one frame, without the ground, where the left top of its room is the left top of the canvas. */
export function drawFrame(on: CanvasRenderingContext2D, { numbers, cells, room: [left, top, wide, high] }: Moving, frame: string): void {
  on.clearRect(0, 0, wide, high);
  for (const [x, y, w, h, toX, toY] of numbers.frames[frame] ?? []) { on.clearRect(toX - left, toY - top, w, h); on.drawImage(cells, x, y, w, h, toX - left, toY - top, w, h); }
}

const named = (kind: Sitter, what: 'strip' | 'ground'): string => `moving-${kind}-${what}`;
/** Whether this build has a kind as it moves. Without that it is seen as it always was. */
export const canMove = (kind: Sitter): boolean => numbersOf(named(kind, 'strip')) !== '' && urlOf(named(kind, 'strip')) !== '' && urlOf(named(kind, 'ground')) !== '';
async function pictureAt(url: string): Promise<HTMLImageElement> { const image = new Image(); image.src = url; await image.decode(); return image; }
async function numbersAt(url: string): Promise<Strip> { const answer = await fetch(url); if (!answer.ok) throw new Error(url); return await answer.json() as Strip; }
/** Only the last one is kept, as its strip is large once it is unpacked. */
let ready: Moving | null = null, wanted: Sitter | null = null;
export const movingOf = (kind: Sitter): Moving | null => (ready?.kind === kind ? ready : null);
/** The same, and from now on no other that is still on its way takes its place. */
export function wantMoving(kind: Sitter): Moving | null { wanted = kind; return movingOf(kind); }
/** Has a kind at hand as it moves, unless another is wanted by the time that it comes, and says whether its files can be had. Where they cannot, it is seen as it always was. */
export async function fetchMoving(kind: Sitter, picture: (url: string) => Promise<CanvasImageSource> = pictureAt, numbersFrom = numbersAt): Promise<boolean> {
  if (wantMoving(kind) !== null) return true;
  if (!canMove(kind)) return false;
  try {
    const [cells, ground, numbers] = await Promise.all([picture(urlOf(named(kind, 'strip'))), picture(urlOf(named(kind, 'ground'))), numbersFrom(numbersOf(named(kind, 'strip')))]);
    if (wanted === kind) ready = { kind, numbers, cells, ground, room: roomOf(numbers) };
    return true;
  } catch { return false; }
}
