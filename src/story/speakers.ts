import { SOUTH } from './apart';
import { PEOPLE, type Person } from './people';

/** Whoever has something to say in an event. One of them lives at a place that is not open, and has his name from there. */
export type Speaker = Person | 'sterling';
export const nameOfSpeaker = (who: Speaker): string => (who === 'sterling' ? SOUTH?.STERLING.name ?? '' : PEOPLE[who].name);
