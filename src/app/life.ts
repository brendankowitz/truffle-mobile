/** What a portrait does while somebody looks at it, and for how long. The chance comes from outside, and never from the game's own dice. */

/** A pose, or null for the picture at rest, for how many milliseconds, and in a row of several which of them does it. The rest of the row is at rest. */
export interface Beat { readonly pose: string | null; readonly ms: number; readonly who?: number }
/** From 0 up to 1, as Math.random. */
export type Chance = () => number;
/** Whether the picture of a pose is there yet. They are made one after another while somebody is seen already. */
export type Has = (pose: string) => boolean;

/** The least and the most of each, in milliseconds. */
export const LASTS = { word: [105, 195], blink: [90, 140], glance: [800, 1_500], smile: [1_000, 1_700], rest: [2_600, 6_800] } as const satisfies Record<string, readonly [number, number]>;
/** For how many words a line is talked, and one closed mouth goes with each. */
export const wordsOf = (line: string): number => Math.ceil(Math.min(16, Math.ceil(line.length / 7)) / 2);

const beatsBy = (chance: Chance) => (lasts: keyof typeof LASTS, pose: string | null = null): Beat => { const [least, most] = LASTS[lasts]; return { pose, ms: least + chance() * (most - least) }; };

/** Somebody who has this to say, or nothing new, and then only is there. A long rest, one thing, and a long rest again. */
export function* adviser(line: string, glad: boolean, chance: Chance, has: Has): Generator<Beat, never, undefined> {
  const beat = beatsBy(chance);
  for (let left = wordsOf(line); left > 0; left -= 1) { yield beat('word'); yield beat('word', chance() < 0.5 || !has('talk2') ? 'talk' : 'talk2'); }
  for (let more = true; ;) {
    yield beat('rest');
    // The eyes are shut while the face changes, or it would jump.
    yield beat('blink', 'blink');
    const roll = chance(), act = roll < 0.3 ? 'glance' : glad && roll < 0.55 ? 'smile' : null;
    // After a glance or a smile comes a blink and no more.
    if (more && act !== null && has(act)) { yield beat(act, act); more = false; continue; }
    if (roll > 0.8) { yield beat('blink'); yield beat('blink', 'blink'); }
    more = true;
  }
}
