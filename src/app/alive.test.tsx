/** Portraits on a page that is hidden, scrolled and closed, and without their pictures. The drawing itself is for the browser tests. */
import '@testing-library/jest-dom/vitest';
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Face } from './components/Parts';
import frames from '../../design/art/frames.json';
import type { Person } from '../story/people';

const FRAMES = frames as unknown as Readonly<Record<string, readonly number[]>>;
const LINE = 'Hot. Look at the water, then at the sky.';
/** Which files cannot be had, what was drawn, and what the page is told of who is in sight. */
let gone = /^$/, drawn: (readonly unknown[])[] = [], sight: ((entries: readonly { target: Element; isIntersecting: boolean }[]) => void) | null = null, watched = new Set<Element>(), noisy = false;
/** What has been made and not let go of. */
const kept = new Set<string>();
class Sight { constructor(look: NonNullable<typeof sight>) { sight = look; } observe(one: Element): void { watched.add(one); } unobserve(one: Element): void { watched.delete(one); } disconnect(): void { sight = null; } }
beforeEach(() => {
  gone = /^$/; drawn = []; sight = null; watched = new Set(); noisy = false;
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.4);
  vi.stubGlobal('IntersectionObserver', Sight);
  HTMLImageElement.prototype.decode = function () { return gone.test(this.src) ? Promise.reject(new Error('No net')) : Promise.resolve(); };
  let colour = '';
  const row: number[] = [], brush = { set fillStyle(to: string) { colour = to; }, fillRect: () => { row.push(...(noisy ? [9, 9, 9] : colour.slice(4, -1).split(',').map(Number)), 255); }, getImageData: () => ({ data: row.splice(0) }), clearRect: (...at: number[]) => { drawn.push(['clear', ...at]); }, drawImage: (from: HTMLImageElement, ...at: number[]) => { drawn.push([/look|more|(?:kennel|idle)-[a-z]+/.exec(from.src)?.[0], ...at]); } };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(brush as unknown as null);
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => { done(new Blob()); });
  let last = 0;
  URL.createObjectURL = () => { const url = `blob:${(last += 1)}`; kept.add(url); return url; };
  URL.revokeObjectURL = (url) => { kept.delete(url); };
});
// Whatever is in the line has to come out of it, or the next test waits behind it.
afterEach(async () => {
  // The advisers' pictures are kept, and are not to be counted by the next test.
  kept.clear(); cleanup(); hide(false); await vi.advanceTimersByTimeAsync(5_000); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

const hide = (hidden: boolean): void => { Object.defineProperty(document, 'hidden', { value: hidden, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); };
const pictures = (): HTMLImageElement[] => [...document.querySelectorAll<HTMLImageElement>('.face img')];
/** What is seen of each face. There must always be one picture, and only one. */
const seen = (): string[] => [...document.querySelectorAll('.face')].map((face) => { const all = [...face.querySelectorAll('img')].filter(({ style }) => style.visibility !== 'hidden'); expect(all).toHaveLength(1); return /look|blink|talk|blob/.exec(all[0]?.src ?? '')?.[0] ?? ''; });
/** Lets the pictures come, which takes next to no time of the clock. */
const come = async (): Promise<void> => { for (let i = 0; i < 5; i += 1) await vi.advanceTimersByTimeAsync(1); };
/** Long enough for everything that has to be put together, one after another. */
const ready = async (): Promise<void> => { await vi.advanceTimersByTimeAsync(2_000); };
/** Everything that is seen in the first face within so long. */
const during = (ms: number): Set<string | undefined> => { const met = new Set<string | undefined>(); for (let t = 0; t < ms; t += 20) { met.add(seen()[0]); vi.advanceTimersByTime(20); } return met; };
const face = (who: Person = 'pip', line = LINE, still = false): React.ReactElement => <Face who={who} line={line} still={still} />;

// These come first, each with somebody else: what has been put together once is kept for as long as the page is open.
it('does without the patches where the browser gives back noise', async () => {
  noisy = true;
  render(face('ferris')); await come();
  expect(during(1_000)).toEqual(new Set(['look', 'talk']));
  await ready();
  expect([pictures().length, drawn]).toEqual([3, []]);
  expect(during(12_000)).toEqual(new Set(['look', 'blink']));
});
it('talks and blinks without the strip, and does without the one patch that cannot be made', async () => {
  const lost = vi.fn(); process.on('unhandledRejection', lost);
  gone = /face-okafor-more/;
  const { unmount } = render(face('okafor')); await ready();
  expect([pictures().length, drawn]).toEqual([3, []]);
  unmount(); gone = /^$/;
  let nth = 0;
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => { nth += 1; done(nth === 2 ? null : new Blob()); });
  render(face('okafor')); await ready();
  expect([pictures().length, kept.size]).toEqual([5, 2]);
  vi.useRealTimers(); await new Promise((next) => { setTimeout(next, 20); });
  expect(lost).not.toHaveBeenCalled();
  process.off('unhandledRejection', lost); vi.useFakeTimers();
});
it.each([['look', 'okafor'], ['talk', 'ferris']] as const)('stays as it is, whole, when %s never comes, and tries again for the next one', async (part, who) => {
  gone = new RegExp(`face-${who}-${part}`);
  const { unmount } = render(face(who));
  await come();
  expect(during(12_000)).toEqual(new Set(['look']));
  expect([pictures().length, vi.getTimerCount()]).toEqual([1, 0]);
  unmount(); gone = /^$/;
  render(face(who)); await come();
  expect(during(2_000)).toContain('talk');
});
it('makes nothing before a sheet has risen, and somebody talks meanwhile', async () => {
  // As app.css has it, and a little for the first frame to come.
  const RISE = 240, FRAME = 100, met = new Set<string | undefined>();
  render(face('trevor')); await come();
  for (let t = 0; t < RISE + FRAME; t += 10) { met.add(seen()[0]); await vi.advanceTimersByTimeAsync(10); }
  expect([[...met], drawn]).toEqual([['look', 'talk'], []]);
  // Then one at a time.
  const many: number[] = [];
  for (let t = 0; t < 600; t += 10) { await vi.advanceTimersByTimeAsync(10); many.push(kept.size); }
  expect([...new Set(many)]).toEqual([0, 1, 2, 3]);
});
it('clears the place of a patch before it is drawn there, and takes no more of the strip than the patch', async () => {
  const all = ['talk2', 'glance', 'smile'].map((pose) => FRAMES[`face-pip-more:${pose}`] ?? []);
  render(face()); await ready();
  expect(drawn).toEqual(all.flatMap(([x, y, w, h, left, top]) => [['look', 0, 0], ['clear', left, top, w, h], ['more', x, y, w, h, left, top, w, h]]));
});
it('talks and then blinks, with one picture at a time', async () => {
  render(face());
  expect(seen()).toEqual(['look']);
  await come();
  // The mouth is there before anything has been put together.
  expect(pictures().length).toBeGreaterThanOrEqual(3);
  expect(during(1_000)).toEqual(new Set(['look', 'talk']));
  await ready();
  expect(pictures()).toHaveLength(6);
  expect(during(12_000)).toEqual(new Set(['look', 'blink']));
});
it('rests with less movement, and from the moment that is asked for', async () => {
  const { rerender } = render(face('pip', LINE, true));
  await come();
  expect([pictures().length, vi.getTimerCount(), drawn]).toEqual([1, 0, []]);
  rerender(face()); await come();
  while (seen()[0] === 'look') vi.advanceTimersByTime(20);
  rerender(face('pip', LINE, true));
  expect([seen(), pictures().length, vi.getTimerCount()]).toEqual([['look'], 1, 0]);
});
it('stops on a hidden page, and does not blink as that comes back', async () => {
  render(<>{face()}{face('trevor')}</>); await come();
  vi.advanceTimersByTime(4_000);
  while (!seen().includes('blink')) vi.advanceTimersByTime(20);
  hide(true);
  expect([seen(), vi.getTimerCount()]).toEqual([['look', 'look'], 0]);
  vi.advanceTimersByTime(600_000);
  hide(false);
  expect([seen(), vi.getTimerCount()]).toEqual([['look', 'look'], 1]);
  // In the middle of a rest, which is not over because an hour has gone by.
  expect(during(2_000)).toEqual(new Set(['look']));
  hide(true); vi.advanceTimersByTime(3_600_000); hide(false);
  expect(during(1_000)).toEqual(new Set(['look']));
  expect(during(12_000)).toContain('blink');
});
it('stops while nobody can see it, and one that is seen goes on', async () => {
  render(<>{face()}{face('trevor')}</>); await come();
  const [one, other] = [...document.querySelectorAll('.face')].map((box) => box.querySelector('img'));
  if (one == null || other == null) throw new Error('There are no faces');
  sight?.([{ target: one, isIntersecting: false }]);
  expect(during(12_000)).toEqual(new Set(['look']));
  expect(vi.getTimerCount()).toBe(1);
  sight?.([{ target: other, isIntersecting: false }]);
  expect(vi.getTimerCount()).toBe(0);
  sight?.([{ target: one, isIntersecting: true }]);
  expect(during(2_000)).toContain('talk');
});
it('has one timer for all of them, and leaves nothing behind', async () => {
  const on = vi.spyOn(document, 'addEventListener'), off = vi.spyOn(document, 'removeEventListener'), heard = (one: typeof on | typeof off): unknown[] => one.mock.calls.filter(([kind]) => kind === 'visibilitychange').map(([, what]) => what);
  const { unmount } = render(<>{face()}{face('trevor')}{face('okafor')}</>); await ready();
  for (let t = 0; t < 5_000; t += 50) { expect(vi.getTimerCount()).toBe(1); vi.advanceTimersByTime(50); }
  expect(watched.size).toBe(3);
  unmount();
  expect([vi.getTimerCount(), watched.size, sight]).toEqual([0, 0, null]);
  expect(heard(on)).toHaveLength(1); expect(heard(off)).toEqual(heard(on));
  // One that goes before its pictures are there never starts.
  render(face('ferris')).unmount(); await come();
  expect([vi.getTimerCount(), watched.size]).toEqual([0, 0]);
});
it('shows nothing of whoever spoke before, and talks again for a new line only', async () => {
  const { rerender } = render(face()); await come();
  while (seen()[0] === 'look') vi.advanceTimersByTime(20);
  rerender(face('trevor'));
  expect([seen(), pictures().map(({ src }) => /pip|trevor/.exec(src)?.[0])]).toEqual([['look'], ['trevor']]);
  await come(); vi.advanceTimersByTime(2_500);
  rerender(face('trevor')); await come();
  expect(during(1_500)).toEqual(new Set(['look']));
  rerender(face('trevor', 'Same again next season.')); await come();
  expect(during(1_500)).toContain('talk');
});
