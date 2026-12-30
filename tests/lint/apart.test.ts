// @vitest-environment node
/** What waits for its day is not in the game that is published: neither its pictures and sounds nor a word that is shown. A field in a save may be called after it. This builds the game as `npm run build` does, and searches it. */
import { afterEach, expect, it } from 'vitest';
import { build, type Rollup } from 'vite';
import * as WORDS from '../../src/story/island';

const KEPT = process.env['ISLAND'];
afterEach(() => { if (KEPT === undefined) delete process.env['ISLAND']; else process.env['ISLAND'] = KEPT; });
/** Every file with what it is made of and called, and all that is written in it. */
async function game(island: string): Promise<string> {
  process.env['ISLAND'] = island;
  const made = await build({ mode: 'production', logLevel: 'silent', build: { write: false } }) as Rollup.RollupOutput;
  return made.output.map((file) => [file.fileName, ...(file.type === 'asset' ? [...file.originalFileNames, typeof file.source === 'string' ? file.source : ''] : [file.code])].join('\n')).join('\n');
}
/** What a player could come upon: the files that are called after it, and its words. “Cabbage day” is an event of the orchards, and its voice is `voice-cabbage`. */
const NAMES = /\bcabbage-[a-z]+|\bwild-(?:back-cabbage|puffin)|\bcards\/cabbage|smells of cabbage|evening away/gi;
/** Every line that is written for it. A short one, such as “Skip”, can be said elsewhere too. */
const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const LINES = linesOf(WORDS).filter((line) => line.length > 24 && !line.startsWith('https:'));

it('has nothing of the island in the game, and all of it where it is asked for', async () => {
  const published = await game(''), tried = await game('yes');
  expect(published.length).toBeGreaterThan(500_000); expect(published.match(NAMES)).toBeNull();
  expect(LINES.length).toBeGreaterThan(50); expect(LINES.filter((line) => published.includes(line))).toEqual([]);
  expect(LINES).toContain(WORDS.GATE.failed); expect(tried).toContain(WORDS.GATE.go);
  for (const name of ['cabbage-land', 'cabbage-gust', 'cabbage-puffins-left', 'cabbage-lie-mudge']) expect(tried).toContain(name);
  // What only the Almanac will show is asked for by nothing yet.
  const later = linesOf([WORDS.PUFFIN, WORDS.SMELL, WORDS.CARD]); expect(LINES.filter((line) => !later.includes(line) && !tried.includes(line))).toEqual([]);
  // No piece of the program may be fetched ahead by a `<link>`: see `modulePreload` in vite.config.ts. Styles are, and the island has some.
  const ahead = (made: string): readonly string[] => [...made.matchAll(/m\.f=\[([^\]]*)\]/g)].flatMap(([, list = '']) => list.split(',').filter((one) => one !== ''));
  expect([...ahead(published), ...ahead(tried)].filter((one) => !one.endsWith('.css"'))).toEqual([]); expect(ahead(tried)).toContainEqual(expect.stringMatching(/island-[^/]*\.css"$/));
}, 180_000);
