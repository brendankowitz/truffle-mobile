/** Who may smile on a sheet, and that nobody lives under one. What a smile looks like, and when it comes, is for others. */
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { GameState } from '@game/state';
import { newGame } from '@game/newGame';
import { ENDINGS } from '../story/endings';
import { EVENT_WORDS } from '../story/events';
import { Play } from './components/Play';
import { reach, stubMedia } from './drive.testkit';
import { Game } from './Game';

const { told, living } = vi.hoisted(() => ({ told: [] as [string, boolean][], living: new Set<string>() }));
vi.mock('./life', async (original) => { const real = await original<typeof import('./life')>(); return { ...real, adviser: (...how: Parameters<typeof real.adviser>) => { told.push([how[0], how[1]]); return real.adviser(...how); } }; });
vi.mock('./alive', () => ({ live: ([seat]: readonly (readonly [HTMLImageElement, { readonly rest: string }])[], lifeOf: (has: () => boolean) => unknown) => { const who = seat?.[1].rest ?? ''; lifeOf(() => true); living.add(who); return () => { living.delete(who); }; } }));
beforeEach(() => { stubMedia(); told.length = 0; });
afterEach(cleanup);

const show = (state: GameState): void => { render(<Play game={new Game({ read: () => null, write: () => true })} state={state} />); };
it.each(Object.entries(EVENT_WORDS))('lets nobody smile at an event but Ferris on cabbage day: %s', (id, { told: [line = ''] }) => {
  show(reach((s) => s.phase === 'event' && s.event?.id === id && s.event.step === 'ask'));
  expect(told).toEqual([[line, id === 'cabbage']]);
});
it.each(['won', 'short', 'fallow'] as const)('lets nobody smile at the end of a run that is not won: %s', (ending) => {
  show(Object.assign(newGame(5), { phase: 'over', ending, season: 43 } satisfies Partial<GameState>));
  expect(told).toEqual([[ENDINGS[ending].said, ending === 'won']]);
});
it('lets nobody live under a sheet', () => {
  show(newGame(5));
  expect([...living]).toEqual(['face-pip-look']);
  // The ledger is opened by a tap.
  screen.getByTestId('cash').click();
  return vi.waitFor(() => { expect(screen.getByRole('dialog')).toBeTruthy(); expect([...living]).toEqual([]); });
});
