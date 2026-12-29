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
