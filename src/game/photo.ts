/** The animals that come by, and the one picture that can be taken of each. */
import { isWhole } from './check';
import { FARM, PHOTO, PLACES, seasonOf, VISITS, yearOf, type Place } from './content';
import { createRng, mixSeed } from './rng';
import { book, type FarPhoto, type GameState, type Photo, type Wild } from './state';

export interface Moment { /** All of it is in the frame. */ readonly whole: boolean; readonly facing: boolean; /** Busy with what its kind does. */ readonly doing: boolean; /** Looks up at whoever is there, and so faces them. */ readonly wary: boolean }
/** What the player did: in which moment a step nearer was taken, and in which the picture. Null for not at all. */
export interface Shot { readonly nearer: number | null; readonly at: number | null }

export const NO_VISITS = (): Wild => ({ visit: null, last: null, empty: 1, photos: {} });
const isMoment = (at: number | null): boolean => at === null || isWhole(at, 0, PHOTO.moments - 1);
/** What the animal does, one moment after the other. The same seed gives the same, and no two in a row are alike. */
export function momentsOf(seed: number): readonly Moment[] {
  const rng = createRng(mixSeed(seed, 5)), moments: Moment[] = [];
  const draw = (): Moment => { const whole = rng.next() < PHOTO.whole, wary = rng.next() < PHOTO.wary, turned = rng.next() < PHOTO.facing, busy = rng.next() < PHOTO.doing; return { whole, wary, facing: wary || turned, doing: !wary && busy }; };
  while (moments.length < PHOTO.moments) {
    const next = draw(), last = moments.at(-1);
    if (last === undefined || next.whole !== last.whole || next.facing !== last.facing || next.doing !== last.doing || next.wary !== last.wary) moments.push(next);
  }
  return moments;
}
/** Whether a step nearer in that moment drives it away. */
export const scares = (seed: number, at: number): boolean => momentsOf(seed)[at]?.wary === true;
export interface Marks { readonly whole: boolean; readonly facing: boolean; readonly doing: boolean; readonly close: boolean }
/** What is in a picture, all of it to be seen before the tap. Null where there is none: nobody took it, or the animal had gone. */
export function marksOf(seed: number, { nearer, at }: Shot): Marks | null {
  const moment = at === null ? undefined : momentsOf(seed)[at];
  if (at === null || moment === undefined || (nearer !== null && (nearer > at || scares(seed, nearer)))) return null;
  return { whole: moment.whole, facing: moment.facing, doing: moment.doing, close: nearer !== null };
}
export const worthOf = (marks: Marks): number => Object.values(marks).filter(Boolean).length;
/** What the paper pays for a picture: only for what is better in it than in the best of that kind so far. */
export const paysFor = (marks: Marks, best: Photo | undefined): number => Math.max(0, worthOf(marks) - (best?.marks ?? 0)) * PHOTO.mark;

/** The bird that comes by at no orchard. No paper pays for a picture of it. */
export const PUFFIN = 'puffin';
/** Its picture, taken away from the orchards, or null where there is none. */
export function takenAway(seed: number, shot: Shot): FarPhoto | null {
  const marks = isMoment(shot.nearer) && isMoment(shot.at) ? marksOf(seed, shot) : null;
  return marks === null || shot.at === null ? null : { marks: worthOf(marks), seed, at: shot.at, close: marks.close, place: null };
}

/** What the stand makes of it with postcards. */
export const cardsFor = (paid: number): number => paid / PHOTO.mark * FARM.card;

/** Whether an animal comes with a new season, and which. It has a chance of its own, so that nothing else in a run hangs on it. */
export function visits(state: GameState): void {
  const { wild, seed, season } = state, rng = createRng(mixSeed(mixSeed(seed, 9_001), season));
  // The first number of neighbouring seasons is too much alike.
  rng.next();
  wild.visit = null;
  // A season with an event has enough to ask, and does not count as an empty one. Nor does one with honey to take, as there is one thing for the hands in a season.
  if (state.event !== null || state.farm.frames !== null) return;
  const must = wild.empty >= VISITS.atMost && yearOf(season) < VISITS.untilYear, chance = rng.next(), old = rng.next(), which = rng.next();
  if (wild.last === season - 1 || (!must && chance >= VISITS.chance)) { wild.empty += 1; return; }
  const place: Place = PLACES[state.place], lives = place.wild.filter((kind) => place.away?.[kind]?.includes(seasonOf(season)) !== true), fresh = lives.filter((kind) => wild.photos[kind] === undefined), known = lives.filter((kind) => wild.photos[kind] !== undefined), from = fresh.length > 0 && (known.length === 0 || old < VISITS.fresh) ? fresh : known, kind = from[Math.floor(which * from.length)];
  if (kind === undefined) return;
  wild.visit = { kind, seed: mixSeed(mixSeed(seed, 9_002), season) }; wild.last = season; wild.empty = 0;
}
/** The visit ends with the shot, or without one. What is in the picture is worked out here, from the seed. Returns whether there is one. */
export function photograph(state: GameState, { nearer, at }: Shot): boolean {
  const { wild } = state, { visit } = wild;
  if (visit === null || !isMoment(nearer) || !isMoment(at)) return false;
  const marks = marksOf(visit.seed, { nearer, at });
  wild.visit = null;
  if (marks === null || at === null) return false;
  const best = wild.photos[visit.kind];
  const paid = paysFor(marks, best);
  book(state, 'Photographs', paid); book(state, 'Postcards', cardsFor(paid));
  if (best === undefined || worthOf(marks) > best.marks) wild.photos[visit.kind] = { marks: worthOf(marks), seed: visit.seed, at, close: marks.close, place: state.place };
  return true;
}
