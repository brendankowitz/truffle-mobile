/** The rules and the words are written apart. These hold the one to the other. */
import { describe, expect, it } from 'vitest';
import { CARDS } from '@game/cards';
import { LIFELINES, type Lifeline } from '@game/content';
import { begin, choicesOf, LABELS } from '@game/events';
import { newGame } from '@game/newGame';
import type { EventId, GameState } from '@game/state';
import { apply } from '@game/step';
import { CARD_WORDS } from '../../src/story/cards';
import { LIFELINE_WORDS, TALES } from '../../src/story/endings';
import { PLACE_WORDS } from '../../src/story/places';
import { EVENT_WORDS, LABEL_WORDS } from '../../src/story/events';

const dollars = (words: string): number[] => [...words.matchAll(/\$([\d,]+)/g)].map(([, n]) => Number(n?.replaceAll(',', '')));
const EVENTS = Object.keys(LABELS) as EventId[];

/** An orchard in its sixth winter, with fruit enough for any event. */
function orchard(fence: boolean): GameState {
  const state: GameState = { ...newGame(1), season: 23, late: 0, fence };
  state.years = Array.from({ length: 6 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80, room: 90 });
  return state;
}

describe('the words for the events', () => {
  it.each(EVENTS)('%s has words for every outcome that can happen, and none for one that cannot', (id) => {
    const met = new Set<string>();
    for (const fence of [false, true]) for (const choice of [0, 1, 2]) for (let rng = 0; rng < 200; rng += 1) {
      const state = orchard(fence);
      begin(state, id);
      state.rng = rng;
      apply(state, { type: 'answer', choice });
      met.add(state.event?.outcome ?? '');
    }
    expect([...met].sort()).toEqual(Object.keys(EVENT_WORDS[id].outcomes).sort());
  });

  it.each(EVENTS)('%s offers as many choices as the rules take, at the prices that they charge', (id) => {
    for (const fence of [false, true]) {
      const choices = EVENT_WORDS[id].choices, costs = choicesOf(orchard(fence), id);
      expect(choices).toHaveLength(costs.length);
      choices.forEach((words, i) => {
        const shown = fence && words.fenced !== undefined ? words.fenced : words, { cash, labour } = costs[i] ?? {};
        expect(dollars(shown.does), shown.label).toEqual(cash === undefined ? [] : [cash]);
        if (labour !== undefined) expect(shown.does, shown.label).toContain(`${['No', 'One', 'Two'][labour] ?? ''} labour`);
      });
    }
  });

  it('name what it costs to be found out, and promise nothing for the truffle', () => {
    for (let rng = 0; rng < 200; rng += 1) {
      const state = orchard(true), before = state.cash;
      state.crop = { black: 4, over: 0, unripe: 0, rival: 2, quality: 1, way: 'hire' };
      begin(state, 'wrong');
      state.rng = rng;
      apply(state, { type: 'answer', choice: 2 });
      if (state.event?.outcome !== 'caught') continue;
      expect(dollars(EVENT_WORDS.wrong.outcomes['caught'] ?? '')).toEqual([before - state.cash]);
      expect([state.crop.black, state.crop.rival]).toEqual([4, 0]);
      return;
    }
    expect.fail('never found out');
  });

  it('has a word for every label', () => { expect(Object.keys(LABEL_WORDS).sort()).toEqual([...new Set(Object.values(LABELS))].sort()); });
});

describe('the words on the cards', () => {
  it('are there for every card, and for no other', () => { expect(Object.keys(CARD_WORDS).sort()).toEqual(Object.keys(CARDS).sort()); });

  // Butter and the Herald's piece pay by rules of their own.
  it.each(Object.entries(CARD_WORDS).filter(([id, { does }]) => dollars(does).length > 0 && id !== 'paper'))('%s moves the money that it names', (id, { does }) => {
    const state = newGame(1), before = state.cash;
    CARDS[id as keyof typeof CARDS].play(state);
    expect(Math.abs(state.cash - before)).toBe(dollars(does)[0]);
  });
});

describe('the words for the Lifelines and the endings', () => {
  it('name the money that each Lifeline pays', () => {
    for (const way of Object.keys(LIFELINES) as Lifeline[]) expect(dollars(LIFELINE_WORDS[way].does)).toEqual([LIFELINES[way].cash]);
  });

  it('are there for all three ways that a run can end', () => { expect(Object.keys(PLACE_WORDS.gisborne.endings).sort()).toEqual(['fallow', 'short', 'won']); });
});

describe('the tales of a season', () => {
  it('have words for everything that a season can tell, and nothing else', () => {
    const told = new Set<string>(), tell = (more: Partial<GameState>, rings = false): void => {
      const state = Object.assign(orchard(false), more);
      if (!rings) for (const block of state.blocks) block.brule = true;
      apply(state, { type: 'end' });
      for (const tale of state.tale) told.add(tale);
    };
    tell({ season: 23, signed: 5 });
    tell({ season: 7, signed: 5 });
    tell({ season: 20, sky: 'storm', storm: 20 });
    tell({ season: 20, sky: 'storm', storm: null });
    tell({ season: 21, sky: 'dry' });
    tell({ season: 20 }, true);
    const second = orchard(false);
    Object.assign(second, { season: 20 });
    Object.assign(second.blocks[0] ?? {}, { brule: true });
    apply(second, { type: 'end' });
    for (const tale of second.tale) told.add(tale);
    expect([...told].sort()).toEqual(Object.keys(TALES).sort());
  });

  it('leave what a storm costs to the bill, which grown shelter trees halve', () => {
    const state = Object.assign(newGame(1), { sky: 'storm' as const, storm: null });
    apply(state, { type: 'end' });
    expect(state.news.find(({ what }) => what === 'Storm repairs')?.amount).toBe(-500);
    for (const id of ['storm', 'bigStorm']) expect(dollars(TALES[id] ?? 'no such tale')).toEqual([]);
  });
});
