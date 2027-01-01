import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Recordings } from './Recordings';

/** What was asked of the audio, with only as much behind it as is needed here. */
class Param { value = 1; readonly goals: [number, number][] = []; cancelScheduledValues(): void { this.goals.length = 0; } setValueAtTime(value: number, at: number): void { this.goals.push([value, at]); } linearRampToValueAtTime(value: number, at: number): void { this.goals.push([value, at]); } setTargetAtTime(value: number, at: number): void { this.goals.push([value, at]); } }
class Gain { readonly gain = new Param(); connect = <T>(to: T): T => to; disconnect = vi.fn(); }
class Source { buffer: { readonly name: string; readonly duration: number } | null = null; onended: (() => void) | null = null; readonly start = vi.fn(); readonly stop = vi.fn(); connect = <T>(to: T): T => to; }
class Context {
  currentTime = 100; state = 'running';
  readonly gains: Gain[] = []; readonly sources: Source[] = [];
  createGain = (): Gain => { const gain = new Gain(); this.gains.push(gain); return gain; };
  createBufferSource = (): Source => { const source = new Source(); this.sources.push(source); return source; };
  /** The files here hold their own names. */
  decodeAudioData = (bytes: ArrayBuffer): Promise<unknown> => { const name = Buffer.from(bytes).toString(); return name.includes('broken') ? Promise.reject(new Error('Not a sound')) : Promise.resolve({ name, duration: 60 }); };
}
const net = vi.fn((address: string) => Promise.resolve(new Response(address)));
let context: Context, sound: Recordings;
const settle = (): Promise<void> => new Promise((done) => { setImmediate(() => { setImmediate(() => { setImmediate(done); }); }); });
const heard = (): string[] => context.sources.map(({ buffer }) => buffer?.name ?? '');
const wake = (): void => { context = new Context(); sound.wake(context as unknown as AudioContext, new Gain() as unknown as AudioNode); };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] }); net.mockClear(); vi.stubGlobal('fetch', net);
  document.head.innerHTML = `<meta name="sounds" content="${['music-warm', 'music-hunt', 'voice-won', 'voice-pigs'].map((name) => `sound/${name}.mp3?v=1`).join(' ')}">`;
  sound = new Recordings(); wake();
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); document.head.innerHTML = ''; });

it('asks for nothing before the first touch, nor for what is not there', async () => {
  sound.sleep();
  sound.play('warm'); sound.say('won'); await settle();
  expect(net).not.toHaveBeenCalled();
  wake(); sound.play('title'); await settle();
  expect(net).not.toHaveBeenCalledWith('sound/music-title.mp3?v=1');
  expect(sound.musical).toBe(false);
});
it('plays one piece, however often it is told to', async () => {
  for (let i = 0; i < 5; i += 1) sound.play('warm');
  await settle(); sound.play('warm'); await settle();
  expect(heard()).toEqual(['sound/music-warm.mp3?v=1']);
  expect(net).toHaveBeenCalledOnce();
  expect(sound.musical).toBe(true);
});
it('fades from one place to the next, and goes on where it was', async () => {
  sound.play('warm'); await settle();
  context.currentTime = 120;
  sound.play('hunt'); await settle();
  expect(context.sources[0]?.stop).toHaveBeenCalledWith(121.5);
  context.currentTime = 150;
  sound.play('warm'); await settle();
  expect(heard()).toEqual(['sound/music-warm.mp3?v=1', 'sound/music-hunt.mp3?v=1', 'sound/music-warm.mp3?v=1']);
  expect(context.sources[2]?.start).toHaveBeenCalledWith(150, 20);
});
it('comes in softly wherever it goes, also from the beginning of a piece, and not after a rest', async () => {
  sound.play('hunt'); await settle(); expect(context.gains[1]?.gain.goals).toEqual([[0, 100], [1, 101.5]]);
  context.currentTime = 160; context.sources[0]?.onended?.(); expect(context.gains[2]?.gain.goals).toEqual([[0, 172], [1, 172.05]]);
});
it('falls silent in a place that has no music, which leaves room for the plucked strings, and goes on afterwards', async () => {
  sound.play('warm'); await settle();
  context.currentTime = 120; sound.play('title'); await settle();
  expect(context.sources[0]?.stop).toHaveBeenCalledWith(121.5); expect([heard().length, sound.musical]).toEqual([1, false]);
  context.currentTime = 200; sound.play('warm'); await settle();
  expect(context.sources[1]?.start).toHaveBeenCalledWith(200, 20); expect(sound.musical).toBe(true);
});
it('does not start a piece that arrives after everybody has gone on', async () => {
  sound.play('warm'); sound.play('hunt'); await settle();
  expect(heard()).toEqual(['sound/music-hunt.mp3?v=1']);
});
it('fetches only the song of the place where somebody stays, however quickly they leaf through the others', async () => {
  sound.play('hunt', 300); await settle(); vi.advanceTimersByTime(200); sound.play('warm', 300); sound.play('warm', 300); await settle(); vi.advanceTimersByTime(299); await settle(); expect(net).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1); await settle(); expect(heard()).toEqual(['sound/music-warm.mp3?v=1']); expect(net).toHaveBeenCalledOnce();
  // Into the game, which does not wait, whatever the title was waiting for.
  sound.play('hunt', 300); sound.play('warm'); await settle(); expect(heard()).toHaveLength(2); vi.advanceTimersByTime(1_000); await settle(); expect(heard()).toHaveLength(2);
});
it('does not begin before the wait is over, though the song was already on its way from an earlier one', async () => {
  let come: (answer: Response) => void = () => undefined; net.mockReturnValueOnce(new Promise((done) => { come = done; }));
  sound.play('warm', 300); vi.advanceTimersByTime(300); await settle(); expect(net).toHaveBeenCalledOnce();
  sound.play('hunt', 300); sound.play('warm', 300); come(new Response('sound/music-warm.mp3?v=1')); await settle(); expect(heard()).toEqual([]);
  vi.advanceTimersByTime(300); await settle(); expect(heard()).toEqual(['sound/music-warm.mp3?v=1']);
});
it('waits also when the sound wakes up meanwhile', async () => {
  sound.sleep(); sound.play('warm', 300); wake(); await settle(); expect(net).not.toHaveBeenCalled(); vi.advanceTimersByTime(300); await settle(); expect(heard()).toEqual(['sound/music-warm.mp3?v=1']);
});
it('rests at the end of a piece and begins again, and stays the only music meanwhile', async () => {
  sound.play('warm'); await settle();
  context.currentTime = 160; context.sources[0]?.onended?.();
  expect(context.sources[1]?.start).toHaveBeenCalledWith(172, 0);
  expect(sound.musical).toBe(true);
  sound.play('hunt'); await settle(); sound.play('warm'); await settle();
  expect(context.sources.at(-1)?.start).toHaveBeenCalledWith(160, 0);
});
it('goes on without a file that is missing or broken, and does not ask for it again at once', async () => {
  for (const answer of [new Response('', { status: 404 }), new Response('broken')]) {
    sound = new Recordings(); wake(); net.mockClear(); net.mockResolvedValueOnce(answer);
    sound.play('warm'); await settle(); sound.play('warm'); await settle();
    expect([heard(), sound.musical, net.mock.calls.length]).toEqual([[], false, 1]);
    await vi.advanceTimersByTimeAsync(60_000);
    sound.play('warm'); await settle();
    expect(heard()).toEqual(['sound/music-warm.mp3?v=1']);
  }
});
it('plays what comes without a status, as in the app for iPhones, and not what is no sound', async () => {
  const bare = (body: string): Response => Object.defineProperties(new Response(body), { status: { value: 0 }, ok: { value: false } });
  net.mockResolvedValueOnce(bare('broken')).mockResolvedValueOnce(bare('hunt'));
  sound.play('warm'); await settle(); expect(heard()).toEqual([]);
  sound.play('hunt'); await settle(); expect(heard()).toEqual(['hunt']);
});
it('says one thing at a time, and nothing after a tap', async () => {
  sound.say('pigs'); await settle(); sound.say('won'); await settle();
  expect(context.sources[0]?.stop).toHaveBeenCalled();
  expect(heard()).toEqual(['sound/voice-pigs.mp3?v=1', 'sound/voice-won.mp3?v=1']);
  sound.hush();
  expect(context.sources[1]?.stop).toHaveBeenCalled();
  sound.say('pigs'); sound.hush(); await settle();
  expect(context.sources).toHaveLength(2);
});
it('tells when a voice begins, and not of one that was stopped before', async () => {
  const begun = vi.fn();
  sound.say('won', begun); sound.hush(); await settle();
  expect(begun).not.toHaveBeenCalled();
  sound.say('won', begun); await settle(); sound.hush(); await vi.advanceTimersByTimeAsync(2000);
  expect(begun, 'it was stopped before its first word').not.toHaveBeenCalled();
  context.state = 'suspended';
  sound.say('won', begun); await settle(); await vi.advanceTimersByTimeAsync(5000);
  expect(begun, 'the phone does not let it be heard yet').not.toHaveBeenCalled();
  context.state = 'running'; await vi.advanceTimersByTimeAsync(1000);
  expect(begun, 'it runs, but the voice is still to come').not.toHaveBeenCalled();
  context.currentTime += 1; await vi.advanceTimersByTimeAsync(5000);
  expect(begun).toHaveBeenCalledOnce();
});
it('does not say what comes too late', async () => {
  let come: (answer: Response) => void = () => undefined;
  net.mockReturnValueOnce(new Promise((ready) => { come = ready; }));
  sound.say('won'); await vi.advanceTimersByTimeAsync(10_000); come(new Response('late')); await settle();
  expect(context.sources).toEqual([]);
});
it('has the music make room for a voice, and for whatever must be heard', async () => {
  sound.play('warm'); await settle(); sound.say('won'); await settle();
  const levels = context.gains[0]?.gain.goals ?? [];
  expect(levels.map(([level]) => level)).toEqual([0.07, 0.3]);
  expect(levels[1]?.[1]).toBeCloseTo(160.9, 1);
  sound.lower(1);
  expect(levels[1]?.[1], 'a short sound does not bring it back early').toBeCloseTo(160.9, 1);
});
it('plays on with a new context, after the phone has taken the old one', async () => {
  sound.play('warm'); await settle(); sound.sleep(); expect(sound.musical).toBe(false);
  wake(); await settle();
  expect(heard()).toEqual(['sound/music-warm.mp3?v=1']);
});
it('goes on where a sound that did come cannot be started', async () => {
  const stray = vi.fn(); process.on('unhandledRejection', stray);
  context.createBufferSource = () => { throw new Error('No more of them'); };
  sound.play('warm'); sound.say('won'); await settle(); await settle();
  process.off('unhandledRejection', stray);
  expect([net.mock.calls.length, stray.mock.calls]).toEqual([2, []]);
});
