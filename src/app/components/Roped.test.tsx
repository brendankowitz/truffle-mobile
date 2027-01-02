/** Market days, the gale and the last page as the game itself opens them, by the rules and through the save. */
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { STREET } from '@game/content';
import { begin } from '@game/events';
import { newGame } from '@game/newGame';
import { offerOf, paysAt } from '@game/rope';
import { isRun } from '@game/saved';
import type { GameState } from '@game/state';
import { apply } from '@game/step';
import { BROKEN, EVENING, FORECAST, GOAL, HERE, KNEW, MARKET, NEW_CAUSES, OLD, OLD_CAUSES, PLACE, PROPS, PRUNE, REGULARS, SECOND, START, TALE, WHISTLE, WIND, WRONG } from '../../story/quercy';
import { BASKET } from '../../story/basket';
import { CAUSES } from '../../story/endings';
import { SWEET_TOP } from '../../story/water';
import { autumn, blows, winter } from '../../../tests/e2e/roped';
import { adviceFor } from '../advice';
import { App } from '../App';
import { reach, StageStub, store, stubMedia, type Kept } from '../drive.testkit';
import { dipOf, POST } from '@render/layout';
import { Game } from '../Game';
import { dollars, filled } from '../words';
// The animals of the orchard are shown once their pictures are here, which jsdom never says they are.
vi.mock('../wild', async (load) => ({ ...await load<typeof import('../wild')>(), fetchWild: () => Promise.resolve() }));

vi.mock('@game/content', async (real) => { const all = await real<typeof import('@game/content')>(); return { ...all, PLACE_IDS: [...all.PLACE_IDS, 'quercy'] }; });
vi.mock('@render/Stage', () => ({ Stage: StageStub }));

let clock = 10_000;
beforeEach(() => { stubMedia(); vi.spyOn(performance, 'now').mockImplementation(() => clock); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
const wait = (): void => { clock += 1_000; }, tap = (id: string): void => { fireEvent.click(screen.getByTestId(id)); wait(); }, page = (): HTMLElement => screen.getByRole('dialog');

async function open(kept: Kept): Promise<{ game: Game; state: GameState; kept: Kept }> {
  const game = new Game(kept); render(<App game={game} />); fireEvent.click(await screen.findByTestId('continue')); wait();
  return { game, state: game.state as GameState, kept };
}
const at = (run: GameState): ReturnType<typeof open> => { expect(isRun(run)).toBe(true); return open(store({ run, place: 'quercy' })); };
/** Goes away, and comes back to what was saved. */
const again = (kept: Kept): ReturnType<typeof open> => { cleanup(); return open(kept); };

it('has a page before each of the first two market days of a run, and none before the third', async () => {
  const { game, state } = await at(winter()); expect(page()).toHaveTextContent(WHISTLE.title); expect(page()).toHaveTextContent(MARKET.first); tap('stand-by'); expect(screen.getByTestId('nod')).toBeVisible(); expect(state.phase).toBe('rope'); act(() => { game.title(); });
  cleanup(); await at(winter({ days: 1 })); expect(page()).toHaveTextContent(SECOND.told); tap('stand-by'); expect(screen.getByTestId('nod')).toBeVisible(); cleanup();
  await at(winter({ days: 2 })); expect(screen.getByTestId('nod')).toBeVisible();
});
it('tells nobody what the rope will bring before the choice, neither on the page nor in the save, and says it after', async () => {
  for (const seed of [1, 2, 3, 4]) for (const nod of [true, false]) {
    const run = winter({ seed, days: 2 }), after = structuredClone(run); apply(after, { type: 'rope', nod }); const drops = after.rope.days.at(-1)?.rope ?? 0, { kept } = await at(run), price = offerOf(run, run.rope.today?.offer ?? 'low'); expect(drops).not.toBe(price);
    expect(document.body.innerHTML).not.toContain(dollars(drops)); expect(kept.text).not.toContain(`"rope":${drops}`); expect(screen.getByTestId('nod')).toHaveTextContent(dollars(paysAt(run, price).money));
    tap(nod ? 'nod' : 'wait'); expect(page()).toHaveTextContent(dollars(drops)); expect(page()).toHaveTextContent(dollars(price)); expect(page()).toHaveTextContent(filled(MARKET.got, { money: dollars(after.rope.days.at(-1)?.money ?? 0) })); cleanup();
  }
});
it('shows what became of it after a reload, and never asks twice', async () => {
  const { kept } = await at(winter({ days: 2 })); tap('wait'); const said = page().textContent;
  const { game, state } = await again(kept); expect(page().textContent).toBe(said); expect(state.rope?.days).toHaveLength(3); expect(screen.queryByTestId('nod')).toBeNull();
  tap('onward'); expect(screen.queryByRole('dialog')).toBeNull(); expect(state.phase).toBe('work'); act(() => { game.title(); }); wait(); fireEvent.click(await screen.findByTestId('continue')); wait(); expect(screen.queryByRole('dialog')).toBeNull();
});
it('shows the last day of a winter after a reload too, and the evening after it, once', async () => {
  for (const how of ['nod', 'wait', 'fixed'] as const) {
    const run = winter({ mornings: 1, days: 2 }); if (how === 'fixed') run.rope.fixed = 4;
    const { kept } = await at(run); fireEvent.click(screen.getByTestId('end')); wait(); fireEvent.click(screen.getByTestId('end')); wait(); if (how !== 'fixed') tap(how); const said = page().textContent;
    const { game, state } = await again(kept); // Where somebody chose, the season is still to be ended. Where all was sold beforehand it has ended with the day.
    expect(state.phase, how).toBe(how === 'fixed' ? 'evening' : 'work'); expect(page().textContent, how).toBe(said); expect(screen.queryByTestId('markets')).toBeNull();
    tap('onward'); if (how !== 'fixed') tap('end'); expect(screen.getByTestId('markets'), how).toBeVisible(); act(() => { game.title(); }); wait(); fireEvent.click(await screen.findByTestId('continue')); wait(); expect(screen.getByTestId('markets'), how).toBeVisible(); cleanup();
  }
});
it('says no more of a day that is over once somebody has been out again', async () => { const run = winter({ days: 2 }); apply(run, { type: 'rope', nod: true }); apply(run, { type: 'harvest', way: 'hire', block: 7 }); if (run.phase === 'hunt') apply(run, { type: 'hunted', result: null }); await at(run); expect(screen.queryByRole('dialog')).toBeNull(); });
it('has a last market day before the season ends, and says so on the button', async () => {
  const { state } = await at(winter({ mornings: 1, days: 2 })), end = screen.getByTestId('end'); fireEvent.click(end); expect(end).toHaveTextContent(MARKET.ends.sure); wait(); fireEvent.click(end); wait();
  expect(state.phase).toBe('rope'); expect(page()).toHaveTextContent(MARKET.ends.first); tap('nod'); expect(page()).toHaveTextContent(MARKET.ends.after); expect(state.season).toBe(19); tap('onward'); expect(screen.getByTestId('end')).toHaveTextContent('End season'); tap('end'); expect(state.phase).toBe('evening'); expect(screen.getByTestId('markets')).toHaveTextContent(/^One market day\. /);
});
it('goes to the last market day by the basket too, without a price before it', async () => {
  const { game, state } = await at(winter({ mornings: 1, days: 2 })); act(() => { game.weigh(true); }); wait(); expect(page()).toHaveTextContent(MARKET.next); expect(screen.getByTestId('keep')).toHaveTextContent(BASKET.sheet.keep); expect(page().textContent).not.toContain('$'); tap('sell'); expect(state.phase).toBe('rope'); expect(state.rope?.today?.last).toBe(true);
});
it('shows on the button over the land what the rope buys, and leads to the last market day by it', async () => {
  // “After one more hunt” is true because a day is left only where there has been a hunt since the last one, and every second hunt brings one.
  expect(STREET.every).toBe(2);
  const run = winter({ mornings: 1, days: 2 }); Object.assign(run.crop ?? {}, { black: 3.14, over: 0.7 }); await at(run); const button = screen.getByTestId('basket');
  expect(button).toHaveTextContent(/^3\.14 kg$/); expect(button).toHaveAccessibleName(filled(MARKET.basket, { kg: '3.14' })); expect(screen.getByTestId('market')).toHaveTextContent('3.14 kg'); tap('basket');
  expect(screen.getByRole('dialog', { name: 'Market' })).toHaveTextContent('3.14 kg in the basket'); tap('keep'); expect(screen.queryByRole('dialog')).toBeNull();
});
it('tells of the day where the winter was sold beforehand, with his price and nothing to choose', async () => {
  const run = winter({ mornings: 1, days: 2 }); run.rope.fixed = 4; const { state } = await at(run); fireEvent.click(screen.getByTestId('end')); expect(screen.getByTestId('end')).toHaveTextContent('Sell and end?'); wait(); fireEvent.click(screen.getByTestId('end')); wait();
  const day = state.rope?.days.at(-1); expect(day?.how).toBe('fixed'); expect(page()).toHaveTextContent(MARKET.boxes.sterling); expect(page()).toHaveTextContent(`Sterling pays ${dollars(day?.price ?? 0)}`); expect(screen.queryByTestId('nod')).toBeNull(); expect(screen.queryByTestId('nose')).toBeNull(); expect(screen.queryByTestId('ended')).toBeNull(); tap('onward'); expect(state.phase).toBe('evening'); expect(screen.getByTestId('markets')).toBeVisible();
});

it('says in the header what the wind has in mind, and props the limbs from a card', async () => {
  const { state } = await at(autumn(2)); expect(screen.getByTestId('wind')).toHaveTextContent(filled(FORECAST.card, { outlook: WIND.gale.name, odds: WIND.gale.odds })); act(() => { fireEvent.click(screen.getByRole('button', { name: /^Ground/ })); }); wait();
  tap('job-props'); expect(state.danger?.ready).toBe(false); expect(screen.getByTestId('props')).toHaveTextContent('1 labour, $800'); const { cash, labour } = state; tap('props'); expect([state.danger?.ready, cash - state.cash, labour - state.labour]).toEqual([true, 800, 1]); expect(screen.getByTestId('job-props')).toBeDisabled(); expect(screen.getByTestId('job-props')).toHaveTextContent(PROPS.done);
});
it('tells of the gale first in the evening after it, and of what props would have saved at the end', async () => {
  const run = blows();
  const { game, state } = await at(run); tap('end'); expect(state.danger?.struck?.blocks).toHaveLength(13); expect(page()).toHaveTextContent(EVENING.said); expect(page()).toHaveTextContent('13 blocks'); expect(page()).toHaveTextContent('$9,000'); tap('goon'); expect(page()).toHaveTextContent('Pick one'); expect(document.body.innerHTML).not.toMatch(/scorched|the fire/i); expect(screen.getByTestId('block-0').textContent.toLowerCase()).toContain(BROKEN.name.toLowerCase());
  act(() => { Object.assign(state, { phase: 'over', ending: 'short', cards: [], season: 27 }); game.weigh(false); }); wait(); tap('ground'); expect(screen.getByTestId('knew-end')).toHaveTextContent('You were 12 baskets short of twelve.'); expect(screen.getByTestId('knew-gale')).toHaveTextContent(filled(KNEW.gale.none, { blocks: '10 blocks' }));
});
it('says of the last day that comes by itself nothing about ending the season', async () => { await at(winter({ mornings: 1, days: 2, labour: 1 })); expect(screen.getByTestId('nod')).toBeVisible(); expect(screen.queryByTestId('ends')).toBeNull(); tap('nod'); expect(screen.getByTestId('ended')).toBeVisible(); });
it('says of oaks that stood there that they are tired, and nothing of a tree that was planted', async () => { const run = autumn(0); Object.assign(run.blocks[1] ?? {}, { planted: 10, stock: 'diy' }); const { game } = await at(run); act(() => { game.tapBlock(0); }); wait(); expect(screen.getByTestId('old').textContent).toBe(OLD.line); act(() => { game.tapBlock(1); }); wait(); expect(screen.queryByTestId('old')).toBeNull(); });
it('speaks of baskets wherever it says what has to be done: header, letter, ledger, Ms Okafor, the Bank and the last page', async () => {
  const run = winter({ days: 12, mornings: 0, labour: 0 }); Object.assign(run, { loan: 9_000, rope: { ...run.rope, days: run.rope.days.map((day, i) => ({ ...day, year: i < 6 ? 2 : 3 })) } }); const { game, state } = await at(run), all = (): string => document.body.textContent;
  expect(screen.getByTestId('well')).toHaveTextContent('Well sold 12 of 12'); expect(screen.getByTestId('advice')).toHaveTextContent('Twelve baskets are well sold. Now clear the loan: $9,000.'); expect(all()).not.toMatch(/earned back|earn back|best winter/i);
  tap('cash'); expect(screen.getByTestId('baskets')).toHaveTextContent('12 of 12 baskets well sold'); cleanup();
  const autumnal = await at(autumn(2)); act(() => { fireEvent.click(screen.getByRole('button', { name: /^Bank/ })); }); expect(all()).not.toMatch(/restaurant|broker/i); expect(screen.getByTestId('advice')).toHaveTextContent(WIND.gale.pip); expect(autumnal.state.rope).not.toBeNull(); cleanup();
  const last = await at(winter({ days: 3 })); act(() => { Object.assign(last.state, { phase: 'over', ending: 'short', cards: [], season: 27, loan: 0, crop: null }); last.game.weigh(false); }); wait();
  expect(page()).toHaveTextContent(PLACE.endings.short.clear?.told ?? '-'); expect(page()).toHaveTextContent('Best winter, sold12 kg'); expect(page()).toHaveTextContent('Sold in all12 kg'); cleanup();
  const fresh = newGame(1, undefined, 'quercy'), first = await at(fresh); act(() => { first.game.letter = true; first.game.weigh(false); }); expect(page()).toHaveTextContent(GOAL.letter); expect(page()).not.toHaveTextContent('earned back'); expect(page()).toHaveTextContent(START); expect([game.state, state.won]).toEqual([state, false]);
});
it('shows one weight in the kennel and on the market day, and after it an empty basket without a button', async () => {
  const run = winter({ mornings: 1, days: 2 }); Object.assign(run.crop ?? {}, { black: 3.14, over: 0.7 }); const { state } = await at(run); expect(screen.getByTestId('found')).toHaveTextContent(`3.14 kg in the basket. ${filled(MARKET.besides, { kg: '0.70' })}`);
  act(() => { apply(state, { type: 'sell' }); }); cleanup(); await at(state); expect(screen.getByTestId('holds').textContent).toBe(`Your basket holds 3.14 kg. ${filled(MARKET.beside, { kg: '0.70' })}`); const paid = Math.round(3.14 * offerOf(state, state.rope?.today?.offer ?? 'low')); expect(screen.getByTestId('nod')).toHaveTextContent(dollars(paid)); cleanup();
  const two = await at(winter({ days: 2 })); tap('nod'); tap('onward'); expect(two.state.sold).toBe(false); expect(screen.getByTestId('found')).toHaveTextContent('The basket is empty.'); expect(screen.getByTestId('found')).not.toHaveTextContent('not fit'); expect(screen.queryByTestId('market')).toBeNull();
});
it('lets Ms Okafor wonder at the first market day, and at no later one that went well', async () => { const [wonders] = REGULARS; if (wonders === undefined) throw new Error('nobody'); for (const days of [0, 1, 2]) for (const seed of [1, 2, 3]) { const run = winter({ seed, days }); await at(run); if (days < 2) tap('stand-by'); tap('nod'); const well = screen.queryByRole('heading', { name: MARKET.well }) !== null; expect(page().textContent.includes(wonders.said)).toBe(days === 0 && well); cleanup(); } });
it('says to ten grams what the basket holds', async () => { const run = winter({ days: 2 }); if (run.crop !== null) run.crop.black = 12.59; await at(run); expect(screen.getByTestId('holds')).toHaveTextContent('Your basket holds 12.59 kg.'); });
it('says what weeding and pruning does for old oaks', async () => { const { game } = await at(autumn(0)); act(() => { game.hold('tend'); }); wait(); expect(screen.getByText(new RegExp(PRUNE.does))).toBeVisible(); expect(screen.getByText(PRUNE.more)).toBeVisible(); });
it('offers no pipes where the rules sell none', async () => { await at(autumn(0)); act(() => { fireEvent.click(screen.getByRole('button', { name: /^Farm/ })); }); expect(screen.getByTestId('fence')).toBeVisible(); expect(screen.queryByTestId('water')).toBeNull(); });
it('says in the kennel when nothing in the basket is fit for the rope, and nothing of less than 50 g', async () => { const unfit = winter({ mornings: 1, days: 2 }); Object.assign(unfit.crop ?? {}, { black: 0, small: 0, over: 0.4, unripe: 0.2, rival: 0.1 }); await at(unfit); expect(screen.getByTestId('found')).toHaveTextContent(filled(MARKET.left, { kg: '0.70' })); expect(screen.getByTestId('found')).not.toHaveTextContent('empty'); cleanup(); const crumb = winter({ mornings: 1, days: 2 }); Object.assign(crumb.crop ?? {}, { black: 2, small: 0, over: 0.04, unripe: 0 }); await at(crumb); expect(screen.getByTestId('found')).toHaveTextContent('2.00 kg in the basket.'); expect(screen.getByTestId('found')).not.toHaveTextContent('not fit'); });
it('counts all that is not fit for the rope, the wrong truffle too', async () => { const run = winter({ days: 2 }); if (run.crop !== null) Object.assign(run.crop, { over: 0.1, unripe: 0.2, rival: 0.3 }); await at(run); expect(screen.getByTestId('holds')).toHaveTextContent(MARKET.beside.replace('{kg}', '0.60')); });
it('has neither a golden autumn nor the sun over the season of a gale, and has them where none came', async () => {
  const sky = (): string => document.querySelector<HTMLImageElement>('.sky')?.src ?? '', gale = blows(); gale.sky = 'fair'; apply(gale, { type: 'end' }); gale.sky = 'fair'; await at(gale); tap('goon'); expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(EVENING.season); expect(sky()).toContain('sky-autumn-back'); cleanup();
  const calm = structuredClone(gale); if (calm.danger !== null) calm.danger.struck = null; calm.tale = []; for (const block of calm.blocks) block.barren = 0; await at(calm); expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('A golden autumn'); expect(sky()).toContain('sky-autumn'); expect(sky()).not.toContain('back');
});

/** The last page of a run, open at what the ground knew. */
async function knew(change: (run: GameState) => void): Promise<string> {
  const run = winter({ mornings: 0 }); Object.assign(run, { phase: 'over', ending: 'short', cards: [], season: 27, sold: true, years: Array.from({ length: 7 }, (_, year) => ({ year, kg: 1, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 })) }); for (const block of run.blocks) block.given = 1; change(run);
  const { game, state } = await at(winter({ mornings: 0, days: 2 })); act(() => { Object.assign(state, run); game.weigh(false); }); wait(); tap('ground'); const said = page().textContent; cleanup(); return said;
}
it('has words of its own at the end for the old oaks, and others for a tree that was planted there', async () => {
  const planted = { tree: 'oak', stock: 'bargain', planted: 2, room: 30, tired: 0 } as const;
  const old = await knew((run) => { for (const block of run.blocks) Object.assign(block, { roots: 90, room: 95, unsoured: 90, rival: 0, mating: 50, hurt: 0, barren: 0, ph: 7.9, notes: [], tired: (newGame(run.seed, undefined, 'quercy').blocks[block.id]?.tired ?? 0) + 7 }); }); expect(old).toContain(OLD_CAUSES.thin.was); expect(old).toContain(OLD_CAUSES.thin.could);
  const thin = await knew((run) => { Object.assign(run.blocks[0] ?? {}, { ...planted, roots: 5, unsoured: 5 }); }); expect(thin).toContain('Block A1'); expect(thin).not.toContain(OLD_CAUSES.thin.was); expect(thin).toContain(CAUSES.thin.was);
  const young = await knew((run) => { Object.assign(run.blocks[0] ?? {}, { ...planted, planted: 24 }); }); expect(young).toContain(NEW_CAUSES.young.was); expect(young).toContain(NEW_CAUSES.young.could);
});
it('promises nothing for the wrong truffle, which nobody there buys', async () => {
  const run = winter({ mornings: 1, days: 2 }); run.seen = []; begin(run, 'wrong'); Object.assign(run.crop ?? {}, { rival: 1 }); await at(run);
  for (const choice of [0, 2]) { expect(screen.getByTestId(`choice-${choice}`)).toHaveTextContent(WRONG.choices[choice]?.label ?? '-'); expect(screen.getByTestId(`choice-${choice}`)).toHaveTextContent(WRONG.choices[choice]?.does ?? '-'); }
  expect(screen.getByTestId('choice-1')).toHaveTextContent('Pull those blocks out'); expect(page()).not.toHaveTextContent(/A quarter of the price|Full price/); tap('choice-0'); expect(page()).toHaveTextContent(WRONG.outcomes.honest ?? '-');
});
it('says of a storm that it was not the gale, and of the evening of both that the wind did this as well', async () => {
  const said = async (tale: GameState['tale']): Promise<HTMLElement> => { const run = blows(); apply(run, { type: 'end' }); run.tale = [...tale]; if (run.danger !== null && !tale.includes('gale')) { run.danger.struck = null; for (const block of run.blocks) block.barren = 0; } await at(run); if (tale.includes('gale')) tap('goon'); return page(); };
  expect(await said(['storm'])).toHaveTextContent(`${HERE.storm.alone} $`); cleanup(); const both = await said(['storm', 'gale']); expect(both).toHaveTextContent(`${HERE.storm.besides} $`); expect(both).not.toHaveTextContent(HERE.storm.alone); expect(both).not.toHaveTextContent('A gale. Branches down');
});
it('tells of the gale before what the wind of the same evening took besides', async () => {
  // A whole autumn as it is played, so that the order is the one that the rules tell it in.
  const run = blows(); run.sky = 'storm'; apply(run, { type: 'end' }); expect(run.phase).toBe('evening'); expect(run.tale).toEqual(expect.arrayContaining(['storm', 'gale'])); expect(run.danger?.struck).not.toBeNull();
  await at(run); tap('goon'); const said = page().textContent, gale = said.indexOf(TALE), wind = said.indexOf(HERE.storm.besides); expect(gale).toBeGreaterThan(-1); expect(wind).toBeGreaterThan(gale);
});
it('calls the oaks that stood there by their own name, without an age, and keeps the kind and the age of a planted tree', async () => {
  const run = autumn(0); Object.assign(run.blocks[1] ?? {}, { planted: 10, stock: 'diy' }); const { game } = await at(run); act(() => { game.tapBlock(0); }); expect(document.querySelector('.known .top')).toHaveTextContent(`${OLD.name}, here before you`); expect(document.querySelector('.known .top')).not.toHaveTextContent(/English|year/);
  act(() => { game.tapBlock(0); game.tapBlock(1); }); expect(document.querySelector('.known .top')).toHaveTextContent(/^Block A2English oak, do it yourself, 2 years/); expect(screen.getByTestId('block-0')).toHaveAccessibleName(/old oaks/); expect(screen.getByTestId('block-1')).toHaveAccessibleName(/english oak/);
});
it('says that the ground needs no lime when a top-up is held, and after the last hunt that a market day comes first', async () => {
  const { game } = await at(autumn(0)); act(() => { game.hold('top'); }); wait(); expect(document.querySelector('.why')).toHaveTextContent(SWEET_TOP); cleanup();
  const spent = winter({ mornings: 1, days: 2 }); spent.labour = 0; await at(spent); expect(screen.queryByTestId('setout')).toBeNull(); expect(document.body).toHaveTextContent(MARKET.ends.hint); expect(document.body).not.toHaveTextContent('End season sells it for you');
});
it('has a last line of its own on the page of the first truffle', async () => {
  const { game } = await at(winter({ mornings: 1, days: 2 })); act(() => { game.firstEver = true; game.weigh(false); }); expect(page()).toHaveTextContent(HERE.first); expect(page()).not.toHaveTextContent('All those years');
});
describe('what Dr Pip says there', () => {
  const said = (change: (run: GameState) => void): string => { const run = autumn(0); change(run); const { line, more } = adviceFor(run); return `${line} ${more}`; }, known = (run: GameState, roots: boolean): void => { for (const block of run.blocks) Object.assign(block.known, { roots: roots ? { lo: 50, hi: 60, at: 0 } : null, mating: { value: 50, at: 0 }, rival: { lo: 0, hi: 5, at: 0 } }); };
  it('calls no ground there sour that nobody has tested', () => { expect(said((run) => { run.season = 2; known(run, true); })).not.toMatch(/sour|lime/i); });
  it('says of weeding what it does for the old oaks, and the usual where only planted trees want it', () => {
    const weeds = (run: GameState): void => { run.season = 0; known(run, true); }; expect(said(weeds)).toContain(HERE.tend);
    expect(said((run) => { weeds(run); for (const block of run.blocks) block.tended = true; Object.assign(run.blocks[0] ?? {}, { planted: 0, stock: 'certified', tended: false }); })).toContain('four times as fast');
  });
  it('tells nobody to plant what can bear nothing before the last winter', () => {
    const bare = (season: number): string => said((run) => { run.season = season; known(run, true); for (const block of run.blocks) block.tended = true; Object.assign(run.blocks[0] ?? {}, { tree: null, stock: null, planted: null }); });
    for (const season of [4, 6, 8]) expect(bare(season), `season ${season}`).toContain('still bare'); for (const season of [10, 12, 14]) expect(bare(season), `season ${season}`).not.toContain('still bare');
  });
});
it('says beside the shelter trees that they do nothing against the gale', async () => {
  const run = autumn(0); run.farm.places[0] = { what: 'shelter', since: 8 }; const { game } = await at(run); act(() => { game.openFarm(0); }); expect(screen.getByTestId('standing')).toHaveTextContent(HERE.shelter);
});
it('says beside the sheep, and where they are bought, what their weeding does for old oaks', async () => {
  const spring = (place?: 'quercy'): GameState => { const run = reach((s) => s.phase === 'work' && s.season === 8, undefined, place); run.cash = 20_000; run.farm.places[0] = { what: 'sheep', since: 4 }; return run; }, run = spring('quercy'); const { game } = await at(run); act(() => { game.openFarm(0); }); expect(screen.getByTestId('standing')).toHaveTextContent(`They weed up to six blocks each spring, and tread on the roots a little. ${HERE.sheep}`); cleanup();
  const bare = structuredClone(run); bare.farm.places[0] = null; const other = await at(bare); act(() => { other.game.openFarm(0); }); expect(screen.getByTestId('put-sheep')).toHaveTextContent(HERE.sheep); cleanup();
  const { game: gisborne } = await open(store({ run: spring() })); act(() => { gisborne.openFarm(0); }); expect(screen.getByTestId('standing')).not.toHaveTextContent(HERE.sheep);
});
it('says of a block that only sheep have weeded that it can bear again after a gale, and not that it was pruned', async () => {
  const run = blows(); for (const block of run.blocks) block.tended = block.id === 0;
  apply(run, { type: 'end' }); apply(run, { type: 'card', pick: 0 }); Object.assign(run, { phase: 'work', event: null }); const { game } = await at(run); fireEvent.click(screen.getByRole('button', { name: /^Ground/ })); wait(); act(() => { game.tapBlock(0); }); wait(); expect(screen.getByTestId('scorched').textContent).toBe(`${BROKEN.name}. ${BROKEN.now} ${BROKEN.tended}`); expect(screen.getByTestId('scorched')).not.toHaveTextContent(/prun/i);
});
it.each([['jay', 0.735, dipOf(0.735)], ['lizard', 1.5, 0], ['robin', 0.735, POST.drop]] as const)('sets the %s on the land as that is drawn there, at a scale of %s', async (kind, scale, down) => {
  const perch = vi.spyOn(Game.prototype, 'perch').mockReturnValue({ x: 40, y: 200, named: true, above: 90, scale }), run = autumn(0); run.wild.visit = { kind, seed: 3 }; await at(run); expect(perch).toHaveBeenCalled();
  const { top, left } = (screen.getByTestId('visitor').querySelector('.wild')?.parentElement as HTMLElement).style; expect([top, left].map(parseFloat)).toEqual([expect.closeTo(down, 5), 0]);
});
it('says on the button to what the spores are added, and the other jobs as they are called', async () => {
  const run = newGame(1, undefined, 'quercy'); for (const { known } of run.blocks.slice(0, 3)) known.mating = { value: 70, at: 0 };
  const { game } = await at(run), says = (job: 'traps' | 'soil'): string | null => { act(() => { game.hold(job); }); wait(); act(() => { game.markAll(); }); return screen.getByTestId('do').textContent; };
  expect(says('traps')).toMatch(/^Add spores to 3 blocks\d/); expect(says('soil')).toMatch(/^Soil test \d+ blocks?\d/);
});
