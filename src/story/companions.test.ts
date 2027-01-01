/** What is said of the five holds by the rules. */
import { expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { COMPANION_NAMES, COMPANIONS, nameFor, type Companion } from '@game/content';
import { findRate, NATURE, SCHOOL, teach } from '@game/dog';
import { newGame } from '@game/newGame';
import { newHunt, stepHunt } from '@game/hunt';
import { adviceFor } from '../app/advice';
import { PAGES } from './almanac';
import { CARD_WORDS, cardWordsFor } from './cards';
import { KIND_NAMES, KIND_SHORT, natureOf, schoolOf, sortOf } from './companions';

/** The seasons that school takes with so many lessons in each, all as good as `well`. */
const seasons = (who: Companion, well: number, lessons = 1): number => { const dog = newDog(who); let taken = 0; for (; dog.schooling < SCHOOL; taken += 1) { dog.lessons = 0; for (let i = 0; i < lessons; i += 1) teach(dog, well); } return taken; };
const NUMBERS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** Whoever is at the end of a scale, alone or with others. */
const ends = (key: 'nose' | 'drive' | 'stamina' | 'learns' | 'trust', way: 1 | -1): Companion[] => { const most = Math.max(...COMPANIONS.map((who) => NATURE[who][key] * way)); return COMPANIONS.filter((who) => NATURE[who][key] * way === most); };
const saying = (words: RegExp, patient = false): Companion[] => COMPANIONS.filter((who) => words.test(natureOf(who, patient)));

it('gives each a name to start with, and says beside it what it is', () => {
  expect(COMPANIONS.map((who) => [COMPANION_NAMES[who], KIND_NAMES[who], KIND_SHORT[who], sortOf(who)].join())).toEqual(['Mudge,kelpie cross,Kelpie,dog', 'Waldi,dachshund,Dachshund,dog', 'Duchess,Cavalier King Charles,Cavalier,dog', 'Waffles,beagle,Beagle,dog', 'Piglet,piglet,Piglet,pig']);
  for (const who of COMPANIONS) expect(nameFor(who, COMPANION_NAMES[who])).toBe(COMPANION_NAMES[who]);
  for (const empty of ['\u115F', '\u1160', '\u2800', '\u3164', '\uFFA0', '\u3164 \u2800']) expect(nameFor('beagle', empty)).toBe('Waffles');
  expect(nameFor('beagle', '\u3164Pip\u2800')).toBe('Pip'); expect(nameFor('beagle', '한나')).toBe('한나');
});
it('keeps nothing in a name that nobody sees, and what its script needs', () => {
  const named = (text: string): string => nameFor('beagle', text), HEART = '\u2764\uFE0F', FARMER = '\u{1F469}\u200D\u{1F33E}', KSHA = '\u0915\u094D\u200D\u0937', MI = '\u0645\u06CC\u200C\u062E';
  for (const unseen of ['\u200B', '\u061C', '\u00AD', '\u034F', '\u2060', '\uFEFF', '\u180E', '\uFFF9', '\u{E0041}', '\u200C', '\u200D', '\uFE0F']) { expect(named(`Pi${unseen}p`), unseen).toBe('Pip'); expect(named(`${unseen}Waldi${unseen.repeat(20)}ne${unseen}`), unseen).toBe('Waldine'); expect(named(unseen.repeat(3)), unseen).toBe('Waffles'); }
  for (const whole of [HEART, `Pip ${HEART}`, FARMER, KSHA, MI, '1\uFE0F\u20E3']) expect(named(whole)).toBe(whole);
  // One that is cut in the middle of a joined sign loses the joiner too, and what was kept once stays as it is.
  expect(named(`Waffles1${FARMER}`)).toBe('Waffles1\u{1F469}');
  const parts = ['a', '\uFE0F', '\u200D', '\u200C', '\u{1F469}', '\u0915', '\u094D', ' ', '\u200B', '1', '\u20E3', '\u2764']; for (let i = 0; i < 20_000; i += 1) { let of = i * 7919 + 13; const text = Array.from({ length: 13 }, () => { of = (of * 1_103_515 + 12_345) % 2_147_483_647; return parts[of % parts.length] ?? ''; }).join(''), once = named(text); if (named(once) !== once || Array.from(once).length > 10) expect.fail(JSON.stringify(text)); }
});
it('says of each only what its nature bears out', () => {
  const first = (who: Companion): number => findRate({ ...newGame(1), dog: newDog(who) }, 'mudge');
  expect(saying(/Slow to start/)).toEqual([...COMPANIONS].sort((a, b) => first(a) - first(b)).slice(0, 1));
  expect(saying(/nobody will trust you more/)).toEqual(ends('trust', 1));
  expect(saying(/best nose of all/)).toEqual(ends('nose', 1));
  expect(saying(/soft nose/)).toEqual(ends('nose', -1));
  expect(saying(/fine nose/)).toEqual(COMPANIONS.filter((who) => NATURE[who].nose === 4));
  expect(saying(/Learns fast/)).toEqual(COMPANIONS.filter((who) => NATURE[who].learns > 1));
  expect(saying(/Slow to learn/)).toEqual(ends('learns', -1));
  expect(saying(/walks slowly/)).toEqual(ends('drive', -1));
  expect(saying(/short morning/)).toEqual(ends('stamina', -1));
  expect(saying(/goes where that goes/)).toEqual(COMPANIONS.filter((who) => NATURE[who].wander > 0));
  expect(saying(/eats some/)).toEqual(COMPANIONS.filter((who) => NATURE[who].eats > 0));
});
it('says who will not wait, and says nothing of it where nobody digs unasked', () => {
  expect(saying(/will not wait/)).toEqual(COMPANIONS.filter((who) => NATURE[who].steadiness < 3));
  expect(saying(/Waits for you/)).toEqual(COMPANIONS.filter((who) => NATURE[who].steadiness === 5));
  expect(saying(/wait/i, true)).toEqual([]);
  // As the hunt has it: with patient animals even the piglet sits for a minute.
  const digs = (patient: boolean): boolean => { const { drive, steadiness } = NATURE.piglet, hunt = newHunt({ seed: 1, truffles: 1, skill: 1, drive, steadiness, patient }); hunt.dog.mood = 'sit'; for (let i = 0; i < 1_800; i += 1) stepHunt(hunt, null); return hunt.lift !== null; };
  expect([digs(false), digs(true)]).toEqual([true, false]);
});
it.each(COMPANIONS)('names the seasons that school takes the %s, with good lessons and with plain ones', (who) => {
  expect(schoolOf(who).toLowerCase()).toBe(`${NUMBERS[seasons(who, 1)] ?? '?'} or ${NUMBERS[seasons(who, 0.4)] ?? '?'} seasons to train`);
});
it('has to say that it means a lesson in each season, as some are done sooner with two', () => {
  expect(COMPANIONS.filter((who) => seasons(who, 1, 2) < seasons(who, 1))).toEqual(expect.arrayContaining(['dachshund', 'piglet']));
  expect([seasons('dachshund', 1, 2), seasons('piglet', 1, 2)]).toEqual([3, 3]);
});
it('names the same span for all of them together, in the Almanac and by Ferris', () => {
  const all = COMPANIONS.flatMap((who) => [seasons(who, 1), seasons(who, 0.4)]), span = `about ${NUMBERS[Math.min(...all)] ?? '?'} to ${NUMBERS[Math.max(...all)] ?? '?'} seasons, with a lesson in each`, state = Object.assign(newGame(3), { season: 5 });
  for (const block of state.blocks) Object.assign(block, { tree: 'oak', stock: 'certified', planted: 4, tended: true, known: { ...block.known, ph: { value: 7.8, at: 4, added: 0 } } });
  expect(PAGES.dogs.game).toContain(span);
  expect(adviceFor(state)).toMatchObject({ who: 'ferris', more: expect.stringContaining(span) as string });
});
it.each(COMPANIONS)('has the two cards of the Kennel speak of the %s', (who) => {
  const The = COMPANION_NAMES[who], the = The;
  expect(cardWordsFor('rest', The)).toEqual({ title: 'A day at the river', line: `${The} finds a stick. Then a better stick.`, does: `${The} trusts you more` });
  expect(cardWordsFor('oldDog', The)).toEqual({ title: 'An old hand', line: `A retired truffle dog visits. ${The} copies everything, naps included.`, does: `Half a season’s schooling for ${the}` });
  expect(cardWordsFor('sleep', The)).toBe(CARD_WORDS.sleep);
});
it('names and describes nobody on the box by the road', () => { expect(Object.values(CARD_WORDS.puppy).join(' ')).not.toMatch(/mudge|dachshund|cavalier|beagle|pig|dog|pup|ears|feet/i); });
