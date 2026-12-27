/**
 * Portraits that live. Over the picture at rest lies one more for each pose, and only one of them all is seen. Every one
 * is an ordinary picture in the same box, so the browser lays and scales it like the first. A canvas in that place would
 * not do: Safari puts it on whole points and a picture on whole pixels, and the face would jump each time.
 *
 * One timer serves all portraits, and it sleeps from one change to the next. React hears of none of it.
 */
import { urlOf } from '@render/urls';
import frames from '../../design/art/frames.json';
import type { Beat } from './life';

export type Life = Iterator<Beat, never, undefined>;
/** The picture at rest, the poses that are whole pictures as well, and the strip that holds the rest of them as patches. */
export interface Cast { readonly rest: string; readonly whole: Readonly<Record<string, string>>; readonly strip: string }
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
/** Puts a patch on the portrait, at the size both were drawn in. Made any smaller first, its edge would show. */
async function patched(rest: HTMLImageElement, strip: HTMLImageElement, [x = 0, y = 0, w = 0, h = 0, left = 0, top = 0]: readonly number[]): Promise<string> {
  const canvas = document.createElement('canvas'), on = canvas.getContext('2d');
  if (on === null) throw new Error('There is no canvas to draw on');
  canvas.width = rest.naturalWidth; canvas.height = rest.naturalHeight;
  on.drawImage(rest, 0, 0);
  // What is transparent in the patch is so on the portrait, or the old lines would show through.
  on.clearRect(left, top, w, h); on.drawImage(strip, x, y, w, h, left, top, w, h);
  const made = await new Promise<Blob | null>((done) => { canvas.toBlob(done); });
  if (made === null) throw new Error('The picture could not be made');
  return URL.createObjectURL(made);
}
/** Where each pose is, by the strip. Kept for as long as the page is open, as the tip comes and goes all the time. */
const known = new Map<string, Promise<ReadonlyMap<string, string>>>();
async function find({ rest, whole, strip }: Cast): Promise<ReadonlyMap<string, string>> {
  const [base, patches] = await Promise.all([rest, strip].map((name) => fetched(urlOf(name)))), all = Object.entries(whole).map(([pose, name]) => Promise.resolve([pose, urlOf(name)] as readonly [string, string | null]));
  // Without the patches there is still the blink, and one mouth to talk with.
  if (base !== undefined && patches !== undefined && isTrue()) for (const [name, at] of Object.entries(FRAMES)) if (name.startsWith(`${strip}:`)) {
    const pose = name.slice(strip.length + 1);
    all.push(patched(base, patches, at).then((url) => [pose, url] as const, () => [pose, null] as const));
    // Safari holds the page up for each, so there is a breath between them. Chrome does them when it has nothing else to do, up to a second later, so none waits for the one before.
    await new Promise((next) => { setTimeout(next); });
  }
  // Each on its own. One that cannot be made is left out, and those that were made are not lost with it.
  return new Map((await Promise.all(all)).flatMap(([pose, url]) => (url === null ? [] : [[pose, url] as const])));
}
function posesOf(cast: Cast): Promise<ReadonlyMap<string, string>> {
  const had = known.get(cast.strip) ?? find(cast);
  known.set(cast.strip, had);
  // Perhaps there is a net the next time.
  had.catch(() => { known.delete(cast.strip); });
  return had;
}

/** `due` is when its next change comes, or how long it still has until then while it does not run. */
interface Portrait { readonly image: HTMLImageElement; readonly poses: ReadonlyMap<string, HTMLImageElement>; readonly life: Life; shown: HTMLImageElement; due: number; seen: boolean; runs: boolean }
const portraits = new Map<Element, Portrait>();
let timer = 0, sight: IntersectionObserver | null = null;

/** Both change in one go, so there is never none of them and never two. */
function show(one: Portrait, pose: string | null): void {
  const next = (pose === null ? undefined : one.poses.get(pose)) ?? one.image;
  if (next === one.shown) return;
  one.shown.style.visibility = 'hidden'; next.style.visibility = ''; one.shown = next;
}
function wake(): void {
  const now = performance.now();
  for (const one of portraits.values()) if (one.runs && one.due <= now) { const { pose, ms } = one.life.next().value; one.due = now + ms; show(one, pose); }
  sleep();
}
/** Until the next change of any of them. If none runs, there is no timer. */
function sleep(): void {
  clearTimeout(timer);
  const due = Math.min(Infinity, ...[...portraits.values()].filter(({ runs }) => runs).map((one) => one.due));
  if (due < Infinity) timer = window.setTimeout(wake, Math.max(0, due - performance.now()));
}
/** Whoever is out of sight is at rest, and goes on from there later. Else all of them would blink as the page comes back. */
function settle(one: Portrait): void {
  const runs = one.seen && !document.hidden;
  if (runs === one.runs) return;
  one.runs = runs; one.due += runs ? performance.now() : -performance.now();
  if (!runs) show(one, null);
}
function turn(): void { for (const one of portraits.values()) settle(one); sleep(); }
function look(entries: readonly IntersectionObserverEntry[]): void {
  for (const { target, isIntersecting } of entries) { const one = portraits.get(target); if (one !== undefined) { one.seen = isIntersecting; settle(one); } }
  sleep();
}

/** Brings a portrait to life once all its pictures are there. Until then, and if one never comes, it stays as it is. The poses go beside it, and its styles have to lay them over it. Returns how to stop, which leaves it as it was. */
export function live(image: HTMLImageElement, cast: Cast, life: Life): () => void {
  let over = false;
  const start = async (): Promise<void> => {
    const poses = new Map([...await posesOf(cast)].map(([pose, url]) => { const one = image.cloneNode() as HTMLImageElement; one.src = url; one.decoding = 'sync'; one.style.visibility = 'hidden'; return [pose, one] as const; }));
    await Promise.all([...poses.values()].map((one) => one.decode()));
    if (over) return;
    image.after(...poses.values());
    if (portraits.size === 0) {
      document.addEventListener('visibilitychange', turn);
      sight = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(look);
    }
    const one = { image, poses, life, shown: image, due: 0, seen: true, runs: false };
    portraits.set(image, one); settle(one); sleep();
    sight?.observe(image);
  };
  start().catch(() => undefined);
  return () => {
    over = true;
    const one = portraits.get(image);
    if (one === undefined) return;
    show(one, null); portraits.delete(image); sight?.unobserve(image);
    for (const pose of one.poses.values()) pose.remove();
    if (portraits.size === 0) { document.removeEventListener('visibilitychange', turn); sight?.disconnect(); sight = null; }
    sleep();
  };
}
