/** Where the pictures are. Apart from the rest, so that the panels can show them without waiting for Pixi. */
import type { PlaceId } from '@game/content';

/**
 * What is drawn for later stays out of the build: a name goes from this list with what shows it.
 * The harrier and what lies behind it, and the card of the title below, wait for North Canterbury to open, as every phone fetches all the wild animals with the first of them. The test of the pictures of every open place fails until all three are taken off.
 */
const URLS = import.meta.glob<string>(['../../design/art/*.webp', '!../../design/art/farm-*.webp', '!../../design/art/wild-harrier-*.webp', '!../../design/art/wild-back-canterbury.webp'], { eager: true, query: '?url', import: 'default' });
export const urlOf = (name: string): string => URLS[`../../design/art/${name}.webp`] ?? '';
const CARDS = import.meta.glob<string>(['../../design/cards/*.webp', '!../../design/cards/canterbury.webp'], { eager: true, query: '?url', import: 'default' });
/** The small picture of the land of a place, for the title. */
export const cardOf = (place: PlaceId): string => CARDS[`../../design/cards/${place}.webp`] ?? '';
/** The name of a place's own picture, `<place>-<name>`, or of the shared one where it has none. */
export const pictureOf = (place: PlaceId, name: string): string => (urlOf(`${place}-${name}`) === '' ? name : `${place}-${name}`);
