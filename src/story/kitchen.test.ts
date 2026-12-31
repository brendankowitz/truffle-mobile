// @vitest-environment node
/** What is said of the kitchen is short, true at every place, and has nothing in it that was agreed to leave out. */
import { expect, it } from 'vitest';
import { CARD_WORDS } from './cards';
import * as WORDS from './kitchen';

const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const ALL = linesOf(WORDS), { GOODS, KITCHEN, PAGES, STAND, TILE } = WORDS;

it('leaves nothing empty, and room only for what can be filled in', () => {
  expect(ALL.length).toBeGreaterThan(30);
  for (const text of ALL) { expect(text.trim()).toBe(text); expect(text).not.toBe(''); expect(text.replace(/\{(?:money|kg|have)\}/g, '')).not.toMatch(/[{}]/); }
});
it('never speaks of oil, nor of what was not found out', () => {
  expect(ALL.join('\n')).not.toMatch(/\boils?\b|\blaw|licen[cs]e|\bkeeps? for\b|\bmilk (?:the|your|our)\b/i);
});
it('says on every tile what it brings and when, and the same on the shelf', () => {
  for (const { name, does, book, waits } of Object.values(GOODS)) {
    expect(name.length).toBeLessThanOrEqual(18); expect(does.length).toBeLessThanOrEqual(80); expect(does).toMatch(/^\{money\} at the stand, (?:in spring|next autumn)/); expect(does).not.toMatch(/\.$/);
    expect(waits).toBe(`${book}, sold as ${does.includes('in spring') ? 'spring' : 'autumn'} ends.`);
  }
  expect(new Set(Object.values(GOODS).map(({ book }) => book)).size).toBe(3);
});
it('asks for the same truffle and the same jars everywhere', () => {
  for (const text of [KITCHEN.sum, STAND.keep]) expect(text).toContain('300 g'); for (const text of [GOODS.honey.does, TILE.few, TILE.none, STAND.keep]) expect(text).toMatch(/\bten jars\b/);
  expect(ALL.join('\n').match(/\d+ g\b/g)?.every((amount) => amount === '300 g')).toBe(true);
});
it('does not speak of scales or a broker, as there are none where truffle is flown out', () => { expect(linesOf([KITCHEN, GOODS, TILE, STAND]).join('\n')).not.toMatch(/\bscales\b|\bbroker\b|\bbasket\b/i); });
it('leaves the Season Card with money for nothing out of it', () => { expect(Object.values(CARD_WORDS.butter).join(' ')).not.toMatch(/truffle|kitchen|butter/i); });
it('gives a source for every fact, and says what is ours', () => {
  expect(Object.keys(PAGES)).toEqual(['salt', 'jar', 'dairy']);
  for (const { source, game, text } of Object.values(PAGES)) { expect(source.url).toMatch(/^https:/); expect(game).toMatch(/\bours\b|\bmade up\b/); expect(text.join(' ').length).toBeLessThan(260); }
});
