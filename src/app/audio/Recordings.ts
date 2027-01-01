/**
 * Music and voices from files, over the context of the sound engine.
 *
 * Unpacked music is large, about 8 MB for a minute in mono, so only the piece of this place is held, and for a moment
 * the one that fades away. Where somebody leafs through the places, a song waits until they stay at one. A file that is missing or broken is left out, and everything else goes on.
 */
import { addressOf, type Piece, type Recording } from './recorded';
import type { VoiceId } from '../../story/voices';

/** Under everything else, and lower still while something has to be heard. */
const MUSIC = 0.3, UNDER = 0.07, VOICE = 0.9;
const FADE = 1.5;
/** Between the end of a piece and its next beginning there is only the orchard. An MP3 cannot promise a loop without a seam. */
const REST = 12;
/** A voice waits for the sound that opens its sheet, and one that arrives long after it is no longer wanted. */
const AFTER = 0.9, TOO_LATE_MS = 6000;
/** How long a file that did not come is left alone. */
const AGAIN_MS = 60_000;
/** Enough for quiet music and for speech, and two thirds of the memory. */
const RATE = 32_000;

interface Sounding { readonly source: AudioBufferSourceNode; readonly gain: GainNode; /** When it began, or would have for it to be where it is. */ readonly from: number }

/** Safari before 14.1 answers only by calling back, and others both ways. */
const unpack = (context: BaseAudioContext, bytes: ArrayBuffer): Promise<AudioBuffer> => new Promise((ready, fail) => {
  (context.decodeAudioData(bytes, ready, fail) as Promise<AudioBuffer> | undefined)?.then(ready, fail);
});
async function load(address: string, context: BaseAudioContext): Promise<AudioBuffer> {
  const answer = await fetch(address);
  // In the app for iPhones, Capacitor hands over sound files without any status, which reads as 0. What is no sound fails in a moment.
  if (!answer.ok && answer.status !== 0) throw new Error(`${address}: ${answer.status}`);
  const bytes = await answer.arrayBuffer();
  let small: BaseAudioContext;
  try { small = new OfflineAudioContext(1, 1, RATE); } catch { small = context; }
  return unpack(small, bytes);
}

export class Recordings {
  #context: AudioContext | null = null;
  #music: GainNode | null = null;
  #output: AudioNode | null = null;
  #wanted: Piece | null = null;
  #piece: Sounding | null = null;
  #voice: Sounding | null = null;
  #line: VoiceId | null = null;
  #quietTill = 0;
  /** Runs until it is certain that this piece is wanted. */
  #waits: ReturnType<typeof setTimeout> | null = null;
  /** Where each piece was when it was left. */
  readonly #left = new Map<Piece, number>();
  readonly #failed = new Map<Recording, number>();
  readonly #coming = new Set<Recording>();

  /** Whether recorded music has this place, also while it rests between two times. */
  get musical(): boolean { return this.#piece !== null; }

  wake(context: AudioContext, output: AudioNode): void {
    this.#context = context; this.#output = output; this.#quietTill = 0;
    this.#music = context.createGain();
    this.#music.gain.value = MUSIC;
    this.#music.connect(output);
    this.#begin();
  }
  /** The context is gone, and everything on it. */
  sleep(): void { this.#leave(0); this.hush(); this.#context = null; this.#music = null; this.#output = null; }

  /** The piece for this place, or none. It may be told so as often as anybody likes. A new one is not even fetched before `wait` has gone by. */
  play(piece: Piece | null, wait = 0): void {
    if (piece !== this.#wanted) {
      this.#leave(FADE); this.#wanted = piece;
      if (this.#waits !== null) clearTimeout(this.#waits);
      this.#waits = wait === 0 ? null : setTimeout(() => { this.#waits = null; this.#begin(); }, wait);
    }
    if (this.#piece === null) this.#begin();
  }
  #begin(): void {
    const piece = this.#wanted, context = this.#context;
    if (piece === null || context === null || this.#waits !== null) return;
    void this.#fetch(`music-${piece}`, context).then((sound) => {
      // Somebody may have left it meanwhile and come back, and then it waits anew.
      if (sound === null || this.#piece !== null || this.#wanted !== piece || this.#context !== context || this.#waits !== null) return;
      this.#start(piece, sound, context, context.currentTime, this.#left.get(piece) ?? 0, FADE);
    }).catch(() => undefined);
  }
  #start(piece: Piece, sound: AudioBuffer, context: AudioContext, at: number, offset: number, fade: number): void {
    if (this.#music === null) return;
    const source = context.createBufferSource(), gain = context.createGain(), now: Sounding = { source, gain, from: at - offset };
    source.buffer = sound;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + fade);
    source.connect(gain).connect(this.#music);
    source.onended = () => { gain.disconnect(); if (this.#piece === now) this.#start(piece, sound, context, context.currentTime + REST, 0, 0.05); };
    source.start(at, offset);
    this.#piece = now;
  }
  #leave(fade: number): void {
    const piece = this.#piece, context = this.#context;
    this.#piece = null;
    if (piece === null || context === null || this.#wanted === null) return;
    const now = context.currentTime, at = now - piece.from, { gain } = piece.gain;
    // One that was resting begins anew.
    this.#left.set(this.#wanted, at > 0 && at < (piece.source.buffer?.duration ?? 0) ? at : 0);
    gain.cancelScheduledValues(now); gain.setValueAtTime(gain.value, now); gain.linearRampToValueAtTime(0, now + fade);
    piece.source.stop(now + fade);
  }

  /** Says what stands on the sheet that has just opened. Whatever was being said stops. `begun` is told at its first word. */
  say(line: VoiceId, begun: () => void = () => undefined): void {
    this.hush();
    const context = this.#context, asked = Date.now();
    if (context === null) return;
    this.#line = line;
    void this.#fetch(`voice-${line}`, context).then((sound) => {
      if (sound === null || this.#line !== line || this.#voice !== null || this.#context !== context || this.#output === null || Date.now() - asked > TOO_LATE_MS) return;
      const source = context.createBufferSource(), gain = context.createGain(), at = context.currentTime + Math.max(0, AFTER - (Date.now() - asked) / 1000), now = this.#voice = { source, gain, from: at };
      source.buffer = sound; gain.gain.value = VOICE;
      source.connect(gain).connect(this.#output);
      source.onended = () => { gain.disconnect(); if (this.#voice === now) this.#voice = null; };
      source.start(at);
      // By the clock of the audio, which stands still until the phone lets it run.
      const look = (): void => { if (this.#voice !== now) return; if (context.state === 'running' && context.currentTime >= at) begun(); else setTimeout(look, Math.max(50, (at - context.currentTime) * 1000)); };
      look();
      this.lower(at - context.currentTime + sound.duration);
    }).catch(() => undefined);
  }
  hush(): void {
    const voice = this.#voice, context = this.#context;
    this.#line = null; this.#voice = null;
    if (voice === null || context === null) return;
    voice.gain.gain.setTargetAtTime(0, context.currentTime, 0.02);
    voice.source.stop(context.currentTime + 0.1);
    this.#quietTill = 0; this.lower(0.1);
  }
  /** The music makes room for so many seconds. */
  lower(seconds: number): void {
    const context = this.#context, music = this.#music;
    if (context === null || music === null) return;
    const now = context.currentTime, till = this.#quietTill = Math.max(this.#quietTill, now + seconds);
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(UNDER, now, 0.06);
    music.gain.setTargetAtTime(MUSIC, till, 0.5);
  }

  /** Null where there is no such file, where it does not come, and while it is already on its way. */
  async #fetch(name: Recording, context: AudioContext): Promise<AudioBuffer | null> {
    const address = addressOf(name);
    if (address === null || this.#coming.has(name) || Date.now() - (this.#failed.get(name) ?? -AGAIN_MS) < AGAIN_MS) return null;
    this.#coming.add(name);
    try { return await load(address, context); } catch { this.#failed.set(name, Date.now()); return null; } finally { this.#coming.delete(name); }
  }
}
