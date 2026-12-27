/** What the panels show must not move with anything the player has not seen, waited or paid to learn. */
import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it } from 'vitest';
import { JOBS, seasonOf, type JobId } from '@game/content';
import type { GameState } from '@game/state';
import { hasFruit } from '@game/step';
import { Bank } from './components/Bank';
import { Farm } from './components/Farm';
import { Ground } from './components/Ground';
import { Kennel } from './components/Kennel';
import { Play } from './components/Play';
import { orchard, otherwise, store, stubMedia } from './drive.testkit';
import { Game } from './Game';

interface Sample { readonly state: GameState; readonly other: GameState }
const samples: Sample[] = [];
let game: Game;
beforeAll(() => {
  stubMedia();
  game = new Game(store());
  game.screen = 'play';
  let turn = 0;
  for (let seed = 1; seed <= 12; seed += 1) for (const state of orchard(seed)) {
    turn += 1;
    if (state.phase !== 'work' || turn % 3 !== 0) continue;
    const other = otherwise(state, turn);
    if (hasFruit(other) === hasFruit(state)) samples.push({ state: structuredClone(state), other });
  }
});
/** Shows both, with the game as `set` leaves it, and wants them the same to the letter. */
function same(show: (state: GameState) => React.ReactElement, set: () => void, pairs: readonly Sample[] = samples): void {
  for (const { state, other } of pairs) {
    const shown = [state, other].map((one) => { game.state = one; game.held = null; game.chosen = null; game.way = null; set(); return renderToStaticMarkup(show(one)); });
    expect(shown[1], `seed ${state.seed}, season ${state.season}`).toBe(shown[0]);
  }
}

it('has orchards in every season, with truffle and without', () => {
  expect(new Set(samples.map(({ state }) => seasonOf(state.season))).size).toBe(4);
  expect(new Set(samples.map(({ state }) => hasFruit(state))).size).toBe(2);
});
it('keeps what is known of each block to what is known', () => {
  for (let id = 0; id < 20; id += 1) same((state) => <Ground game={game} state={state} />, () => { game.chosen = id; });
});
it('offers the same work, on the same blocks, for the same price', () => {
  same((state) => <Play game={game} state={state} />, () => undefined);
  for (const job of Object.keys(JOBS) as JobId[]) same((state) => <Play game={game} state={state} />, () => { game.tab = 'ground'; game.hold(job); game.markAll(); });
});
it('tells nothing more in the kennel', () => {
  same((state) => <Kennel game={game} state={state} still />, () => undefined);
  same((state) => <Kennel game={game} state={state} still />, () => { game.way = 'hire'; game.chosen = 3; });
});
it('tells nothing more on the farm', () => { same((state) => <Farm game={game} state={state} />, () => undefined); });
it('tells nothing more at the bank', () => {
  // In winter the Bank rightly names the price of truffle.
  const priced = samples.map(({ state, other }) => ({ state, other: seasonOf(state.season) === 'winter' ? { ...other, market: state.market } : other }));
  same((state) => <Bank game={game} state={state} />, () => undefined, priced);
});
