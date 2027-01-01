import { STORY_IDS } from './content';
import { newGame } from './newGame';
import type { GameState } from './state';

/** An orchard to which none of the smaller events come, for whoever tests something else over several seasons. */
export const quietGame = (...how: Parameters<typeof newGame>): GameState => { const state = newGame(...how); state.seen.push(...STORY_IDS); return state; };
