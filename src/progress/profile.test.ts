import { describe, expect, it, vi } from 'vitest';
import { newGame, type Carry } from '@game/newGame';
import type { GameState, Phase } from '@game/state';
import type * as Step from '@game/step';
import { CAREFUL, play, type Habits } from '../../tests/balance/players';
import { newProfile, parseProfile, type Profile } from './profile';

const met = vi.hoisted((): { look: (value: unknown) => void } => ({ look: () => undefined }));
// The players' every command is followed by a look at the state that it leaves.
vi.mock('@game/step', async (original) => {
  const step = await original<typeof Step>();
  return { ...step, apply: (state: GameState, command: Step.Command): void => { step.apply(state, command); met.look(state); } };
});

const carry: Carry = { cash: 4_000, reputation: 1, mudge: true };
const kept: Profile = { ...newProfile(), settings: { sound: false, patient: true, large: true, calm: true }, pages: ['brule'], unread: ['brule'], note: 'Lime first.', orchards: 3, bestKg: 12, wins: 1, carry };
const reload = (run: unknown): Profile => parseProfile(JSON.stringify({ ...kept, run })).profile;

const year = (n: number): GameState['years'][number] => ({ year: n, kg: 0, income: 0, costs: 0, repaid: 0, cash: 0 });
const event: GameState['event'] = { id: 'pigs', step: 'ask', choice: -1, outcome: '', right: false };
const block = (state: GameState, id: number, more: object): void => { Object.assign(state.blocks[id] ?? {}, more); };

/** Each leaves every field sound by itself, and a run that cannot be gone on with. */
const DAMAGE: Readonly<Record<string, (state: GameState) => void>> = {
  'a season past the last': (s) => { s.season = 44; s.years = Array.from({ length: 12 }, (_, n) => year(n)); },
  'a year too few': (s) => { s.season = 4; },
  'a year too many': (s) => { s.years.push(year(1)); },
  'years out of step': (s) => { s.years = [year(1)]; },
  'blocks out of order': (s) => { s.blocks.reverse(); },
  'a block twice over': (s) => { block(s, 1, { id: 0 }); },
  'a tree from no stock': (s) => { block(s, 0, { tree: 'hazel', planted: 0 }); },
  'a tree never planted': (s) => { block(s, 0, { tree: 'hazel', stock: 'diy' }); },
  'a planting of no tree': (s) => { block(s, 0, { stock: 'diy', planted: 0 }); },
  'a start off the map': (s) => { s.start = 20; },
  'a hunch off the map': (s) => { s.ferris = 20; },
  'an event that is missing': (s) => { s.phase = 'event'; },
  'an event left over': (s) => { s.event = event; },
  'a hunt with no crop': (s) => { s.phase = 'hunt'; },
  'a market with no crop': (s) => { s.phase = 'market'; },
  'an evening with no card': (s) => { s.phase = 'evening'; },
  'an evening with no known card': (s) => { s.phase = 'evening'; s.cards = ['nonsense']; },
  'a second lifeline': (s) => { s.phase = 'lifeline'; s.lifeline = 'share'; },
  'an end with no ending': (s) => { s.phase = 'over'; },
};

describe('a saved run', () => {
  it('is kept when sound', () => {
    expect(reload(newGame(5))).toEqual({ ...kept, run: newGame(5) });
  });

  it.each(Object.entries(DAMAGE))('is dropped alone when it has %s', (_, damage) => {
    const run = newGame(5);
    damage(run);
    expect(reload(run)).toEqual({ ...kept, run: null });
  });

  it('is kept in every state met in whole played runs', () => {
    const players: Habits[] = [CAREFUL, { ...CAREFUL, way: 'mudge', borrows: true }, { ...CAREFUL, doses: 0, way: 'rake', works: false, fence: false }];
    const phases = new Set<Phase>(), lost: string[] = [];
    let seed = 0;
    met.look = (value) => {
      const state = value as GameState;
      phases.add(state.phase);
      if (reload(state).run === null) lost.push(`seed ${seed}, season ${state.season}, ${state.phase}`);
    };
    for (const habits of players) for (seed = 0; seed < 8; seed += 1) { met.look(newGame(seed)); play(seed, habits); }
    expect(lost).toEqual([]);
    expect([...phases].sort()).toEqual(['evening', 'event', 'hunt', 'lifeline', 'market', 'over', 'won', 'work']);
  });
});
