/** A recording for the tests: two seconds of a quiet tone. A browser goes by what is in a file, and not by its name. */
const RATE = 8000, SECONDS = 2;
export const TONE = ((): Buffer => {
  const wave = Buffer.alloc(44 + RATE * SECONDS * 2);
  wave.write('RIFF', 0); wave.writeUInt32LE(wave.length - 8, 4); wave.write('WAVEfmt ', 8);
  wave.writeUInt32LE(16, 16); wave.writeUInt16LE(1, 20); wave.writeUInt16LE(1, 22); wave.writeUInt32LE(RATE, 24); wave.writeUInt32LE(RATE * 2, 28); wave.writeUInt16LE(2, 32); wave.writeUInt16LE(16, 34);
  wave.write('data', 36); wave.writeUInt32LE(RATE * SECONDS * 2, 40);
  for (let i = 0; i < RATE * SECONDS; i += 1) wave.writeInt16LE(Math.round(3000 * Math.sin((i / RATE) * 440 * 2 * Math.PI)), 44 + i * 2);
  return wave;
})();
