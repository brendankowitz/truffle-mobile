/**
 * Every sound in the game, made on the spot. A recipe is a few layers — a swept oscillator or a
 * swept band of noise, each with its own quick envelope — written as data so the whole set can be
 * read side by side.
 */
import type { Cue, CueName } from './cues';

interface Sweep {
  /** Seconds after the cue starts. */
  readonly at?: number;
  readonly seconds: number;
  readonly from: number;
  readonly to: number;
  readonly level: number;
  /** Seconds to reach the level. Short is a click or a knock, long is a breath. */
  readonly attack?: number;
}

/** For a tone `from`/`to` are its pitch; for noise they are the pitch of the filter over it. */
export type Layer =
  | (Sweep & { readonly wave: OscillatorType })
  | (Sweep & { readonly wave: 'noise'; readonly filter: BiquadFilterType; readonly q: number });

/** A plucked string: a bright start that is gone at once, over a softer body. */
const string = (at: number, pitch: number, level: number, seconds = 1.1): Layer[] => [
  { wave: 'triangle', at, from: pitch, to: pitch * 0.998, seconds, level },
  { wave: 'sine', at, from: pitch * 2, to: pitch * 2, seconds: seconds * 0.4, level: level * 0.45 },
  { wave: 'noise', filter: 'bandpass', q: 6, at, from: pitch * 4, to: pitch * 2, seconds: 0.04, level: level * 0.9 },
];

export const RECIPES: Readonly<Record<CueName, readonly Layer[]>> = {
  tap: [{ wave: 'triangle', from: 420, to: 500, seconds: 0.05, level: 0.14 }],
  refuse: [{ wave: 'triangle', from: 190, to: 165, seconds: 0.09, level: 0.16 }, { wave: 'triangle', at: 0.1, from: 150, to: 130, seconds: 0.12, level: 0.16 }],
  // A shovel, and what slides off it.
  spread: [{ wave: 'noise', filter: 'bandpass', q: 1.2, from: 2600, to: 900, seconds: 0.35, attack: 0.05, level: 0.26 }, { wave: 'noise', filter: 'highpass', q: 0.7, at: 0.12, from: 4200, to: 2400, seconds: 0.4, attack: 0.1, level: 0.1 }],
  plant: [{ wave: 'sine', from: 160, to: 70, seconds: 0.16, level: 0.36 }, { wave: 'noise', filter: 'lowpass', q: 1, from: 900, to: 240, seconds: 0.18, level: 0.3 }, ...string(0.12, 392, 0.08, 0.7)],
  test: [{ wave: 'sine', from: 900, to: 1300, seconds: 0.08, level: 0.1 }, { wave: 'sine', at: 0.09, from: 1100, to: 1600, seconds: 0.1, level: 0.09 }],
  coin: [{ wave: 'triangle', from: 1320, to: 1320, seconds: 0.09, level: 0.1 }, { wave: 'triangle', at: 0.07, from: 1760, to: 1760, seconds: 0.24, level: 0.1 }],
  pay: [{ wave: 'triangle', from: 660, to: 620, seconds: 0.09, level: 0.11 }, { wave: 'triangle', at: 0.08, from: 494, to: 480, seconds: 0.16, level: 0.1 }],
  season: [...string(0, 196, 0.13, 1.6), ...string(0.18, 294, 0.1, 1.5), ...string(0.36, 440, 0.09, 1.6)],
  card: [{ wave: 'noise', filter: 'bandpass', q: 1, from: 3000, to: 1500, seconds: 0.09, level: 0.2 }],
  bark: [{ wave: 'sawtooth', from: 330, to: 170, seconds: 0.1, attack: 0.01, level: 0.16 }, { wave: 'noise', filter: 'bandpass', q: 2, from: 1100, to: 600, seconds: 0.09, level: 0.24 }],
  // Up through the nose, and down again.
  oink: [{ wave: 'sawtooth', from: 260, to: 520, seconds: 0.09, attack: 0.02, level: 0.045 }, { wave: 'noise', filter: 'bandpass', q: 4, from: 900, to: 1500, seconds: 0.1, attack: 0.02, level: 0.11 }, { wave: 'sawtooth', at: 0.09, from: 540, to: 230, seconds: 0.14, attack: 0.01, level: 0.055 }, { wave: 'noise', filter: 'bandpass', q: 3, at: 0.1, from: 1300, to: 600, seconds: 0.12, attack: 0.01, level: 0.1 }],
  // Three quick breaths through a wet nose.
  whiff: [0, 0.12, 0.24].map((at) => ({ wave: 'noise', filter: 'bandpass', q: 2.4, at, from: 1500, to: 2300, seconds: 0.08, attack: 0.02, level: 0.16 })),
  sit: [...string(0, 523, 0.11, 0.8), ...string(0.12, 784, 0.1, 1)],
  praise: [...string(0, 587, 0.09, 0.6), ...string(0.09, 740, 0.09, 0.6), ...string(0.18, 880, 0.09, 0.9)],
  tear: [{ wave: 'noise', filter: 'highpass', q: 0.8, from: 2200, to: 3600, seconds: 0.12, level: 0.22 }, { wave: 'triangle', from: 220, to: 150, seconds: 0.14, level: 0.14 }],
  lift: [{ wave: 'noise', filter: 'lowpass', q: 1, from: 500, to: 1600, seconds: 0.2, attack: 0.08, level: 0.24 }, ...string(0.12, 659, 0.12, 1)],
  first: [...string(0, 294, 0.12, 1.8), ...string(0.28, 440, 0.12, 1.8), ...string(0.56, 587, 0.12, 1.8), ...string(0.84, 740, 0.12, 1.8), ...string(1.2, 880, 0.13, 2.6), ...string(1.2, 294, 0.11, 2.6)],
  event: [...string(0, 330, 0.12, 1), ...string(0.16, 311, 0.12, 1.3)],
  won: [...string(0, 392, 0.13, 1), ...string(0.16, 494, 0.13, 1), ...string(0.32, 587, 0.13, 1), ...string(0.5, 784, 0.14, 2.4), ...string(0.5, 196, 0.12, 2.4)],
  lost: [...string(0, 330, 0.12, 1.2), ...string(0.36, 262, 0.12, 1.2), ...string(0.72, 220, 0.13, 2.6)],
  bird: [{ wave: 'sine', from: 2100, to: 2700, seconds: 0.09, attack: 0.02, level: 0.028 }, { wave: 'sine', at: 0.13, from: 2700, to: 1900, seconds: 0.14, attack: 0.02, level: 0.03 }, { wave: 'sine', at: 0.36, from: 1500, to: 1520, seconds: 0.3, attack: 0.04, level: 0.024 }],
  bell: [{ wave: 'sine', from: 740, to: 738, seconds: 2.4, attack: 0.01, level: 0.03 }, { wave: 'sine', from: 1995, to: 1990, seconds: 1.1, attack: 0.01, level: 0.012 }],
  cricket: [0, 0.07, 0.14, 0.21].map((at) => ({ wave: 'triangle', at, from: 4300, to: 4400, seconds: 0.045, attack: 0.01, level: 0.014 })),
  pluck: string(0, 294, 0.055, 1.8),
};

/** How long a cue lasts: to the end of its last layer. */
export function cueSeconds(name: CueName): number {
  return Math.max(...RECIPES[name].map((layer) => (layer.at ?? 0) + layer.seconds));
}

const SILENT = 0.0001;
const noiseByContext = new WeakMap<BaseAudioContext, AudioBuffer>();

/** A second of white noise, made once per context and shared by every layer that wants some. */
function noiseOf(context: BaseAudioContext): AudioBuffer {
  let buffer = noiseByContext.get(context);
  if (buffer === undefined) {
    buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i += 1) samples[i] = Math.random() * 2 - 1;
    noiseByContext.set(context, buffer);
  }
  return buffer;
}

/** The last stage everything passes through, so that several cues at once squash rather than clip. */
export function createOutput(context: BaseAudioContext): AudioNode {
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -14;
  compressor.knee.value = 8;
  compressor.ratio.value = 8;
  compressor.attack.value = 0.003;
  compressor.release.value = 0.2;
  compressor.connect(context.destination);
  return compressor;
}

export function playCue(context: BaseAudioContext, output: AudioNode, cue: Cue, when: number): void {
  const bend = 2 ** ((cue.pitch ?? 0) / 12);

  for (const layer of RECIPES[cue.name]) {
    const start = when + (layer.at ?? 0);
    const end = start + layer.seconds;

    const gain = context.createGain();
    gain.gain.setValueAtTime(SILENT, start);
    gain.gain.exponentialRampToValueAtTime(layer.level * (cue.strength ?? 1), start + (layer.attack ?? 0.008));
    gain.gain.exponentialRampToValueAtTime(SILENT, end);
    gain.connect(output);

    let source: AudioScheduledSourceNode;
    let frequency: AudioParam;
    if (layer.wave === 'noise') {
      const noise = context.createBufferSource();
      noise.buffer = noiseOf(context);
      noise.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = layer.filter;
      filter.Q.value = layer.q;
      noise.connect(filter).connect(gain);
      source = noise;
      frequency = filter.frequency;
    } else {
      const oscillator = context.createOscillator();
      oscillator.type = layer.wave;
      oscillator.connect(gain);
      source = oscillator;
      frequency = oscillator.frequency;
    }

    frequency.setValueAtTime(layer.from * bend, start);
    frequency.exponentialRampToValueAtTime(layer.to * bend, end);
    source.start(start);
    source.stop(end);
  }
}
