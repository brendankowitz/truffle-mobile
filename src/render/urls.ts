/** Where the pictures are. Apart from the rest, so that the panels can show them without waiting for Pixi. */
import type { PlaceId, Thing } from '@game/content';
import { isGrown } from '@game/farm';
import type { Box, GameState } from '@game/state';

/** What is drawn for later stays out of the build: a name goes from this list, and from that in `vite.config.ts`, with what shows it. */
const URLS = import.meta.glob<string>(['../../design/art/*.webp', '!../../design/art/manjimup-*.webp', '!../../design/art/cabbage-*.webp', '!../../design/art/face-sterling-*.webp', '!../../design/art/icon-send.webp', '!../../design/art/icon-fill.webp', '!../../design/art/icon-mow.webp', '!../../design/art/icon-forest-*.webp', '!../../design/art/wild-parrot-*.webp', '!../../design/art/wild-wren-*.webp', '!../../design/art/wild-kangaroo-*.webp', '!../../design/art/wild-quenda-*.webp', '!../../design/art/wild-puffin-*.webp', '!../../design/art/wild-back-manjimup.webp', '!../../design/art/wild-back-cabbage.webp'], { eager: true, query: '?url', import: 'default' });
export const urlOf = (name: string): string => URLS[`../../design/art/${name}.webp`] ?? '';
const CARDS = import.meta.glob<string>(['../../design/cards/*.webp', '!../../design/cards/cabbage.webp', '!../../design/cards/manjimup.webp'], { eager: true, query: '?url', import: 'default' });
/** The small picture of the land of a place, for the title. */
export const cardOf = (place: PlaceId): string => CARDS[`../../design/cards/${place}.webp`] ?? '';
/** The name of a place's own picture, `<place>-<name>`, or of the shared one where it has none. */
export const pictureOf = (place: PlaceId, name: string): string => (urlOf(`${place}-${name}`) === '' ? name : `${place}-${name}`);
/** Up to how many kilograms the box looks half full. Above that it is full. */
export const HALF_FULL = 3;
/** What the box that flies looks like: shut once it has flown this winter and nothing new is in it. The land shows `crate-…` by this, and the card about it `box-…`. */
export const boxOf = ({ kg, gone }: Pick<Box, 'kg' | 'gone'>): 'empty' | 'half' | 'full' | 'shut' => (kg > 0 ? (kg > HALF_FULL ? 'full' : 'half') : gone?.flew === true ? 'shut' : 'empty');
/** What a thing of the farm looks like by now. The sheep themselves walk about beside their trough. */
export const thingOf = (state: GameState, what: Thing): string => (what === 'hives' ? `farm-hive-${Math.max(1, state.farm.boxes)}` : what === 'sheep' ? 'farm-trough' : `farm-shelter-${isGrown(state) ? 'grown' : 'young'}`);
