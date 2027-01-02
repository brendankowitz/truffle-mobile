/** A player who presses anything at all, for the tests that hold the rules. Game code does not import it. */
import { BLOCKS, COMPANIONS, CONTRACTS, JOBS, goalKgOf, seasonOf, STOCKS, THINGS, TREES, type Companion, type JobId, type Lifeline, type Stock, type Thing, type Tree, GOODS } from './content';
import { newGame } from './newGame';
import { createRng, mixSeed, type Rng } from './rng';
import type { GameState, Offer, Way } from './state';
import type { Command } from './step';

const pick = <T>(rng: Rng, of: readonly T[]): T => of[Math.floor(rng.next() * of.length)] as T;
/** Numbers that no button sends. A save cannot tell -0 from 0, so that one is left out. */
const ODD = [-1, 0, 0.5, 2.5, NaN, Infinity, -Infinity, 1e12, 1e308, BLOCKS] as const;
/** Names that a player might type, and some that nobody can read. */
const NAMES = ['Rex', '', '   ', 'Señor Truffleworth', 'Жук', '犬', '\u202Exer', '\u0000', 'a\nb'] as const;
const oddOr = (rng: Rng, fair: number): number => (rng.next() < 0.3 ? pick(rng, ODD) : fair);
const EVERY_BLOCK = Array.from({ length: BLOCKS }, (_, id) => id);

function someBlocks(rng: Rng): number[] {
  if (rng.next() < 0.5) return EVERY_BLOCK;
  // Some of them, some twice over, and now and then one that is not there.
  return Array.from({ length: Math.floor(rng.next() * 12) }, () => oddOr(rng, Math.floor(rng.next() * BLOCKS)));
}

export const ANY: Readonly<Record<Command['type'], (rng: Rng) => Command>> = {
  job: (rng) => ({ type: 'job', job: pick(rng, Object.keys(JOBS) as JobId[]), blocks: someBlocks(rng), tree: pick(rng, Object.keys(TREES) as Tree[]), stock: pick(rng, Object.keys(STOCKS) as Stock[]) }),
  // Every companion, none named, and one that no kennel has.
  buy: (rng) => ({ type: 'buy', what: pick(rng, ['fence', 'water', 'puppy', 'pond'] as const), ...pick(rng, [{}, ...[...COMPANIONS, 'toString' as Companion].map((who) => ({ who, ...(rng.next() < 0.3 ? { called: pick(rng, NAMES) } : {}) }))]) }),
  rename: (rng) => ({ type: 'rename', called: pick(rng, NAMES) }),
  work: (rng) => ({ type: 'work', what: pick(rng, ['offFarm', 'tour', 'play'] as const) }),
  train: (rng) => ({ type: 'train', well: oddOr(rng, rng.next()) }),
  borrow: (rng) => ({ type: 'borrow', amount: oddOr(rng, Math.floor(rng.next() * 20) * 500) }),
  repay: (rng) => ({ type: 'repay', amount: oddOr(rng, Math.floor(rng.next() * 60) * 1000) }),
  repayFerris: () => ({ type: 'repayFerris' }),
  sign: (rng) => ({ type: 'sign', kg: oddOr(rng, pick(rng, CONTRACTS)) }),
  answer: (rng) => ({ type: 'answer', choice: oddOr(rng, Math.floor(rng.next() * 3)) }),
  guess: (rng) => ({ type: 'guess', label: pick(rng, ['true', 'tall', 'inspired'] as const) }),
  goOn: () => ({ type: 'goOn' }),
  harvest: (rng) => ({ type: 'harvest', way: pick<Way>(rng, ['mudge', 'hire', 'rake']), block: oddOr(rng, Math.floor(rng.next() * BLOCKS)) }),
  hunted: (rng) => ({ type: 'hunted', result: rng.next() < 0.2 ? null : { found: oddOr(rng, Math.floor(rng.next() * 6)), of: oddOr(rng, 5), quality: oddOr(rng, 0.45 + 0.75 * rng.next()) } }),
  sell: () => ({ type: 'sell' }),
  fly: (rng) => ({ type: 'fly', now: rng.next() < 0.5 }),
  rope: (rng) => ({ type: 'rope', nod: rng.next() < 0.5 }),
  trap: (rng) => ({ type: 'trap', from: pick(rng, [null, oddOr(rng, Math.floor(rng.next() * BLOCKS))]), to: pick(rng, [null, oddOr(rng, Math.floor(rng.next() * BLOCKS))]) }),
  week: () => ({ type: 'week' }), warned: () => ({ type: 'warned' }),
  prepare: () => ({ type: 'prepare' }),
  photo: (rng) => ({ type: 'photo', nearer: rng.next() < 0.5 ? null : oddOr(rng, Math.floor(rng.next() * 8)), at: rng.next() < 0.1 ? null : oddOr(rng, Math.floor(rng.next() * 8)) }),
  place: (rng) => ({ type: 'place', at: oddOr(rng, Math.floor(rng.next() * 2)), what: pick<Thing | null>(rng, [...THINGS, ...THINGS, null, 'toString' as Thing]) }),
  box: () => ({ type: 'box' }),
  honey: (rng) => ({ type: 'honey', take: Array.from({ length: Math.floor(rng.next() * 10) }, () => oddOr(rng, Math.floor(rng.next() * 8))) }),
  shelf: (rng) => ({ type: 'shelf', keep: oddOr(rng, Math.floor(rng.next() * 30)) }),
  graze: (rng) => ({ type: 'graze', blocks: someBlocks(rng) }),
  end: () => ({ type: 'end' }),
  card: (rng) => ({ type: 'card', pick: oddOr(rng, Math.floor(rng.next() * 2)) }),
  lifeline: (rng) => ({ type: 'lifeline', way: pick<Lifeline>(rng, ['share', 'coop', 'caravan']) }),
  stay: () => ({ type: 'stay' }),
  finish: () => ({ type: 'finish' }),
  bid: (rng) => ({ type: 'bid', lots: oddOr(rng, Math.floor(rng.next() * 4)), offer: oddOr(rng, Math.floor(rng.next() * 3)) as Offer }),
  tanker: () => ({ type: 'tanker' }),
  straw: (rng) => ({ type: 'straw', blocks: someBlocks(rng) }),
};
const TYPES = Object.keys(ANY) as Command['type'][];

/** Enough of an orchard, now and then, that some runs are won. Left to chance alone, none would be. */
function sensible(rng: Rng, state: GameState): Command {
  switch (state.phase) {
    case 'event': return ANY[state.event?.step === 'ask' ? 'answer' : state.event?.step === 'told' ? 'guess' : 'goOn'](rng);
    case 'hunt': return ANY.hunted(rng);
    case 'box': return ANY.fly(rng);
    case 'rope': return ANY.rope(rng);
    case 'traps': return rng.next() < 0.5 ? ANY.week(rng) : { type: 'trap', from: state.beetles?.spare === 0 ? pick(rng, state.beetles.traps) : null, to: Math.floor(rng.next() * BLOCKS) };
    case 'evening': return ANY.card(rng);
    case 'lifeline': return ANY.lifeline(rng);
    case 'won': return ANY[rng.next() < 0.5 ? 'stay' : 'finish'](rng);
    default: {
      // Money is earned first, and the loan is paid only once the crop that wins has been seen.
      if (state.labour > 0 && rng.next() < 0.3) return { type: 'work', what: pick(rng, ['offFarm', 'tour'] as const) };
      if (seasonOf(state.season) === 'winter' && !state.sold && state.labour > 0 && rng.next() < 0.8) return { type: 'harvest', way: pick<Way>(rng, ['mudge', 'hire', 'hire', 'rake']), block: Math.floor(rng.next() * BLOCKS) };
      // Now and then the basket is left for the end of the season to sell.
      if (state.crop !== null && rng.next() < 0.7) return { type: 'sell', cook: GOODS[state.season % GOODS.length] ?? 'butter' };
      if (state.bestKg >= (goalKgOf(state.place) ?? 20) && rng.next() < 0.3) return { type: 'repay', amount: Infinity };
      // The ground is limed three times and then planted, as soon as each can be done.
      if (rng.next() < 0.9) {
        const bare = state.blocks.filter(({ tree }) => tree === null);
        if (state.season < 3 && bare.some(({ limed }) => !limed)) return { type: 'job', job: 'lime', blocks: EVERY_BLOCK };
        if (state.season >= 3 && state.season < 12 && bare.length > 0 && seasonOf(state.season) !== 'summer' && state.labour >= 4) return { type: 'job', job: 'plant', blocks: EVERY_BLOCK, tree: 'hazel', stock: 'certified' };
      }
      // Whatever the farm asks is answered now and then, and else goes by itself.
      const { farm } = state;
      if (farm.crowded && rng.next() < 0.3) return ANY.box(rng);
      if (farm.frames !== null && rng.next() < 0.5) return ANY.honey(rng);
      if (seasonOf(state.season) === 'autumn' && farm.jars > 0 && !farm.minded && rng.next() < 0.5) return ANY.shelf(rng);
      if (seasonOf(state.season) === 'spring' && !farm.grazed && farm.places.some((place) => place?.what === 'sheep') && rng.next() < 0.5) return ANY.graze(rng);
      const chance = rng.next();
      if (chance < 0.2) return { type: 'job', job: pick(rng, ['top', 'tend', 'soil', 'roots', 'traps'] as const), blocks: EVERY_BLOCK };
      return chance < 0.4 ? ANY[pick(rng, ['train', 'sign', 'buy', 'borrow', 'repayFerris', 'place'] as const)](rng) : { type: 'end' };
    }
  }
}

/** Plays one run to its end. `step` is handed each command, and is the one to apply it. The same seed presses the same things. A test may hand in a state to start from. */
export function randomRun(seed: number, step: (state: GameState, command: Command) => void, state: GameState = newGame(seed)): GameState {
  const rng = createRng(mixSeed(seed, 0x5eed));
  // Some people poke at everything, and some mostly tend the orchard.
  const wild = seed % 3 === 0 ? 0.5 : 0.04;
  for (let pressed = 0; state.phase !== 'over' && pressed < 5_000; pressed += 1) step(state, rng.next() < wild ? ANY[pick(rng, TYPES)](rng) : sensible(rng, state));
  return state;
}
