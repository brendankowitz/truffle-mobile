/** Where each drop of rain falls and what it hits. Kept apart from Pixi, so that it can be tested. All of it follows from the time, the place of things and the number of the drop. */
import { createRng, mixSeed } from '@game/rng';
import type { PlaceId } from '@game/content';
import { GRASS, type Point } from './layout';

/** Something on the page with an upper edge that the rain can hit: its box, and how round its upper corners are. */
export interface Surface extends Point { readonly w: number; readonly h: number; readonly round: number; /** Whether the rain comes down behind it too, as behind the header, which would else keep the whole page dry. */ readonly airy: boolean }
/** What stands on the land, as an outline from left to right on the picture of the land: where it ends at the top, how far down the rain still hits it from above, and its foot. */
export interface Stand { readonly from: number; readonly to: number; readonly top: (x: number) => number; readonly low: (x: number) => number; readonly foot: (x: number) => number }
/** The land on the screen, and what will stand on it so many seconds from now, the nearest first. Trees bend in the wind, and a drop has to meet them where they are when it lands. */
export interface Ground extends Point { readonly scale: number; readonly stands: (ahead: number) => readonly Stand[] }
/** The two kinds of rain, to be told apart at a glance: how many drops there are, how far each leans over its length, how long it is on the screen, how fast against the others, and how thick and strong its line is. */
export interface Kind { readonly drops: number; readonly lean: number; readonly long: number; readonly pace: number; readonly width: number; readonly alpha: number }
export const KINDS = { wet: { drops: 32, lean: 1.5, long: 15, pace: 0.8, width: 1.5, alpha: 0.54 }, storm: { drops: 90, lean: 14, long: 20, pace: 1, width: 1.6, alpha: 0.6 } } as const satisfies Readonly<Record<string, Kind>>;
export interface Shower { readonly w: number; readonly h: number; readonly kind: Kind; readonly surfaces: readonly Surface[]; /** Null when the land is not to be seen. */ readonly ground: Ground | null; /** Which way the wind blows: to the right, or to the left. */ readonly wind: 1 | -1 }

export type On = 'earth' | 'leaf' | 'edge';
/** A drop: the line that is left of it, if any, whether it falls behind the land, and what it does where it landed, with `age` going from 0 to 1. */
export interface Drop { readonly line: { readonly x: number; readonly y: number; readonly tox: number; readonly toy: number } | null; readonly far: boolean; readonly splash: (Point & { readonly on: On; readonly age: number; readonly chances: readonly number[] }) | null }

/** How long a splash lasts, in seconds. */
const SPLASH = 0.3;
/** The room that rain needs between two things to fall in there. */
const AIR = 40;
/** The part of the rain that falls nearer than the land wherever it would come down, and so on what lies over the picture. */
const NEAR = 0.24;
/** How much further the rain of a storm leans at the height of a gust. */
const GUST = 0.45;

/** A chance between 0 and 1, the same each time it is asked. */
const part = (...by: readonly number[]): number => createRng(by.reduce((seed, one) => mixSeed(seed, one), 31)).next();

/** A line from point to point, as a height for each place. */
function along(points: readonly (readonly [number, number])[]): (x: number) => number {
  return (x) => {
    const next = points.findIndex(([at]) => at >= x), [bx, by] = points[next < 0 ? points.length - 1 : next] ?? [0, 0], [ax, ay] = points[next < 0 ? points.length - 1 : Math.max(0, next - 1)] ?? [bx, by];
    return bx === ax ? by : ay + ((by - ay) * (x - ax)) / (bx - ax);
  };
}
type Line = readonly (readonly [number, number])[];
const standOf = (top: Line, low: Line, foot: Line): Stand => ({ from: top[0]?.[0] ?? 0, to: top.at(-1)?.[0] ?? 0, top: along(top), low: along(low), foot: along(foot) });
/** The part of a tree that the rain hits: the upper half of an oval in its box. It leans by an angle round its `root`, to the right when above 0, and the oval with it. */
export function crownOf({ x, y, w, h }: Point & { readonly w: number; readonly h: number }, lean = 0, root = y + h): Stand {
  const half = w / 2, up = h * 0.4, bend = Math.tan(lean), side = bend * (root - y - up), steep = (bend / half) ** 2 + 1 / up ** 2;
  // Where the leaning oval ends above its middle there, and where below it. Upright, the two are as far away.
  const arch = (at: number, way: 1 | -1): number => { const off = (at - x - half - side) / half, mid = (off * bend) / half; return Math.max(0, (way * mid + Math.sqrt(Math.max(0, mid * mid - steep * (off * off - 1)))) / steep); };
  return { from: x + side + w * 0.04, to: x + side + w * 0.96, top: (at) => y + up - arch(at, 1) * 0.94, low: () => y + up, foot: (at) => y + up + arch(at, -1) };
}

const SHED = standOf([[-84, -103], [-74, -117], [-62, -116], [-34, -99]], [[-84, -101], [-55, -85], [-34, -98]], [[-84, -90], [-55, -72], [-34, -82]]);
const CARAVAN = standOf([[144, -68], [158, -77], [184, -61]], [[144, -66], [168, -53], [184, -60]], [[144, -58], [168, -41], [184, -52]]);
export const TANK = standOf([[-127, -73], [-120, -80], [-112, -81], [-104, -80], [-98, -73]], [[-127, -72], [-120, -67], [-112, -65], [-104, -67], [-98, -72]], [[-127, -50], [-112, -44], [-98, -50]]);
const below = (line: Line, by: number): Line => line.map(([x, y]) => [x, y + by]);
/** What stands at the back of the land. */
const GROVE = {
  gisborne: [[-55, -116], [-50, -133], [-35, -138], [-27, -140], [-20, -168], [-12, -142], [-8, -150], [0, -181], [6, -188], [15, -204], [25, -188], [30, -172], [38, -191], [46, -172], [55, -170], [62, -139], [80, -142], [97, -134], [106, -112], [118, -106], [130, -103], [140, -92]],
  plenty: [[-53, -118], [-45, -138], [-30, -153], [-12, -158], [-8, -178], [10, -188], [45, -186], [60, -168], [72, -158], [80, -144], [90, -150], [120, -133], [150, -113], [176, -97], [184, -80]],
  canterbury: [[-20, -130], [-16, -138], [-8, -151], [0, -160], [16, -176], [32, -180], [48, -175], [64, -169], [80, -157], [96, -140], [106, -128], [112, -126], [120, -133], [128, -120], [136, -112], [152, -110], [160, -83]],
  manjimup: [[-42, -157], [-36, -164], [-28, -174], [-12, -179], [0, -173], [12, -184], [28, -191], [36, -189], [44, -180], [52, -176], [60, -180], [84, -190], [100, -190], [132, -188], [148, -180], [156, -173], [164, -166], [172, -180], [180, -186], [196, -192], [212, -182], [220, -173], [228, -166], [240, -146]],
  // No picture yet, and so the line of another. It has to be drawn anew with its land.
  quercy: [[-20, -130], [-16, -138], [-8, -151], [0, -160], [16, -176], [32, -180], [48, -175], [64, -169], [80, -157], [96, -140], [106, -128], [112, -126], [120, -133], [128, -120], [136, -112], [152, -110], [160, -83]],
  // No picture yet, and so the line of another. It has to be drawn anew with its land.
  teruel: [[-20, -130], [-16, -138], [-8, -151], [0, -160], [16, -176], [32, -180], [48, -175], [64, -169], [80, -157], [96, -140], [106, -128], [112, -126], [120, -133], [128, -120], [136, -112], [152, -110], [160, -83]],
} as const satisfies Readonly<Record<PlaceId, Line>>;
const FOOT: Readonly<Record<PlaceId, Line>> = { gisborne: [[-55, -106], [14, -124], [140, -78]], plenty: [[-53, -110], [-10, -126], [40, -124], [80, -108], [145, -72], [184, -62]], canterbury: [[-20, -124], [16, -126], [45, -115], [98, -87], [160, -70]], manjimup: [[-42, -150], [-22, -146], [-16, -113], [26, -122], [60, -115], [100, -86], [145, -64], [190, -36], [212, -22], [228, -110], [240, -130]], quercy: [[-20, -124], [16, -126], [45, -115], [98, -87], [160, -70]], teruel: [[-20, -124], [16, -126], [45, -115], [98, -87], [160, -70]] };
/** Where a place has other buildings than the rest: its van, its longer shed, and the two trees behind the tank. */
const OWN: Readonly<Partial<Record<PlaceId, readonly Stand[]>>> = { manjimup: [
  standOf([[145, -60], [153, -69], [165, -71], [183, -60]], [[145, -59], [170, -46], [183, -57]], [[145, -53], [170, -40], [183, -47]]),
  standOf([[-86, -97], [-56, -115], [-50, -115], [-35, -124], [-17, -112]], [[-86, -96], [-60, -80], [-17, -110]], [[-86, -88], [-60, -73], [-17, -98]]),
  standOf([[-142, -145], [-132, -164], [-116, -179], [-100, -186], [-90, -189], [-80, -184], [-76, -173], [-65, -168]], [[-142, -140], [-116, -160], [-90, -168], [-65, -152]], [[-142, -138], [-112, -80], [-92, -70], [-80, -124], [-65, -145]]),
] };
/** The buildings and the trees at the back, the nearest first. */
export const standing = (place: PlaceId): readonly Stand[] => [...(OWN[place] ?? [CARAVAN, SHED]), standOf(GROVE[place], below(GROVE[place], 16), FOOT[place])];

/** The grass at a place, from the back to the front, a hair within its rim. */
export function grassAt(x: number): readonly [number, number] | null {
  const [bx = 0, by = 0, rx = 0, ry = 0, fx = 0, fy = 0, lx = 0, ly = 0] = GRASS;
  if (x < lx + 6 || x > rx - 6) return null;
  return [along([[lx, ly], [bx, by], [rx, ry]])(x) + 3, along([[lx, ly], [fx, fy], [rx, ry]])(x) - 4];
}
/** What a drop meets that comes down at this point of the picture of the land, and where. 'sky' is above the land, and 'front' before it, where its cut side is. */
export function meet({ x, y }: Point, stands: readonly Stand[]): (Point & { readonly on: 'earth' | 'leaf' }) | 'sky' | 'front' {
  for (const { from, to, top, low, foot } of stands) {
    if (x < from || x > to) continue;
    const high = top(x), deep = foot(x);
    // Nothing falls on a wall or on the underside of a crown, so all that is aimed at the whole of it comes down on top.
    if (y >= high && y <= deep) return { x, y: high + ((y - high) / Math.max(1, deep - high)) * Math.max(0, low(x) - high), on: 'leaf' };
  }
  const grass = grassAt(x);
  if (grass === null) return y < 0 ? 'sky' : 'front';
  return y < grass[0] ? 'sky' : y > grass[1] ? 'front' : { x, y, on: 'earth' };
}

/** How much of each end of an edge stays dry. A corner is so steep there that a drop from the side would splash in the air. */
const STEEP = 3;
/** How high the upper edge is there, along its round corners, or null beside it. */
export function edgeAt({ x: left, y, w, round }: Surface, x: number): number | null {
  if (x < left + STEEP || x > left + w - STEEP) return null;
  const r = Math.min(round, w / 2), into = Math.max(0, left + r - x, x - (left + w - r));
  return y + r - Math.sqrt(Math.max(0, r * r - into * into));
}

/** Where a drop ends that is coming down, which stays the same until it has landed. */
export interface Fall { readonly round: number; readonly shower: Shower; readonly lane: number; /** How far it leans over its length, to the left when above 0. */ readonly lean: number; readonly end: number; readonly on: On | null; readonly far: boolean; /** Two for each speck of its splash. */ readonly chances: readonly number[] }

/** Where a drop is to the side when its tip is that low. Halfway down it is in its lane, so that no side of the screen stays dry. */
const across = (lane: number, lean: number, tip: number, { h, kind: { long } }: Shower): number => lane - ((tip - long) / h - 0.5) * lean * 3;

/** What makes one splash unlike another. */
export function chancesOf(seed: number): readonly number[] { const by = Math.floor(seed * 1e6); return [part(by, 0), part(by, 1), part(by, 2), part(by, 0, 1), part(by, 1, 1), part(by, 2, 1)]; }

/** `until` is how many seconds it takes from now until its tip is that low. */
function fallOf(i: number, round: number, shower: Shower, push: number, until: (tip: number) => number): Fall {
  const { w, h, kind, surfaces, ground, wind } = shower, lean = -wind * kind.lean * (1 + GUST * push), wide = w + 60;
  // Each time it comes down elsewhere. All of them move on by as much, so they stay evenly strewn.
  const lane = ((i * 89.3 + round * 0.382 * wide) % wide) - 30, xAt = (tip: number): number => across(lane, lean, tip, shower), aimed = part(i, round, 1) * h;
  const met = part(i, round, 2) < NEAR ? 'front' : ground === null ? 'sky' : meet({ x: (xAt(aimed) - ground.x) / ground.scale, y: (aimed - ground.y) / ground.scale }, ground.stands(until(aimed)));
  let end = Infinity, on: On | null = null;
  if (met === 'sky' || met === 'front') {
    // What each surface below would stop, by where the drop gets to at that height.
    const hits = surfaces.flatMap((one) => { const at = edgeAt(one, xAt(one.y)); return at === null ? [] : [{ one, at }]; });
    if (met === 'front') {
      const open = hits.filter(({ one, at }) => !surfaces.some((other) => other !== one && !other.airy && other.y < one.y && at - (other.y + other.h) < AIR && xAt(at) > other.x && xAt(at) < other.x + other.w)), hit = open[Math.floor(part(i, round, 3) * open.length)];
      if (hit !== undefined) { end = hit.at; on = 'edge'; }
    }
    // Rain in the distance is gone behind the first thing that is lower than the land's back, and leaves nothing on it.
    else end = Math.min(Infinity, ...hits.filter(({ one }) => !one.airy).map(({ at }) => at));
  } else if (ground !== null) { end = ground.y + met.y * ground.scale; ({ on } = met); }
  return { round, shower, lane, lean, end, on, far: met === 'sky', chances: on === null ? [] : chancesOf(part(i, round, 4)) };
}

/** One drop out of many. `falls` keeps what is known of each until it has landed, or until the shower is another one. `squall` is how hard a gust pushed so many seconds ago: a drop leans by the one that it set out in. */
export function dropAt(i: number, time: number, shower: Shower, falls: Fall[] = [], squall: (ago: number) => number = () => 0): Drop {
  const { h, kind: { long, pace } } = shower, tall = h + 2 * long, speed = (520 + (i % 7) * 60) * pace, run = ((i * 137.5) % h) + time * speed, round = Math.floor(run / tall), y = run - round * tall - long, tip = y + long, was = falls[i];
  const fall = was?.round === round && was.shower === shower ? was : (falls[i] = fallOf(i, round, shower, squall(tip / speed), (low) => (low - tip) / speed)), { lane, lean, end, on, far, chances } = fall;
  // Once it has landed its foot stays there, while the rest of the line comes in.
  const stop = Math.min(tip, end), foot = across(lane, lean, stop, shower), age = (tip - end) / Math.min(SPLASH * speed, Math.max(1, h + 2 * long - end));
  return { line: y >= end ? null : { x: foot + (lean * (stop - y)) / long, y, tox: foot, toy: stop }, far, splash: on === null || age < 0 || age >= 1 ? null : { x: foot, y: end, on, age, chances } };
}

/** The specks of a splash round the point where it landed: how far to the side, how high, and how big. They hop off and come down again. */
export function specksOf(on: On, age: number, chances: readonly number[]): readonly (Point & { readonly r: number })[] {
  return [-1, 0, 1].map((side, i) => {
    const more = chances[i] ?? 0, high = chances[i + 3] ?? 0;
    return { x: (side * (4 + 4 * more) + (more - 0.5) * 3) * age, y: -(on === 'leaf' ? 1.5 + 4 * high : 2 + 6 * high) * 4 * age * (1 - age), r: 1.3 - 0.5 * age };
  });
}
