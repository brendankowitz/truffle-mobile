import { Assets, Texture } from 'pixi.js';
import { afterEach, expect, it, vi } from 'vitest';
import { Shelf } from './shelf';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it('does not make a new wish wait for the pause of one that failed', async () => {
  vi.useFakeTimers();
  const load = vi.spyOn(Assets, 'load').mockRejectedValueOnce(new Error('no net')).mockResolvedValue(Texture.EMPTY as never), shelf = new Shelf();
  shelf.hold(['sky-summer']);
  await vi.advanceTimersByTimeAsync(100);
  expect(shelf.has(['sky-summer'])).toBe(false);
  shelf.hold(['sky-autumn']);
  await vi.advanceTimersByTimeAsync(0);
  expect(shelf.has(['sky-autumn'])).toBe(true);
  expect(load).toHaveBeenCalledTimes(2);
  expect(vi.getTimerCount()).toBe(0);
});
it('still tries again by itself after the pause', async () => {
  vi.useFakeTimers();
  vi.spyOn(Assets, 'load').mockRejectedValueOnce(new Error('no net')).mockResolvedValue(Texture.EMPTY as never);
  const shelf = new Shelf();
  shelf.hold(['sky-summer']);
  await vi.advanceTimersByTimeAsync(4_999);
  expect(shelf.has(['sky-summer'])).toBe(false);
  await vi.advanceTimersByTimeAsync(1);
  expect(shelf.has(['sky-summer'])).toBe(true);
});
