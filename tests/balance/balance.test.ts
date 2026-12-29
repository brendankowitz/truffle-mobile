/**
 * The balance of the game, as bands round what was measured. A change to a number that moves play a long way should fail here.
 * The seeds are fixed, so a run of this file always gives the same figures. The bands allow for what another draw of seeds would give, which any change to the order of random numbers amounts to.
 * With 400 seeds the standard error of a share p is sqrt(p(1 - p) / 400): 1.1 points at 95%, 2.5 points at 50%.
 */
import { describe, expect, it } from 'vitest';
import { COMPANIONS, GROUND, lastSeasonOf } from '@game/content';
import { replayOf, type Replay } from '@game/replay';
import { CAREFUL, NO_WATER, play, raises, type Habits, type Run } from './players';

const SEEDS = Array.from({ length: 400 }, (_, i) => i * 977 + 5);
const everyRun: { readonly name: string; readonly seed: number; readonly run: Run }[] = [];
function sample(name: string, habits: Partial<Habits> = {}, seeds: readonly number[] = SEEDS): readonly Run[] {
  return seeds.map((seed) => { const run = play(seed, { ...CAREFUL, ...habits }); everyRun.push({ name, seed, run }); return run; });
}
const mean = (of: readonly number[]): number => of.reduce((a, b) => a + b, 0) / of.length;
const won = (runs: readonly Run[]): number => mean(runs.map(({ wonIn }) => (wonIn === null ? 0 : 1)));
// A run that ended early counts as nothing harvested and nothing in the bank.
const kg = (runs: readonly Run[], year: number): number => mean(runs.map(({ state }) => state.years[year]?.kg ?? 0));
const cash = (runs: readonly Run[], year: number): number => mean(runs.map(({ state }) => state.years[year]?.cash ?? 0));

const careful = sample('careful'), bargain = sample('bargain', { stock: 'bargain' }), diy = sample('diy', { stock: 'diy' });
const neverLimes = sample('never limes', { doses: 0, top: false }), twoDoses = sample('two dressings, no top-ups', { doses: 2, top: false }), rake = sample('rake', { way: 'rake' }), noWater = sample('no water', NO_WATER);
const five = sample('five blocks', { plants: 5 }), ten = sample('ten blocks', { plants: 10 }), blind = sample('looks anywhere', { blind: true });
const untested = sample('no tests', { tests: false });
/** Learns the game with a companion at heel: half as deft, and without tests, top-ups or tending. */
const LEARNER: Partial<Habits> = { tests: false, top: false, tends: false, well: 0.5, signs: 0.5 };
// The learner brings it home before planting is over, and has it trained by the first harvest. Somebody careful who does so in the spring of year 5 has only just got the quick ones through school by then, and the slower ones are still at it, which shows how fast each learns. A hundred seeds are plenty for that, being the same for all five.
const raised = COMPANIONS.map((who) => ({ who, late: sample(`${who}, late`, { ...raises(who), buysIn: 20 }, SEEDS.slice(0, 100)), learner: sample(`${who}, learner`, { ...raises(who), ...LEARNER }) }));

describe('a careful grower', () => {
  // Measured 93%, and 91% to 94% over eight draws of 400 seeds.
  it('nearly always wins', () => { expect(won(careful)).toBeGreaterThanOrEqual(0.85); });

  // The design's good orchard harvests 1, 4, 10, 20, 40 and 50 kg in years 5 to 10. The figures here are the means over 3,200 seeds.
  // Eight draws of 400 seeds were within 8% of them, so a crop that is a quarter more or less fails.
  it.each([[5, 1.3], [6, 3.7], [7, 9.6], [8, 21.3], [9, 37.7], [10, 50.1]])('harvests in year %i about %f kg', (year, expected) => {
    expect(kg(careful, year)).toBeGreaterThan(expected * 0.85);
    expect(kg(careful, year)).toBeLessThan(expected * 1.15);
  });
});

describe('irrigation', () => {
  // Money is cash less the loan and what Ferris is owed. About 240 of each 400 runs have two or more dry summers in years 5 to 10.
  // Eight draws of 400 seeds put the watered grower $14,900 to $19,500 ahead in those.
  it('pays where two or more of the bearing summers are dry', () => {
    const money = (runs: readonly Run[]): number => mean(runs.filter(({ drySummers }) => drySummers >= 2).map(({ state }) => state.cash - state.loan - state.owed));
    expect(money(careful)).toBeGreaterThan(money(noWater));
  });
});

describe('the choice of a companion', () => {
  // Measured over eight draws of 400 seeds, in the order of the list: 82.8%, 82.5%, 82.5%, 82.9% and 81.1%, with single draws up to 3 points from Mudge. Somebody careful wins 97% with any of them, too near to always for a difference to show.
  // The furthest behind in year 10 is the piglet, which eats some: 3% less truffle, and 4% less money.
  const [mudge, ...others] = raised;
  if (mudge === undefined) throw new Error('nobody to compare with');
  it.each(others)('is no mistake with the $who: wins within 5 points of Mudge’s, and a harvest and savings within a tenth', ({ learner: theirs }) => {
    const his = mudge.learner;
    expect(Math.abs(won(theirs) - won(his))).toBeLessThanOrEqual(0.05);
    expect(Math.abs(kg(theirs, 10) / kg(his, 10) - 1)).toBeLessThan(0.1);
    expect(Math.abs(cash(theirs, 10) / cash(his, 10) - 1)).toBeLessThan(0.1);
  });

  // Against Mudge's 1.13 kg: 12% more with the dachshund, 2% with the cavalier and 14% with the piglet, and 1% less with the beagle. The seeds are the same for all five, and in eight draws of these hundred none was more than about a point from the figures here.
  it.each([['dachshund', 1.12], ['cavalier', 1.02], ['beagle', 0.99], ['piglet', 1.14]] as const)('shows in the first harvest of a late buyer: with the %s, %f times that with Mudge', (who, expected) => {
    const theirs = raised.find((one) => one.who === who)?.late ?? [];
    expect(Math.abs(kg(theirs, 5) / kg(mudge.late, 5) - expected)).toBeLessThan(0.02);
  });

  it('is the player’s own: whoever was asked for is who is there at the end', () => {
    for (const { who, learner } of raised) expect(new Set(learner.map(({ state }) => state.dog?.name)), who).toEqual(new Set([who]));
  });
});

describe('a winter with labour for five blocks and twenty to choose from', () => {
  // Over eight draws of 400 seeds: 92.5% with twenty blocks, 93.7% with ten and 81.5% with five, and 50, 37 and 27 kg in year 10.
  it('is worth more the more there are to choose from', () => {
    expect(won(careful) - won(five)).toBeGreaterThan(0.02);
    expect(kg(ten, 10)).toBeGreaterThan(kg(five, 10) * 1.2);
    expect(kg(careful, 10)).toBeGreaterThan(kg(ten, 10) * 1.2);
  });

  // 62.6% for somebody who does all else as well, and 27 kg in year 10 against 50.
  it('goes far worse for somebody who takes no notice of flies and rings', () => {
    expect(won(careful) - won(blind)).toBeGreaterThan(0.15);
    expect(kg(blind, 10)).toBeLessThan(kg(careful, 10) * 0.7);
  });
});

describe('the mistakes that lose', () => {
  it('never wins without lime', () => { expect(won(neverLimes)).toBe(0); });
  it('never wins with two dressings and no top-ups', () => { expect(won(twoDoses)).toBe(0); });
  // Eight draws of 400 seeds gave 0% to 1.3%.
  it('all but never wins with a rake', () => { expect(won(rake)).toBeLessThanOrEqual(0.02); });
});

describe('too much lime', () => {
  const told = (runs: readonly Run[]) => runs.flatMap(({ state }) => replayOf(state) ?? []);
  /** Below four fifths a fault counts, whatever it is. */
  const cost = ({ notes, given }: Replay): boolean => notes.some(({ kind, value }) => kind === 'limed' && value > 0 && given / (given + value) <= 0.8);

  // Somebody who tops up without testing overshoots in many runs.
  it('is never passed over as nothing much wrong where it cost a fifth or more, or still costs', () => {
    const replays = told(untested);
    expect(replays.filter((replay) => (replay.ph > GROUND.most || cost(replay)) && (replay.cause === 'fine' || replay.cause === 'late'))).toEqual([]);
    expect(replays.filter(({ cause }) => cause === 'limed').length).toBeGreaterThanOrEqual(30);
  });

  // Measured 1.5%: one test in two years does not catch every top-up too many.
  it('is hardly ever met by somebody who tests', () => {
    expect(told(careful).filter(({ cause }) => cause === 'limed').length).toBeLessThanOrEqual(careful.length * 0.04);
  });
});

describe('sour ground that was mended', () => {
  // Two dressings leave the ground a little sour, and the top-ups of the first spring mend it.
  const looks = sample('two dressings, then top-ups', { doses: 2 }).flatMap(({ state }) => { const replay = replayOf(state), block = state.blocks[replay?.block ?? -1]; return replay === null || block === undefined ? [] : [{ cause: replay.cause, block }]; });
  const filled = looks.filter(({ block }) => block.ph >= GROUND.full && block.roots >= block.room);

  it('is not blamed where the roots have filled their room', () => {
    // Measured 95. Enough of them, or else this would prove nothing.
    expect(filled.length).toBeGreaterThanOrEqual(40);
    expect(filled.filter(({ cause }) => cause === 'sour')).toEqual([]);
  });

  it('is blamed before the trees where they have not, since these came with good roots', () => {
    expect(looks.filter(({ cause }) => cause === 'thin')).toEqual([]);
    expect(looks.filter(({ cause }) => cause === 'sour').length).toBeGreaterThanOrEqual(100);
  });
});

describe('cheap trees', () => {
  // Measured 55% for bargain trees (51% to 58% over eight draws) and 71% for home-grown ones (65% to 71%). The bands are three standard errors from the means of those draws, or nearly.
  it.each([['bargain', bargain, 0.42, 0.62], ['home-grown', diy, 0.59, 0.79]])('make %s trees a gamble', (_, runs, low, high) => {
    expect(won(runs)).toBeGreaterThan(low);
    expect(won(runs)).toBeLessThan(high);
    expect(won(runs)).toBeLessThan(won(careful));
  });

  // Certified trees leave about $27,100 after year 0 and $9,700 after year 4 against $42,700 and $24,600 or more, and give 50 kg in year 10 against 20 to 22.
  it.each([['bargain', bargain], ['home-grown', diy]])('leave more money early and less truffle late: %s', (_, runs) => {
    for (const year of [0, 4]) expect(cash(runs, year)).toBeGreaterThan(cash(careful, year));
    for (const year of [8, 9, 10]) expect(kg(runs, year)).toBeLessThan(kg(careful, year));
  });
});

describe('every run above', () => {
  const failing = (bad: (run: Run) => boolean): string[] => everyRun.filter(({ run }) => bad(run)).map(({ name, seed }) => `${name}, seed ${String(seed)}`);

  it('ends by itself within 44 seasons', () => {
    // A run that the player loop had to give up on would not be over.
    expect(failing(({ state }) => state.phase !== 'over' || state.ending === null || state.season > lastSeasonOf('gisborne'))).toEqual([]);
  });

  it('deals two different cards every evening', () => {
    expect(failing(({ hands }) => hands.length === 0 || hands.some((hand) => hand.length !== 2 || hand[0] === hand[1]))).toEqual([]);
  });
});
