import { harvestsOf } from '@game/beetles';
import { it } from 'vitest';
import { COMPANIONS, PLACES } from '@game/content';
import { earned } from '@game/money';
import { wellSold } from '@game/rope';
import { starsOf } from '@game/stars';
import { BAY } from './bay';
import { CANTERBURY } from './canterbury';
import { MANJIMUP } from './manjimup';
import { QUERCY } from './quercy';
import { TERUEL } from './teruel';
import { evening, type IslandPlayer } from './island';
import { CAREFUL, NO_WATER, play, raises, type Habits } from './players';
const N = 120;
const mean = (of: readonly number[]): number => of.reduce((a, b) => a + b, 0) / Math.max(1, of.length);
const PLAYERS: Record<string, Partial<Habits>> = {
  careful: {}, ...Object.fromEntries(COMPANIONS.map((who) => [who, raises(who)])), oak: { tree: () => 'oak' }, mixed: { tree: (id) => (id % 2 ? 'oak' : 'hazel') }, bargain: { stock: 'bargain' }, diy: { stock: 'diy' }, early: { doses: 1 }, neverLimes: { doses: 0, top: false },
  noWork: { works: false }, noWater: NO_WATER, noTests: { tests: false }, noTend: { tends: false }, broker: { signs: 0 }, rake: { way: 'rake' }, clumsy: { well: 0.2 }, five: { plants: 5 }, ten: { plants: 10 }, blind: { blind: true },
  learner: { tests: false, top: false, well: 0.5, signs: 0.5, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge', tends: false },
  learnerDry: { tests: false, top: false, well: 0.5, signs: 0.5, works: false, way: 'mudge', borrows: true },
  firstTimer: { doses: 2, tests: false, top: false, works: false, well: 0.5, signs: 0.4, tree: (id) => (id % 3 ? 'hazel' : 'oak'), way: 'mudge' },
};
// The whole table, for reading while tuning. The rules that must hold are asserted in balance.test.ts.
// REPORT=1 npx vitest run tests/balance/report.test.ts --reporter=verbose
it.skipIf(!process.env['REPORT'])('reports', () => {
  for (const [name, habits] of Object.entries(PLAYERS)) {
    const runs = Array.from({ length: N }, (_, i) => play(i * 977 + 5, { ...CAREFUL, ...habits })), years = Array.from({ length: 11 }, (_, y) => mean(runs.map(({ state }) => state.years[y]?.kg ?? 0)).toFixed(1)), cash = [0, 4, 5, 6, 7, 8, 9, 10].map((y) => Math.round(mean(runs.map(({ state }) => state.years[y]?.cash ?? 0)) / 100) / 10);
    console.log(name.padEnd(11), `won ${Math.round(100 * runs.filter(({ wonIn }) => wonIn !== null).length / N)}% y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${Math.round(100 * runs.filter(({ lifelineIn }) => lifelineIn !== null).length / N)}%  fallow ${Math.round(100 * runs.filter(({ state }) => state.ending === 'fallow').length / N)}%  kg ${years.slice(5).join(' ')}  cash(0,4..10) ${cash.join(' ')}`);
  }
});
it.skipIf(!process.env['REPORT'])('reports on the Bay of Plenty', () => {
  for (const [name, make] of Object.entries(BAY)) {
    const runs = Array.from({ length: N }, (_, i) => play(i * 977 + 5, make(), undefined, 'plenty')), back = runs.map(({ state }) => earned(state)).sort((a, b) => a - b), share = (part: number): string => `${Math.round((back[Math.floor(part * N)] ?? 0) / 1000)}k`;
    console.log(name.padEnd(15), `won ${Math.round(100 * runs.filter(({ state }) => state.won).length / N)}% y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${Math.round(100 * runs.filter(({ lifelineIn }) => lifelineIn !== null).length / N)}%  earned back ${share(0.1)} ${share(0.5)} ${share(0.9)}  kg ${Array.from({ length: 11 }, (_, y) => mean(runs.map(({ state }) => state.years[y]?.kg ?? 0)).toFixed(1)).join(' ')}`);
  }
});
it.skipIf(!process.env['REPORT'])('reports on North Canterbury', () => {
  for (const [name, habits] of Object.entries(CANTERBURY)) {
    const runs = Array.from({ length: 5 * N }, (_, i) => play(i * 977 + 5, habits, undefined, 'canterbury')), money = mean(runs.map(({ state }) => state.cash - state.loan - state.owed));
    console.log(name.padEnd(16), `won ${Math.round(100 * runs.filter(({ state }) => state.won).length / runs.length)}% y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${Math.round(100 * runs.filter(({ lifelineIn }) => lifelineIn !== null).length / runs.length)}%  fallow ${Math.round(100 * runs.filter(({ state }) => state.ending === 'fallow').length / runs.length)}%  first lifeline y${Math.min(...runs.flatMap(({ lifelineIn }) => lifelineIn ?? []))}  first fallow y${Math.min(...runs.flatMap(({ state }) => (state.ending === 'fallow' ? [state.years.length - 1] : [])))}  money ${Math.round(money / 100) / 10}  kg ${Array.from({ length: 7 }, (_, y) => mean(runs.map(({ state }) => state.years[y + 4]?.kg ?? 0)).toFixed(1)).join(' ')}`);
  }
}, 300_000);
it.skipIf(!process.env['REPORT'])('reports on Manjimup', () => {
  for (const [name, habits] of Object.entries(MANJIMUP)) {
    const runs = Array.from({ length: 5 * N }, (_, i) => play(i * 977 + 5, habits, undefined, 'manjimup')), part = (of: (run: (typeof runs)[number]) => boolean): string => `${Math.round((100 * runs.filter(of).length) / runs.length)}%`, winters = (of: 'flights' | 'flown' | 'lost'): number => mean(runs.map(({ state }) => (state.box?.winters ?? []).reduce((sum, one) => sum + one[of], 0)));
    console.log(name.padEnd(20), `won ${part(({ state }) => state.won)} y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${part(({ lifelineIn }) => lifelineIn !== null)}  flights ${winters('flights').toFixed(1)}  flown ${winters('flown').toFixed(0)} kg  lost ${winters('lost').toFixed(0)} kg  money ${Math.round(mean(runs.map(({ state }) => state.cash - state.loan - state.owed)) / 100) / 10}  early ${part(({ wonIn }) => wonIn !== null && wonIn <= PLACES.manjimup.stars.early)} full ${part(({ state }) => starsOf(state).includes('full'))} small ${part(({ state }) => starsOf(state).includes('small'))}`);
  }
}, 600_000);
it.skipIf(!process.env['REPORT'])('reports on Quercy', () => {
  for (const [name, habits] of Object.entries(QUERCY)) {
    const runs = [0, 5_000_011, 11_000_003, 17_000_003, 23_000_003].flatMap((set) => Array.from({ length: 1_000 }, (_, i) => play(i * 977 + 5 + set, habits, undefined, 'quercy'))), part = (of: (run: (typeof runs)[number]) => boolean): string => `${(100 * runs.filter(of).length / runs.length).toFixed(1)}%`;
    console.log(name.padEnd(18), `won ${part(({ state }) => state.won)} y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${part(({ lifelineIn }) => lifelineIn !== null)}  well sold ${mean(runs.map(({ state }) => wellSold(state))).toFixed(1)} of ${mean(runs.map(({ state }) => state.rope?.days.length ?? 0)).toFixed(1)}  money ${Math.round(mean(runs.map(({ state }) => state.cash - state.loan - state.owed)) / 100) / 10}  gale ${part(({ state }) => state.danger?.struck != null)}  early ${part(({ wonIn }) => wonIn !== null && wonIn <= PLACES.quercy.stars.early)} full ${part(({ state }) => starsOf(state).includes('full'))} small ${part(({ state }) => starsOf(state).includes('small'))}`);
  }
}, 900_000);
it.skipIf(!process.env['REPORT'])('reports on Teruel', () => {
  for (const [name, habits] of Object.entries(TERUEL)) {
    const runs = [0, 5_000_011, 11_000_003, 17_000_003, 23_000_003].flatMap((set) => Array.from({ length: 1_000 }, (_, i) => play(i * 977 + 5 + set, habits, undefined, 'teruel'))), part = (of: (run: (typeof runs)[number]) => boolean): string => `${(100 * runs.filter(of).length / runs.length).toFixed(1)}%`;
    const winters = runs.flatMap(({ state }) => harvestsOf(state)), sum = (what: 'sound' | 'spoiled'): number => winters.reduce((all, one) => all + one[what], 0);
    console.log(name.padEnd(18), `won ${part(({ state }) => state.won)} y${mean(runs.flatMap(({ wonIn }) => (wonIn === null ? [] : [wonIn]))).toFixed(1)}  lifeline ${part(({ lifelineIn }) => lifelineIn !== null)}  clean ${mean(runs.map(({ state }) => harvestsOf(state).filter(({ clean }) => clean).length)).toFixed(1)}  spoiled ${(100 * sum('spoiled') / Math.max(1, sum('sound') + sum('spoiled'))).toFixed(0)}%  money ${Math.round(mean(runs.map(({ state }) => state.cash - state.loan - state.owed)) / 100) / 10}  beetle year ${part(({ state }) => state.danger?.struck != null)}  early ${part(({ wonIn }) => wonIn !== null && wonIn <= PLACES.teruel.stars.early)} full ${part(({ state }) => starsOf(state).includes('full'))} small ${part(({ state }) => starsOf(state).includes('small'))}`);
  }
}, 900_000);
it.skipIf(!process.env['REPORT'])('reports on the island that smells of cabbage', () => {
  for (const who of ['guesses', 'hasty', 'rings', 'learns', 'wind', 'careful', 'exact'] as const satisfies readonly IslandPlayer[]) {
    const all = Array.from({ length: who === 'exact' ? 1_000 : 10_000 }, (_, i) => evening(who, i * 7919 + 3)), part = (of: (one: (typeof all)[number]) => boolean): string => `${((100 * all.filter(of).length) / all.length).toFixed(1)}%`;
    console.log(who.padEnd(8), `you ${mean(all.map(({ you }) => you)).toFixed(1)} Ferris ${mean(all.map(({ ferris }) => ferris)).toFixed(1)}  won ${part(({ by }) => by === 'you')} level ${part(({ by }) => by === 'level')} lost ${part(({ by }) => by === 'ferris')}  all nine ${part(({ you }) => you === 9)}`);
  }
}, 300_000);
