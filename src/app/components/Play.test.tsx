import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newGame } from '@game/newGame';
import type { GameState } from '@game/state';
import { apply } from '@game/step';
import { Game } from '../Game';
import { Play } from './Play';

// jsdom has no media queries, and nothing here depends on one.
beforeEach(() => { vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined })); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

const said = (state: GameState): string | null => {
  cleanup(); render(<Play game={new Game({ read: () => null, write: () => undefined })} state={state} />);
  return screen.queryByTestId('forecast')?.textContent ?? null;
};
it('says nothing about the summer until somebody has been asked', () => { expect(said(newGame(1))).toBeNull(); });
it.each(['dry', 'fair', 'wet'] as const)('tells a %s summer in every season until it is there', (sky) => {
  const state = newGame(1); state.perks.forecast = sky;
  for (const season of [0, 2, 3, 4]) { state.season = season; expect(said(state)).toBe(`Next summer: ${sky}`); }
  state.season = 5; expect(said(state)).toBe(`This summer: ${sky}`);
});
it('tells it from the moment the card is picked until that summer is over, and is right', () => {
  const state = newGame(1);
  apply(state, { type: 'end' }); state.cards = ['almanac', 'tractor'];
  expect(said(state)).toBeNull();
  apply(state, { type: 'card', pick: 0 });
  expect(said(state)).toBe(`This summer: ${state.sky}`);
  apply(state, { type: 'end' });
  expect(state.phase).toBe('evening'); expect(said(state)).toBeNull();
});
