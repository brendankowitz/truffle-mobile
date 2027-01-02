/** Who may smile on a sheet, and that nobody lives under one. What a smile looks like, and when it comes, is for others. */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { GameState } from '@game/state';
import { newDog } from '@game/cards';
import { begin } from '@game/events';
import { newGame } from '@game/newGame';
import { PLACE_WORDS } from '../story/places';
import { EVENT_WORDS } from '../story/events';
import { EVENTS as SOUTH } from '../story/manjimup';
import { EVENTS as ROPED } from '../story/quercy';
import { WAITING } from '../story/stories';
import { Play } from './components/Play';
import { reach, stubMedia } from './drive.testkit';
import { Game } from './Game';

const { told, living } = vi.hoisted(() => ({ told: [] as [string, boolean][], living: new Set<string>() }));
vi.mock('./life', async (original) => { const real = await original<typeof import('./life')>(); return { ...real, adviser: (...how: Parameters<typeof real.adviser>) => { told.push([how[0], how[1]]); return real.adviser(...how); } }; });
vi.mock('./alive', () => ({ live: ([seat]: readonly (readonly [HTMLImageElement, { readonly rest: string }])[], lifeOf: (has: () => boolean) => unknown) => { const who = seat?.[1].rest ?? ''; lifeOf(() => true); living.add(who); return () => { living.delete(who); }; } }));
beforeEach(() => { stubMedia(); told.length = 0; });
afterEach(cleanup);

const show = (state: GameState, how: (game: Game) => void = () => undefined): void => { const game = new Game({ read: () => null, write: () => true }); how(game); render(<Play game={game} state={state} />); };
it.each(Object.entries(EVENT_WORDS).filter(([id]) => !WAITING.some((one) => one === id)))('lets nobody smile at an event but Ferris on cabbage day: %s', (id, { told: [line = ''] }) => {
  // Two of them belong to North Canterbury.
  const here = newGame(5, undefined, 'canterbury'), only = id === 'neighbour' || id === 'weeks'; if (only) begin(here, id);
  show(only ? here : reach((s) => s.phase === 'event' && s.event?.id === id && s.event.step === 'ask', undefined, id in SOUTH ? 'manjimup' : id in ROPED ? 'quercy' : undefined));
  expect(told).toEqual([[line, id === 'cabbage']]);
});
it.each(['won', 'short', 'fallow'] as const)('lets nobody smile at the end of a run that is not won: %s', (ending) => {
  show(Object.assign(newGame(5), { phase: 'over', ending, season: 43 } satisfies Partial<GameState>));
  expect(told).toEqual([[PLACE_WORDS.gisborne.endings[ending].said, ending === 'won']]);
});
it('lets nobody live under a sheet, neither in the tip nor in the Kennel', () => {
  const state = Object.assign(newGame(5), { season: 5, dog: newDog('beagle') });
  show(state, (game) => { game.tab = 'kennel'; });
  expect([...living].sort()).toEqual(['face-pip-look', 'kennel-beagle']);
  // The ledger is opened by a tap.
  screen.getByTestId('cash').click();
  return vi.waitFor(() => { expect(screen.getByRole('dialog')).toBeTruthy(); expect([...living]).toEqual([]); });
});
