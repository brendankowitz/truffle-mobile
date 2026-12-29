/** What happens to an orchard, and what comes of each answer. The three large events have rules of their own here, and the smaller ones are in stories.ts. */
import { FENCE, seasonOf, STORY_IDS, yearOf, type StoryId } from './content';
import { cropOf, note } from './ground';
import { book, roll, type EventId, type GameState, type Outcome } from './state';
import { STORIES, storyFor, tell, type Choice } from './stories';

/** What the books call it when passing off the wrong truffle was found out. */
export const APOLOGY = 'Money back, with an apology';
/** What each really was. It is asked afterwards. */
export const LABELS: Readonly<Record<EventId, 'true' | 'inspired' | 'tall'>> = { pigs: 'true', wrong: 'inspired', cabbage: 'tall', ...(Object.fromEntries(STORY_IDS.map((id) => [id, STORIES[id].label])) as Record<StoryId, 'true' | 'inspired' | 'tall'>) };
export const isStory = (id: EventId): id is StoryId => (STORY_IDS as readonly EventId[]).includes(id);
export function choicesOf(state: GameState, id: EventId): readonly Choice[] {
  if (isStory(id)) return STORIES[id].answers;
  if (id === 'pigs') return [state.fence ? { labour: 1 } : { cash: FENCE }, { labour: 2 }, {}];
  return id === 'cabbage' ? [{ labour: 1 }, { cash: 150 }, {}] : [{}, {}, {}];
}
export const canChoose = (state: GameState, id: EventId, choice: number): boolean => {
  const { labour = 0, cash = 0 } = choicesOf(state, id)[choice] ?? { labour: Infinity };
  return state.labour >= labour && (cash === 0 || state.cash >= cash);
};

/** What a new season brings, if anything. */
export function happens(state: GameState): EventId | null {
  // The crop of a winter is that of its year, so the seasons before it can ask as well.
  const season = seasonOf(state.season), next = { ...state, season: yearOf(state.season) * 4 + 3 }, fruit = state.blocks.some((block) => cropOf(next, block).black > 0.02), pigs = fruit && !state.seen.includes('pigs');
  if (season === 'autumn' && pigs) return 'pigs';
  if (season === 'winter' && yearOf(state.season) >= 6 && fruit && !state.seen.includes('cabbage') && state.lastEvent !== state.season - 1 && roll(state) < 0.5) return 'cabbage';
  // The pigs come next, and no two seasons running have an event.
  return season === 'summer' && pigs ? null : storyFor(state);
}
export function begin(state: GameState, id: EventId): void { state.lastEvent = state.season; state.event = { id, step: 'ask', choice: -1, outcome: '', right: false }; state.seen.push(id); state.phase = 'event'; }

function rooted(state: GameState, blocks: number, harm: number): void {
  const fruit = state.blocks.filter(({ tree }) => tree !== null).sort((a, b) => b.roots - a.roots);
  for (const block of fruit.slice(0, blocks)) { block.hurt = Math.min(0.8, block.hurt + harm); note(state, block, 'pigs', harm); }
}
/** Does what was chosen, and returns the name of what came of it. */
export function answer(state: GameState, choice: number): Outcome | '' {
  const { event } = state;
  if (event === null) return '';
  const { labour = 0, cash = 0 } = choicesOf(state, event.id)[choice] ?? {};
  state.labour -= labour;
  if (isStory(event.id)) return tell(state, event.id, choice);
  const luck = roll(state);
  if (event.id === 'pigs') {
    if (choice === 0) { if (cash > 0) { state.fence = true; book(state, 'A fence, in a hurry', -cash); } return state.fence && cash === 0 ? 'walked' : 'fenced'; }
    if (choice === 1) { if (luck < 0.25) { rooted(state, 3, 0.15); return 'guardedSome'; } return 'guarded'; }
    if (state.fence) { if (luck < 0.2) { rooted(state, 3, 0.2); return 'gap'; } return 'held'; }
    rooted(state, 9, 0.35);
    return 'eaten';
  }
  if (event.id === 'cabbage') {
    if (choice === 0) return 'waited';
    if (choice === 1) { book(state, 'A roast for next door', -cash); return 'bribed'; }
    state.luck = luck < 0.35 ? 1.1 : 0.7;
    return luck < 0.35 ? 'ferrisRight' : 'ferrisWrong';
  }
  if (choice === 0) { state.reputation = Math.min(10, state.reputation + 1); return 'honest'; }
  if (choice === 1) { state.reputation = Math.min(10, state.reputation + 1); return 'pulled'; }
  if (luck < 0.5) { state.reputation = Math.max(0, state.reputation - 3); book(state, APOLOGY, -1_500); return 'caught'; }
  return 'away';
}
