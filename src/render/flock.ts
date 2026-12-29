/** Where the two sheep are on their place, by the time alone. Apart from Pixi, so that it can be tested. */
/** How far a sheep goes with each picture, in blocks along the strip, or its feet would slide, and how long each is shown. */
export const STEP = 0.03, FRAME = 0.22;
/** How many pictures one walk takes, how long they graze in between, and how much later the second one sets out, in seconds. */
const STEPS = 8, STAY = 11, LAG = 1.2, WALK = STEPS * FRAME, HALF_ROUND = WALK + LAG + STAY;
/** Where each is before it walks up to the right. The trough is on the other side of the middle. */
const FROM = [-0.72, -0.36] as const;
export interface Sheep { readonly picture: string; /** From the middle of the place, in blocks along the strip. */ readonly along: number }
/** Whoever is ahead sets out first, so that they never meet. */
export function sheepAt(which: 0 | 1, time: number): Sheep {
  const round = time % (2 * HALF_ROUND), back = round >= HALF_ROUND, at = round % HALF_ROUND, set = STAY + ((which === 1) === back ? LAG : 0), gone = at < set ? 0 : Math.min(STEPS, Math.floor((at - set) / FRAME)), walks = at >= set && gone < STEPS;
  const right = walks ? !back : gone === STEPS ? !back : back, on = back ? STEPS - gone : gone, way = right ? 'right' : 'left';
  // Now and then one looks up.
  const pose = (time + which * 5) % 9 < 2.5 ? 'stand' : 'graze';
  return { picture: walks ? `farm-sheep-walk-${way}-${(gone % 4) + 1}` : `farm-sheep-${pose}-${way}`, along: FROM[which] + on * STEP };
}
