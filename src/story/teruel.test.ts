// @vitest-environment node
/** What is said of Teruel keeps to what was agreed for it, and nothing in the game asks for it yet but by way of apart.ts. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { BEETLE_YEAR, BEETLES, PLACES, STORY } from '@game/content';
import { PEOPLE } from './people';
import * as WORDS from './teruel';

const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const ALL = linesOf(WORDS), { PLACE, GOAL, COUNTS, TRAPS, AFTER, MORE, KNEW, EVENTS } = WORDS, CAST = [...Object.keys(PEOPLE), 'sterling', 'bea'];

it('leaves nothing empty, and room only for what can be filled in', () => {
  expect(ALL.length).toBeGreaterThan(150);
  for (const text of ALL) { expect(text.trim()).toBe(text); expect(text).not.toBe(''); expect(text.replace(/\{(?:money|kg|sound|spoiled|share|count|means|block|blocks|weeks|outlook|odds|year)\}/g, '')).not.toMatch(/[{}]/); }
});
it('has nothing of what was agreed to leave out', () => {
  // No protected name, nothing French about it, no theft, no oil, nobody who drinks, and no beetle that is killed or seen.
  expect(ALL.join('\n')).not.toMatch(/trufa negra|p[ée]rigord|\bstol|\bthie(?:f|ves)\b|\bthefts?\b|truffle oil|\bwine\b|drunk|\bsherry\b|\bdead\b|\bkill|poison|corpse|squash|drown|\bolé\b|señor|siesta|methyl|sulphide|sulfide/i);
  const real = [EVENTS.fair.truth, ...linesOf(WORDS.PAGES)]; expect(ALL.filter((text) => text.includes('Sarrión') && !real.includes(text))).toEqual([]);
});
it('says the goal in the same numbers everywhere', () => {
  expect(PLACE.opening.join(' ')).toContain(GOAL.clean);
  for (const text of [GOAL.clean, AFTER.both]) { expect(text).toContain('18 kg'); expect(text).toContain('15%'); }
  expect(AFTER.spoiled).toContain('15%'); expect(AFTER.little).toContain('18 kg'); expect(GOAL.now).toMatch(/18 kg.*15%/);
  for (const text of [GOAL.letter, GOAL.cleared.line, PLACE.endings.won.told, PLACE.endings.short.told, PLACE.endings.short.clear?.told, KNEW.met, ...Object.values(KNEW.short)]) expect(text).toMatch(/\bfour\b/i);
  for (const text of Object.values(GOAL.head)) expect(text.replace('{count}', '4').length).toBeLessThanOrEqual(20);
});
it('says what a trap is for before it says what it cannot do', () => {
  const two = PLACE.opening[1] ?? ''; expect(two).toMatch(/^A trap catches beetles, and its count tells how near a nest is\./); expect(two.indexOf('four traps')).toBeGreaterThan(two.indexOf('guards'));
});
it('promises no more of a count than was measured', () => {
  expect(Object.entries(COUNTS).map(([key, { name }]) => key === name)).toEqual([true, true, true]);
  expect(COUNTS.none.means).not.toContain('as a rule'); for (const { means } of [COUNTS.few, COUNTS.many]) expect(means).toContain('as a rule');
  expect(TRAPS.sure).toBe('“None” is always right. “Few” and “many” are right about nine times in ten.');
});
it('lets on nowhere before the end where a nest is, but for one that was cleared', () => {
  const before = linesOf([GOAL, TRAPS, WORDS.HUNT, AFTER, WORDS.SURGE, WORDS.FORECAST, MORE]); expect(before.filter((text) => /nests? (?:is|are|lies?) (?:on|under) \{/.test(text))).toEqual([]);
  expect(before.filter((text) => text.includes('{blocks}'))).toEqual([TRAPS.cleared.more, AFTER.cleared.more]);
});
it('has a line of its own for one of a thing', () => {
  const counted = [TRAPS.say, TRAPS.left, TRAPS.cleared, AFTER.cleared, KNEW.aloud.nests, KNEW.aloud.cleared, KNEW.aloud.gone, KNEW.aloud.spread, KNEW.aloud.traps, WORDS.HUNT.basket, KNEW.all, KNEW.cleared, KNEW.spread, KNEW.dirty, KNEW.little, KNEW.short].filter((of): of is typeof of & { one: string; more: string } => 'one' in of && 'more' in of);
  expect(counted.length).toBe(15); for (const { one } of counted) expect(one).not.toContain('{count}');
  expect(KNEW.winter).toContain('{year}');
});
it('gives the same odds and costs everywhere', () => {
  expect(Object.values(WORDS.WARMTH).map(({ odds }) => odds)).toEqual(['1 in 50', '1 in 8', '2 in 5']); expect(KNEW.surge.luck).toContain('one in fifty');
  expect(MORE.does).toBe('1 labour and $2,000. Six traps this winter, and not four'); expect(MORE.lent).toBe('1 labour and $2,000. Five traps this winter, and not three'); expect(MORE.more).toContain('cost more than they bring in');
  for (const text of [WORDS.FORECAST.what, WORDS.SURGE.told, WORDS.TALE]) expect(text).toMatch(/up to three more nests/i);
});
it('gives the first winter a name, as no year has a number yet', () => { expect(KNEW.first).toBe('The first winter'); expect(KNEW.first).not.toMatch(/year|\{/); });
it('says of a nest in the key what became of it, and nothing of dying', () => {
  expect(KNEW.legend.cleared).toBe('A nest that was cleared'); expect(KNEW.legend.cleared).not.toBe(KNEW.legend.nest);
});
it('lets Ms Okafor advise against an early second buy, and not forbid it', () => {
  const { who, said, more } = WORDS.SECOND; expect(CAST).toContain(who); expect(said).toMatch(/^“.*”$/); expect(more).toMatch(/^You can buy it all the same\./); expect(more).toContain('{money}');
  // One or two short lines on a small phone with large text.
  expect(said.length).toBeLessThanOrEqual(90); expect(more.length).toBeLessThanOrEqual(140);
});
it('says with the traps what has to be tapped, and that a week goes by only with the button', () => {
  for (const text of [TRAPS.say.fresh, TRAPS.say.open]) expect(text).toMatch(/let a week go by\.$/); expect(TRAPS.say.fresh).toMatch(/^Tap a block to put a trap there\./);
  expect(TRAPS.go.none).toContain('without traps');
  // Whoever comes to the board has not read the letter for three seasons, and may take the flies for the beetles.
  expect(TRAPS.first).toMatch(/^Beetles spoil truffle/); expect(TRAPS.first).toContain('Flies show where the truffle is'); expect(TRAPS.flags.length).toBeLessThanOrEqual(120);
  // Above the board on a small phone with large text, where the title takes one line of some 16 letters.
  expect(TRAPS.top.last.length).toBeLessThanOrEqual(16); for (const text of Object.values(TRAPS.say)) expect(text.length).toBeLessThanOrEqual(120);
});
it('says the forecast in one line of the header, in the smallest and in large text', () => { for (const { name, odds } of Object.values(WORDS.WARMTH)) expect(WORDS.FORECAST.card.replace('{outlook}', name).replace('{odds}', odds).length).toBeLessThanOrEqual(43); });
it('tells in the evening what the last week cleared, as no count is shown after it', () => { for (const text of Object.values(AFTER.cleared)) expect(text).toMatch(/^In the last week .* next winter\.$/); });
it('keeps buttons short enough for a phone, and says below them what they do', () => {
  for (const { choices } of Object.values(EVENTS)) for (const { label, does } of choices) { expect(label.length).toBeLessThanOrEqual(24); expect(does.length).toBeLessThanOrEqual(100); expect(does).not.toMatch(/\.$/); }
  for (const label of [MORE.label, WORDS.SURGE.button]) expect(label.length).toBeLessThanOrEqual(24); for (const label of Object.values(TRAPS.go)) expect(label.length).toBeLessThanOrEqual(36);
  expect(EVENTS.shiny.choices[0]?.does).toContain('one trap fewer this winter');
});
it('gives each event two choices, an outcome for each, and somebody who is there to say it', () => {
  for (const { who, choices, outcomes, told, truth } of Object.values(EVENTS)) { expect(CAST).toContain(who); expect([choices.length, Object.keys(outcomes).length]).toEqual([2, 2]); expect(told[0]).toMatch(/^“.*”$/); expect(truth).toMatch(/made up|is ours/); }
  for (const who of [WORDS.SURGE.who, ...WORDS.REGULARS.map((one) => one.who)]) expect(CAST).toContain(who);
});
it('gives a source for every fact, and says that the nests and the counts are ours', () => {
  for (const { source } of Object.values(WORDS.PAGES)) expect(source?.url).toMatch(/^https:/);
  for (const { source, on } of Object.values(WORDS.ANIMALS)) { expect(source.url).toMatch(/^https:/); expect(['ground', 'branch', 'post']).toContain(on); }
  expect(WORDS.PAGES.beetle.game).toContain('The nests are ours'); expect(WORDS.PAGES.traps.game).toMatch(/what its count tells you.* all ours/);
});
it('has a note that fits the sheet of what is new', () => { expect(WORDS.NOTE.title.length).toBeLessThanOrEqual(30); });
it('is asked for by nothing in the game but the one file that keeps it apart', () => {
  // The people who play there in the tests, and in a test game, go by the same name and say nothing.
  const files = (readdirSync('src', { recursive: true }) as string[]).map((name) => name.replaceAll('\\', '/')).filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'story/teruel.ts' && name !== 'story/apart.ts');
  expect(files.length).toBeGreaterThan(60); expect(files.filter((name) => /['"](?![^'"]*tests\/balance\/)[^'"]*\/teruel['"]/.test(readFileSync(join('src', name), 'utf8')))).toEqual([]);
});
it('says the numbers of the rules', () => {
  const { goal, cash, loan, years } = PLACES.teruel, { traps } = BEETLES;
  expect([goal.kg, goal.share, goal.times, traps, cash, loan, years]).toEqual([18, 0.15, 4, 4, 15_000, 105_000, 8]); expect(WORDS.START).toContain('$15,000'); expect(WORDS.START).toContain('$105,000');
  expect(Object.values(WORDS.WARMTH).map(({ odds }) => odds.split(' in ').map(Number)).map(([one = 0, of = 1]) => one / of)).toEqual([...BEETLE_YEAR.odds]);
  expect([BEETLE_YEAR.nests, BEETLE_YEAR.prepare.cost, BEETLE_YEAR.prepare.labour, traps + BEETLE_YEAR.traps]).toEqual([3, 2_000, 1, 6]); expect([STORY.gift, STORY.window]).toEqual([200, 3_000]);
  expect(EVENTS.fair.choices[0]?.does).toContain('$200'); expect(EVENTS.shiny.choices[0]?.does).toContain('$3,000');
});
