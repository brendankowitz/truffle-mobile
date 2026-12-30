// @vitest-environment node
/** The fourth orchard waits for its day. This builds the game as it is published, and as `ORCHARDS=all` makes it, and looks in both for its words and its pictures. */
import { afterEach, expect, it } from 'vitest';
import { build, type Rollup } from 'vite';
import { FLOWN } from '../../src/story/flown';
import * as WORDS from '../../src/story/manjimup';

const KEPT = process.env['ORCHARDS'];
afterEach(() => { if (KEPT === undefined) delete process.env['ORCHARDS']; else process.env['ORCHARDS'] = KEPT; });
const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
/** A short word may well stand somewhere else too. A line of three words does not. */
const LINES = linesOf([WORDS, FLOWN]).filter((line) => line.split(' ').length > 3 && !line.startsWith('http'));
/** What the other orchards say in the same words, and said before. */
const SHARED = [WORDS.LIMED_CAUSES.young.was, WORDS.EVENTS.ten.told[0], FLOWN.autumn.line, FLOWN.cleared.more];
const PICTURES = ['manjimup-box-full', 'manjimup-sky-evening', 'face-sterling-look', 'icon-send', 'icon-forest-windy', 'icon-mow'];
async function game(orchards: string): Promise<string> {
  process.env['ORCHARDS'] = orchards;
  const made = await build({ mode: 'production', logLevel: 'silent', build: { write: false } }) as Rollup.RollupOutput;
  return made.output.map((file) => [file.fileName, ...(file.type === 'asset' ? [...file.originalFileNames, typeof file.source === 'string' ? file.source : ''] : [file.code])].join('\n')).join('\n').replaceAll('\\n', '\n');
}

it('has not a line and not a picture of it in the game that is published, and all of them where they are asked for', async () => {
  const published = await game(''), tried = await game('all');
  expect(LINES.length).toBeGreaterThan(120); expect(published.length).toBeGreaterThan(500_000);
  expect(LINES.filter((line) => published.includes(line) && !SHARED.includes(line))).toEqual([]); expect(PICTURES.filter((name) => published.includes(name))).toEqual([]);
  expect(PICTURES.filter((name) => !tried.includes(name))).toEqual([]); expect(LINES.filter((line) => tried.includes(line)).length).toBeGreaterThan(LINES.length * 0.8);
}, 180_000);
