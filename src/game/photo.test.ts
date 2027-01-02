/** The animals that come by, and the one picture of each. */
import { describe, expect, it } from 'vitest';
import { FARM, KINDS, PHOTO, PLACE_IDS, PLACES, seasonOf, VISITS, yearOf, type Kind } from './content';
import { choicesOf } from './events';
import { newGame } from './newGame';
import { marksOf, momentsOf, paysFor, PUFFIN, scares, takenAway, worthOf, type Shot } from './photo';
import type { GameState } from './state';
import { apply } from './step';
import { randomRun } from './testing';

const SEEDS = Array.from({ length: 2_000 }, (_, i) => i * 7_919 + 3), AT = Array.from({ length: PHOTO.moments }, (_, at) => at), alike = (a: object | undefined, b: object | undefined): boolean => JSON.stringify(a) === JSON.stringify(b);
const facing = (seed: number, kind: Kind = 'weka', more: Partial<GameState> = {}): GameState => { const state = { ...newGame(5), ...more }; state.wild.visit = { kind, seed }; return state; }, shoot = (state: GameState, shot: Shot): number => { const { cash } = state; apply(state, { type: 'photo', ...shot }); return state.cash - cash; };
/** A visit with such a picture in it, taken from where one stands. */
const seedOf = (worth: number): readonly [number, number] => { for (const seed of SEEDS) for (const at of AT) { const marks = marksOf(seed, { nearer: null, at }); if (marks !== null && worthOf(marks) === worth) return [seed, at]; } throw new Error('none'); };

describe('the moments of a visit', () => {
  it('are the same for the same seed, eight of them, and no two in a row are alike', () => {
    for (const seed of SEEDS) { const all = momentsOf(seed); expect(momentsOf(seed)).toEqual(all); expect(all).toHaveLength(8); all.forEach((one, i) => { if (i > 0) expect(alike(one, all[i - 1])).toBe(false); }); }
    expect(new Set(SEEDS.map((seed) => JSON.stringify(momentsOf(seed)))).size).toBeGreaterThan(SEEDS.length * 0.99);
  });
  it('show each thing about as often as is said, and whoever looks up faces you and is not busy', () => {
    const all = SEEDS.flatMap((seed) => momentsOf(seed)), often = (of: typeof all, key: 'whole' | 'facing' | 'doing' | 'wary'): void => { expect(Math.abs(of.filter((one) => one[key]).length / of.length - PHOTO[key]), key).toBeLessThan(0.04); }, up = all.filter(({ wary }) => wary), others = all.filter(({ wary }) => !wary);
    often(all, 'whole'); often(all, 'wary'); often(others, 'facing'); often(others, 'doing'); expect(up.every(({ facing: turned, doing }) => turned && !doing)).toBe(true);
  });
});
describe('a picture', () => {
  it('holds what the moment shows, and whether it was taken from close by', () => {
    for (const seed of SEEDS.slice(0, 200)) for (const at of AT) { const { whole, facing: turned, doing } = momentsOf(seed)[at] ?? {}; expect(marksOf(seed, { nearer: null, at })).toEqual({ whole, facing: turned, doing, close: false }); if (!scares(seed, 0)) expect(marksOf(seed, { nearer: 0, at })).toEqual({ whole, facing: turned, doing, close: true }); }
  });
  it('is not from close by where the step came after it, nor is it paid for', () => { const seed = SEEDS.find((one) => !scares(one, 5)) ?? 0, state = facing(seed); expect(marksOf(seed, { nearer: 5, at: 2 })).toBeNull(); expect(shoot(state, { nearer: 5, at: 2 })).toBe(0); expect(state.wild.photos).toEqual({}); });
  it('is lost by a step nearer while the animal looks up, and by a step at no other moment', () => {
    let gone = 0; for (const seed of SEEDS) for (const nearer of AT) { const { wary } = momentsOf(seed)[nearer] ?? {}; expect(marksOf(seed, { nearer, at: 7 }) === null).toBe(wary); if (wary === true) { gone += 1; const state = facing(seed); expect([shoot(state, { nearer, at: 7 }), state.wild.visit, state.wild.photos]).toEqual([0, null, {}]); } }
    expect(gone).toBeGreaterThan(1000);
  });
  it('is paid for by what is in it, and one of the same kind only by what is better in it, never below nothing', () => {
    const [low, lowAt] = seedOf(1), [high, highAt] = seedOf(3), state = facing(low);
    expect(shoot(state, { nearer: null, at: lowAt })).toBe(45); expect(state.wild).toMatchObject({ visit: null, photos: { weka: { marks: 1, seed: low, at: lowAt, close: false, place: 'gisborne' } } });
    state.wild.visit = { kind: 'weka', seed: high }; expect(shoot(state, { nearer: null, at: highAt })).toBe(90); expect(state.wild.photos.weka).toEqual({ marks: 3, seed: high, at: highAt, close: false, place: 'gisborne' });
    state.wild.visit = { kind: 'weka', seed: low }; expect(shoot(state, { nearer: null, at: lowAt })).toBe(0); expect(state.wild.photos.weka?.marks).toBe(3);
    state.wild.visit = { kind: 'tui', seed: low }; expect(shoot(state, { nearer: null, at: lowAt })).toBe(45); expect(state.years.at(-1)?.income).toBe(180); expect(state.news).toEqual([{ what: 'Photographs', amount: 160 }, { what: 'Postcards', amount: 20 }]);
    expect(paysFor({ whole: true, facing: true, doing: true, close: true }, undefined)).toBe(160);
  });
  it('costs no labour, needs somebody there and a day of work, and ends the visit also when none is taken', () => {
    const [seed, at] = seedOf(2), state = facing(seed), { labour } = state; expect(shoot(state, { nearer: null, at: null })).toBe(0); expect([state.wild.visit, state.wild.photos, state.labour]).toEqual([null, {}, labour]); expect(shoot(state, { nearer: null, at })).toBe(0);
    const evening = facing(seed, 'weka', { phase: 'evening' }); shoot(evening, { nearer: null, at }); expect(evening.wild.visit).not.toBeNull();
    for (const bad of [-1, 8, 1.5, NaN]) for (const shot of [{ nearer: null, at: bad }, { nearer: bad, at: 3 }]) { const here = facing(seed); shoot(here, shot); expect(here.wild).toMatchObject({ visit: { seed }, photos: {} }); }
  });
});
/** A run in which nothing is done but going on, in each of the places in turn, as only an orchard with fruit has events, and what was there in each season as it opened. */
function seasons(seed: number, does: (state: GameState) => void = () => undefined): { readonly state: GameState; readonly met: readonly { readonly season: number; readonly kind: Kind | null; readonly event: boolean; readonly seen: boolean }[] } {
  const met: { season: number; kind: Kind | null; event: boolean; seen: boolean }[] = []; let last = -1;
  const look = (state: GameState): void => { if (state.season === last) return; last = state.season; met.push({ season: last, kind: state.wild.visit?.kind ?? null, event: state.event !== null, seen: state.wild.visit !== null && state.wild.photos[state.wild.visit.kind] !== undefined }); };
  const state = newGame(seed, undefined, PLACE_IDS[seed % PLACE_IDS.length]); look(state);
  for (let guard = 0; state.phase !== 'over' && guard < 400; guard += 1) {
    if (state.phase === 'work') { does(state); apply(state, { type: 'end' }); } else if (state.phase === 'event') apply(state, state.event?.step === 'ask' ? { type: 'answer', choice: choicesOf(state, state.event.id).length - 1 } : state.event?.step === 'told' ? { type: 'guess', label: 'true' } : { type: 'goOn' });
    else apply(state, state.phase === 'evening' ? { type: 'card', pick: 0 } : state.phase === 'lifeline' ? { type: 'lifeline', way: 'share' } : { type: 'stay' });
    look(state);
  }
  return { state, met };
}
describe('a visit', () => {
  it('never comes two seasons running or with an event, and leaves no more than three empty seasons in a row while the orchard is young', () => {
    let events = 0, came = 0;
    for (let seed = 1; seed <= 1_000; seed += 1) { let empty = 0, before: Kind | null = null; for (const { season, kind, event } of seasons(seed).met) {
      if (kind !== null) { came += 1; expect([before, event], `seed ${String(seed)}, season ${String(season)}`).toEqual([null, false]); }
      if (event) events += 1; else empty = kind === null ? empty + 1 : 0;
      if (yearOf(season) < VISITS.untilYear) expect(empty, `seed ${String(seed)}, season ${String(season)}`).toBeLessThanOrEqual(VISITS.atMost);
      before = kind;
    } }
    expect(events).toBeGreaterThan(300); expect(came).toBeGreaterThan(5_000);
  }, 60_000);
  it('changes nothing but itself, whether it is looked at or not', () => {
    for (let seed = 1; seed <= 60; seed += 1) { const left = seasons(seed), gone = seasons(seed, (state) => { apply(state, { type: 'photo', nearer: null, at: null }); }); expect({ ...gone.state, wild: null }).toEqual({ ...left.state, wild: null }); expect(gone.met).toEqual(left.met); }
  });
  it('is mostly by a kind that has not been photographed yet, and brings all that live at a place, and nobody else', () => {
    let fresh = 0, both = 0; const kinds = new Set<Kind>();
    for (let seed = 1; seed <= 300; seed += 1) { const { state, met } = seasons(seed, (now) => { apply(now, { type: 'photo', nearer: null, at: 0 }); }); for (const { kind } of met) if (kind !== null) expect(PLACES[state.place].wild).toContain(kind); let known = 0; for (const { kind, seen } of met) if (kind !== null) { kinds.add(kind); if (known > 0 && known < PLACES[state.place].wild.length) { both += 1; if (!seen) fresh += 1; } if (!seen) known += 1; } expect(Object.keys(state.wild.photos)).toHaveLength(known); }
    expect([...kinds].sort()).toEqual(KINDS.filter((kind) => PLACE_IDS.some((place) => PLACES[place].wild.some((one) => one === kind))).sort()); expect(Math.abs(fresh / both - VISITS.fresh)).toBeLessThan(0.05);
  });
  it('is by a lizard at Quercy from spring to autumn, and never in winter', () => {
    const when = new Set<string>(); for (let seed = 4; seed <= 3_000; seed += 5) for (const { kind, season } of seasons(seed).met) if (kind === 'lizard') when.add(seasonOf(season));
    expect([...when].sort()).toEqual(['autumn', 'spring', 'summer']);
  });
  it('is by a kingfisher at Manjimup only in spring and summer, and by all others there at any time', () => {
    const when = new Map<Kind, Set<string>>(); for (let seed = 3; seed <= 3_000; seed += 5) for (const { kind, season } of seasons(seed).met) if (kind !== null) when.set(kind, (when.get(kind) ?? new Set()).add(seasonOf(season)));
    expect([...when.keys()].sort()).toEqual([...PLACES.manjimup.wild].sort()); for (const [kind, met] of when) expect([...met].sort(), kind).toEqual(kind === 'kingfisher' ? ['spring', 'summer'] : ['autumn', 'spring', 'summer', 'winter']);
  });
  it('never takes money, whatever is pressed', () => { for (let seed = 1; seed <= 20; seed += 1) randomRun(seed, (state, command) => { const { cash } = state; apply(state, command); if (command.type === 'photo') { expect(state.cash).toBeGreaterThanOrEqual(cash); expect((state.cash - cash) % (PHOTO.mark + FARM.card)).toBe(0); } }); });
});
it('takes a picture away from the orchards by the same marks, for no money and no place', () => {
  for (let seed = 0; seed < 200; seed += 1) for (const nearer of [null, 0, 2]) for (const at of [null, 0, 3]) {
    const marks = marksOf(seed, { nearer, at }), taken = takenAway(seed, { nearer, at }); expect(taken).toEqual(marks === null ? null : { marks: worthOf(marks), seed, at, close: marks.close, place: null });
  }
  expect([takenAway(3, { nearer: null, at: 99 }), takenAway(3, { nearer: -1, at: 1 })]).toEqual([null, null]); expect((KINDS as readonly string[]).includes(PUFFIN)).toBe(false);
});
