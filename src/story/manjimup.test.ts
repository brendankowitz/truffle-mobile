// @vitest-environment node
/** What is said of Manjimup keeps to what was agreed for it, and is not in the published game yet. */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { FIRE, PLACES } from '@game/content';
import { newGame, NOTHING } from '@game/newGame';
import * as WORDS from './manjimup';
import { PEOPLE } from './people';

const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const ALL = linesOf(WORDS), { goal } = PLACES.manjimup;

it('leaves nothing empty, and room only for what can be filled in', () => {
  expect(ALL.length).toBeGreaterThan(120);
  for (const text of ALL) { expect(text.trim()).toBe(text); expect(text).not.toBe(''); expect(text.replace(/\{(?:flight|morning|mornings|kg|price|waiting|money|before|after|count|outlook|odds|blocks|saved|short|cash|worth|year)\}/g, '')).not.toMatch(/[{}]/); }
});
it('has nothing of what was agreed to leave out', () => {
  // No people whose words and knowledge are not ours, no real fire and no town that burnt, and no oil.
  expect(ALL.join('\n')).not.toMatch(/noongar|aborigin|indigenous|ancient|dreaming|didgeridoo|northcliffe|pemberton|gingin|truffle oil/i);
});
it('says first on the evening of the fire that everybody is well, and nothing in jest', () => {
  const { said, ...rest } = WORDS.FIRE; expect(said).toMatch(/^“Everybody is well, on two legs and on four\./);
  // One voice only, no blame for whoever cleared no strip, and nothing that burns while one looks.
  expect(linesOf(rest).join(' ')).not.toMatch(/[“”!?]|should|could have|if only|flames|ferris|trevor/i); expect(WORDS.TALE).toContain('Everybody is well.');
});
it('gives the same odds, blocks and kilograms everywhere', () => {
  expect(Object.values(WORDS.FOREST).map(({ odds }) => odds)).toEqual(['1 in 50', '1 in 8', '2 in 5']); expect(WORDS.KNEW.fire.luck).toContain('One in fifty');
  expect(ALL.join('\n').match(/\d+ kg\b/g)?.filter((kg) => kg !== '100 kg')).toEqual([]); expect(WORDS.STRIP.does).toContain(`up to ${FIRE.blocks[1]} blocks and not up to ${FIRE.blocks[0]}, and repairs cost $2,000 and not $8,000`); for (const text of Object.values(WORDS.KNEW.fire.few)) expect(text).toMatch(/cost \$2,000 and not \$8,000\.$/); expect(FIRE.bill).toEqual([8_000, 2_000]);
});
it('says of the soft ones the same loss everywhere', () => {
  expect(WORDS.EVENTS.soft.choices.map(({ does }) => does.match(/a (?:tenth|twentieth)/g))).toEqual([['a twentieth'], ['a tenth', 'a twentieth']]); for (const text of [WORDS.ROT, ...WORDS.EVENTS.soft.choices.map(({ does }) => does)]) expect(text).toMatch(/a (?:tenth|twentieth) of (?:this winter’s|the) ripe truffle/); expect(WORDS.ROT).toContain('a twentieth'); expect(WORDS.PAGES.rot.game).toContain('a tenth at most');
});
it('says what is in hand at the start, and how much of that is borrowed', () => {
  const { cash, loan } = newGame(1, NOTHING, 'manjimup'); expect(WORDS.START.match(/\$[\d,]+/g)?.map((sum) => Number(sum.replace(/\D/g, '')))).toEqual([cash, loan]); expect(newGame(1, { ...NOTHING, cash: 900 }, 'manjimup').cash).toBe(cash + 900);
});
it('names the same goal in the box, at the end and in what the ground knew', () => {
  for (const text of [WORDS.BOX.first, WORDS.BOX.goal, WORDS.BOX.alone.goal, WORDS.BOX.sold, WORDS.PLACE.endings.won.told]) expect(text).toContain(`${goal.kg} kg`); for (const text of [WORDS.KNEW.box.enough, WORDS.KNEW.box.less]) expect(text).toContain(`short of ${goal.kg}`);
});
it('gives each event two choices, an outcome for each, and somebody who is there to say it', () => {
  for (const { who, choices, outcomes, told, truth } of Object.values(WORDS.EVENTS)) {
    expect([...Object.keys(PEOPLE), 'sterling']).toContain(who); expect([choices.length, Object.keys(outcomes).length]).toEqual([2, 2]); expect(told[0]).toMatch(/^“.*”$/); expect(truth).toMatch(/made up|are ours/);
  }
});
it('gives a source for every fact, and says what is ours wherever the game leaves it', () => {
  for (const { source, game } of Object.values(WORDS.PAGES)) { expect(source?.url).toMatch(/^https:/); expect(game).toMatch(/ours|made up/); }
  for (const { source } of Object.values(WORDS.ANIMALS)) expect(source.url).toMatch(/^https:/);
});
it('is asked for by the switch and by nothing else', () => {
  const files = (readdirSync('src', { recursive: true }) as string[]).map((name) => name.replaceAll('\\', '/')).filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'story/manjimup.ts');
  expect(files.length).toBeGreaterThan(60); expect(files.filter((name) => /story\/manjimup|\.\/manjimup['"]|sterling vance/i.test(readFileSync(join('src', name), 'utf8')))).toEqual(['story/apart.ts']);
});
