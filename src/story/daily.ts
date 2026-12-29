/** Words about the hunt of a day. */
import type { Went } from '@game/daily';
import type { Grade } from '@game/hunt';
import type { Person } from './people';

/** What somebody says at the end of it. Biscotti has a card, as a dog that says more than it lets on. */
export const DAILY_LINES: Readonly<Record<Went, { readonly who: Person | 'biscotti'; readonly line: string }>> = {
  poor: { who: 'biscotti', line: 'She found them. She did mention it.' },
  fair: { who: 'pip', line: 'A fair morning. The ground keeps the rest.' },
  good: { who: 'okafor', line: 'I should like to see this in an orchard.' },
  best: { who: 'ferris', line: 'I would have started on the left, but well done.' },
};
/** A mark for each truffle, told apart by its shape and not only by its colour. */
export const MARKS: Readonly<Record<Grade | 'left', { readonly mark: string; readonly name: string }>> = {
  extra: { mark: '★', name: 'extra' }, first: { mark: '●', name: 'first grade' }, second: { mark: '○', name: 'second grade' }, pieces: { mark: '×', name: 'torn' }, left: { mark: '·', name: 'left in the ground' },
};
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] as const;
