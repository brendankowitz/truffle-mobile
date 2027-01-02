/** Which recordings this build has. All of them may be missing, and then the game sounds as it does without them. */
import type { Stop } from '@game/island';
import type { VoiceId } from '../../story/voices';

/** `title` is the song of Gisborne, and the others that have one of their own go by the name of the place. That of the island goes by its cabbage. */
export const PIECES = ['title', 'plenty', 'canterbury', 'manjimup', 'quercy', 'cabbage', 'warm', 'cold', 'hunt', 'won'] as const;
export type Piece = (typeof PIECES)[number];
export type Recording = `music-${Piece}` | `voice-${VoiceId}`;

/** The build writes their addresses into the page, each with a piece of its hash, so that a changed file has a new one and nothing is asked for that is not there. */
const listed = (): readonly string[] => document.querySelector<HTMLMetaElement>('meta[name=sounds]')?.content.split(' ') ?? [];
export const addressOf = (name: Recording): string | null => listed().find((address) => address.startsWith(`sound/${name}.mp3?`)) ?? null;
export const has = (kind: 'music' | 'voice'): boolean => listed().some((address) => address.startsWith(`sound/${kind}-`));
/** The song of a place on the title. Where it has none, that of Gisborne. */
export const songOf = (place: Stop): Piece => PIECES.find((piece) => piece === place && addressOf(`music-${piece}`) !== null) ?? 'title';
