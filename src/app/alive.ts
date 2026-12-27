/**
 * Portraits that live. Over the picture at rest lies one more for each pose, and only one of them all is seen. Every one
 * is an ordinary picture in the same box, so the browser lays and scales it like the first. A canvas in that place would
 * not do: Safari puts it on whole points and a picture on whole pixels, and the face would jump each time.
 *
 * One timer serves all portraits, and it sleeps from one change to the next. React hears of none of it.
 */
import { urlOf } from '@render/urls';
import frames from '../../design/art/frames.json';
import type { Beat, Has } from './life';

export type Life = Iterator<Beat, never, undefined>;
/**
 * The picture at rest, the poses that are whole pictures as well, the strip that holds the rest of them as patches, and
 * those `parts` that are wanted, in the order they are to be made in. A pose of two patches is written `one+other`.
 * What is made is let go of with the last who shows it, unless it is to be kept.
 */
export interface Cast { readonly rest: string; readonly whole?: Readonly<Record<string, string>>; readonly strip: string; readonly parts: readonly string[]; readonly keep?: boolean }
/** Of a patch: its place in the strip, its size, and its place on the portrait. */
const FRAMES = frames as unknown as Readonly<Record<string, readonly number[]>>;

const fetched = async (url: string): Promise<HTMLImageElement> => { const one = new Image(); one.src = url; await one.decode(); return one; };
/** Some browsers give back noise in place of what was drawn, against sites that tell phones apart by it. A little of it nobody sees. */
function isTrue(): boolean {
  const canvas = document.createElement('canvas'), on = canvas.getContext('2d'), row = Array.from({ length: 16 }, (_, i) => [i * 16, 255 - i * 16, i * 80 % 256] as const);
  if (on === null) return false;
  for (const [i, colour] of row.entries()) { on.fillStyle = `rgb(${colour.join()})`; on.fillRect(i, 0, 1, 1); }
  const { data } = on.getImageData(0, 0, row.length, 1);
  return row.every((colour, i) => colour.every((part, at) => Math.abs((data[i * 4 + at] ?? 0) - part) < 4));
}
/** Puts the patches on the portrait, at the size all were drawn in. Made any smaller first, their edges would show. */
async function patched(rest: HTMLImageElement, strip: HTMLImageElement, patches: readonly (readonly number[])[]): Promise<string> {
  const canvas = document.createElement('canvas'), on = canvas.getContext('2d');
  if (on === null) throw new Error('There is no canvas to draw on');
  canvas.width = rest.naturalWidth; canvas.height = rest.naturalHeight;
  on.drawImage(rest, 0, 0);
  // What is transparent in the patch is so on the portrait, or the old lines would show through.
  for (const [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0] of patches) { on.clearRect(left, top, w, h); on.drawImage(strip, x, y, w, h, left, top, w, h); }
  const made = await new Promise<Blob | null>((done) => { canvas.toBlob(done); });
  if (made === null) throw new Error('The picture could not be made');
  return URL.createObjectURL(made);
}

/** Safari holds the page up for each picture that is made. So nothing is made until nobody has touched the page, and nothing has come up on it, for so long, which is longer than a sheet takes to rise, and between two of them there is a breath. On a hidden page the line stands still, without a timer. */
const STILL = 400, BREATH = 60;
let stirred = -Infinity;
for (const kind of ['pointerdown', 'pointermove', 'pointerup', 'keydown']) window.addEventListener(kind, () => { stirred = performance.now(); }, { capture: true, passive: true });
async function quiet(): Promise<void> {
  const isStill = (): boolean => !document.hidden && performance.now() - stirred >= STILL;
  do {
    if (document.hidden) await new Promise((next) => { document.addEventListener('visibilitychange', next, { once: true }); });
    await new Promise((next) => { setTimeout(next, Math.max(BREATH, stirred + STILL - performance.now())); });
  } while (!isStill());
}
/** The files that the last picture was made from. The next one mostly needs them too, and nobody does once the line is empty. */
let held: { readonly strip: string; readonly files: Promise<readonly HTMLImageElement[]> } | null = null, line: Promise<unknown> = Promise.resolve(), waiting = 0;
/** One picture after another. One that nobody wants any more by the time its turn comes is not made. */
function inLine({ rest, strip }: Cast, pose: string, wanted: () => boolean): Promise<string> {
  const make = async (): Promise<string> => {
    const check = (): void => { if (!wanted()) throw new Error('Nobody waits for it any more'); };
    try {
      check();
      const patches = pose.split('+').map((one) => { const at = FRAMES[`${strip}:${one}`]; if (at === undefined) throw new Error(`There is no ${one} in ${strip}`); return at; });
      // To unpack them takes about as long as to make one.
      if (held?.strip !== strip) { await quiet(); check(); held = { strip, files: isTrue() ? Promise.all([rest, strip].map((name) => fetched(urlOf(name)))) : Promise.reject(new Error('The browser does not show what is drawn')) }; }
      const [base, from] = await held.files;
      await quiet(); check();
      if (base === undefined || from === undefined) throw new Error('There are no files');
      return await patched(base, from, patches);
    } catch (error) { held = null; throw error; } finally { waiting -= 1; if (waiting === 0) held = null; }
  };
  waiting += 1;
  const made = line.then(make);
  line = made.catch(() => undefined);
  return made;
}
/** What has been made or is in the line, by strip and pose, and how many show it or wait for it. */
interface Made { users: number; readonly url: Promise<string> }
const made = new Map<string, Made>();
/** Returns how to let go of it. */
function take(cast: Cast, pose: string): readonly [Promise<string>, () => void] {
  const key = `${cast.strip}:${pose}`, had = made.get(key), one: Made = had ?? { users: 0, url: inLine(cast, pose, () => one.users > 0) }, drop = (): void => { if (made.get(key) === one) made.delete(key); };
  // Perhaps there is a net the next time.
  if (had === undefined) { made.set(key, one); one.url.catch(drop); }
  one.users += 1;
  return [one.url, () => {
    one.users -= 1;
    // Whoever comes in its place in the same moment may want it still.
    if (cast.keep !== true) queueMicrotask(() => { if (one.users === 0 && made.get(key) === one) { drop(); one.url.then((url) => { URL.revokeObjectURL(url); }, () => undefined); } });
  }];
}

/**
 * Somebody in a picture, and all who share a life. Whoever is `out` takes no part until they are seen and at rest again.
 * `now` is what goes on, and `due` when their next change comes, or how long it still is until then while they do not run.
 */
interface Sitter { readonly image: HTMLImageElement; readonly layer: HTMLElement; readonly poses: Map<string, HTMLImageElement>; shown: HTMLImageElement; seen: boolean; out: boolean }
interface Company { readonly sitters: readonly Sitter[]; readonly life: Life; now: Beat; due: number; runs: boolean }
const companies = new Set<Company>();
let timer = 0, sight: IntersectionObserver | null = null;

/** Both change in one go, so there is never none of them and never two. */
function show(one: Sitter, pose: string | null): void {
  const next = (pose === null ? undefined : one.poses.get(pose)) ?? one.image;
  if (next === one.shown) return;
  one.shown.style.visibility = 'hidden'; next.style.visibility = ''; one.shown = next;
}
/** What this one of them does now, or null when it is at rest. */
const poseOf = ({ sitters, now: { pose, who = 0 } }: Company, one: Sitter): string | null => (sitters[who] === one ? pose : null);
/** Whoever is seen again does not come in where a movement is under way. */
function join(all: Company, one: Sitter): void { if (one.seen && poseOf(all, one) === null) one.out = false; }
function wake(): void {
  const now = performance.now();
  for (const all of companies) if (all.runs && all.due <= now) { all.now = all.life.next().value; all.due = now + all.now.ms; for (const one of all.sitters) { join(all, one); show(one, one.out ? null : poseOf(all, one)); } }
  sleep();
}
/** Until the next change of any of them. If none runs, there is no timer. */
function sleep(): void {
  clearTimeout(timer);
  const due = Math.min(Infinity, ...[...companies].filter(({ runs }) => runs).map((all) => all.due));
  if (due < Infinity) timer = window.setTimeout(wake, Math.max(0, due - performance.now()));
}
/** Whoever is out of sight is at rest, and goes on from there later. Else all of them would blink as the page comes back. */
function settle(all: Company): void {
  const runs = all.sitters.some(({ seen }) => seen) && !document.hidden;
  if (runs === all.runs) return;
  all.runs = runs; all.due += runs ? performance.now() : -performance.now();
  if (runs || all.now.pose === null) return;
  for (const one of all.sitters) show(one, null);
  // What was begun is not taken up again in the middle, as a head would come back that had never turned.
  do all.now = all.life.next().value; while (all.now.pose !== null);
  all.due = all.now.ms;
}
function turn(): void { for (const all of companies) settle(all); sleep(); }
function look(entries: readonly IntersectionObserverEntry[]): void {
  for (const { target, isIntersecting } of entries) for (const all of companies) for (const one of all.sitters) if (one.image === target) { one.seen = isIntersecting; if (isIntersecting) join(all, one); else { one.out = true; show(one, null); } settle(all); }
  sleep();
}
function enter(all: Company): void {
  if (companies.has(all)) return;
  if (companies.size === 0) {
    document.addEventListener('visibilitychange', turn);
    sight = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(look);
  }
  companies.add(all); settle(all); sleep();
  for (const { image } of all.sitters) sight?.observe(image);
}
function leave(all: Company): void {
  if (!companies.delete(all)) return;
  for (const { image } of all.sitters) sight?.unobserve(image);
  if (companies.size === 0) { document.removeEventListener('visibilitychange', turn); sight?.disconnect(); sight = null; }
  sleep();
}

/**
 * Brings portraits to life that share one, which is told what the first of them can do by now. With whole pictures it
 * begins once those are there, and else with the first that is made. Until then, and if none ever comes, they stay as
 * they are. The poses go into a layer beside each, and its styles have to lay them over it. Returns how to stop, which
 * leaves them as they were.
 */
export function live(sitting: readonly (readonly [HTMLImageElement, Cast])[], lifeOf: (has: Has) => Life): () => void {
  const sitters = sitting.map(([image]): Sitter => { const layer = document.createElement('span'); layer.className = 'poses'; return { image, layer, poses: new Map(), shown: image, seen: true, out: false }; });
  const all: Company = { sitters, life: lifeOf((pose) => sitters[0]?.poses.has(pose) ?? false), now: { pose: null, ms: 0 }, due: 0, runs: false }, drops: (() => void)[] = [];
  let over = false;
  stirred = performance.now();
  const add = async ({ image, layer, poses }: Sitter, pose: string, url: string): Promise<void> => {
    const one = image.cloneNode() as HTMLImageElement;
    one.src = url; one.decoding = 'sync'; one.style.visibility = 'hidden';
    await one.decode();
    if (over) return;
    if (poses.size === 0) image.after(layer);
    layer.append(one); poses.set(pose, one);
  };
  const begin = async (one: Sitter, cast: Cast): Promise<void> => {
    const { rest, whole } = cast;
    if (whole !== undefined) {
      await Promise.all([rest, ...Object.values(whole)].map((name) => fetched(urlOf(name))));
      await Promise.all(Object.entries(whole).map(([pose, name]) => add(one, pose, urlOf(name))));
      if (over) return;
      enter(all);
    }
    for (const pose of cast.parts) {
      const [url, drop] = take(cast, pose);
      drops.push(drop);
      // What was made for nobody is let go of in the same moment, and to ask for it then is an error on the console.
      url.then((from) => (over ? undefined : add(one, pose, from))).then(() => { if (!over) enter(all); }).catch(() => undefined);
    }
  };
  for (const [i, one] of sitters.entries()) { const cast = sitting[i]?.[1]; if (cast !== undefined) begin(one, cast).catch(() => undefined); }
  return () => {
    over = true;
    leave(all);
    for (const drop of drops) drop();
    for (const one of sitters) { show(one, null); one.layer.remove(); }
  };
}
