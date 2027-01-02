/** When each page of the Almanac turns up. */
import { PLACES, type Place } from '@game/content';
import { has } from '@game/farm';
import type { GameState } from '@game/state';
import { PAGE_IDS, type PageId } from '../story/almanac';

const WHEN: Readonly<Record<PageId, (state: GameState) => boolean>> = {
  soil: ({ blocks }) => blocks.some(({ doses }) => doses > 0),
  partners: ({ blocks }) => blocks.some(({ tree }) => tree !== null),
  brule: ({ blocks }) => blocks.some(({ brule }) => brule),
  water: ({ blocks }) => blocks.some(({ thirsty, tree }) => thirsty && tree !== null),
  rivals: ({ blocks, seen }) => seen.includes('wrong') || blocks.some(({ known }) => (known.rival?.hi ?? 0) > 0),
  dogs: ({ dog }) => (dog?.schooling ?? 0) > 0,
  pigs: ({ seen, event }) => seen.includes('pigs') && (event === null || event.step === 'guessed'),
  ripe: ({ firstTruffle }) => firstTruffle !== null,
  spores: ({ blocks }) => blocks.some(({ known }) => known.mating !== null),
  cash: ({ season }) => season >= 12,
  yields: ({ bestKg }) => bestKg >= 8,
  barren: ({ strikes, lifeline, ending }) => strikes > 0 || lifeline !== null || ending === 'fallow' || ending === 'short',
  price: ({ years }) => years.some(({ kg }) => kg > 0),
  noses: ({ ferris }) => ferris !== null,
  bees: (state) => has(state, 'hives'),
  flock: (state) => has(state, 'sheep'),
  lee: (state) => has(state, 'shelter'),
  salt: ({ farm }) => farm.batch?.what === 'butter',
  jar: ({ farm }) => farm.batch?.what === 'honey',
  dairy: ({ farm }) => farm.batch?.what === 'cheese',
  // No orchard brings it, but an evening on the island: see `#keepIsland` in `Game.ts`.
  smell: () => false,
  // Only of the ugliest one is there anything to tell.
  ugly: ({ event }) => event?.id === 'chef' && event.step === 'guessed' && event.choice === 0,
  south: ({ place }) => place === 'manjimup',
  box: ({ box }) => box !== null && box.winters.some(({ flights }) => flights > 0),
  // Not while somebody still has to guess whether it is true.
  rot: ({ seen, event }) => seen.includes('soft') && (event?.id !== 'soft' || event.step === 'guessed'),
  // A gale strikes too, elsewhere.
  fire: ({ danger, place }) => danger !== null && danger.struck !== null && (PLACES[place] as Place).danger?.kind === 'fire',
  // Only a winter that has had its market day has seen the rope drop.
  rope: ({ rope }) => rope !== null && rope.days.length > 0,
  grove: ({ place }) => place === 'quercy',
  prune: ({ place, blocks }) => place === 'quercy' && blocks.some(({ tended }) => tended),
  gale: ({ danger, place }) => danger !== null && danger.struck !== null && PLACES[place].danger?.kind === 'gale',
};
export const newPages = (state: GameState, had: readonly string[]): PageId[] => PAGE_IDS.filter((id) => !had.includes(id) && WHEN[id](state));
