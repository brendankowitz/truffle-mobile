/** For the tests of the shell: real orchards played with apply, and stand-ins for the store, the phone and the picture. */
import { fireEvent } from '@testing-library/react';
import { vi } from 'vitest';
import { PLACES, seasonOf, yearOf, type JobId, type Place, type PlaceId, type Stock } from '@game/content';
import { canPrepare } from '@game/disaster';
import type { Hunt } from '@game/hunt';
import { newGame } from '@game/newGame';
import { createRng } from '@game/rng';
import type { Block, GameState, Way } from '@game/state';
import type { Lair } from '@render/layout';
import { apply, billOf, canHunt, fits, hasFruit, type Command } from '@game/step';
import { newProfile, withRun, type Profile, type ProfileStore } from '@progress/profile';

/** One orchard from the first day to the last, handed over after every command. The seed also decides what sort of grower this is. */
export function* orchard(seed: number, place: PlaceId = 'gisborne'): Generator<GameState> {
  const state = newGame(seed, undefined, place), old = (PLACES[place] as Place).found !== null, good = seed % 3 !== 0, way = (['hire', 'rake', 'mudge', 'hire'] as const)[seed % 4] ?? 'hire';
  function* act(command: Command): Generator<GameState> { apply(state, command); yield state; }
  function* all(job: JobId, stock: Stock = 'certified'): Generator<GameState> {
    const blocks = state.blocks.filter((block) => fits(state, job, block)).map(({ id }) => id);
    while (blocks.length > 0) { const { labour, cash } = billOf(state, job, blocks.length, stock); if (labour <= state.labour && cash <= state.cash) break; blocks.pop(); }
    if (blocks.length > 0) yield* act({ type: 'job', job, blocks, stock, tree: seed % 2 === 0 ? 'oak' : 'hazel' });
  }
  yield state;
  for (let i = 0; i < 3000 && state.phase !== 'over'; i += 1) {
    const { phase, season, event } = state;
    if (phase === 'event') {
      if (event?.step === 'ask') for (let c = 0; c < 3 && state.event?.step === 'ask'; c += 1) yield* act({ type: 'answer', choice: (seed + c) % 3 });
      else yield* act(event?.step === 'told' ? { type: 'guess', label: seed % 2 === 0 ? 'true' : 'tall' } : { type: 'goOn' });
    } else if (phase === 'rope') yield* act({ type: 'rope', nod: seed % 2 === 0 });
    else if (phase === 'hunt') yield* act({ type: 'hunted', result: seed % 5 === 0 ? null : { found: 5, of: 5, quality: 1.1 } });
    else if (phase === 'box') yield* act({ type: 'fly', now: seed % 3 === 0 || (state.box?.kg ?? 0) > 3 });
    else if (phase === 'evening') yield* act({ type: 'card', pick: state.cards.length > 1 ? (seed + season) % 2 : 0 });
    else if (phase === 'lifeline') yield* act({ type: 'lifeline', way: (['share', 'coop', 'caravan'] as const)[seed % 3] ?? 'caravan' });
    else if (phase === 'won') yield* act({ type: seed % 2 === 0 ? 'finish' : 'stay' });
    else {
      const when = seasonOf(season), year = yearOf(season);
      if (season < 3 && good) yield* all('lime');
      if (old && good && season < 6 && when !== 'winter') { yield* all('roots'); yield* all('soil'); yield* all('top'); yield* all('traps'); if (seed % 4 === 0 && season === 1) yield* act({ type: 'job', job: 'clear', blocks: [seed % 20] }); }
      if (way === 'mudge' && year >= 1) { if (state.dog === null) yield* act({ type: 'buy', what: 'puppy' }); else if (state.dog.schooling < 5) yield* act({ type: 'train', well: 1 }); }
      if (good && seed % 2 === 0 && canPrepare(state)) yield* act({ type: 'prepare' });
      if (good && season === 1) yield* act({ type: 'buy', what: 'fence' });
      if (good && season === 2) yield* act({ type: 'buy', what: 'water' });
      if (season >= (good ? 3 : 0) && season < 8) yield* all('plant', seed % 7 === 0 ? 'bargain' : 'certified');
      if (good && when === 'spring' && year > 0) { if (year === 2) yield* all('roots'); yield* all('soil'); yield* all('top'); yield* all('traps'); }
      if (good && when === 'summer') yield* all('tend');
      if (when === 'autumn' && year >= 5 && seed % 2 === 0) yield* act({ type: 'sign', kg: 5 });
      if (when === 'winter' && hasFruit(state) && !state.sold) {
        const block = state.blocks.find((one) => canHunt(state, one))?.id, before = state.labour, out = (): boolean => state.labour < before;
        if (block !== undefined && state.labour > 0) { yield* act({ type: 'harvest', way, block }); if (!out()) yield* act({ type: 'harvest', way: 'rake' satisfies Way, block }); }
        if (out()) continue;
        if (state.crop !== null) { yield* act({ type: 'sell' }); continue; }
      }
      if (when === 'winter' && state.bestKg > 8) yield* act({ type: 'repay', amount: Math.max(0, state.cash - 9000) });
      if (state.phase === 'work') yield* act({ type: 'end' });
    }
  }
}
/** A copy of the first state that will do, from whichever orchard comes to it. */
export function reach(wanted: (state: GameState) => boolean, seeds = 400, place: PlaceId = 'gisborne'): GameState {
  for (let seed = 1; seed <= seeds; seed += 1) for (const state of orchard(seed, place)) if (wanted(state)) return structuredClone(state);
  throw new Error('No orchard came to that');
}

/** The same orchard to look at, with everything out of sight made otherwise. What a card has told of next summer, in `perks`, is in sight, and so is `dryYear`: the evening sheet named that summer's sky. */
export function otherwise(state: GameState, seed: number): GameState {
  const rng = createRng(seed), some = (most: number): number => rng.next() * most, other = structuredClone(state);
  for (const block of other.blocks) {
    Object.assign(block, { ph: 5 + some(4), water: some(100), thirsty: some(1) < 0.5, roots: 1 + some(99), room: some(95), rival: some(90), mating: some(100), hurt: some(0.8), given: some(9) } satisfies Partial<Block>);
    // A ring that came up was there to be seen, so its note stays.
    block.notes = [{ at: 0, kind: 'sour', value: 6 }, ...block.notes.filter(({ kind }) => kind === 'brule')];
  }
  // The weather is only seen at once in winter, which is also when the price of the year is told.
  if (seasonOf(state.season) !== 'winter') Object.assign(other, { sky: some(1) < 0.5 ? 'dry' : 'storm' } satisfies Partial<GameState>);
  Object.assign(other, { rng: Math.floor(some(1e9)), late: Math.floor(some(3)), storm: some(1) < 0.5 ? null : 19, luck: 0.5 + some(1), market: 0.5 + some(1), seed: Math.floor(some(1e9)) });
  return other;
}
export interface Kept extends ProfileStore { text: string | null; writes: number; /** As when the phone is full. */ full: boolean; readonly profile: () => Profile }
/** What a store begins with: some of a save, and the `run` that is open. */
export type Laid = Partial<Profile> & { readonly run?: GameState | null };
/** A store that remembers. Faces and leaves keep still, so that nothing runs on a timer. */
export function store(profile: Laid | string = {}): Kept {
  const { run = null, ...more } = typeof profile === 'string' ? {} : profile, fresh = withRun({ ...newProfile(), place: run?.place ?? newProfile().place }, run);
  const kept: Kept = {
    text: typeof profile === 'string' ? profile : JSON.stringify({ ...fresh, settings: { ...fresh.settings, calm: true }, ...more }), writes: 0, full: false,
    read: () => kept.text, write: (text) => { if (kept.full) return false; kept.text = text; kept.writes += 1; return true; },
    profile: () => JSON.parse(kept.text ?? 'null') as Profile,
  };
  return kept;
}
/** What jsdom lacks: media queries, and anything that moves. */
export function stubMedia(): void { Element.prototype.animate = () => ({}) as Animation; window.matchMedia = (media) => ({ matches: false, media, addEventListener: () => undefined, removeEventListener: () => undefined }) as unknown as MediaQueryList; }
/** The same, and hands back what switches less movement on or off in the settings of the phone. */
export function stubPhone(): (calm: boolean) => void {
  stubMedia(); const phone = { matches: false }, heard: (() => void)[] = [];
  window.matchMedia = (media) => ({ get matches() { return media.includes('reduced-motion') && phone.matches; }, media, addEventListener: (_: string, hear: () => void) => { heard.push(hear); }, removeEventListener: () => undefined }) as unknown as MediaQueryList;
  return (calm) => { phone.matches = calm; for (const hear of heard) hear(); };
}
/** The canvas, which jsdom cannot draw. Each test sees what was asked of the last one made. */
export class StageStub {
  static last: StageStub;
  static create(): Promise<StageStub> { return Promise.resolve(StageStub.last = new StageStub()); }
  still = false;
  onFrame = vi.fn(); onGraphics = vi.fn(); onFit = vi.fn(); rest = vi.fn(); room = vi.fn(); puff = vi.fn(); drawHunt = vi.fn(); drawOrchard = vi.fn(); closeHunt = vi.fn(); freeHunt = vi.fn();
  place = 'gisborne'; frame = vi.fn(); surfaces = vi.fn(); picture = vi.fn(() => null);
  go = vi.fn<(place: string, run: GameState | null) => Promise<void>>((place) => { this.place = place; return Promise.resolve(); });
  openHunt = vi.fn<(hunt: Hunt, tree: string, who: string, calm: boolean) => Promise<void>>(() => Promise.resolve());
  lair = vi.fn<() => Lair | null>(() => ({ left: 336, top: 260, w: 25, h: 16, at: { x: 339, y: 265 } })); perch = vi.fn(() => ({ x: 40, y: 200, named: true, scale: 0.86 })); standFree = true; spotOf = vi.fn(() => null); toField = vi.fn(() => null); blockAt = vi.fn<() => number | null>(() => null); besideAt = vi.fn<(point: unknown, places: boolean) => number | null>(() => null);
}
/** A tap as the browser sends it: the finger came down at `down` and left at `up`, whenever the page gets to it. */
export function tapMade(on: Element, down: number, up = down): void {
  for (const type of ['pointerdown', 'pointerup', 'click']) {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'timeStamp', { value: type === 'pointerdown' ? down : up });
    fireEvent(on, event);
  }
}
