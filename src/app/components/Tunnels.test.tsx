/** A truffle that beetles have got into says so in the hunt, as it comes up and again in the basket. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { newHunt, pull, type Hunt } from '@game/hunt';
import { newGame } from '@game/newGame';
import { tunnelledOf } from '@game/step';
import * as WORDS from '../../story/teruel';
import { App } from '../App';
import { StageStub, store, stubMedia } from '../drive.testkit';
import { Game, type Outing } from '../Game';
import { HuntView } from './HuntView';

vi.mock('../../story/apart', async () => ({ TRAPPED: await import('../../story/teruel') }));
vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
beforeEach(stubMedia); afterEach(cleanup);
const SAYS = `${WORDS.HUNT.truffle}. ${WORDS.HUNT.does}`;
const setup = { seed: 11, truffles: 4, skill: 1, drive: 1, steadiness: 1, patient: true };
function lift(hunt: Hunt, tunnelled: boolean): void {
  const at = hunt.truffles.find((one) => !one.found && (one.tunnelled === true) === tunnelled); if (at === undefined) throw new Error('none such');
  hunt.at = at; hunt.lift = { up: 0.999, nicks: 0, calm: 0, dug: false }; pull(hunt, 0.01);
}
/** In a winter at Teruel, with so much of what lies on the first block spoiled. */
function winter(share: number): ReturnType<typeof newGame> {
  const state = newGame(3, undefined, 'teruel'); state.season = 3; state.phase = 'work';
  state.beetles?.boards.push({ year: 0, traps: 4, sound: 0, spoiled: 0, nests: [], stood: Array.from({ length: 20 }, () => 0), harm: Array.from({ length: 20 }, () => share) });
  return state;
}

it('marks about as many of the truffles as the share that is spoiled, and changes nothing else of the field', () => {
  const state = winter(0); state.start = 0;
  const of = (share: number): number => { const harm = state.beetles?.boards.at(-1)?.harm; if (harm !== undefined) harm[0] = share; return tunnelledOf(state, 5); };
  expect([0, 0.009, 0.01, 0.4, 0.9, 1].map(of)).toEqual([0, 0, 1, 2, 5, 5]); expect(tunnelledOf({ ...state, beetles: null }, 5)).toBe(0);
  const without = newHunt(setup), within = newHunt({ ...setup, tunnelled: 2 });
  expect(within.truffles.filter((one) => one.tunnelled === true)).toHaveLength(2);
  expect(within.truffles.map((one) => ({ ...one, tunnelled: undefined }))).toEqual(without.truffles.map((one) => ({ ...one, tunnelled: undefined }))); expect(within.wind).toEqual(without.wind);
});

it('says it when a tunnelled truffle comes up, and not of a sound one', () => {
  const hunt = newHunt({ ...setup, tunnelled: 1 }), game = new Game(store({})); game.state = winter(0.25);
  const outing: Outing = { hunt, lesson: false, who: 'biscotti', ready: true, last: null, steps: 0 };
  const view = (): React.JSX.Element => <HuntView game={game} outing={outing} top={createRef()} bottom={createRef()} />, page = render(view());
  const mood = (): HTMLElement => screen.getByText((_, one) => one?.classList.contains('mood') === true);
  lift(hunt, false); page.rerender(view()); expect(mood()).not.toHaveTextContent(SAYS);
  lift(hunt, true); page.rerender(view()); expect(mood()).toHaveTextContent(SAYS); expect(mood()).toHaveAttribute('role', 'status');
  lift(hunt, false); page.rerender(view()); expect(mood()).not.toHaveTextContent(SAYS);
  hunt.over = true; page.rerender(view());
  expect(screen.getAllByRole('listitem').map((one) => one.textContent === WORDS.HUNT.truffle)).toEqual([false, true, false]); expect(screen.getByTestId('tunnels')).toHaveTextContent(WORDS.HUNT.does);
});

it('goes out with the share of the block that was chosen', async () => {
  const game = new Game(store({}));
  render(<App game={game} />); await vi.waitFor(() => { expect(game.screen).toBe('title'); });
  const state = winter(0.5); game.state = state; game.way = 'hire'; game.chosen = 0;
  act(() => { game.setOut(); });
  await vi.waitFor(() => { expect(StageStub.last.openHunt).toHaveBeenCalled(); });
  const hunt = game.outing?.hunt; expect(hunt?.setup.tunnelled).toBe(Math.round(0.5 * (hunt?.setup.truffles ?? 0)));
});
