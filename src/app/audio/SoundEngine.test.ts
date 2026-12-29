import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Recordings } from './Recordings';
import { SoundEngine } from './SoundEngine';

const made: Context[] = [];
class Context {
  state = 'running';
  currentTime = 0;
  onstatechange: (() => void) | null = null;
  constructor() { made.push(this); }
  become(state: string): Promise<void> { this.state = state; this.onstatechange?.(); return Promise.resolve(); }
  resume = (): Promise<void> => this.become('running');
  suspend = (): Promise<void> => this.become('suspended');
  close = (): Promise<void> => this.become('closed');
}
const played: string[] = [];
vi.mock('./synth', () => ({ createOutput: () => ({}), cueSeconds: () => 1, playCue: (_context: unknown, _output: unknown, { name }: { name: string }) => { played.push(name); } }));
beforeEach(() => { made.length = 0; played.length = 0; vi.stubGlobal('AudioContext', Context); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('wakes up after a short time in the background', () => {
  const sound = new SoundEngine(() => undefined);
  sound.unlock();
  sound.suspend();
  vi.advanceTimersByTime(5000);
  sound.resume();
  expect(made.map(({ state }) => state)).toEqual(['running']);
});
it('starts afresh with the first touch after an hour in the background', () => {
  const sound = new SoundEngine(() => undefined);
  sound.unlock();
  sound.suspend();
  vi.advanceTimersByTime(3_600_000);
  sound.resume();
  expect(made.map(({ state }) => state)).toEqual(['closed']);
  sound.unlock();
  expect(made.map(({ state }) => state)).toEqual(['closed', 'running']);
});
it('tells when a call takes the sound, and has it back with the next touch', () => {
  const interrupted = vi.fn(), sound = new SoundEngine(interrupted);
  sound.unlock();
  sound.suspend();
  sound.resume();
  expect(interrupted).not.toHaveBeenCalled();
  void made[0]?.become('interrupted');
  expect(interrupted).toHaveBeenCalledOnce();
  sound.unlock();
  expect(made.map(({ state }) => state)).toEqual(['running']);
});
it('plays only while the context runs, and alerts first', async () => {
  const sound = new SoundEngine(() => undefined);
  sound.play([{ name: 'tap' }]);
  sound.unlock();
  sound.play([{ name: 'tap' }, { name: 'sit' }]);
  await made[0]?.suspend();
  sound.play([{ name: 'coin' }]);
  expect(played).toEqual(['sit', 'tap']);
});
it('has the music make room for an animal that sits down, and not for a tap', () => {
  const lower = vi.spyOn(Recordings.prototype, 'lower'), sound = new SoundEngine(() => undefined);
  sound.unlock(); lower.mockClear();
  sound.play([{ name: 'tap' }]); expect(lower).not.toHaveBeenCalled();
  sound.play([{ name: 'sit' }]); expect(lower).toHaveBeenCalledExactlyOnceWith(1);
  lower.mockRestore();
});
it('counts from when it fell asleep, whatever else happens in the pocket', () => {
  const sound = new SoundEngine(() => undefined);
  sound.unlock();
  sound.suspend();
  vi.advanceTimersByTime(3_600_000);
  sound.suspend();
  sound.resume();
  expect(made.map(({ state }) => state)).toEqual(['closed']);
});
