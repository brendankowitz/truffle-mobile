/** Whatever the rules can produce has words for the player. */
import { expect, it } from 'vitest';
import { CARDS, type CardId } from '@game/cards';
import { JOBS, LIFELINES, SEASONS } from '@game/content';
import { answer, begin, choicesOf, LABELS } from '@game/events';
import { newGame } from '@game/newGame';
import type { EventId } from '@game/state';
import { apply, fits, hasFruit } from '@game/step';
import { orchard, reach } from '../app/drive.testkit';
import { CARD_WORDS } from './cards';
import { CAUSES, LIFELINE_WORDS, SKY_WORDS, TALES } from './endings';
import { whenOf } from '../app/words';
import { PLACE_WORDS } from './places';
import { VOICES } from './voices';
import { EVENT_WORDS, LABEL_WORDS } from './events';
import { nameOfSpeaker } from './speakers';
import { EVENTS as SOUTH } from './manjimup';
import * as ROPED from './quercy';
import { STORY_TALES, WAITING } from './stories';
import { WISH_TALES } from './wishes';

const worded = (words: object, name: string): void => { for (const [key, value] of Object.entries(words)) if (!(name === 'empty' && key === 'could')) expect(value, `${name}.${key}`).not.toBe(''); };

it('has a title, a line and what it does for every card', () => {
  for (const id of Object.keys(CARDS) as CardId[]) worded(CARD_WORDS[id], id);
  expect(Object.keys(CARD_WORDS).sort()).toEqual(Object.keys(CARDS).sort());
});
it('has words for every event, each of its choices and everything that can come of them', () => {
  for (const id of (Object.keys(LABELS) as EventId[]).filter((one) => !WAITING.some((waits) => waits === one))) {
    const words = EVENT_WORDS[id], came = new Set<string>();
    expect(nameOfSpeaker(words.who)).toBeTruthy();
    expect(LABEL_WORDS[LABELS[id]]).toBeTruthy();
    const texts = [words.title, words.truth, ...words.told, ...Object.values(words.outcomes), ...words.choices.flatMap(({ label, does, fenced }) => [label, does, ...(fenced === undefined ? [] : [fenced.label, fenced.does])])];
    expect(words.told.length).toBeGreaterThan(0);
    for (const text of texts) expect(text.trim(), id).not.toBe('');
    for (const fence of [false, true]) for (let seed = 1; seed <= 60; seed += 1) {
      const state = Object.assign(newGame(seed, undefined, id in ROPED.EVENTS ? 'quercy' : id in SOUTH ? 'manjimup' : undefined), { fence, takings: 5_000 });
      begin(state, id);
      const choices = choicesOf(state, id);
      expect(words.choices).toHaveLength(choices.length);
      for (let choice = 0; choice < choices.length; choice += 1) came.add(answer(structuredClone(state), choice));
    }
    expect([...came].sort(), id).toEqual(Object.keys(words.outcomes).sort());
  }
});
it('speaks of no price where honesty about the wrong truffle only changes the good name', () => {
  const state = reach((s) => s.event?.id === 'wrong' && s.event.step === 'ask'), before = structuredClone(state);
  apply(state, { type: 'answer', choice: 0 });
  expect(state.event?.outcome).toBe('honest');
  expect(state).toEqual({ ...before, rng: state.rng, event: state.event, reputation: before.reputation + 1 });
  expect(EVENT_WORDS.wrong.outcomes['honest']).not.toMatch(/price|\$|pay/);
});
it('has words for every lifeline, and books each under a name', () => {
  for (const way of Object.keys(LIFELINES) as (keyof typeof LIFELINES)[]) {
    worded(LIFELINE_WORDS[way], way);
    const state = Object.assign(newGame(1), { phase: 'lifeline' });
    apply(state, { type: 'lifeline', way });
    expect(state.lifeline).toBe(way);
  }
});
it('has a tale for every one that a season can leave, and no spare ones', () => {
  const told = new Set<string>();
  for (let seed = 1; seed <= 80; seed += 1) for (const state of orchard(seed)) for (const id of state.tale) told.add(id);
  // These growers always look for what there is, so one of them has to leave it for once.
  const lazy = Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0), { signed: 5 });
  apply(lazy, { type: 'end' });
  expect(lazy.tale).toContain('unharvested');
  for (const id of lazy.tale) told.add(id);
  // Only beside a forest is there a fire, and only where truffle is boxed one that is soft. A gale is behind the rope alone.
  for (let seed = 1; seed <= 20; seed += 1) for (const state of orchard(seed, 'manjimup')) for (const id of state.tale) told.add(id);
  for (let seed = 1; seed <= 20; seed += 1) for (const state of orchard(seed, 'quercy')) for (const id of state.tale) told.add(id);
  // What comes back from the smaller events and from wishes is rarer than that, and held in tests/balance/words.
  const rare = Object.keys({ ...STORY_TALES, ...WISH_TALES }); for (const id of told) expect(Object.keys(TALES)).toContain(id);
  expect([...told].filter((id) => !rare.includes(id)).sort()).toEqual(Object.keys(TALES).filter((id) => !rare.includes(id)).sort());
});
it('does not say that nothing fruited when the trees with the fruit were pulled out', () => {
  const state = Object.assign(reach((s) => s.phase === 'work' && hasFruit(s) && s.hunted.length === 0 && s.labour >= 4), { signed: 5, cash: 5_000 });
  apply(state, { type: 'job', job: 'clear', blocks: state.blocks.map(({ id }) => id) });
  expect(state.blocks.some(({ tree }) => tree !== null)).toBe(false);
  apply(state, { type: 'end' });
  expect(state.tale).toContain('barren');
  expect(TALES['barren']).toBe('There was nothing to dig this winter, and the restaurant was left waiting.');
});
it('tells of truffle left in the ground only when there was some', () => {
  let bare = 0;
  for (let seed = 1; seed <= 80; seed += 1) {
    let promised = false, fruit = false;
    for (const state of orchard(seed)) {
      if (state.phase === 'work') { promised = state.signed > 0 && state.season % 4 === 3; fruit = hasFruit(state); }
      else if (state.phase === 'evening' && promised) { expect(state.tale.includes('unharvested'), `seed ${seed}, season ${state.season}`).toBe(fruit); expect(state.tale.includes('barren')).toBe(!fruit); bare += 1; promised = false; }
    }
  }
  expect(bare).toBeGreaterThan(5);
});
// The words for a branch that the gale breaks are held in `quercy.test.ts`.
it('has a name for every sky in every season, and words for every ending and cause', () => {
  for (const season of SEASONS) for (const sky of ['fair', 'dry', 'wet', 'frost', 'storm', 'still'] as const) expect(SKY_WORDS[season][sky]).toBeTruthy();
  for (const [name, words] of [...Object.values(PLACE_WORDS).flatMap(({ endings }) => Object.entries(endings).flatMap(([name, { clear, ...words }]) => [[name, words] as const, ...(clear === undefined ? [] : [[name, clear] as const])])), ...Object.entries(CAUSES).filter(([name]) => name !== 'broken')]) worded(words, name);
});
it('says of sour ground only what holds however often it was limed', () => {
  const state = Object.assign(newGame(1), { season: 3 });
  apply(state, { type: 'job', job: 'plant', blocks: [0] });
  expect(state.blocks.slice(0, 1).map((block) => [fits(state, 'lime', block), fits(state, 'top', block)])).toEqual([[false, true]]);
  expect(CAUSES.sour.could).toBe(`A $${JOBS.soil.price} soil test shows it. Heavy lime has to go in before the trees do, and only top-ups can follow.`);
  // Some of these blocks still bore a little.
  expect(CAUSES.sour.was).not.toMatch(/nothing/);
});
it('has recordings only of what a place says itself', () => {
  for (const { opening, voice, endings } of Object.values(PLACE_WORDS)) {
    if (voice !== undefined) expect(opening.join(' ')).toBe(VOICES[voice]);
    for (const { said, voice: spoken } of Object.values(endings)) if (spoken !== undefined) expect(said.replace(/[“”]/g, '')).toBe(VOICES[spoken]);
  }
  expect(PLACE_WORDS.gisborne).toMatchObject({ voice: 'letter', endings: { won: { voice: 'won' }, short: { voice: 'short' }, fallow: { voice: 'fallow' } } });
});
it('calls the year before the count by what it is for', () => {
  expect([whenOf(3, 'gisborne'), whenOf(3, 'plenty'), whenOf(4, 'gisborne'), whenOf(43, 'plenty')]).toEqual(['Winter, prep year', 'Winter, first year', 'Spring, year 1', 'Winter, year 10']);
});
