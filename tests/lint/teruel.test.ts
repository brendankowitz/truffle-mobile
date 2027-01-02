// @vitest-environment node
/** The sixth orchard waits for its day. This builds the game as it is published, and as `ORCHARDS=all` makes it, and looks in both for its words. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it } from 'vitest';
import { build, type Rollup } from 'vite';
import * as WORDS from '../../src/story/teruel';

const KEPT = process.env['ORCHARDS'];
afterEach(() => { if (KEPT === undefined) delete process.env['ORCHARDS']; else process.env['ORCHARDS'] = KEPT; });
const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
/** A short word may well stand somewhere else too. A line of four words does not. */
const LINES = linesOf(WORDS).filter((line) => line.split(' ').length > 3 && !line.startsWith('http'));
/** What the other orchards say in the same words, and said before. */
const SHARED: readonly string[] = ['Won by the end of year {year}', 'Won with no more than {blocks} limed, weeded, given spores or cleared by then', 'That is all that is missing. You can do it at the Bank.', 'The forecast in autumn was “{outlook}”: {odds}.'];
async function game(orchards: string): Promise<string> {
  process.env['ORCHARDS'] = orchards;
  const made = await build({ mode: 'production', logLevel: 'silent', build: { write: false } }) as Rollup.RollupOutput | Rollup.RollupOutput[];
  return (Array.isArray(made) ? made : [made]).flatMap(({ output }) => output).map((file) => [file.fileName, ...(file.type === 'asset' ? [...file.originalFileNames, typeof file.source === 'string' ? file.source : ''] : [file.code])].join('\n')).join('\n').replaceAll('\\n', '\n');
}

it('has not a line of it in the game that is published, and its place, animals and events where they are asked for', async () => {
  const published = await game(''), tried = await game('all');
  expect(LINES.length).toBeGreaterThan(120); expect(published.length).toBeGreaterThan(500_000);
  expect(LINES.filter((line) => published.includes(line) && !SHARED.includes(line))).toEqual([]); expect(published).not.toMatch(/Sarrión|Beetle Bea/);
  // The names of the sources are put together on the page.
  for (const line of linesOf([WORDS.PLACE, WORDS.ANIMALS, WORDS.EVENTS]).filter((one) => !/^(?:Wikipedia|https:)/.test(one))) expect(tried).toContain(line);
}, 180_000);

it('tells of the nests nowhere but in the rules, the saves and the last sheet', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).map((name) => name.replaceAll('\\', '/')).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name) && !name.startsWith('story/')), asks = (what: RegExp): readonly string[] => files.filter((name) => what.test(readFileSync(join('src', name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))).sort();
  expect(files.length).toBeGreaterThan(60);
  expect(asks(/\bboards\b/)).toEqual(['app/components/KnewOfNests.tsx', 'game/beetles.ts', 'game/replay.ts', 'game/saved.ts', 'game/state.ts']);
  // What a block would lose, which tells where the nests are just as well.
  expect(asks(/\bspoiledOn\b/)).toEqual(['game/beetles.ts', 'game/step.ts']);
  expect(asks(/\bnestsOf\b/)).toEqual(['app/components/KnewOfNests.tsx', 'game/replay.ts']);
});
