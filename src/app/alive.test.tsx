/** Portraits on a page that is hidden, scrolled and closed, and without their pictures. The drawing itself is for the browser tests. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { COMPANIONS, type Companion } from '@game/content';
import { createRng } from '@game/rng';
import { live } from './alive';
import { Animal } from './components/Animal';
import { Chooser } from './components/Chooser';
import type { Game } from './Game';
import { Face } from './components/Parts';
import frames from '../../design/art/frames.json';
import type { Person } from '../story/people';
import type { Beat } from './life';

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

/** What is seen of an animal: `rest`, or the address of what was made. */
const poseOf = (box: Element | null): string => { const all = [...box?.querySelectorAll('img') ?? []].filter(({ style }) => style.visibility !== 'hidden'); expect(all).toHaveLength(1); return all[0]?.src.startsWith('blob') === true ? all[0].src : 'rest'; };
const chooser = (still = false): React.ReactElement => <Chooser game={{ naming: 'mudge', nameOf: () => 'Rex', sound: () => undefined, profile: { settings: { patient: false } } } as unknown as Game} price={2_500} still={still} rename={() => undefined} bring={() => undefined} />;
const tile = (who: Companion): Element | null => screen.getByTestId(`who-${who}`).querySelector('.animal'), large = (who: Companion): Element | null => document.querySelectorAll('.about .animal')[COMPANIONS.indexOf(who)] ?? null;
const poses = (box: Element | null): number => (box?.querySelectorAll('img').length ?? 0) - 1;
/** As if it were shown large. jsdom lays nothing out. */
const roomy = (is = true): void => { HTMLElement.prototype.getClientRects = () => (is ? [1] : []) as unknown as DOMRectList; };
afterEach(() => { roomy(false); });

it.each([true, false])('gives the chosen one everything where it is large, or else on its tile, and the rest a blink: large %s', async (big) => {
  roomy(big);
  const { unmount } = render(chooser()); await ready();
  expect(COMPANIONS.map((who) => [poses(tile(who)), poses(large(who))])).toEqual([big ? [1, 7] : [7, 0], [1, 0], [1, 0], [1, 0], [1, 0]]);
  // The two of the chosen one share their blink.
  expect(kept.size).toBe(11);
  // A phone that is turned has room for it, or has none any more.
  roomy(!big); window.dispatchEvent(new Event('resize')); await ready();
  expect([poses(tile('mudge')), poses(large('mudge'))]).toEqual(big ? [7, 0] : [1, 7]);
  expect(kept.size).toBe(11);
  unmount(); await come();
  expect([kept.size, vi.getTimerCount(), watched.size]).toEqual([0, 0, 0]);
});
it('makes one picture at a time, the tail of the chosen one first, and a blink with the tail out of both', async () => {
  render(<Animal who="biscotti" still={false} />);
  await vi.advanceTimersByTimeAsync(399);
  expect(drawn).toEqual([]);
  const met: number[] = [];
  for (let i = 0; i < 60; i += 1) { await vi.advanceTimersByTimeAsync(20); met.push(drawn.filter(([what]) => what === 'kennel-biscotti').length); }
  expect(Math.max(...met.map((many, i) => many - (met[i - 1] ?? 0)))).toBe(1);
  const put = drawn.filter(([what]) => what === 'idle-biscotti'), of = (pose: string): readonly number[] => FRAMES[`idle-biscotti:${pose}`] ?? [];
  expect(put.map((at) => at.slice(1, 7))).toEqual(['tail1', 'tail2', 'blink', 'blink', 'tail1', 'tilt1', 'tilt2', 'tilt3'].map(of));
  expect(met.at(-1)).toBe(7);
});
it('makes nothing while somebody has a finger or a key on the page, nor right after', async () => {
  render(<Animal who="biscotti" still={false} />);
  for (let i = 0; i < 30; i += 1) { fireEvent[(['pointerDown', 'pointerMove', 'pointerUp', 'keyDown'] as const)[i % 4] ?? 'pointerUp'](document.body); await vi.advanceTimersByTimeAsync(200); }
  expect(drawn).toEqual([]);
  await ready();
  expect(kept.size).toBe(7);
});
it.each([['before the first', 200, 0], ['between two', 700, 1]] as const)('makes nothing on a hidden page and has no timer there, and goes on once that is seen again: %s', async (_, after, least) => {
  render(<Animal who="biscotti" still={false} />); await vi.advanceTimersByTimeAsync(after);
  hide(true); const made = kept.size;
  expect(made).toBeGreaterThanOrEqual(least); expect(made).toBeLessThan(7);
  await vi.advanceTimersByTimeAsync(1_000);
  expect([kept.size, vi.getTimerCount()]).toEqual([made, 0]);
  await vi.advanceTimersByTimeAsync(600_000);
  expect([kept.size, vi.getTimerCount()]).toEqual([made, 0]);
  hide(false); await ready();
  expect(kept.size).toBe(7);
});
it('does not pile up when all five are looked at quickly, and lets go of whoever is no longer chosen', async () => {
  roomy(); render(chooser()); await ready();
  const before = drawn.length;
  for (let round = 0; round < 3; round += 1) for (const who of COMPANIONS) { fireEvent.click(screen.getByTestId(`who-${who}`)); await vi.advanceTimersByTimeAsync(100); }
  expect(drawn.length).toBe(before);
  expect(kept.size).toBe(5);
  await ready();
  // Nobody else was put together on the way: six for the last one, whose blink was there.
  expect(drawn.slice(before).filter(([what]) => String(what).startsWith('kennel')).map(([what]) => what)).toEqual(Array.from({ length: 6 }, () => 'kennel-piglet'));
  expect([kept.size, poses(large('piglet')), poses(large('mudge'))]).toEqual([11, 7, 0]);
  expect(vi.getTimerCount()).toBe(1);
});
it('wags when it is picked, and not when the choice opens', async () => {
  roomy(); render(chooser());
  for (let t = 0; t < 2_000; t += 20) { expect(poseOf(large('mudge'))).toBe('rest'); await vi.advanceTimersByTimeAsync(20); }
  fireEvent.click(screen.getByTestId('who-beagle'));
  const met = new Set<string>();
  for (let t = 0; t < 1_500; t += 20) { met.add(poseOf(large('beagle'))); await vi.advanceTimersByTimeAsync(20); }
  expect(met.size).toBe(3);
});
it('does not wag later for a pick that was made with less movement', async () => {
  roomy(); const { rerender } = render(chooser(true));
  fireEvent.click(screen.getByTestId('who-beagle')); rerender(chooser());
  for (let t = 0; t < 2_000; t += 20) { expect(poseOf(large('beagle'))).toBe('rest'); await vi.advanceTimersByTimeAsync(20); }
});
it('has no two of the others blink at once, however long one looks', async () => {
  vi.mocked(Math.random).mockRestore();
  roomy(); render(chooser()); await ready();
  const met = new Set<Companion>();
  for (let t = 0; t < 400_000; t += 45) { vi.advanceTimersByTime(45); const shut = COMPANIONS.filter((who) => tile(who)?.querySelector<HTMLImageElement>(':scope > img')?.style.visibility === 'hidden'); expect(shut.length).toBeLessThan(2); for (const who of shut) met.add(who); }
  expect(met.size).toBe(5);
}, 20_000);
it('begins a tilt from the start after it was out of sight in the middle of one', async () => {
  // Above three quarters it tilts its head.
  vi.mocked(Math.random).mockReturnValue(0.9);
  const { container } = render(<Animal who="mudge" still={false} />), box = container; await ready();
  const next = (): string => { const was = poseOf(box); let now = was; for (let t = 0; now === was && t < 20_000; t += 10) { vi.advanceTimersByTime(10); now = poseOf(box); } return now; };
  const [one, two, three] = [next(), next(), next()];
  expect(new Set([one, two, three, next()]).size).toBe(4);
  // A blink, and then the next tilt.
  next(); expect(next()).toBe('rest'); expect(next()).toBe(one);
  hide(true); expect(poseOf(box)).toBe('rest');
  hide(false);
  while (poseOf(box) === 'rest') vi.advanceTimersByTime(10);
  expect([two, three]).not.toContain(poseOf(box));
});
it('puts one of a row to rest at once when it goes out of sight, and leaves it out while the others go on', async () => {
  const rng = createRng(3); vi.mocked(Math.random).mockImplementation(() => rng.next());
  roomy(); render(chooser()); await ready();
  const picture = (who: Companion): HTMLImageElement => { const one = tile(who)?.querySelector<HTMLImageElement>(':scope > img'); if (one == null) throw new Error('There is no picture'); return one; }, row = COMPANIONS.filter((who) => who !== 'mudge'), shut = (): Companion[] => row.filter((who) => picture(who).style.visibility === 'hidden');
  const met = (ms: number): Set<Companion> => { const all = new Set<Companion>(); for (let t = 0; t < ms; t += 45) { vi.advanceTimersByTime(45); for (const who of shut()) all.add(who); } return all; };
  while (shut().length === 0) vi.advanceTimersByTime(20);
  const [away] = shut(); if (away === undefined) throw new Error('Nobody blinks');
  sight?.([{ target: picture(away), isIntersecting: false }]);
  expect(shut()).toEqual([]);
  expect(met(120_000)).toEqual(new Set(row.filter((who) => who !== away)));
  sight?.([{ target: picture(away), isIntersecting: true }]);
  expect(shut()).not.toContain(away);
  expect(met(120_000)).toEqual(new Set(row));
});
it('lets nobody of a row come back in the middle of a movement', async () => {
  // The second of two tilts its head, over and over, a second to a pose.
  function* tilts(): Generator<Beat, never, undefined> { for (;;) { yield { pose: null, ms: 1_000 }; for (const pose of ['tilt1', 'tilt2', 'tilt3']) yield { pose, ms: 1_000, who: 1 }; } }
  const { container } = render(<><span><img alt="" /></span><span><img alt="" /></span></>), [first, second] = [...container.querySelectorAll('img')]; if (first === undefined || second === undefined) throw new Error('There is no row');
  const stop = live(([[first, 'mudge'], [second, 'beagle']] as const).map(([image, who]) => [image, { rest: `kennel-${who}`, strip: `idle-${who}`, parts: ['tilt1', 'tilt2', 'tilt3'] }]), tilts);
  await vi.advanceTimersByTimeAsync(4_000);
  const box = second.parentElement, next = (): string => { const was = poseOf(box); let now = was; for (let t = 0; now === was && t < 10_000; t += 10) { vi.advanceTimersByTime(10); now = poseOf(box); } return now; };
  while (next() !== 'rest');
  const one = next(), two = next();
  expect(new Set(['rest', one, two]).size).toBe(3);
  sight?.([{ target: second, isIntersecting: false }]);
  expect(poseOf(box)).toBe('rest');
  sight?.([{ target: second, isIntersecting: true }]);
  // What it was at would have two seconds more to go.
  for (let t = 0; t < 2_500; t += 10) { expect(poseOf(box)).toBe('rest'); vi.advanceTimersByTime(10); }
  expect(next()).toBe(one);
  // Neither if all of them were away in between.
  next(); for (const isIntersecting of [false, true]) sight?.([first, second].map((target) => ({ target, isIntersecting })));
  expect(poseOf(box)).toBe('rest'); expect(next()).toBe(one);
  stop();
});
it('leaves the animals at rest with less movement', async () => {
  roomy(); const { rerender } = render(chooser(true)); await ready();
  expect([drawn, vi.getTimerCount(), document.querySelector('.poses')]).toEqual([[], 0, null]);
  rerender(chooser()); await ready();
  expect(poses(large('mudge'))).toBe(7);
  rerender(chooser(true)); await come();
  expect([kept.size, vi.getTimerCount(), document.querySelector('.poses')]).toEqual([0, 0, null]);
});
it('never asks for a picture that is let go of as soon as it is made, because the choice changed meanwhile', async () => {
  const late: (() => void)[] = [], asked: string[] = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((done) => { late.push(() => { done(new Blob()); }); });
  HTMLImageElement.prototype.decode = function () { asked.push(this.src); return Promise.resolve(); };
  const { rerender } = render(<Animal who="biscotti" still={false} />); await ready();
  expect(late).toHaveLength(1);
  rerender(<Animal who="biscotti" still />);
  late[0]?.(); await come();
  expect([asked.filter((src) => src.startsWith('blob')), kept.size]).toEqual([[], 0]);
});
it('puts nothing on an animal that was put to rest while its poses were being unpacked', async () => {
  const late: (() => void)[] = [];
  HTMLImageElement.prototype.decode = function () { return this.src.startsWith('blob') ? new Promise((done) => { late.push(done); }) : Promise.resolve(); };
  const { rerender } = render(<Animal who="biscotti" still={false} />); await ready();
  rerender(<Animal who="biscotti" still />);
  for (const done of late) done();
  await come();
  expect([late.length, document.querySelector('.poses')]).toEqual([7, null]);
});
it('leaves an animal at rest whose strip never comes, and the rest of the row alone', async () => {
  gone = /idle-(mudge|beagle)/; roomy(); render(chooser()); await ready();
  expect(COMPANIONS.map((who) => poses(tile(who)) + poses(large(who)))).toEqual([0, 1, 1, 0, 1]);
  for (let t = 0; t < 30_000; t += 40) { vi.advanceTimersByTime(40); expect([poseOf(tile('mudge')), poseOf(large('mudge')), poseOf(tile('beagle'))]).toEqual(['rest', 'rest', 'rest']); }
});
