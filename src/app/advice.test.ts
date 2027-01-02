import { describe, expect, it } from 'vitest';
import { newDog } from '@game/cards';
import { COMPANION_NAMES, COMPANIONS, yearOf, type PlaceId } from '@game/content';
import { ageOf } from '@game/ground';
import { runway, seasonCosts } from '@game/money';
import { newGame } from '@game/newGame';
import type { Block, GameState } from '@game/state';
import { apply, hasFruit } from '@game/step';
import { PEOPLE } from '../story/people';
import { adviceFor, type Advice } from './advice';
import { orchard, otherwise } from './drive.testkit';
import { huntWhen } from './words';

/** A line that runs to more than two rows of a small phone's card is too long. */
const FITS = 80;
const fits = ({ who, line, more }: Advice): void => { expect(Object.keys(PEOPLE)).toContain(who); expect(line.length, line).toBeLessThanOrEqual(FITS); expect(more).not.toBe(''); };

it('never goes by anything that is out of sight', () => {
  let tried = 0, compared = 0;
  const seasons = new Set<number>(), fruit = new Set<boolean>(), lines = new Set<string>();
  for (let seed = 1; seed <= 40; seed += 1) for (const state of orchard(seed)) {
    const advice = adviceFor(state), bears = hasFruit(state);
    fits(advice); lines.add(advice.line); tried += 1;
    const other = otherwise(state, tried);
    // Whether there is truffle to be had is told to the player, so it stays as it was.
    if (hasFruit(other) !== bears) continue;
    expect(adviceFor(other), `seed ${seed}, season ${state.season}`).toEqual(advice);
    compared += 1; seasons.add(state.season); fruit.add(bears);
  }
  expect(compared).toBeGreaterThan(tried * 0.8);
  expect(seasons.size).toBe(44);
  expect(fruit.size).toBe(2);
  expect(lines.size).toBeGreaterThan(15);
});

describe('in an orchard that was there before', () => {
  const asked = (change: (state: GameState) => void): string => { const state = newGame(9, undefined, 'plenty'); change(state); const advice = adviceFor(state); fits(advice); return advice.line; };
  /** Every block tested, and sound as far as anybody can tell. */
  const sound = (state: GameState): void => { for (const block of state.blocks) Object.assign(block, { tended: true, known: { ...block.known, roots: { lo: 45, hi: 60, at: 0 }, rival: { lo: 0, hi: 5, at: 0 }, mating: { value: 50, at: 0 }, ph: { value: 7.8, at: 0, added: 0 } } }); };
  const poor = (block: Block | undefined): void => { if (block !== undefined) Object.assign(block.known, { roots: { lo: 0, hi: 12, at: 0 }, ph: { value: 6.5, at: 0, added: 0 }, mating: { value: 5, at: 0 } }); };
  it('never goes by anything that is out of sight either', () => {
    let tried = 0, compared = 0; const lines = new Set<string>();
    for (let seed = 1; seed <= 24; seed += 1) for (const state of orchard(seed, 'plenty')) {
      const advice = adviceFor(state); fits(advice); lines.add(advice.line); tried += 1;
      const other = otherwise(state, tried); if (hasFruit(other) !== hasFruit(state)) continue;
      expect(adviceFor(other), `seed ${String(seed)}, season ${String(state.season)}`).toEqual(advice); compared += 1;
    }
    expect(compared).toBeGreaterThan(tried * 0.8); expect(lines.size).toBeGreaterThan(15);
    expect([...lines].filter((line) => /slow ground/.test(line))).toEqual([]);
  });
  it('asks for tests first, then for spores and lime, and gives up on no block that can be rescued', () => {
    expect(asked(() => undefined)).toMatch(/Test them first/);
    expect(asked((state) => { sound(state); for (const { known } of state.blocks) known.ph = null; })).toMatch(/Test the soil/);
    expect(asked((state) => { sound(state); const { known } = state.blocks[3] as Block; known.mating = { value: 8, at: 0 }; })).toMatch(/^1 block has too much of one mating type/);
    expect(asked((state) => { sound(state); const { known } = state.blocks[3] as Block; known.ph = { value: 6.8, at: 0, added: 0 }; })).toMatch(/^1 block is below pH 7.5/);
  });
  it('says that what has come back has to hold until the winter ends, and not once it is won', () => {
    const all = (state: GameState): void => { sound(state); Object.assign(state, { season: 20, loan: 0, cash: 60_000 }); state.years = state.years.map((year) => ({ ...year, income: 400_000 })); };
    expect(asked(all)).toMatch(/hold until the winter ends/); expect(asked((state) => { all(state); state.won = true; })).not.toMatch(/hold until/);
  });
  it('promises no wait for fruit under old trees with a ring, nor a nursery to have asked', () => {
    const ring = (place: PlaceId, planted: number): string => { const state = newGame(9, undefined, place); state.season = 20; sound(state); for (const block of state.blocks) Object.assign(block, { tree: 'hazel', planted }); Object.assign(state.blocks[0] as Block, { brule: true }); Object.assign(state, { dog: { name: 'mudge', schooling: 5, bond: 3, lessons: 1, played: false } }); return adviceFor(state).line; };
    expect([ring('plenty', -46), ring('gisborne', 3)]).toEqual(['1 bare ring! The fungus is winning. Look there in winter.', '1 bare ring! The fungus is winning. Fruit in a year or two.']);
    const state = newGame(9, undefined, 'plenty'); expect(huntWhen(state).more).toBe('These trees are old enough. It is the roots that decide.');
    for (const block of state.blocks) { block.tree = null; block.planted = null; } expect(huntWhen(state).more).toMatch(/^Hazel from about/);
  });
  it('wastes neither lime nor spores on a lost block, and leaves it to the player whether to start it again', () => {
    expect(asked((state) => { sound(state); poor(state.blocks[3]); })).not.toMatch(/below pH|mating type/);
    const state = newGame(9, undefined, 'plenty'); sound(state); poor(state.blocks[3]); state.season = 4;
    expect(adviceFor(state)).toMatchObject({ line: '1 block has little to rescue. Leave it, or start it again.', more: expect.stringMatching(/^Look after the good blocks first\..*Three or four come out about even\. With many more you lose by it\.$/) as string });
    for (const block of state.blocks.slice(4, 17)) poor(block); expect(adviceFor(state).line).toBe('14 blocks have little to rescue. Leave them, or start a few again.'); fits(adviceFor(state));
  });
  it('talks nobody into starting still more blocks again once one has been', () => {
    const state = newGame(9, undefined, 'plenty'); sound(state); for (const block of state.blocks.slice(0, 14)) poor(block); state.season = 4;
    expect(adviceFor(state).line).toMatch(/start a few again/);
    Object.assign(state.blocks[0] as Block, { tree: 'hazel', stock: 'certified', planted: 4 }); expect(adviceFor(state).line).not.toMatch(/again/);
  });
});
it('asks for a promise only when the coming winter has something to keep it with', () => {
  let kept = 0;
  for (let seed = 1; seed <= 320; seed += 1) {
    let asked = NaN;
    for (const state of orchard(seed)) {
      if (state.phase !== 'work') continue;
      if (/restaurants are signing/.test(adviceFor(state).line)) asked = state.season;
      else if (state.season === asked + 1 && state.hunted.length === 0 && !state.sold) { expect(hasFruit(state), `seed ${seed}, season ${state.season}`).toBe(true); kept += 1; asked = NaN; }
    }
  }
  expect(kept).toBeGreaterThan(20);
});
it('says how long rings come before the fruit, as they do', () => {
  const waits: number[] = [];
  for (let seed = 1; seed <= 80; seed += 1) {
    let ring: number | null = null;
    for (const state of orchard(seed)) {
      if (ring === null && state.blocks.some(({ brule }) => brule)) ring = yearOf(state.season);
      if (ring !== null && hasFruit(state)) { waits.push(yearOf(state.season) - ring); break; }
    }
  }
  expect(waits.length).toBeGreaterThan(20);
  expect(waits.filter((years) => years === 1 || years === 2).length / waits.length).toBeGreaterThan(0.95);
  const state = newGame(3);
  later(22, (s) => { s.bestKg = 3; })(state);
  expect(adviceFor(state).more).toContain('Rings are not: they come a year or two before the fruit.');
});

it('goes by the age of the hazels, and not of the orchard, when it says that rings are late', () => {
  for (let planted = 0; planted < 24; planted += 1) for (let season = 16; season < 44; season += 1) {
    const state = newGame(3), age = ageOf({ ...(state.blocks[0] as Block), planted }, season);
    later(season, (s) => { s.loan = 0; each(s, (b) => { b.tree = 'hazel'; b.planted = planted; }); })(state);
    if (planted >= season || hasFruit(state)) continue;
    const { line, more } = adviceFor(state);
    expect(/No rings yet/.test(line), `${age} years old`).toBe(age >= 4);
    if (age >= 4) expect(more).toContain('by the time it is 4 years old');
  }
});

it.each<readonly [string, (state: GameState) => void]>([
  ['there has been a truffle', (s) => { s.firstTruffle = 14; }],
  ['a ring has come and gone', (s) => { (s.blocks[3] as Block).notes.push({ at: 15, kind: 'brule', value: 0.5 }); }],
])('no longer calls the ground slow, though no ring shows, once %s', (_, before) => {
  const state = newGame(3);
  later(18, (s) => { each(s, (b) => { b.tree = 'hazel'; }); before(s); })(state);
  expect(adviceFor(state).line).not.toMatch(/No rings yet/);
});

type Edit = (state: GameState) => void;
/** One block tested at this, topped up once, and the season it was done in. */
const toppedUp = (value: number): GameState => {
  const state = newGame(3); later(9)(state); state.labour = 4;
  const block = state.blocks[0] as Block; block.ph = value; block.known.ph = { value, at: 9, added: 0 };
  apply(state, { type: 'job', job: 'top', blocks: [0], tree: 'oak', stock: 'certified' });
  return state;
};
/** As it is a season later, when lime can go on again. */
const onward = (state: GameState): GameState => { state.season += 1; for (const block of state.blocks) block.limed = false; return state; };
it('stops asking for a top-up as soon as it is done, and asks again only for what can be done', () => {
  const state = toppedUp(7);
  expect(adviceFor(state).line).not.toMatch(/7\.5/);
  expect(adviceFor(onward(state)).line).toBe('1 block is still below pH 7.5, even with the lime since the test.');
  (state.blocks[0] as Block).topped = 2;
  expect(adviceFor(state).line).not.toMatch(/7\.5/);
});
it('suggests a test, in the place of the usual one, for lime that should have been enough, and goes by what the test says', () => {
  const state = toppedUp(7.4);
  expect(adviceFor(state).line).not.toMatch(/7\.5|test/);
  state.season = 16; (state.blocks[0] as Block).limed = false;
  for (const block of state.blocks.slice(1)) block.known.ph = { value: 7.8, at: 15, added: 0 };
  expect(adviceFor(state).line).toBe('Some time, a soil test would show what the lime did.');
  // The test comes out lower than was expected.
  (state.blocks[0] as Block).known.ph = { value: 7.2, at: 16, added: 0 };
  expect(adviceFor(state).line).toBe('1 block is below pH 7.5. Top it up.');
});
it('talks of no fence or water as still to come once they are in', () => {
  const state = newGame(3); each(state, (b) => { b.doses = 1; b.limed = true; }); state.season = 1; state.fence = true; state.irrigation = true;
  expect(adviceFor(state).more).toBe('The fence and the water are in. What is left is lime and patience.');
});
const each = (state: GameState, change: (block: Block) => void): void => { state.blocks.forEach(change); };
const planted: Edit = (s) => { s.season = 9; each(s, (b) => { Object.assign(b, { tree: 'oak', stock: 'certified', planted: 4, tended: true }); b.known.ph = { value: 7.8, at: 8, added: 0 }; b.known.roots = { lo: 40, hi: 50, at: 8 }; }); };
const later = (season: number, more: Edit = () => undefined): Edit => (s) => { planted(s); s.season = season; each(s, (b) => { b.known.ph = { value: 7.8, at: season - 1, added: 0 }; }); s.dog = { ...newDog(), lessons: 1 }; more(s); };
const BRANCHES: readonly (readonly [string, Edit, RegExp])[] = [
  ['overdrawn', (s) => { s.cash = -1; }, /overdrawn/],
  ['the first day', () => undefined, /The soil is sour/],
  ['the first dressing, in the first spring', (s) => { (s.blocks[0] as Block).limed = true; (s.blocks[0] as Block).doses = 1; }, /got a fence/],
  ['the first dressing, fenced already', (s) => { s.fence = true; each(s, (b) => { b.doses = 1; b.limed = true; }); }, /Same again/],
  ['after a dressing', (s) => { s.season = 1; each(s, (b) => { b.doses = 1; b.limed = true; }); }, /got a fence/],
  ['after a dressing, fenced', (s) => { s.season = 1; s.fence = true; each(s, (b) => { b.doses = 1; b.limed = true; }); }, /Same again/],
  ['another dressing due', (s) => { s.season = 1; each(s, (b) => { b.doses = 1; }); }, /Another dressing/],
  ['too hot to plant', (s) => { s.season = 5; }, /Too hot/],
  ['ready to plant', (s) => { s.season = 3; each(s, (b) => { b.doses = 3; }); }, /Time to plant/],
  ['sour but plantable', (s) => { s.season = 3; }, /still sour/],
  ['no money for a tree', (s) => { s.season = 3; s.cash = 279; each(s, (b) => { b.doses = 3; }); }, /costs \$280 at the least\. You have \$279\./],
  ['just enough for a block', (s) => { s.season = 3; s.cash = 280; each(s, (b) => { b.doses = 3; }); }, /Time to plant/],
  ['truffle to be had', later(31, (s) => { each(s, (b) => { b.roots = 80; b.ph = 7.8; }); }), /truffle down there/],
  ['money running out', later(21, (s) => { s.cash = 100; }), /money lasts 0 seasons/],
  ['the kilos are in', later(21, (s) => { s.bestKg = 20; }), /Now clear the loan/],
  ['restaurants signing', later(22, (s) => { s.bestKg = 3; }), /restaurants are signing/],
  ['sour under the trees', later(9, (s) => { (s.blocks[0] as Block).known.ph = { value: 7.2, at: 8, added: 0 }; }), /1 block is below pH 7\.5\. Top it up/],
  ['an old soil test', later(17, (s) => { each(s, (b) => { b.known.ph = null; }); }), /test the soil/],
  ['bare blocks', later(8, (s) => { (s.blocks[0] as Block).tree = null; }), /1 block is still bare/],
  ['no dog yet', later(9, (s) => { s.dog = null; }), /won’t need a dog/],
  ['a lesson due', later(9, (s) => { s.dog = newDog(); }), /training tin/],
  ['weeds', later(9, (s) => { (s.blocks[0] as Block).tended = false; }), /Weeds/],
  ['roots untested', later(10, (s) => { (s.blocks[0] as Block).known.roots = null; }), /guessing about the roots/],
  ['the first rings', later(18, (s) => { (s.blocks[0] as Block).brule = true; }), /1 bare ring!/],
  ['no rings yet', later(18, (s) => { each(s, (b) => { b.tree = 'hazel'; }); }), /No rings yet/],
  ['no rings yet, where the hazels came late', later(26, (s) => { each(s, (b) => { b.tree = 'oak'; }); Object.assign(s.blocks[0] as Block, { tree: 'hazel', planted: 9 }); }), /No rings yet/],
  ['hazels too young for rings', later(18, (s) => { each(s, (b) => { b.tree = 'hazel'; b.planted = 14; }); }), /Nothing urgent|Leaves down/],
  ['young hazels among old oaks', later(18, (s) => { Object.assign(s.blocks[0] as Block, { tree: 'hazel', planted: 14 }); }), /Nothing urgent|Leaves down/],
  ['a promise to keep', later(26, (s) => { s.signed = 5; }), /promised 5 kg/],
  ['nothing urgent', later(8), /Nothing urgent/],
  ['summer', later(25), /Look at the water/],
  ['autumn', later(10), /Leaves down/],
  ['winter', later(11), /lovely plan/],
];
it.each(BRANCHES)('speaks to %s', (_, edit, line) => {
  const state = newGame(3);
  edit(state);
  const advice = adviceFor(state);
  expect(advice.line).toMatch(line);
  fits(advice);
});
it.each(COMPANIONS)('speaks of a lesson for the %s by its name', (who) => {
  const state = newGame(3);
  later(9, (s) => { s.dog = newDog(who); })(state);
  const advice = adviceFor(state), The = COMPANION_NAMES[who];
  expect(advice.line).toBe(`${The} is staring at the training tin.`);
  expect(advice.more).toContain(`plenty. ${The} is learning the scent.`);
  fits(advice);
});

/** All that may be smiled at, with # for a number and ANIMAL for whoever lives there. Whoever adds a line has to say so here too. */
const GLAD = [
  '“That’s the stuff. Same again next season.”', '“That’s the stuff. While it settles: got a fence?”', '“Another dressing. I’d say that even if I didn’t sell it.”',
  'The ground is as sweet as it will get. Time to plant.', '“There is truffle down there. I would stake my caravan on it.”', 'You have had your # kg. Now clear the loan: $#.',
  '“You won’t need a dog. You have me.”', 'ANIMAL is staring at the training tin.', '# bare ring! The fungus is winning. Fruit in a year or two.', '# bare rings! The fungus is winning. Fruit in a year or two.',
  'Nothing urgent. That is a season’s work too.',
];
it('lets nobody smile at anything but these lines', () => {
  const glad = new Set<string>(), grave = new Set<string>(), plain = (line: string): string => COMPANIONS.reduce((text, who) => text.replace(COMPANION_NAMES[who], 'ANIMAL'), line).replace(/\d[\d,]*/g, '#');
  const ask = (state: GameState): void => { const { line, glad: may } = adviceFor(state); (may ? glad : grave).add(plain(line)); if (state.cash < 0) expect(may, line).toBe(false); };
  for (let seed = 1; seed <= 40; seed += 1) for (const state of orchard(seed)) ask(state);
  for (const [, edit] of BRANCHES) { const state = newGame(3); edit(state); ask(state); }
  // A line that is never glad here is not on the list for nothing.
  expect([...glad].sort()).toEqual([...GLAD].sort());
  expect(grave.size).toBeGreaterThan(10);
});
it.each(['autumn', 'winter'] as const)('keeps a straight face over a promise in %s, where it may be broken', (when) => {
  const state = newGame(3); later(when === 'autumn' ? 22 : 23, (s) => { s.signed = 12; s.bestKg = 3; })(state);
  const { line, glad } = adviceFor(state);
  expect([line, glad]).toEqual(['You have promised 12 kg. I do like a promise with a number in it.', false]);
});
it('smiles over the loan only while the money lasts longer than to the next season', () => {
  const smiles = [0, 1, 2, null].map((left) => { const state = newGame(3); later(24, (s) => { s.bestKg = 25; const { upkeep, interest, dog } = seasonCosts(s); s.cash = (left ?? 20) * (upkeep + interest + dog) + 1; })(state); const { line, glad } = adviceFor(state); expect(line).toContain('Now clear the loan'); expect(runway(state)).toBe(left); return glad; });
  expect(smiles).toEqual([false, false, true, true]);
});
it('says lime, not top-up, of ground that had full dressings since its test', () => {
  const state = newGame(3); state.season = 8;
  const block = state.blocks[0] as Block; block.ph = 5.5; block.known.ph = { value: 5.5, at: 8, added: 0 };
  for (let i = 0; i < 3; i += 1) { state.labour = 4; state.cash = 5_000; apply(state, { type: 'job', job: 'lime', blocks: [0], tree: 'oak', stock: 'certified' }); onward(state); }
  state.labour = 4; apply(state, { type: 'job', job: 'plant', blocks: [0], tree: 'oak', stock: 'certified' });
  expect([block.tree, block.topped, block.known.ph.added > 1]).toEqual(['oak', 0, true]);
  state.cash = 50_000;
  expect(adviceFor(onward(state)).line).toBe('1 block is still below pH 7.5, even with the lime since the test.');
});
it('speaks of the training tin only while the Kennel can show the companion', () => {
  const winter = (change: Edit): string => { const state = newGame(3); later(31, (s) => { s.dog = newDog(); s.cash = 50_000; s.signed = 0; s.years = []; each(s, (b) => { b.roots = 80; b.ph = 7.8; }); change(s); })(state); state.firstTruffle = 19; return adviceFor(state).line; };
  const all = (s: GameState): void => { s.hunted = s.blocks.map(({ id }) => id); };
  const basket = (black: number): GameState['crop'] => ({ black, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'rake' });
  // Blocks to search, and no labour to do it with: there is a hunt on the screen, not a lesson.
  expect(winter((s) => { s.labour = 0; })).not.toMatch(/training tin/);
  expect(winter((s) => { all(s); s.crop = basket(1); })).not.toMatch(/training tin/);
  expect(winter((s) => { all(s); s.crop = basket(0); })).toMatch(/training tin/);
  expect(winter((s) => { s.sold = true; })).toMatch(/training tin/);
});
it.each([['there is labour for a hunt', 1, true], ['there is none', 0, false]])('has Ferris send the player to the Kennel only where %s', (_, labour, sends) => {
  const state = newGame(3); later(31, (s) => { s.labour = labour; each(s, (b) => { b.roots = 80; b.ph = 7.8; }); })(state);
  expect(/truffle down there/.test(adviceFor(state).line)).toBe(sends);
});

describe('where the ground is good and water is bought', () => {
  const asked = (change: (state: GameState) => void): Advice => { const state = newGame(9, undefined, 'canterbury'); change(state); const advice = adviceFor(state); fits(advice); return advice; };
  const all = ({ line, more }: Advice): string => `${line} ${more}`;
  /** Trees everywhere, looked after and sound as far as anybody can tell. */
  const grown = (state: GameState, season: number): void => { state.season = season; for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 0, tended: true, known: { ...block.known, roots: { lo: 45, hi: 60, at: season }, rival: { lo: 0, hi: 5, at: season }, mating: { value: 50, at: season }, ph: { value: 7.8, at: season, added: 0 } } }); };
  it.each([0, 1, 2, 3, 4, 5])('asks for no lime on bare ground in season %i, and nobody sells it', (season) => {
    const advice = asked((state) => { state.season = season; });
    expect(advice.who).toBe('pip'); expect(all(advice)).not.toMatch(/sour|dressing|Irrigation|patience/i); expect(advice.line).toBe(season === 0 ? 'The soil is sweet already, about pH 7.75. You can plant today.' : season % 4 === 1 ? 'Too hot to plant now. Wait for autumn.' : 'The ground is sweet. Time to plant.');
  });
  const rested = (state: GameState): void => { if (state.water !== null) { state.water.outlook = 0; state.water.bid = { lots: 1, offer: 1, won: true }; } };
  it('asks for another test only where there is lime for the rain to wash out', () => {
    const line = (doses: number): string => asked((state) => { grown(state, 24); rested(state); for (const block of state.blocks) { block.doses = doses; if (block.known.ph !== null) block.known = { ...block.known, ph: { ...block.known.ph, at: 0 } }; } }).line;
    expect(line(1)).toBe('Rain washes lime out. When did you last test the soil?'); expect(line(0)).not.toMatch(/test|lime|drift/);
  });
  it('counts winters of 30 kg, and not the best one', () => {
    const winters = (n: number, season = 30) => (state: GameState): void => { grown(state, season); rested(state); const year = state.years[0] ?? { year: 0, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }; state.years = Array.from({ length: n }, (_, i) => ({ ...year, year: i, kg: 40 })); state.bestKg = 40; state.cash = 90_000; state.signed = 5; if (state.water !== null) state.water.pond = true; state.firstTruffle = { season: 20, block: 0 } as never; };
    expect(asked(winters(1)).line).toBe('One winter of 30 kg is in the books. It takes two.'); expect(asked(winters(2)).line).toBe('You have had your two winters of 30 kg. Now clear the loan: $30,000.'); expect(asked(winters(0)).line).not.toMatch(/winter of 30/);
  });
  it('asks for an offer each spring once there is a crop to lose, until one is made', () => {
    const spring = (outlook: 0 | 1 | 2, more: (state: GameState) => void = () => undefined, season = 16) => (state: GameState): void => { grown(state, season); if (state.water !== null) state.water.outlook = outlook; more(state); };
    expect(([1, 2] as const).map((outlook) => asked(spring(outlook)).line)).toEqual(['possible', 'likely'].map((word) => `A dry summer is ${word}. How much water will you buy?`));
    expect(asked(spring(2)).more).not.toMatch(/river/); expect(asked(spring(2, ({ water }) => { if (water !== null) water.dry = 1; })).more).toMatch(/The river is low, so a lot waters 3 blocks and costs more\.$/);
    for (const quiet of [spring(0), spring(2, rested), spring(2, undefined, 4)]) expect(asked(quiet).line).not.toMatch(/How much water/);
  });
  it('names the straw when a dry summer is likely, for blocks without water, and what it is worth', () => {
    const summer = (outlook: 0 | 1 | 2, watered: number) => (state: GameState): void => { grown(state, 17); if (state.water !== null) { state.water.outlook = outlook; state.water.watered = state.blocks.slice(0, watered).map(({ id }) => id); } };
    expect(asked(summer(2, 5))).toMatchObject({ line: '15 blocks have no water. Straw helps them through a dry summer.', more: 'One labour and $100 cover 5 blocks. A thirsty hazel under straw keeps about 55% of its crop instead of 25%. It also saves most of the roots that a dry summer takes.' }); expect(asked(summer(2, 19)).line).toMatch(/^1 block has no water\. Straw helps it/);
    expect(asked((state) => { summer(2, 5)(state); for (const block of state.blocks) block.tree = 'oak'; }).more).toMatch(/A thirsty oak under straw keeps about 65% of its crop instead of 45%\./);
    for (const quiet of [summer(1, 5), summer(2, 20)]) expect(asked(quiet).line).not.toMatch(/Straw/);
  });
  it('lets Trevor think of a pond, to whoever has none and could pay for it', () => {
    const autumn = (cash: number, pond = false) => (state: GameState): void => { grown(state, 14); state.cash = cash; if (state.water !== null) state.water.pond = pond; };
    expect(asked(autumn(20_000))).toMatchObject({ who: 'trevor', line: '“Ever thought about a pond?”' }); for (const quiet of [autumn(3_999), autumn(20_000, true)]) expect(asked(quiet).line).not.toMatch(/pond/);
  });
  it('gives nothing away of the sky', () => { for (const season of [16, 17]) expect(new Set((['dry', 'fair', 'wet'] as const).map((sky) => all(asked((state) => { grown(state, season); state.sky = sky; })))).size).toBe(1); });
});
it('still asks for a first test of sour ground that had no lime, without a word of any', () => {
  const state = newGame(9, undefined, 'plenty'); state.season = 8; for (const block of state.blocks) Object.assign(block, { tended: true, known: { ph: null, water: null, roots: { lo: 45, hi: 60, at: 0 }, rival: { lo: 0, hi: 5, at: 0 }, mating: { value: 50, at: 0 } } });
  expect(adviceFor(state).line).toBe('When did you last test the soil?'); for (const block of state.blocks) block.doses = 1; expect(adviceFor(state).line).toBe('Rain washes lime out. When did you last test the soil?');
});
