// @vitest-environment node
/** What waits for its day is not in the game that is published: neither its pictures and sounds nor a word that is shown. A field in a save may be called after it. This builds the game as `npm run build` does, and searches it. */
import { afterEach, expect, it } from 'vitest';
import { build, type Rollup } from 'vite';

const KEPT = process.env['ISLAND'];
afterEach(() => { if (KEPT === undefined) delete process.env['ISLAND']; else process.env['ISLAND'] = KEPT; });
/** Every file with what it is made of and called, and all that is written in it. */
async function game(island: string): Promise<string> {
  process.env['ISLAND'] = island;
  const made = await build({ mode: 'production', logLevel: 'silent', build: { write: false } }) as Rollup.RollupOutput;
  return made.output.map((file) => [file.fileName, ...(file.type === 'asset' ? [...file.originalFileNames, typeof file.source === 'string' ? file.source : ''] : [file.code])].join('\n')).join('\n');
}
/** What a player could come upon: the files that are called after it, and its words. “Cabbage day” is an event of the orchards, and its voice is `voice-cabbage`. */
const NAMES = /\bcabbage-[a-z]+|\bwild-(?:back-cabbage|puffin)|\bcards\/cabbage|smells of cabbage/gi;

it('has nothing of the island in the game, and all of it where it is asked for', async () => {
  const published = await game(''), tried = await game('yes');
  expect(published.length).toBeGreaterThan(500_000); expect(published.match(NAMES)).toBeNull();
  for (const name of ['cabbage-land', 'cabbage-gust', 'cabbage-puffins-left', 'cabbage-lie-mudge']) expect(tried).toContain(name);
}, 180_000);
