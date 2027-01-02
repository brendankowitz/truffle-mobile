import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { tellOfInset } from './inset';

let observed: () => void = () => undefined, frames = new Map<number, () => void>(), asked = 0, told = 0, stop: () => void = () => undefined;
const inset = { clientWidth: 62, clientHeight: 874 }, count = (): void => { told += 1; };
const draw = (): void => { const due = [...frames.values()]; frames = new Map(); for (const frame of due) frame(); };
const high = (height: number): void => { Object.defineProperty(window, 'innerHeight', { configurable: true, value: height }); };

beforeEach(() => {
  frames = new Map(); told = 0; inset.clientHeight = 874; high(812);
  vi.stubGlobal('ResizeObserver', class { constructor(heard: () => void) { observed = heard; } observe(): void { /* The test says when. */ } disconnect(): void { observed = () => undefined; } });
  vi.stubGlobal('requestAnimationFrame', (frame: () => void) => { asked += 1; frames.set(asked, frame); return asked; });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => { frames.delete(id); });
  stop = tellOfInset(inset as HTMLElement); window.addEventListener('resize', count);
});
afterEach(() => { stop(); window.removeEventListener('resize', count); vi.unstubAllGlobals(); });

it('tells at once of a status bar that comes late, with the window as it was', () => {
  inset.clientHeight = 836; observed();
  expect(told).toBe(1);
  observed(); draw(); draw();
  expect(told).toBe(1);
});

it('leaves the telling to a window that says it has changed, also where it says so after the inset did', () => {
  high(712); inset.clientHeight = 774; observed();
  expect(told).toBe(0);
  draw(); window.dispatchEvent(new Event('resize')); draw();
  expect(told).toBe(1);
});

it('tells itself, and once, of a window that changes and never says so', () => {
  high(712); inset.clientHeight = 774; observed(); observed();
  draw(); expect(told).toBe(0);
  draw(); expect(told).toBe(1);
  draw(); draw(); expect(told).toBe(1);
});

it('says nothing once it is no longer asked to', () => {
  high(712); inset.clientHeight = 774; observed(); draw(); stop(); draw();
  expect(told).toBe(0);
});
