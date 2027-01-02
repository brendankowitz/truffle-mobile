/** Who is told what came with an update. Which notes were read is kept in the save, by their ids, so no clock has a say. */
import { PLACE_IDS } from '@game/content';
import type { Profile } from '@progress/profile';
import { NEWS, type Note } from '../story/news';

/** The notes that can be shown: none about a place that nobody can come to yet. */
export const shownNotes = (notes: readonly Note[] = NEWS, places: readonly string[] = PLACE_IDS): readonly Note[] => notes.filter(({ place }) => place === undefined || places.includes(place));
export const unreadNotes = (profile: Profile, notes: readonly Note[] = shownNotes()): readonly Note[] => notes.filter(({ id }) => !profile.news.includes(id));
/** With all that can be shown now as read. The same profile where that is nothing new. */
export function withRead(profile: Profile, notes: readonly Note[] = shownNotes()): Profile {
  const more = notes.map(({ id }) => id).filter((id) => !profile.news.includes(id));
  return more.length === 0 ? profile : { ...profile, news: [...profile.news, ...more] };
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** `2027-01-02` as it is read. Not by the phone's own ways, as all else is in English too. */
export const dayOf = (date: string): string => { const [year, month, day] = date.split('-'); return `${Number(day)} ${MONTHS[Number(month) - 1] ?? ''} ${year ?? ''}`; };
