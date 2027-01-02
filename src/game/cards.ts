/** The Season Cards: what each does, and when it can turn up. Their words are in src/story/cards.ts. */
import { IRRIGATION, PLACES, seasonOf, yearOf, nameFor, type Companion } from './content';
import { befriend, NATURE } from './dog';
import { has } from './farm';
import { book, clamp, roll, type Dog, type GameState } from './state';

/** What the box by the road costs, whoever is in it. */
export const BOX = 800;
/** What the next summer brings is settled as soon as somebody tells of it. */
export const foretell = (s: GameState): void => { s.perks.forecast = roll(s) < 0.34 ? 'dry' : roll(s) < 0.6 ? 'fair' : 'wet'; };
export const newDog = (name: Companion = 'mudge', called?: string): Dog => ({ name, called: nameFor(name, called), schooling: 0, bond: NATURE[name].bond, lessons: 0, played: false });
const planted = (state: GameState): boolean => state.blocks.some(({ tree }) => tree !== null);
const fruiting = (state: GameState): boolean => state.firstTruffle !== null;
const can = (state: GameState, dollars: number): boolean => state.cash >= dollars;
const known = (state: GameState): boolean => state.reputation >= 4;

/** Pays for it as well. */
export function comesHome(state: GameState, price: number, who?: Companion, called?: string): void { state.dog = newDog(who, called); book(state, `${state.dog.called} comes home`, -price); }
interface Card { readonly when: (state: GameState) => boolean; /** `who` is for the box by the road alone, and Mudge when nobody is named. */ readonly play: (state: GameState, who?: Companion, called?: string) => void; readonly weight?: number }
export const CARDS = {
  // Where water is bought, nobody sells a well, and the outlook is told to everybody. Nor does anybody where pipes cannot be had.
  bore: { when: (s) => PLACES[s.place].pipes && s.water === null && !s.irrigation && yearOf(s.season) < 6 && can(s, 2_600), play: (s) => { s.irrigation = true; book(s, 'A second-hand bore', -IRRIGATION / 2); } },
  puppy: { when: (s) => s.dog === null && yearOf(s.season) >= 1 && can(s, 900), weight: 2, play: (s, who?: Companion, called?: string) => { comesHome(s, BOX, who, called); } },
  // Behind the rope no ground ever needs lime.
  limeTruck: { when: (s) => s.rope === null && (s.season < 3 || (planted(s) && s.blocks.some(({ ph }) => ph < 7.6))), play: (s) => { s.perks.limeHalf = true; } },
  shells: { when: planted, play: (s) => { for (const block of s.blocks) block.ph = Math.max(block.ph, Math.min(8.1, block.ph + 0.08)); s.perks.labour -= 1; } },
  // At North Canterbury the neighbour's come in among one's own. Without that, a flock would be worth most for keeping them away.
  sheep: { when: (s) => planted(s) && s.season > 4 && (s.place === 'canterbury' || !has(s, 'sheep')), play: (s) => { book(s, 'Grazing', 400); for (const block of s.blocks) if (block.tree !== null) { block.roots = Math.max(0, block.roots - 1.5); block.unsoured = Math.max(0, block.unsoured - 1.5); } } },
  volunteers: { when: known, play: (s) => { s.perks.labour += 2; } },
  tractor: { when: () => true, play: (s) => { book(s, 'Tractor hire', 300); s.perks.labour -= 1; } },
  // Enough that the driest summer, with 21 of its own and 5 short of that, still leaves no block thirsty. Where water is bought there is no such gift, or every offer and all the straw would be for nothing.
  tank: { when: (s) => s.water === null && !s.irrigation && seasonOf(s.season) !== 'summer', play: (s) => { s.perks.rain = Math.max(s.perks.rain, 14); } },
  almanac: { when: (s) => s.water === null && s.perks.forecast === null && seasonOf(s.season) !== 'summer', play: foretell },
  // Its discount lasts the next season, and nothing can be planted in summer.
  nursery: { when: (s) => s.season < 5 && seasonOf(s.season + 1) !== 'summer' && s.blocks.some(({ tree }) => tree === null), play: (s) => { s.perks.treesOff = true; } },
  students: { when: (s) => planted(s) && s.blocks.some((b) => b.tree !== null && b.known.roots === null), weight: 2, play: (s) => {
    const untested = s.blocks.filter((b) => b.tree !== null && b.known.roots === null);
    for (let i = 0; i < 4 && untested.length > 0; i += 1) { const [block] = untested.splice(Math.floor(roll(s) * untested.length), 1); if (block !== undefined) readRoots(s, block.id); }
  } },
  walk: { when: (s) => s.season > 8 && s.blocks.some(({ tree, brule }) => tree !== null && !brule), play: (s) => {
    // The two best blocks that show nothing yet, known a little better.
    for (const block of [...s.blocks].filter((b) => b.tree !== null && !b.brule).sort((a, b) => b.roots - a.roots).slice(0, 2)) readRoots(s, block.id);
  } },
  spores: { when: (s) => planted(s), play: (s) => { for (const block of s.blocks) block.mating += Math.sign(50 - block.mating) * Math.min(4, Math.abs(50 - block.mating)); } },
  school: { when: planted, play: (s) => { s.reputation = Math.min(10, s.reputation + 1); s.perks.labour -= 1; } },
  paper: { when: (s) => fruiting(s), play: (s) => { s.perks.tours = 4; } },
  butter: { when: fruiting, play: (s) => { book(s, 'A stall in town', 120 + 25 * Math.round(s.reputation)); } },
  // Behind the rope no restaurant buys.
  chef: { when: (s) => s.rope === null && (fruiting(s) || yearOf(s.season) >= 4), play: (s) => { s.perks.chef = true; } },
  holiday: { when: (s) => s.loan > 0, play: (s) => { s.perks.noInterest = true; } },
  grant: { when: (s) => s.season < 8 && known(s), play: (s) => { book(s, 'The Long Furrow Fund', 1_500); s.perks.labour -= 2; } },
  // Whoever trusts as far as it ever will has nothing to gain by the river. Trust is a sum of fractions, so a hair under counts as there.
  rest: { when: (s) => s.dog !== null && NATURE[s.dog.name].trust - s.dog.bond > 0.01, play: (s) => { if (s.dog !== null) befriend(s.dog, 1.5); } },
  oldDog: { when: (s) => s.dog !== null && s.dog.schooling < 4, play: (s) => { if (s.dog !== null) s.dog.schooling = Math.min(5, s.dog.schooling + 0.5); } },
  honey: { when: (s) => s.season > 4 && !has(s, 'hives'), play: (s) => { book(s, 'Honey at the gate', 160); } },
  sleep: { when: () => true, play: (s) => { s.perks.labour += 1; } },
} as const satisfies Record<string, Card>;
export type CardId = keyof typeof CARDS;
export const isCard = (id: string): id is CardId => Object.hasOwn(CARDS, id);

/** What a laboratory says of a block: a span, never a point, and the narrower for being asked twice. */
export function readRoots(state: GameState, id: number): void {
  const block = state.blocks[id];
  if (block === undefined) return;
  const wide = block.known.roots === null ? 9 : 5, off = (roll(state) - 0.5) * wide, at = state.season, span = (value: number, w: number): { lo: number; hi: number; at: number } => ({ lo: Math.round(clamp(value + off - w, 0, 100)), hi: Math.round(clamp(value + off + w, 0, 100)), at });
  block.known.roots = span(block.roots, wide);
  // A laboratory can say for certain that there is none.
  block.known.rival = block.rival === 0 ? { lo: 0, hi: 0, at } : span(Math.max(6, block.rival), 6);
  block.known.mating = { value: Math.round(block.mating), at };
}

/** Two different cards, and not the ones from last time unless there is too little else. An evening with no card could never be left. */
export function deal(state: GameState): void {
  const turnsUp = (Object.entries(CARDS) as [CardId, Card][]).filter(([, card]) => card.when(state)), cards: CardId[] = [];
  let dealt = state.dealt;
  // The oldest are forgotten first. Some cards can always turn up, so this ends with two to choose from.
  while (dealt.length > 0 && turnsUp.filter(([id]) => !dealt.includes(id)).length < 2) dealt = dealt.slice(0, -1);
  const pool = turnsUp.filter(([id]) => !dealt.includes(id)).flatMap(([id, { weight = 1 }]) => Array.from({ length: weight }, () => id));
  while (cards.length < 2 && pool.some((id) => !cards.includes(id))) { const left = pool.filter((id) => !cards.includes(id)), card = left[Math.floor(roll(state) * left.length)]; if (card !== undefined) cards.push(card); }
  state.cards = cards;
  state.dealt = [...cards, ...dealt].slice(0, 6);
}

