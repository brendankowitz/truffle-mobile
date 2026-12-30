/** What must hold at Manjimup, over the same 1,000 orchards for everybody. The players are in `manjimup.ts`, the tests of the box and of the odds with the rules, and what stands beside the orchard in `farm.test.ts`. */
import { describe, expect, it } from 'vitest';
import { BOX, STORY } from '@game/content';
import { newGame } from '@game/newGame';
import { MANJIMUP } from './manjimup';
import { play, type Habits, type Run } from './players';

const N = 1_000, known = new Map<string, readonly Run[]>();
function runs(name: string, more: Partial<Habits> = {}): readonly Run[] {
  const habits = MANJIMUP[name], key = `${name} ${JSON.stringify(more)}`; if (habits === undefined) throw new Error(name);
  const all = known.get(key) ?? Array.from({ length: N }, (_, i) => play(i * 977 + 5, { ...habits, ...more }, undefined, 'manjimup')); known.set(key, all); return all;
}
const share = (all: readonly Run[], of: (run: Run) => boolean): number => all.filter(of).length / N * 100, won = ({ state }: Run): boolean => state.won, wins = (name: string, more?: Partial<Habits>): number => share(runs(name, more), won), helped = (name: string, more?: Partial<Habits>): number => share(runs(name, more), ({ lifelineIn }) => lifelineIn !== null);
const money = (name: string, more?: Partial<Habits>): number => runs(name, more).reduce((sum, { state }) => sum + state.cash - state.loan - state.owed, 0) / N;

it('counts the mornings that somebody went out, and not the block that Gaston emptied', () => {
  const state = newGame(3, undefined, 'manjimup'), flies = (): unknown => MANJIMUP['everySecond']?.sends?.(state);
  state.season = 27; state.hunted = [4]; expect(flies()).toBe(false); state.hunted = [4, 5]; expect(flies()).toBe(true);
  state.later = [{ id: 'gaston', since: 24, choice: 0, block: 4 }]; expect(flies()).toBe(false); state.hunted.push(6); expect(flies()).toBe(true);
});

describe('Manjimup', () => {
  it('is won by whoever tests, tends, mows by the forecast and fills the box, and seldom with a Lifeline', () => { expect(wins('careful')).toBeGreaterThanOrEqual(82); expect(helped('careful')).toBeLessThanOrEqual(7); });
  it('leaves a learner a good chance', () => { expect(wins('learner')).toBeGreaterThanOrEqual(73); expect(wins('learner')).toBeLessThanOrEqual(83); });
  it('is won far less often by whoever flies once a winter', () => { expect(wins('onceAWinter')).toBeLessThanOrEqual(wins('careful') - 25); });
  it('costs whoever flies every morning a great deal of money', () => { expect(money('everyMorning')).toBeLessThanOrEqual(money('careful') - 20_000); });
  it('can be won by the sum on the screen alone', () => { expect(wins('bySum')).toBeGreaterThanOrEqual(wins('careful') - 4); });
  it('pays for a strip when the forest is dry', () => { expect(money('mowsNever')).toBeLessThanOrEqual(money('careful') - 3_000); expect(helped('mowsNever')).toBeGreaterThanOrEqual(helped('careful') + 8); });
  it('does not pay for one every spring', () => { expect(money('mowsAlways')).toBeLessThanOrEqual(money('careful')); });
  it('lets nobody go under by a fire alone, and hardly anybody lose by it', () => {
    for (const name of ['careful', 'learner', 'mowsNever']) for (const { state } of runs(name)) expect(state.ending, name).not.toBe('fallow');
    const burnt = runs('careful').filter(({ state }) => state.danger?.struck != null); expect(burnt.length).toBeGreaterThan(N * 0.45); expect(burnt.filter(won).length / burnt.length * 100).toBeGreaterThan(wins('careful') - 5);
  });
  it('has something to do after a fire: whoever tends what is scorched is better off', () => { expect(money('learnerWhoTendsScorched')).toBeGreaterThan(money('learner')); });
  it('is won by nobody who does nothing', () => { expect(wins('nothing')).toBe(0); });
  it('sells no tenth at a price that is good for everybody: it costs the careful grower money, and helps whoever is short', () => {
    // The players keep it, but for these.
    const sold = { answers: { ten: 0 } }; expect(money('careful', sold)).toBeLessThan(money('careful') - 3_000); expect(wins('careful', sold)).toBeGreaterThan(wins('careful') - 3); expect(helped('mowsNever', sold)).toBeLessThan(helped('mowsNever') - 4);
  });
  it('names on the card of the tenth what it comes to in the end', () => {
    const comes = (name: string): number => { const all = runs(name, { answers: { ten: 0 } }).filter(({ state }) => state.box?.tenth === true); return all.reduce((sum, { state }) => sum + (state.box?.winters ?? []).filter(({ year }) => year >= 5).reduce((part, { money: came }) => part + came, 0) * BOX.tenth, 0) / all.length; };
    expect(comes('careful')).toBeGreaterThan(STORY.worth); expect(comes('careful')).toBeLessThan(STORY.worth + 2_500); expect(comes('learner')).toBeLessThan(STORY.worth); expect(comes('learner')).toBeGreaterThan(STORY.worth - 2_500);
  });
  it('is worth a labour to loosen the soil for whoever goes out seldom, and hardly matters to the others', () => {
    const sorts = { answers: { ten: 1, soft: 1 } }; expect(wins('goesOutThrice', sorts)).toBeLessThan(wins('goesOutThrice') - 1); expect(Math.abs(wins('careful', sorts) - wins('careful'))).toBeLessThan(3);
  });
}, 600_000);
