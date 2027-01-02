/** The rules and the words are written apart. These hold the one to the other. */
import { describe, expect, it } from 'vitest';
import { CARDS, newDog } from '@game/cards';
import { FIRE, LIFELINES, PLACE_IDS, PLACES, STORY, STORY_IDS, WISH, WISH_IDS, type Lifeline } from '@game/content';
import { begin, choicesOf, LABELS } from '@game/events';
import { takesOf } from '@game/box';
import { saleOf } from '@game/money';
import { newGame } from '@game/newGame';
import type { EventId, GameState } from '@game/state';
import { apply } from '@game/step';
import { STORIES, storiesEnd } from '@game/stories';
import { RULES } from '@game/wishes';
import { orchard as grown } from '../../src/app/drive.testkit';
import { CARD_WORDS } from '../../src/story/cards';
import { LIFELINE_WORDS, TALES } from '../../src/story/endings';
import { CARDS as THERE, EVENTS as MANJIMUP, FOREST, ROT, STRIP } from '../../src/story/manjimup';
import { PLACE_WORDS } from '../../src/story/places';
import { EVENT_WORDS, LABEL_WORDS } from '../../src/story/events';
import { EVENTS as QUERCY } from '../../src/story/quercy';
import { EVENTS as TERUEL } from '../../src/story/teruel';
import { bringsOf, WISH_WORDS } from '../../src/story/wishes';

const dollars = (words: string): number[] => [...words.matchAll(/\$([\d,]+)/g)].map(([, n]) => Number(n?.replaceAll(',', '')));
/** Those of Manjimup are asked of an orchard there. */
const SOUTHERN = Object.keys(MANJIMUP) as (keyof typeof MANJIMUP)[], isThere = (id: string): boolean => id in MANJIMUP || id in QUERCY || id in TERUEL;
const EVENTS = (Object.keys(LABELS) as EventId[]).filter((id) => !isThere(id)), TOLD = STORY_IDS.filter((id) => !isThere(id));

/** An orchard in its sixth winter, with fruit enough for any event. */
function orchard(fence: boolean): GameState {
  const state: GameState = { ...newGame(1), season: 23, late: 0, fence, takings: 5_000 };
  state.years = Array.from({ length: 6 }, (_, year) => ({ year, kg: 0, income: 0, costs: 0, borrowed: 0, repaid: 0, cash: 0 }));
  for (const block of state.blocks) Object.assign(block, { tree: 'hazel', stock: 'certified', planted: 3, ph: 7.9, roots: 80, room: 90 });
  return state;
}

describe('the words for the events', () => {
  it.each(EVENTS)('%s has words for every outcome that can happen, and none for one that cannot', (id) => {
    const met = new Set<string>();
    for (const fence of [false, true]) for (const choice of EVENT_WORDS[id].choices.keys()) for (let rng = 0; rng < 200; rng += 1) {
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
        const shown = fence && words.fenced !== undefined ? words.fenced : words, { cash, pays, labour } = costs[i] ?? {}, waits = id === 'promise' && i === 1 ? [STORY.promise.kept, STORY.promise.broken] : [];
        expect(dollars(shown.does), shown.label).toEqual([cash, pays, ...waits].filter((sum) => sum !== undefined));
        if (pays !== undefined) expect(shown.does, shown.label).toContain(`$${pays.toLocaleString('en')} for you`);
        if (labour !== undefined) expect(shown.does, shown.label).toContain(`${['No', 'One', 'Two'][labour] ?? ''} labour`);
      });
    }
  });

  it.each(TOLD)('%s says of each answer what it does to the good name, and with what odds', (id) => {
    STORIES[id].answers.forEach(({ fame = 0 }, i) => { expect(/Reputation (up|down)/.exec(EVENT_WORDS[id].choices[i]?.does ?? '')?.[1]).toBe(fame > 0 ? 'up' : fame < 0 ? 'down' : undefined); });
    expect([STORY.promise.chance, STORY.wet.share, STORY.load.blocks]).toEqual([1 / 5, 1 / 10, 3]);
    for (const { does } of EVENT_WORDS[id].choices) if (does.includes('Costs nothing')) expect(STORIES[id].answers[EVENT_WORDS[id].choices.findIndex((one) => one.does === does)]).not.toHaveProperty('cash');
  });

  it.each(SOUTHERN)('%s, which comes at Manjimup alone, has the outcomes, the labour and the good name of the rules', (id) => {
    const words = MANJIMUP[id]; expect(words.label).toBe(LABELS[id]);
    STORIES[id].answers.forEach(({ labour = 0, fame = 0, pays }, choice) => {
      const { does } = words.choices[choice] ?? { does: '' }, state = newGame(1, undefined, 'manjimup'); begin(state, id); state.labour = 5; apply(state, { type: 'answer', choice }); expect(Object.keys(words.outcomes)[choice]).toBe(state.event?.outcome);
      expect(/(One|Two) labour/.exec(does)?.[1]).toBe([undefined, 'One', 'Two'][labour]); expect(does.includes('Reputation up')).toBe(fame > 0); expect(does.includes('{cash} now')).toBe(pays !== undefined);
    });
  });
  it.each([...(['omelette', 'winter'] as const).map((id) => ({ id, place: 'quercy', words: QUERCY[id] }) as const), ...(['fair', 'shiny'] as const).map((id) => ({ id, place: 'teruel', words: TERUEL[id] }) as const)])('$id, which comes at $place alone, has the outcomes, the labour and the good name of the rules', ({ id, place, words }) => {
    expect(words.label).toBe(LABELS[id]);
    STORIES[id].answers.forEach(({ labour = 0, fame = 0 }, choice) => {
      const { does } = words.choices[choice] ?? { does: '' }, state = newGame(1, undefined, place); begin(state, id); state.labour = 5; apply(state, { type: 'answer', choice }); expect(Object.keys(words.outcomes)[choice]).toBe(state.event?.outcome);
      expect(/(One|Two) labour/.exec(does)?.[1]).toBe([undefined, 'One', 'Two'][labour]); expect(does.includes('Reputation up')).toBe(fame > 0);
    });
  });
  it('say of the soft ones and of the fire what the rules do', () => {
    const share = (of: number): string => (of === 0.1 ? 'a tenth' : of === 0.05 ? 'a twentieth' : 'no such share'), [loosens, sorts] = MANJIMUP.soft.choices.map(({ does }) => [...does.matchAll(/a (?:tenth|twentieth)/g)].map(([one]) => one));
    expect([loosens, sorts]).toEqual([[share(STORY.soft.loose)], [share(STORY.soft.sorted), share(STORY.soft.wet)]]); expect(ROT).toContain(share(STORY.soft.wet));
    expect(Object.values(FOREST).map(({ odds }) => odds.split(' in ').map(Number)).map(([one = 0, of = 1]) => one / of)).toEqual([...FIRE.odds]); expect(dollars(STRIP.does)).toEqual([FIRE.prepare.cost, FIRE.bill[1], FIRE.bill[0]]); expect(STRIP.does).toContain(`up to ${FIRE.blocks[1]} blocks and not up to ${FIRE.blocks[0]}`); expect(STRIP.does).toMatch(/^1 labour/); expect(FIRE.prepare.labour).toBe(1);
  });

  it('name what it costs to be found out, and promise nothing for the truffle', () => {
    for (let rng = 0; rng < 200; rng += 1) {
      const state = orchard(true), before = state.cash;
      state.crop = { black: 4, small: 0, over: 0, unripe: 0, rival: 2, quality: 1, way: 'hire' };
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
  it.each(Object.keys(PLACES) as (keyof typeof PLACES)[])('say of the chef at %s what a sale then brings, and for whom', (place) => {
    const sold = (chef: boolean, signed: number): number => {
      const state = { ...newGame(1, undefined, place), signed, crop: { black: 1_000, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire' as const } }; if (chef) CARDS.chef.play(state);
      if (state.box === null) return saleOf(state).money;
      state.box.kg = 1_000; return takesOf(state, true).money;
    };
    const more = (signed: number): number => Math.round((sold(true, signed) / sold(false, signed) - 1) * 1_000) / 10, flies = PLACES[place].box !== null, { does } = flies ? THERE.chef : CARD_WORDS.chef, said = Number(/(\d+)% more until winter is out/.exec(does)?.[1]);
    // Where it flies the broker's part brings more too, and elsewhere only the restaurant's.
    expect(more(1_000)).toBe(said); expect(more(0)).toBe(flies ? said : 0); expect(does).toMatch(flies ? /^Every box you fly/ : /^Restaurants pay/);
  });
});

describe('the words for the Lifelines and the endings', () => {
  it('name the money that each Lifeline pays', () => {
    for (const way of Object.keys(LIFELINES) as Lifeline[]) expect(dollars(LIFELINE_WORDS[way].does)).toEqual([LIFELINES[way].cash]);
  });

  it('are there for all three ways that a run can end', () => { expect(Object.keys(PLACE_WORDS.gisborne.endings).sort()).toEqual(['fallow', 'short', 'won']); });
});

describe('the words for the wishes', () => {
  it.each(WISH_IDS)('%s says what it brings, and in the evening the same sum', (id) => {
    const state = Object.assign(orchard(false), { dog: newDog(), ferris: 1, hunted: [1] }), { cash, reputation } = state; for (const block of state.blocks) block.last = { at: 23, kg: 1, way: 'hire' };
    const tale = TALES[RULES[id].thanks(state)] ?? '', paid = state.cash - cash, { asks, brings } = WISH_WORDS[id];
    expect(dollars(brings)).toEqual(paid > 0 ? [paid] : []); expect(dollars(tale)).toEqual(paid > 0 ? [paid] : []); if (id !== 'noLoan') expect(brings.includes('Reputation up')).toBe(state.reputation > reputation); expect(dollars(asks)).toEqual(id === 'savings' ? [WISH.savings] : []);
    expect(asks.includes('three') ? 3 : asks.includes('two') || asks.includes('Hazel and oak') ? 2 : asks.includes('five') ? 5 : 1).toBe(RULES[id].of);
  });
  it.each(WISH_IDS)('%s promises no better name where it is at its best', (id) => {
    for (const place of PLACE_IDS) for (const known of [false, true]) {
      const state = Object.assign(orchard(false), { dog: newDog(), ferris: 1, hunted: [1], reputation: 10, water: newGame(1, undefined, place).water }), dry = state.water !== null; if (known) state.perks.forecast = 'fair'; for (const block of state.blocks) block.last = { at: 23, kg: 1, way: 'hire' };
      const tale = TALES[RULES[id].thanks(state)] ?? '', brings = bringsOf(id, dry, true); expect(state.reputation).toBe(10); expect(brings).not.toMatch(/Reputation up/); expect(tale).not.toMatch(/does you good/);
      expect(bringsOf(id, dry, false).includes('Reputation up')).toBe(brings.toLowerCase().includes('good word'));
    }
  });
  it('names the good word alone where water is bought, and no weather', () => {
    const state = newGame(1, undefined, 'canterbury'), { reputation } = state; expect(TALES[RULES.noLoan.thanks(state)]).toContain('good word'); expect([state.reputation > reputation, state.perks.forecast, WISH_WORDS.noLoan.bringsDry]).toEqual([true, null, 'Reputation up']);
  });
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
    // Whoever got a wish, with a dog that can still trust more or cannot, and with Ferris right or wrong.
    for (const id of WISH_IDS) for (const bond of [0, 10]) { const state = Object.assign(orchard(false), { dog: Object.assign(newDog(), { bond }), ferris: 1, hunted: [1] }); for (const block of state.blocks) block.last = { at: 23, kg: bond, way: 'hire' }; if (bond > 0) state.perks.forecast = 'dry'; told.add(RULES[id].thanks(state)); }
    told.add(RULES.noLoan.thanks(newGame(1, undefined, 'canterbury')));
    // Whatever can come back from the smaller events, in a wet winter after a storm.
    for (const id of TOLD) for (const choice of STORIES[id].answers.keys()) for (let rng = 0; rng < 30; rng += 1) {
      const state = Object.assign(orchard(false), { rng, seed: rng, takings: 5_000, sky: 'wet' as const, tale: ['storm'], firstTruffle: 19, seen: [id], later: [{ id, choice, since: 3, block: rng % 2 }] });
      state.wild.last = state.season; for (const block of state.blocks.slice(1)) block.roots = 40;
      storiesEnd(state);
      for (const tale of state.tale) told.add(tale);
    }
    // What a fire, a gale and the soft ones leave behind.
    for (let seed = 1; seed <= 20; seed += 1) for (const state of grown(seed, 'manjimup')) for (const tale of state.tale) told.add(tale);
    for (let seed = 1; seed <= 20; seed += 1) for (const state of grown(seed, 'quercy')) for (const tale of state.tale) told.add(tale);
    expect([...told].sort()).toEqual(Object.keys(TALES).sort());
  });

  it('leave what a storm costs to the bill, which grown shelter trees halve', () => {
    const state = Object.assign(newGame(1), { sky: 'storm' as const, storm: null });
    apply(state, { type: 'end' });
    expect(state.news.find(({ what }) => what === 'Storm repairs')?.amount).toBe(-500);
    for (const id of ['storm', 'bigStorm']) expect(dollars(TALES[id] ?? 'no such tale')).toEqual([]);
  });
});
