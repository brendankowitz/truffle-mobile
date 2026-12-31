import { STERLING } from './manjimup';
import { PEOPLE, type Person } from './people';

/** Whoever has something to say in an event. One of them is met at Long Timber alone, and has his name from there. */
export type Speaker = Person | 'sterling';
export const nameOfSpeaker = (who: Speaker): string => (who === 'sterling' ? STERLING.name : PEOPLE[who].name);
