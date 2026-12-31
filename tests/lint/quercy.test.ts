// @vitest-environment node
/** The fifth orchard waits for its day. This builds the game as it is published, and as `ORCHARDS=all` makes it, and looks in both for its words. Its pictures are held by `src/render/urls.test.ts`. */
import { afterEach, expect, it } from 'vitest';
import { build, type Rollup } from 'vite';
import * as WORDS from '../../src/story/quercy';

const KEPT = process.env['ORCHARDS'];
afterEach(() => { if (KEPT === undefined) delete process.env['ORCHARDS']; else process.env['ORCHARDS'] = KEPT; });
const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
/** A short word may well stand somewhere else too. A line of four words does not. */
const LINES = linesOf(WORDS).filter((line) => line.split(' ').length > 3 && !line.startsWith('http'));
/** What the other orchards say in the same words, and said before. The ledger has the last of them, as all its lines are in the rules. */
const SHARED: readonly string[] = [WORDS.OLD_CAUSES.dry.was, 'It bears nothing this winter.', 'Bad luck. One in fifty.', 'Won by the end of year {year}', 'Won with no more than {blocks} limed, weeded, given spores or cleared by then', 'One labour. Reputation up', WORDS.EVENTS.winter.title];
async function game(orchards: string): Promise<string> {
  process.env['ORCHARDS'] = orchards;
  const made = await build({ mode: 'production', logLevel: 'silent', build: { write: false } }) as Rollup.RollupOutput | Rollup.RollupOutput[];
  return (Array.isArray(made) ? made : [made]).flatMap(({ output }) => output).map((file) => [file.fileName, ...(file.type === 'asset' ? [...file.originalFileNames, typeof file.source === 'string' ? file.source : ''] : [file.code])].join('\n')).join('\n').replaceAll('\\n', '\n');
}

it('has not a line of it in the game that is published, and its place, animals and events where they are asked for', async () => {
  const published = await game(''), tried = await game('all');
  expect(LINES.length).toBeGreaterThan(120); expect(published.length).toBeGreaterThan(500_000);
  expect(LINES.filter((line) => published.includes(line) && !SHARED.includes(line))).toEqual([]); expect(published).not.toMatch(/Saint-Patient|grey cap|Lalbenque/);
  for (const line of linesOf([WORDS.PLACE, WORDS.ANIMALS, WORDS.EVENTS])) expect(tried).toContain(line);
}, 180_000);
