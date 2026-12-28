/** What a portrait does while somebody looks at it, and for how long. The chance comes from outside, and never from the game's own dice. */

/** A pose, or null for the picture at rest, for how many milliseconds, and in a row of several which of them does it. The rest of the row is at rest. */
export interface Beat { readonly pose: string | null; readonly ms: number; readonly who?: number }
/** From 0 up to 1, as Math.random. */
export type Chance = () => number;
/** Whether the picture of a pose is there yet. They are made one after another while somebody is seen already. */
export type Has = (pose: string) => boolean;

/** The least and the most of each, in milliseconds. */
export const LASTS = { word: [105, 195], blink: [90, 140], glance: [800, 1_500], smile: [1_000, 1_700], rest: [2_600, 6_800], pause: [3_200, 8_000], wag: [90, 130], turn: [90, 120], tilt: [1_100, 2_200], gap: [1_400, 3_400] } as const satisfies Record<string, readonly [number, number]>;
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

/** The animal that is looked at. It mostly blinks, and now and then wags its tail or holds its head to one side, but neither of these twice running. One that has just been `picked` wags at once. */
export function* chosen(picked: boolean, chance: Chance, has: Has): Generator<Beat, never, undefined> {
  // Each pose can fail by itself, so the last of a movement does not say that the ones before it are there.
  const beat = beatsBy(chance), wags = (): boolean => has('tail1') && has('tail2'), tilts = (): boolean => has('tilt1') && has('tilt2') && has('tilt3');
  function* wag(times: number): Generator<Beat, void, undefined> {
    // The eyes and the tail are far enough apart to move together. Nothing else is.
    const shut = chance() < 0.4 && has('blink+tail1') ? 1 : -1;
    for (let i = 0; i < times; i += 1) { yield beat('wag', i === shut ? 'blink+tail1' : 'tail1'); yield beat('wag'); yield beat('wag', 'tail2'); yield beat('wag'); }
  }
  if (picked) {
    // Its tail is on its way. Whoever waits longer than this no longer thinks of the tap.
    for (let i = 0; i < 20 && !wags(); i += 1) yield { pose: null, ms: 100 };
    if (wags()) yield* wag(3);
  }
  for (let last = ''; ;) {
    yield beat('pause');
    const roll = chance(), act = roll < 0.25 && wags() ? 'wag' : roll > 0.75 && tilts() ? 'tilt' : 'blink';
    if (act === 'blink' || act === last) { last = ''; if (has('blink')) yield beat('blink', 'blink'); continue; }
    last = act;
    if (act === 'wag') yield* wag(2);
    else { yield beat('turn', 'tilt1'); yield beat('tilt', 'tilt2'); yield beat('turn', 'tilt3'); }
  }
}

/** The `count` that stand beside it, in a row. Now and then one of them blinks: not one of the last two, and not the next one along when those two were neighbours, or it would run down the row. */
export function* others(count: number, chance: Chance): Generator<Beat, never, undefined> {
  const beat = beatsBy(chance);
  for (let last = NaN, before = NaN; ;) {
    yield beat('gap');
    const all = Array.from({ length: count }, (_, i) => i), free = all.filter((one) => one !== last && one !== before && !(Math.abs(last - before) === 1 && one === last + last - before)), some = free.length > 0 ? free : all, who = some[Math.floor(chance() * some.length)] ?? 0;
    yield { ...beat('blink', 'blink'), who };
    before = last; last = who;
  }
}
