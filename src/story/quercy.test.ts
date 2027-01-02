// @vitest-environment node
/** What is said of Quercy keeps to what was agreed for it in docs/plans/orchards.md. */
import { expect, it } from 'vitest';
import { STREET as RULES } from '@game/content';
import { mend } from '@game/disaster';
import { graze } from '@game/farm';
import { tire } from '@game/ground';
import { newGame } from '@game/newGame';
import { PEOPLE } from './people';
import * as WORDS from './quercy';

const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const ALL = linesOf(WORDS), { MARKET, KNEW, AFTER, STREET, OFFER, EVENTS, PROPS, PLACE } = WORDS;

it('leaves nothing empty, and room only for what can be filled in', () => {
  expect(ALL.length).toBeGreaterThan(150);
  for (const text of ALL) { expect(text.trim()).toBe(text); expect(text).not.toBe(''); expect(text.replace(/\{(?:price|rope|money|kg|day|count|street|outlook|odds|blocks|saved|year|place)\}/g, '')).not.toMatch(/[{}]/); }
});
it('has nothing of what was agreed to leave out', () => {
  // None of the registered names, no oil, no accent written out, nobody who drinks, and no cheat.
  expect(ALL.join('\n')).not.toMatch(/truffe noire|black truffle of|du lot\b|de lalbenque|truffle oil|\bzis\b|\bzee\b|sacr[eé]|mon dieu|ooh la|monsieur|madame|\bwine\b|drunk|cheat|crook|\bsly\b|moustache|beret/i);
  // The real market is named only where a true thing is said of it, and never as the place of the game.
  const real = [WORDS.WHISTLE.truth, EVENTS.omelette.truth, ...linesOf(WORDS.PAGES)]; expect(ALL.filter((text) => text.includes('Lalbenque') && !real.includes(text))).toEqual([]);
});
it('says the state of the street in words, and each offer as what it is', () => {
  for (const [key, { name, today }] of Object.entries(STREET)) { expect(name.toLowerCase()).toBe(`${key} baskets`); expect(today).toBe(`${name} today.`); }
  expect(new Set(Object.values(STREET).map(({ more }) => more)).size).toBe(3);
  expect(OFFER.low.said).toContain('not much'); expect(OFFER.high.said).toContain('a good deal'); for (const { said } of Object.values(OFFER)) expect(said).toContain('{price} a kilogram');
});
it('does not let on before the choice what the rope will bring', () => {
  for (const text of [...linesOf(STREET), ...linesOf(OFFER), ...linesOf([MARKET.first, MARKET.top, MARKET.holds, MARKET.small, MARKET.empty, MARKET.nod, MARKET.wait])]) expect(text).not.toContain('{rope}');
  for (const text of [...Object.values(MARKET.rope), MARKET.fixedRope]) { expect(text).toContain('{rope} a kilogram'); expect(text).toContain('{price}'); }
});
it('promises no number of market days, and says well sold only where it counts', () => {
  for (const text of Object.values(MARKET.top)) { expect(text).toMatch(/^Market day \{day\} this winter/); expect(text.length).toBeLessThanOrEqual(60); }
  for (const text of [MARKET.light, MARKET.even, MARKET.only, ...linesOf(MARKET.boxes), ...linesOf(MARKET.marks)]) expect(text).not.toMatch(/well sold/i);
  for (const text of [...linesOf(MARKET.boxes), ...linesOf(MARKET.marks)]) expect(text.length).toBeLessThanOrEqual(26);
  expect(WORDS.REGULARS.filter(({ when }) => when === 'The second market day').map(({ who }) => who)).toEqual(['ferris', 'okafor']);
});
it('says in one line what well sold is, and the same number of baskets everywhere', () => {
  const one = 'A basket is well sold if you took the better of the two prices.'; expect(MARKET.first).toContain(one); expect(PLACE.opening.join(' ')).toContain(one); expect(one.length).toBeLessThan(80);
  expect(MARKET.goal).toContain('of 12 baskets'); for (const text of [PLACE.opening[2], MARKET.small, MARKET.over, MARKET.owes, MARKET.done, PLACE.endings.won.said, PLACE.endings.won.told, PLACE.endings.short.told, PLACE.endings.short.clear?.told, ...Object.values(KNEW.market.short), KNEW.market.met]) expect(text).toMatch(/twelve|twelfth/i);
  for (const text of [MARKET.first, MARKET.small, MARKET.light, MARKET.even]) expect(text).toContain('1 kg');
});
it('has a line of its own for one of a thing', () => {
  const counted = [AFTER.days, AFTER.well, KNEW.market.days, KNEW.market.waits, KNEW.market.rope, KNEW.market.high, KNEW.market.short];
  for (const { one, more } of counted) { expect(one).toMatch(/\b(?:one|once)\b/i); expect(one).not.toContain('{count}'); expect(one).not.toMatch(/\b(?:days|baskets short|times)\b/); expect(more).toContain('{count}'); }
  // Nothing else is counted, but for the goal, which is always out of twelve, and what is only said of more than twelve.
  const own = counted.map(({ more }) => more); expect(ALL.filter((text) => text.includes('{count}') && !own.includes(text as never))).toEqual([MARKET.top.so, MARKET.top.over, MARKET.goal, MARKET.over, WORDS.GOAL.head.so, WORDS.GOAL.head.over]); expect(MARKET.top.so).toContain('of 12 well sold'); expect(MARKET.top.over).not.toContain('12');
});
it('promises no money for what is not fit for the rope', () => { for (const text of [MARKET.beside, MARKET.unfit, MARKET.besides, MARKET.left]) { expect(text).toContain('{kg} kg'); expect(text).toContain('not fit for the rope'); expect(text).toContain('Nobody pays for it'); expect(text).not.toMatch(/\bsold\b|harvest/); } });
it('says twice and not two times', () => { for (const { two } of [KNEW.market.waits, KNEW.market.rope, KNEW.market.high]) { expect(two).toMatch(/\btwice\b/i); expect(two).not.toContain('{count}'); } });
it('says how often the offer is right where the street does not say it, by the numbers of the rules', () => {
  const { honest, offer, rope: { some: [few, many] }, noise } = RULES, above = (mean: number, price: number): number => Math.min(1, Math.max(0, (mean * (1 + noise) - price) / (2 * mean * noise)));
  const waits = honest * above(many, offer.high) + (1 - honest) * above(few, offer.high), nods = 1 - (1 - honest) * above(many, offer.low) - honest * above(few, offer.low);
  expect(KNEW.market.could).toContain('about two times in three'); for (const right of [waits, nods]) expect(Math.abs(right - 2 / 3)).toBeLessThan(0.04);
});
it('has a goal that is short enough for the header, and a gate that says where to win', () => {
  for (const text of Object.values(WORDS.GOAL.head)) expect(text.replace('{count}', '12').length).toBeLessThanOrEqual(18);
  expect(WORDS.WIND.about.name).not.toContain('wind'); expect(PLACE.locked).not.toContain('{'); expect(MARKET.ends.sure.length).toBeLessThanOrEqual('Leave the truffles?'.length);
});
it('keeps buttons short enough for a phone, and says below them what they do', () => {
  for (const { label, does } of [MARKET.nod, MARKET.wait]) { expect(label.length).toBeLessThanOrEqual(18); expect(does.length).toBeLessThanOrEqual(60); }
  for (const label of [MARKET.watch, PROPS.label, WORDS.EVENING.button, WORDS.WHISTLE.button, WORDS.SECOND.button, ...Object.values(EVENTS).flatMap(({ choices }) => choices.map((choice) => choice.label))]) expect(label.length).toBeLessThanOrEqual(24);
  for (const does of [PROPS.does, ...Object.values(EVENTS).flatMap(({ choices }) => choices.map((choice) => choice.does))]) { expect(does.length).toBeLessThanOrEqual(150); expect(does).not.toMatch(/\.$/); }
});
it('says first on the evening of the gale that nobody was hurt, and nothing in jest', () => {
  const { said, ...rest } = WORDS.EVENING; expect(said).toMatch(/^“Nobody was out in it, and everybody is well,/);
  expect(linesOf(rest).join(' ')).not.toMatch(/[“”!?]|should|could have|if only|ferris|trevor/i); expect(WORDS.TALE).toContain('Everybody is well.');
});
it('gives the same odds, blocks and costs everywhere', () => {
  expect(Object.values(WORDS.WIND).map(({ odds }) => odds)).toEqual(['1 in 50', '1 in 8', '2 in 5']); expect(KNEW.gale.luck).toContain('One in fifty');
  for (const text of Object.values(KNEW.gale.few)) expect(text).toContain('$2,000 and not $9,000');
  expect(PROPS.does).toMatch(/^1 labour and \$800\. .* 3 blocks and not 13, .* \$2,000 and not \$9,000$/);
});
it('says of old oaks that they are tired, and what helps, without a number', () => {
  expect(WORDS.OLD.line).toMatch(/old and tired, and bear less/); expect(WORDS.OLD.line).toContain('keeps them from tiring further'); expect(WORDS.OLD.line).not.toMatch(/\d|half|percent|years old/); expect(WORDS.OLD.line.length).toBeLessThanOrEqual(130);
});
it('says what the offer for a winter takes away', () => {
  const [take] = EVENTS.winter.choices; expect(take?.does).toMatch(/^The money is sure: 90%/); expect(take?.does).toMatch(/not asked on market days/); expect(take?.does).toMatch(/well sold only if the rope brings less/);
});
it('gives each event two choices, an outcome for each, and somebody who is there to say it', () => {
  for (const { who, choices, outcomes, told, truth } of Object.values(EVENTS)) {
    expect([...Object.keys(PEOPLE), 'sterling']).toContain(who); expect([choices.length, Object.keys(outcomes).length]).toEqual([2, 2]); expect(told[0]).toMatch(/^“.*”$/); expect(truth).toMatch(/made up|is ours/);
  }
  for (const who of [WORDS.WHISTLE.who, WORDS.EVENING.who, ...WORDS.REGULARS.map((one) => one.who)]) expect(Object.keys(PEOPLE)).toContain(who); expect(WORDS.WHISTLE.truth).toContain('made up');
});
it('promises nothing for the wrong truffle but what that market gives', () => {
  const { choices, outcomes } = WORDS.WRONG; expect(Object.keys(outcomes)).toEqual(['honest', 'caught']); expect(Object.keys(choices)).toEqual(['0', '2']); expect(choices[0]?.does).toMatch(/^It brings nothing/);
  expect(linesOf(WORDS.WRONG).join(' ')).not.toMatch(/broker|chef|restaurant|quarter|full price/i); expect(outcomes['caught']).toContain('$1,500');
  for (const { label, does } of Object.values(choices)) { expect(label.length).toBeLessThanOrEqual(24); expect(does.length).toBeLessThanOrEqual(100); expect(does).not.toMatch(/\.$/); }
});
it('sends nobody for lime or pipes, and takes no ordinary storm for the gale', () => {
  expect(WORDS.NEW_CAUSES.young.could).toContain('needs no lime'); expect(WORDS.OLD_CAUSES.dry.could).toContain('Nobody sells pipes here'); expect(linesOf(WORDS.HERE.storm).join(' ')).not.toMatch(/gale|[“”!?]/i); expect(WORDS.MARKET.ends.hint).not.toContain('sells');
});
it('gives a source for every fact, and says what is ours wherever the game leaves it', () => {
  for (const { source, game } of Object.values(WORDS.PAGES)) { expect(source?.url).toMatch(/^https:/); expect(game).toMatch(/\bours\b|our choice|^Here/); }
  for (const { source } of Object.values(WORDS.ANIMALS)) expect(source.url).toMatch(/^https:/);
});
it('says of a block that the gale hit only what is true of sheep too, which weed and do not prune', () => {
  const { BROKEN, EVENING, OLD_CAUSES } = WORDS;
  for (const text of [EVENING.next, BROKEN.tended, BROKEN.still, OLD_CAUSES.broken.could]) { expect(text).toMatch(/\bweeded\b/); expect(text).not.toMatch(/prun/i); }
  // What is still to do goes by the name of the job.
  expect(BROKEN.untended).toMatch(/^Weed and prune it before the winter ends/); expect(EVENING.next.length).toBeLessThanOrEqual(136);
});
it('promises of the sheep what they do: an old oak tires no further, and bears again sooner after a gale', () => {
  const state = newGame(3, undefined, 'quercy'), [eaten, left] = state.blocks; if (eaten === undefined || left === undefined) throw new Error('No blocks');
  state.season = 4; state.farm.places[0] = { what: 'sheep', since: 0 }; graze(state, [eaten.id]); for (const block of [eaten, left]) block.barren = 2;
  const tired = [eaten.tired, left.tired]; tire(state); mend(state); expect([eaten.tired, left.tired]).toEqual([tired[0], (tired[1] ?? 0) + 1]); expect([eaten.barren, left.barren]).toEqual([0, 1]);
  expect(WORDS.HERE.sheep).toContain('tire no further that year'); expect(WORDS.HERE.sheep).toContain('sooner after a gale'); expect(WORDS.HERE.sheep.length).toBeLessThanOrEqual(WORDS.HERE.shelter.length);
});
