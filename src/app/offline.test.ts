import { afterEach, expect, it } from 'vitest';
import { Offline } from './offline';

afterEach(() => { Reflect.deleteProperty(navigator, 'serviceWorker'); });

it('asks its worker for a place again whenever the page does, as the last time may have failed, and not at every look', async () => {
  const said: unknown[] = [], active = { postMessage: (what: unknown) => { if (typeof what === 'string' && what.startsWith('keep')) said.push(what); } }, workers = new EventTarget();
  const registration = Object.assign(new EventTarget(), { active, installing: null, waiting: null, update: () => Promise.resolve() });
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(workers, { register: () => Promise.resolve(registration) }) });
  window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  const offline = new Offline(); await offline.start();
  offline.keepPlace('plenty'); expect(said).toEqual(['keep place plenty']);
  workers.dispatchEvent(new Event('controllerchange')); expect(said).toHaveLength(1);
  offline.keepPlace('plenty'); expect(said).toHaveLength(2);
});
it('names the pictures that are wanted first before it asks for them, each time', async () => {
  const said: unknown[] = [], active = { postMessage: (what: unknown) => { if (typeof what === 'string') said.push(what); } }, workers = new EventTarget();
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: Object.assign(workers, { register: () => Promise.resolve(Object.assign(new EventTarget(), { active, installing: null, waiting: null, update: () => Promise.resolve() })) }) });
  window.matchMedia = () => ({ matches: false }) as MediaQueryList;
  const offline = new Offline(); await offline.start(); said.length = 0;
  offline.keepPlace('wild', 'wild-weka-'); offline.keepPlace('wild', 'wild-tui-');
  expect(said).toEqual(['first wild-weka-', 'keep place wild', 'first wild-tui-', 'keep place wild']);
});
