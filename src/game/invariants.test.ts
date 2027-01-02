/** What must be true of every run, whatever is pressed. Each is tried over many seeded runs, and a failure names its seed. */
import { describe, expect, it } from 'vitest';
import { isCard } from './cards';
import { BLOCKS, COMPANIONS, CONTRACTS, PLACES, LIFELINES, seasonOf } from './content';
import { saleOf } from './money';
import { newGame } from './newGame';
import { createRng } from './rng';
import type { GameState, Phase } from './state';
import { apply, hasFruit, type Command } from './step';
import { ANY, randomRun } from './testing';

const SEEDS = Array.from({ length: 40 }, (_, seed) => seed);
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const freeze = <T>(value: T): T => {
  if (typeof value === 'object' && value !== null) Object.values(value).forEach(freeze);
  return Object.freeze(value);
};
const nearWin = (seed: number): GameState => Object.assign(newGame(seed), { bestKg: PLACES.gisborne.goal.kg });
const at = (seed: number, state: GameState, command: Command): string => `seed ${seed}, season ${state.season}, ${state.phase}, ${JSON.stringify(command, (_, value: unknown) => (typeof value === 'number' && !Number.isFinite(value) ? String(value) : value))}`;

/** Which commands a phase listens to. Every other one is to be ignored. */
const HEARD: Readonly<Record<Phase, readonly Command['type'][]>> = {
  work: ['job', 'buy', 'rename', 'work', 'train', 'borrow', 'repay', 'repayFerris', 'sign', 'harvest', 'sell', 'photo', 'place', 'box', 'honey', 'shelf', 'graze', 'end', 'bid', 'tanker', 'straw', 'prepare', 'warned'],
  event: ['answer', 'guess', 'goOn'],
  hunt: ['hunted'],
  box: ['fly'],
  rope: ['rope'],
  traps: ['trap', 'week'],
  evening: ['card'],
  lifeline: ['lifeline'],
  won: ['stay', 'finish'],
  over: [],
};

/** A job's price a block and the blocks that one labour does, as the game tells the player. Planting goes by the stock. */
const RATE = { lime: [65, 5], top: [25, 10], soil: [25, 10], roots: [90, 10], tend: [0, 10], traps: [40, 10], clear: [50, 5] } as const;
const PLANTING = { certified: [70 * 20, 5], bargain: [30 * 20, 5], diy: [14 * 20, 3] } as const;

/** Why a job does nothing, or null if the rules let it through. */
function jobRefused(state: GameState, command: Extract<Command, { type: 'job' }>): string | null {
  const season = seasonOf(state.season), { job } = command;
  const fit = [...new Set(command.blocks)].filter((id) => {
    const block = state.blocks[id];
    if (block === undefined) return false;
    const planted = block.tree !== null;
    return {
      lime: !planted && !block.limed && block.doses < 3,
      top: planted && !block.limed && block.topped < 2,
      plant: !planted && season !== 'summer',
      soil: block.known.ph?.at !== state.season,
      roots: planted && block.known.roots?.at !== state.season,
      tend: planted && !block.tended,
      traps: planted && block.known.mating !== null && Math.abs(block.known.mating.value - 50) > 4,
      clear: planted,
    }[job];
  }).length;
  if (fit === 0) return command.blocks.some((id) => state.blocks[id] !== undefined) ? (job === 'plant' && season === 'summer' ? 'bad season' : 'unfit block') : 'no such block';
  const [each, reach] = job === 'plant' ? PLANTING[command.stock ?? 'certified'] : RATE[job];
  const off = job === 'plant' ? (state.perks.treesOff ? 0.85 : 1) : (job === 'lime' || job === 'top') && (state.perks.limeHalf || state.wishes.half) ? 0.5 : 1, cash = Math.round(each * off * fit);
  if (Math.ceil(fit / reach) > state.labour) return 'too little labour';
  return cash > 0 && cash > state.cash ? 'too little money' : null;
}

/** Why the rules say that a command does nothing here, or null when they do not. Written from the rules, not from `apply`. */
function refused(state: GameState, command: Command): string | null {
  const { phase, labour, cash, dog, event } = state;
  if (!HEARD[phase].includes(command.type)) return `${command.type} in ${phase}`;
  switch (command.type) {
    case 'job': return jobRefused(state, command);
    case 'buy': {
      const price = { fence: 6_000, water: 5_000, puppy: 2_500, pond: 4_000 }[command.what];
      if ({ fence: state.fence, water: state.irrigation, puppy: dog !== null, pond: state.water?.pond }[command.what]) return 'owned already';
      if (command.what === (state.water === null ? 'pond' : 'water') || (command.what === 'water' && state.rope !== null)) return 'not sold here';
      if (command.what === 'puppy' && !['mudge', 'dachshund', 'cavalier', 'beagle', 'piglet', undefined].includes(command.who)) return 'no such companion';
      return cash < price ? 'cannot pay for it' : command.what !== 'puppy' && labour < 1 ? 'no labour to put it in' : null;
    }
    case 'rename': return dog === null ? 'nobody to call' : null;
    case 'work':
      if (labour < 1) return 'no labour left';
      if (command.what === 'offFarm') return state.worked >= 2 ? 'town twice already' : null;
      if (command.what === 'tour') return state.firstTruffle === null ? 'tour before the first truffle' : state.tours >= 2 ? 'two tours already' : null;
      return dog === null ? 'no dog' : dog.played ? 'played already' : null;
    case 'train': return dog === null ? 'no dog' : labour < 1 ? 'no labour left' : Number.isFinite(command.well) ? null : 'a lesson that went no number';
    case 'borrow': return !(command.amount > 0) ? 'nothing asked for' : state.rating === 'D' ? 'no credit' : null;
    case 'repay': return !(command.amount > 0) ? 'nothing offered' : state.loan <= 0 ? 'no debt' : cash <= 0 ? 'nothing to pay with' : null;
    case 'repayFerris': return state.owed <= 0 ? 'nothing owed' : cash < state.owed ? 'cannot pay Ferris' : null;
    case 'sign': return state.rope !== null ? 'no restaurant here' : seasonOf(state.season) !== 'autumn' ? 'bad season' : (CONTRACTS as readonly number[]).includes(command.kg) ? null : 'contract size not offered';
    case 'harvest':
      if (seasonOf(state.season) !== 'winter') return 'bad season';
      if (state.sold) return 'sold already';
      if (labour < 1) return 'too little labour';
      if (command.way === 'mudge' && dog === null) return 'no dog';
      if (command.way === 'hire' && cash < 150) return 'cannot pay the handler';
      if (!Number.isInteger(command.block) || command.block < 0 || command.block >= BLOCKS) return 'no such block';
      if (state.hunted.includes(command.block)) return 'searched already';
      if (state.blocks[command.block]?.tree === null) return 'bare block';
      return hasFruit(state) ? null : 'nothing to find';
    case 'photo': return state.wild.visit === null ? 'nobody there' : [command.nearer, command.at].some((at) => at !== null && !(Number.isInteger(at) && at >= 0 && at < 8)) ? 'a moment that never was' : null;
    case 'place': {
      const { places } = state.farm, there = places[command.at], price = command.what === null ? 0 : { hives: 300, sheep: 300, shelter: 1_000 }[command.what] as number | undefined, back = there ? { hives: 150, sheep: 150, shelter: 0 }[there.what] : 0;
      if (state.season < 4) return 'too early for the farm';
      if (there === undefined || price === undefined || !Object.hasOwn({ hives: 0, sheep: 0, shelter: 0, null: 0 }, String(command.what))) return 'nothing of the farm';
      if (command.what === null ? there === null : places.some((place) => place?.what === command.what)) return 'there or gone already';
      if (there !== null && (seasonOf(state.season) !== 'spring' || there.since === state.season)) return 'no time to change';
      return price > back && price - back > cash ? 'cannot pay for the farm' : null;
    }
    case 'box': return !state.farm.crowded ? 'no crowd' : cash < 40 ? 'cannot pay for a box' : null;
    case 'honey': return state.farm.frames === null ? 'no honey' : command.take.some((frame) => ![0, 1, 2, 3, 4, 5, 6, 7].includes(frame)) ? 'no such frame' : null;
    case 'shelf': return seasonOf(state.season) !== 'autumn' || state.farm.jars === 0 || state.farm.minded ? 'nothing to sell or keep' : !Number.isInteger(command.keep) || command.keep < 0 || command.keep > Math.min(25, state.farm.jars) ? 'no such number of jars' : null;
    case 'graze': {
      const { places, grazed } = state.farm, many = new Set(command.blocks.filter((id) => (state.blocks[id]?.tree ?? null) !== null)).size;
      if (seasonOf(state.season) !== 'spring' || grazed || !places.some((place) => place?.what === 'sheep')) return 'no sheep to send';
      if (state.blocks.every(({ tree, tended }) => tree === null || tended)) return 'nothing left to weed';
      return many === 0 || many > 10 ? 'too many blocks, or none' : null;
    }
    case 'sell': return state.crop === null ? 'empty basket' : null;
    case 'hunted': return command.result !== null && [command.result.found, command.result.of, command.result.quality].some((value) => !Number.isFinite(value) || value < 0) ? 'a morning that cannot be' : null;
    case 'answer': {
      if (event?.step !== 'ask') return 'answered already';
      if (![0, 1, 2].includes(command.choice)) return 'no such answer';
      const price = { pigs: [state.fence ? { labour: 1 } : { cash: 6_000 }, { labour: 2 }, {}], cabbage: [{ labour: 1 }, { cash: 150 }, {}], wrong: [{}, {}, {}], neighbour: [{}, {}, {}], weeks: [{ labour: 1 }, {}],
        gale: [{ labour: 1 }, {}], slip: [{ cash: 250 }, {}], gaveUp: [{ labour: 1 }, {}], survey: [{}, {}], load: [{ cash: 50 }, {}], tin: [{}, {}], roots: [{}, {}], visitors: [{ cash: 600 }, {}],
        broker: [{}, {}], promise: [{}, {}], lunch: [{ labour: 1 }, { labour: 1 }, {}], guests: [{ cash: 100 }, { cash: 60 }], wet: [{ cash: 500 }, {}], bottle: [{}, {}], chef: [{}, {}], gaston: [{}, {}], soft: [{ labour: 1 }, {}], labrador: [{ labour: 1 }, {}], ten: [{}, {}], omelette: [{ labour: 1 }, {}], winter: [{}, {}], fair: [{ cash: 200 }, {}], shiny: [{}, {}] }[event.id][command.choice] as { labour?: number; cash?: number } | undefined;
      if (price === undefined) return 'no such answer';
      return (price.labour ?? 0) > labour || (price.cash !== undefined && price.cash > cash) ? 'an answer that cannot be afforded' : null;
    }
    case 'guess': return event?.step === 'told' ? null : 'not the time to guess';
    case 'goOn': return event?.step === 'guessed' ? null : 'not the time to go on';
    case 'card': return command.pick === 0 || command.pick === 1 ? null : 'no such card';
    case 'bid': case 'tanker': case 'straw': {
      const { water } = state, season = seasonOf(state.season);
      if (water === null) return 'no water to buy here';
      if (season !== (command.type === 'bid' ? 'spring' : 'summer')) return 'bad season';
      if (command.type === 'tanker') return water.bid === null || water.bid.won || water.tanker ? 'no offer that failed' : cash < 1_800 ? 'cannot pay for it' : null;
      if (command.type === 'straw') {
        const fit = [...new Set(command.blocks)].filter((id) => state.blocks[id] !== undefined && state.blocks[id].tree !== null && !water.watered.includes(id) && !water.straw.includes(id)).length;
        return fit === 0 ? 'nothing to spread it on' : Math.ceil(fit / 5) > labour ? 'too little labour' : fit * 20 > cash ? 'too little money' : null;
      }
      if (water.bid !== null) return 'one offer a spring';
      if (![1, 2, 3].includes(command.lots) || ![0, 1, 2].includes(command.offer)) return 'no such offer';
      const lot = Math.round(Math.round(([800, 900, 1_100][water.outlook] ?? 0) * (water.dry > 0 ? 1.4 : 1)) * ([0.85, 1.1, 1.3][command.offer] ?? 0));
      return lot * command.lots > cash ? 'cannot pay for it' : null;
    }
    case 'warned': return state.beetles === null ? 'nobody to say it here' : null;
    case 'prepare': {
      const { danger, rope } = state;
      return danger === null ? 'nothing to be ready for here' : danger.outlook === null || danger.ready || seasonOf(state.season) !== (rope === null && state.beetles === null ? 'spring' : 'autumn') ? 'nothing foretold' : labour < 1 || cash < (state.beetles !== null ? 2_000 : rope === null ? 1_000 : 800) ? 'cannot pay for a strip' : null;
    }
    default: return null;
  }
}

describe('a run', () => {
  it('goes the same way from the same seed and commands, saved and loaded between every two or not at all', () => {
    for (const seed of SEEDS) {
      const pressed: Command[] = [];
      const played = randomRun(seed, (state, command) => {
        pressed.push(command);
        // A frozen command cannot be written to, so the state is all that can change.
        apply(state, freeze(command));
      });
      const straight = newGame(seed, freeze({ cash: 0, reputation: 0, mudge: false }));
      let loaded = newGame(seed);
      pressed.forEach((command) => {
        apply(straight, command);
        loaded = copy(loaded);
        apply(loaded, command);
      });
      expect(straight, `seed ${seed}`).toStrictEqual(played);
      expect(copy(loaded), `seed ${seed}, saved between steps`).toStrictEqual(copy(played));
    }
  });

  it('is left alone by any command that the rules refuse', () => {
    const met = new Set<string>(), phases = new Set<Phase>(), rng = createRng(1);
    // Written down once for all that is tried on the same state, as that is most of the work. The copy goes on to the next command for as long as it is still the same.
    let before = '', trial: GameState | null = null;
    const tryOn = (seed: number, state: GameState, command: Command): void => {
      const why = refused(state, command);
      if (why === null) return;
      met.add(why);
      if (trial === null) { before = JSON.stringify(state); trial = JSON.parse(before) as GameState; }
      apply(trial, command);
      const after = JSON.stringify(trial); if (after !== before) expect(after, `${why}: ${at(seed, state, command)}`).toBe(before);
    };
    const run = (seed: number, from?: GameState): GameState => {
      const seen = new Set<Phase>();
      let pressed = 0;
      trial = null;
      return randomRun(seed, (state, command) => {
        phases.add(state.phase);
        tryOn(seed, state, command);
        // One of every command is tried the first time that a run is in a phase, and every few steps after.
        if (!seen.has(state.phase) || pressed % 23 === 0) for (const make of Object.values(ANY)) tryOn(seed, state, make(rng));
        seen.add(state.phase);
        pressed += 1;
        apply(state, command); trial = null;
      }, from);
    };
    for (const seed of SEEDS) {
      const over = run(seed);
      for (const make of Object.values(ANY)) tryOn(seed, over, make(rng));
      run(seed, nearWin(seed)); run(seed, newGame(seed, undefined, 'manjimup')); run(seed, newGame(seed, undefined, 'quercy')); run(seed, newGame(seed, undefined, 'teruel'));
    }
    expect([...phases].sort()).toEqual(['box', 'evening', 'event', 'hunt', 'lifeline', 'rope', 'traps', 'won', 'work']);
    // Or else the test would prove less than it says.
    const unheard = Object.entries(HEARD).flatMap(([phase, heard]) => Object.keys(ANY).filter((type) => !(heard as readonly string[]).includes(type)).map((type) => `${type} in ${phase}`));
    expect(unheard.filter((why) => !met.has(why))).toEqual([]);
    expect([...met]).toEqual(expect.arrayContaining([
      'too little labour', 'too little money', 'unfit block', 'bad season', 'searched already', 'sold already', 'bare block', 'empty basket', 'no dog', 'no debt', 'contract size not offered', 'tour before the first truffle', 'an answer that cannot be afforded',
      'no such block', 'no such companion', 'too early for the farm', 'nothing of the farm', 'there or gone already', 'no time to change', 'no crowd', 'no honey', 'no such frame', 'nothing to sell or keep', 'no such number of jars', 'no sheep to send', 'too many blocks, or none', 'nothing to be ready for here', 'nothing foretold', 'no restaurant here',
    ]));
  });

  it('ends within 44 seasons with an ending, and every evening before that offers two different cards', () => {
    const phases = new Set<Phase>(), endings = new Set<string>(), companions = new Set<string>();
    // Few runs are ever won by chance, so each seed also begins once with the crop that wins already seen.
    for (const [seed, from] of [...SEEDS, ...SEEDS.map((seed) => seed + SEEDS.length)].flatMap((seed) => [[seed, newGame(seed)], [seed, nearWin(seed)], ...(seed < 80 ? [[seed, newGame(seed, undefined, 'canterbury')], [seed, newGame(seed, undefined, 'manjimup')], [seed, newGame(seed, undefined, 'quercy')]] as const : [])] as const)) {
      const end = randomRun(seed, (state, command) => {
        apply(state, command);
        phases.add(state.phase);
        const where = at(seed, state, command);
        expect(state.season, where).toBeLessThanOrEqual(43);
        // Neither water nor straw lies where no tree stands.
        expect([...(state.water?.watered ?? []), ...(state.water?.straw ?? [])].filter((id) => state.blocks[id]?.tree == null), where).toEqual([]);
        if (state.phase === 'evening') {
          expect(state.cards.filter(isCard), where).toHaveLength(2);
          expect(new Set(state.cards).size, where).toBe(2);
        }
      }, from);
      expect(end.phase, `seed ${seed}`).toBe('over');
      expect(['won', 'short', 'fallow'], `seed ${seed}`).toContain(end.ending);
      endings.add(end.ending ?? 'none');
      if (end.dog !== null) companions.add(end.dog.name);
    }
    expect([...phases].sort()).toEqual(['box', 'evening', 'event', 'hunt', 'lifeline', 'over', 'rope', 'won', 'work']);
    expect([...endings].sort()).toEqual(['fallow', 'short', 'won']);
    expect([...companions].sort()).toEqual([...COMPANIONS].sort());
  });

  it('has a ledger that adds up, year by year, to the money in the bank', () => {
    const met = { borrowed: 0, repaid: 0, ferris: 0 };
    // Money owed to Ferris is seldom paid back by chance, so each seed also begins once with it.
    for (const [seed, from] of SEEDS.flatMap((seed) => [[seed, newGame(seed)], [seed, nearWin(seed)], [seed, { ...newGame(seed), owed: 9_000 }], [seed, newGame(seed, undefined, 'manjimup')], [seed, newGame(seed, undefined, 'quercy')]] as const)) {
      // Land that was bought is in the books of the first year.
      let opening = from.cash + PLACES[from.place].price;
      randomRun(seed, (state, command) => {
        const { owed } = state, year = state.years.length;
        apply(state, command);
        if (state.years.length > year) opening = state.years[year - 1]?.cash ?? NaN;
        const { income, costs, borrowed, repaid } = state.years.at(-1) ?? { income: NaN, costs: NaN, borrowed: NaN, repaid: NaN };
        expect(state.cash, at(seed, state, command)).toBeCloseTo(opening + income - costs + borrowed - repaid, 6);
        if (command.type === 'repayFerris' && state.owed < owed) met.ferris += 1;
        met.borrowed = Math.max(met.borrowed, borrowed); met.repaid = Math.max(met.repaid, repaid);
      }, from);
    }
    // Or else the test would prove less than it says.
    expect(Math.min(...Object.values(met))).toBeGreaterThan(0);
  });

  it('gains and loses money only as the books say, borrowing and repaying apart', () => {
    const ledger = (state: GameState): number => state.years.reduce((sum, { income, costs }) => sum + income - costs, 0);
    const news = (state: GameState): number => state.news.reduce((sum, { amount }) => sum + amount, 0);
    for (const seed of SEEDS) {
      randomRun(seed, (state, command) => {
        const { cash, loan, owed, season } = state, booked = ledger(state), told = news(state);
        apply(state, command);
        // Money paid back to Ferris is no cost, and counts as repaid.
        const ferris = command.type === 'repayFerris' ? owed - state.owed : 0, unbooked = state.loan - loan - ferris, where = at(seed, state, command);
        expect(state.cash - cash, where).toBeCloseTo(ledger(state) - booked + unbooked, 6);
        // A new season starts its news afresh.
        if (state.season === season) expect(state.cash - cash, where).toBeCloseTo(news(state) - told + unbooked, 6);
      });
    }
  });
});

describe('a winter', () => {
  it('takes one labour for each block searched, no block twice, and sells whatever was found before it is over', () => {
    let left = 0, most = 0;
    for (const seed of SEEDS) {
      randomRun(seed, (state, command) => {
        const { labour, crop, hunted } = copy(state), where = at(seed, state, command);
        apply(state, command);
        expect(new Set(state.hunted).size, where).toBe(state.hunted.length);
        if (command.type === 'harvest') expect(labour - state.labour, where).toBe(state.hunted.length - hunted.length);
        // A basket goes nowhere but to market, whoever takes it there.
        if (crop !== null && state.crop === null) { expect(state.sold, where).toBe(true); if (command.type === 'end') left += 1; else expect(['sell', 'finish'], where).toContain(command.type); }
        if (state.crop !== null) expect(seasonOf(state.season), where).toBe('winter');
        most = Math.max(most, state.hunted.length);
      });
    }
    // Or else the test would prove less than it says.
    expect([left > 0, most > 2]).toEqual([true, true]);
  });
});

describe('the market sheet', () => {
  it('shows exactly what selling books, for any crop, contract, quality, market, chef and lifeline', () => {
    for (let seed = 0; seed < 2_000; seed += 1) {
      const rng = createRng(seed), upTo = (most: number): number => (rng.next() < 0.2 ? 0 : Math.round(rng.next() * most * 100) / 100);
      const state = newGame(seed);
      state.crop = { black: upTo(60), small: 0, over: upTo(8), unripe: upTo(20), rival: upTo(10), quality: 0.4 + rng.next() * 0.8, way: 'hire' };
      state.signed = CONTRACTS[Math.floor(rng.next() * CONTRACTS.length)] ?? 0;
      state.market = 0.5 + rng.next() * 1.5;
      state.perks.chef = rng.next() < 0.5;
      state.lifeline = [null, ...Object.keys(LIFELINES) as (keyof typeof LIFELINES)[]][Math.floor(rng.next() * 4)] ?? null;
      const sale = saleOf(state), { cash, signed } = state;
      expect(sale.restaurant + sale.missing, `seed ${seed}`).toBeCloseTo(signed, 9);
      apply(state, { type: 'sell' });
      expect(state.cash - cash, `seed ${seed}`).toBe(sale.money - sale.lost - sale.fine - sale.freight);
      expect([state.signed, state.crop, state.sold], `seed ${seed}`).toEqual([0, null, true]);
    }
  });
});

describe('the worth of a morning', () => {
  it('is never above that of the best grade, so that a sale cannot book more than a save can hold', () => {
    const state = newGame(1);
    Object.assign(state, { phase: 'hunt', start: 0, hunted: [0] });
    state.crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' };
    apply(state, { type: 'hunted', result: { found: 3, of: 5, quality: 1e308 } });
    expect(state.crop.quality).toBeCloseTo(0.4 + 0.6 * 1.2, 10);
  });
});
