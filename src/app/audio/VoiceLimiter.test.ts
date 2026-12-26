import { expect, it } from 'vitest';
import { MAX_VOICES, MAX_VOICES_WITH_ALERTS, VoiceLimiter } from './VoiceLimiter';

it('keeps the same cue apart, longer for those a morning repeats', () => {
  const voices = new VoiceLimiter();
  expect([voices.admit('tap', 0, 1), voices.admit('tap', 0.01, 1), voices.admit('tap', 0.06, 1)]).toEqual([true, false, true]);
  expect([voices.admit('whiff', 0, 1), voices.admit('whiff', 1, 1), voices.admit('whiff', 1.3, 1)]).toEqual([true, false, true]);
});
it('keeps room above the ordinary for what must not be missed, and frees it as cues end', () => {
  const voices = new VoiceLimiter(), ordinary = ['tap', 'coin', 'pay', 'card', 'bark', 'lift', 'plant'] as const;
  expect(ordinary.map((name) => voices.admit(name, 0, 1))).toEqual([...Array<boolean>(MAX_VOICES).fill(true), false]);
  expect((['sit', 'event', 'first', 'won'] as const).map((name) => voices.admit(name, 0, 1))).toEqual([...Array<boolean>(MAX_VOICES_WITH_ALERTS - MAX_VOICES).fill(true), false]);
  expect(voices.admit('plant', 1, 1)).toBe(true);
});
it('forgets everything when reset', () => {
  const voices = new VoiceLimiter();
  voices.admit('tap', 0, 1);
  voices.reset();
  expect(voices.admit('tap', 0, 1)).toBe(true);
});
