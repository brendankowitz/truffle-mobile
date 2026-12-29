/** Words about water, at a place where it is bought. */
import type { Cause } from '@game/replay';
import type { Offer, Outlook } from '@game/state';

/** How likely a dry summer is, for the header, where there is room for one word. The odds stand beside it in the panel. */
export const OUTLOOK_WORDS: Readonly<Record<Outlook, string>> = { 0: 'unlikely', 1: 'possible', 2: 'likely' };
export const OFFER_WORDS: Readonly<Record<Offer, string>> = { 0: 'Low', 1: 'Fair', 2: 'High' };
/** How the river stands, and with it what a lot costs and waters. */
export const RIVER_WORDS = {
  low: 'The river is low: a lot waters less and costs more.',
  full: 'Nobody knows what the neighbours will offer.',
} as const;
/** What lime on top does where the ground is sweet by itself. */
export const SWEET_TOP = 'This ground seldom needs it. pH up 0.3, and past 8.3 is too much';
/** The end of a run where water was bought: what is not so there in the words for every other place. */
export const DRY_CAUSES: Partial<Readonly<Record<Cause, { readonly was: string; readonly could: string }>>> = {
  dry: { was: 'It was too dry. What should have swollen, shrivelled, and some of the roots died back.', could: 'Water has to be bought in spring, before anybody knows. In summer straw saves about half of a thirsty crop, and nearly all of the roots.' },
  young: { was: 'The trees were too young.', could: 'The only cure was planting sooner. This ground needs no lime first, so they could go in on the first day.' },
};
