/**
 * The balance of the game, as bands round what was measured. A change to a number that moves play a long way should fail here.
 * The seeds are fixed, so a run of this file always gives the same figures. The bands allow for what another draw of seeds would give, which any change to the order of random numbers amounts to.
 * With 400 seeds the standard error of a share p is sqrt(p(1 - p) / 400): 1.1 points at 95%, 2.5 points at 50%.
 */
import { describe, expect, it } from 'vitest';
import { COMPANIONS, GROUND, LAST_SEASON } from '@game/content';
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
const untested = sample('no tests', { tests: false });
/** Learns the game with a companion at heel: half as deft, and without tests, top-ups or tending. */
const LEARNER: Partial<Habits> = { tests: false, top: false, tends: false, well: 0.5, signs: 0.5 };
// The learner brings it home before planting is over, and has it trained by the first harvest. Somebody careful who does so in the spring of year 5 has only just got the quick ones through school by then, and the slower ones are still at it, which shows how fast each learns. A hundred seeds are plenty for that, being the same for all five.
const raised = COMPANIONS.map((who) => ({ who, late: sample(`${who}, late`, { ...raises(who), buysIn: 20 }, SEEDS.slice(0, 100)), learner: sample(`${who}, learner`, { ...raises(who), ...LEARNER }) }));

describe('a careful grower', () => {
  // Measured 94%, and 91% to 96% over eight draws of 400 seeds.
  it('nearly always wins', () => { expect(won(careful)).toBeGreaterThanOrEqual(0.85); });

  // The design's good orchard harvests 1, 4, 10, 20, 40 and 50 kg in years 5 to 10. The figures here are its means over 3,200 seeds, a little kinder than the table in years 5 and 7.
  // One standard error with 400 seeds is 3% of the mean in year 5, falling to 1% in year 10, so 15% either way is five or more of them, and a crop that is a quarter more or less fails.
  it.each([[5, 1.3], [6, 4.2], [7, 10.4], [8, 21.6], [9, 37.8], [10, 49.5]])('harvests in year %i about %f kg', (year, expected) => {
    expect(kg(careful, year)).toBeGreaterThan(expected * 0.85);
    expect(kg(careful, year)).toBeLessThan(expected * 1.15);
  });
});

describe('irrigation', () => {
  // Money is cash less the loan and what Ferris is owed. About 240 of each 400 runs have two or more dry summers in years 5 to 10.
  // Twelve draws of 400 seeds put the watered grower $14,000 to $22,000 ahead in those, with a standard error of the difference of about $3,100, so "more" has over four of them to spare.
  it('pays where two or more of the bearing summers are dry', () => {
    const money = (runs: readonly Run[]): number => mean(runs.filter(({ drySummers }) => drySummers >= 2).map(({ state }) => state.cash - state.loan - state.owed));
    expect(money(careful)).toBeGreaterThan(money(noWater));
  });
});

describe('the choice of a companion', () => {
  // Measured over twelve draws of 400 seeds, in the order of the list: 83.5%, 83.1%, 83.1%, 83.5% and 82.1%, with single draws up to 3 points from Mudge. Somebody careful wins 97.5% to 98.1% with any of them, too near to always for a difference to show.
  // The furthest behind in year 10 is the piglet, which eats some: 3% less truffle, and 5% less money (6% in the worst draw).
  const [mudge, ...others] = raised;
  if (mudge === undefined) throw new Error('nobody to compare with');
  it.each(others)('is no mistake with the $who: wins within 5 points of Mudge’s, and a harvest and savings within a tenth', ({ learner: theirs }) => {
    const his = mudge.learner;
    expect(Math.abs(won(theirs) - won(his))).toBeLessThanOrEqual(0.05);
    expect(Math.abs(kg(theirs, 10) / kg(his, 10) - 1)).toBeLessThan(0.1);
    expect(Math.abs(cash(theirs, 10) / cash(his, 10) - 1)).toBeLessThan(0.1);
  });

  // Against Mudge's 1.26 kg: 11% more with the dachshund, 2% with the cavalier and 10% with the piglet, and 3% less with the beagle. The seeds are the same for all five, and in 24 draws of these hundred none was more than about a point from the figures here.
  it.each([['dachshund', 1.11], ['cavalier', 1.02], ['beagle', 0.97], ['piglet', 1.1]] as const)('shows in the first harvest of a late buyer: with the %s, %f times that with Mudge', (who, expected) => {
    const theirs = raised.find((one) => one.who === who)?.late ?? [];
    expect(Math.abs(kg(theirs, 5) / kg(mudge.late, 5) - expected)).toBeLessThan(0.02);
  });

  it('is the player’s own: whoever was asked for is who is there at the end', () => {
    for (const { who, learner } of raised) expect(new Set(learner.map(({ state }) => state.dog?.name)), who).toEqual(new Set([who]));
  });
});

describe('the mistakes that lose', () => {
  it('never wins without lime', () => { expect(won(neverLimes)).toBe(0); });
  it('never wins with two dressings and no top-ups', () => { expect(won(twoDoses)).toBe(0); });
  // A rake wins fewer than one run in a thousand, when everything else goes right.
  it('all but never wins with a rake', () => { expect(won(rake)).toBeLessThanOrEqual(0.01); });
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

  // Measured 4.75%: one test in two years does not catch every top-up too many. The bound is three standard errors above.
  it('is hardly ever met by somebody who tests', () => {
    expect(told(careful).filter(({ cause }) => cause === 'limed').length).toBeLessThanOrEqual(careful.length * 0.08);
  });
});

describe('sour ground that was mended', () => {
  // Two dressings leave the ground a little sour, and the top-ups of the first spring mend it.
  const looks = sample('two dressings, then top-ups', { doses: 2 }).flatMap(({ state }) => { const replay = replayOf(state), block = state.blocks[replay?.block ?? -1]; return replay === null || block === undefined ? [] : [{ cause: replay.cause, block }]; });
  const filled = looks.filter(({ block }) => block.ph >= GROUND.full && block.roots >= block.room);

  it('is not blamed where the roots have filled their room', () => {
    // Measured 75. Enough of them, or else this would prove nothing.
    expect(filled.length).toBeGreaterThanOrEqual(40);
    expect(filled.filter(({ cause }) => cause === 'sour')).toEqual([]);
  });

  it('is blamed before the trees where they have not, since these came with good roots', () => {
    expect(looks.filter(({ cause }) => cause === 'thin')).toEqual([]);
    expect(looks.filter(({ cause }) => cause === 'sour').length).toBeGreaterThanOrEqual(100);
  });
});

describe('cheap trees', () => {
  // Measured 52% for bargain trees (48% to 58% over eight draws) and 74% for home-grown ones (69% to 74%). The bands are three standard errors or more from the means of those draws.
  it.each([['bargain', bargain, 0.42, 0.62], ['home-grown', diy, 0.59, 0.79]])('make %s trees a gamble', (_, runs, low, high) => {
    expect(won(runs)).toBeGreaterThan(low);
    expect(won(runs)).toBeLessThan(high);
    expect(won(runs)).toBeLessThan(won(careful));
  });

  // Certified trees leave about $27,100 after year 0 and $10,000 after year 4 against $42,000 and more, and give 50 kg in year 10 against about 20.
  it.each([['bargain', bargain], ['home-grown', diy]])('leave more money early and less truffle late: %s', (_, runs) => {
    for (const year of [0, 4]) expect(cash(runs, year)).toBeGreaterThan(cash(careful, year));
    for (const year of [8, 9, 10]) expect(kg(runs, year)).toBeLessThan(kg(careful, year));
  });
});

describe('every run above', () => {
  const failing = (bad: (run: Run) => boolean): string[] => everyRun.filter(({ run }) => bad(run)).map(({ name, seed }) => `${name}, seed ${String(seed)}`);

  it('ends by itself within 44 seasons', () => {
    // A run that the player loop had to give up on would not be over.
    expect(failing(({ state }) => state.phase !== 'over' || state.ending === null || state.season > LAST_SEASON)).toEqual([]);
  });

  it('deals two different cards every evening', () => {
    expect(failing(({ hands }) => hands.length === 0 || hands.some((hand) => hand.length !== 2 || hand[0] === hand[1]))).toEqual([]);
  });
});
