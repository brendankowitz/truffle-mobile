/** Words about water, at a place where it is bought. */
import type { Offer, Outlook } from '@game/state';

/** How likely a dry summer is, for the header, where there is room for one word. The odds stand beside it in the panel. */
export const OUTLOOK_WORDS: Readonly<Record<Outlook, string>> = { 0: 'unlikely', 1: 'possible', 2: 'likely' };
export const OFFER_WORDS: Readonly<Record<Offer, string>> = { 0: 'Low', 1: 'Fair', 2: 'High' };
/** What the outlook and the price of this spring go by. */
export const RIVER_WORDS = {
  low: 'After a dry summer another is likelier. The river is low, so a lot waters less and costs more.',
  full: 'The neighbours want water too, and nobody tells what they offer. There is one offer each spring.',
} as const;
