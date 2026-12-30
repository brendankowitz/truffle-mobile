/** Three players for the hunt of a day. None of them hurries, and all lift gently. */
import { DAILY, dailyHunt, fieldDone, totalOf } from '@game/daily';
import { FIELD, GENTLE, praise, pull, stepHunt, type Hunt, type Spot } from '@game/hunt';

/** Where to lead the dog next. It is asked on every tick on which the dog can be led. */
type Lead = (hunt: Hunt) => Spot;
const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.y - b.y);
/** To and fro in rows so far apart, from the gate up, and then again from the gate. */
function rows(gap: number): (dog: Spot) => Spot {
  let right = true, y = FIELD.h - 10;
  return (dog) => { if (apart(dog, { x: right ? FIELD.w - 8 : 8, y }) < 2) { right = !right; y = y - gap < 8 ? FIELD.h - 10 : y - gap; } return { x: right ? FIELD.w - 8 : 8, y }; };
}
const PLAYERS = {
  /** Walks to and fro, and looks at nothing. */
  walks: (gap: number): Lead => { const next = rows(gap); return ({ dog }) => next(dog); },
  /**
   * Follows the signs, roughly. It sees what a player sees: that the dog sniffs, and whether it goes slower than a moment ago.
   * While that gets better it goes straight on, and where it gets worse it turns. After four seconds of that it goes back to its rows for a while.
   */
  reads: (gap: number): Lead => {
    const next = rows(gap), paces: number[] = []; let last: Spot | null = null, way: Spot | null = null, spent = 0, rest = 0, held = 0;
    return ({ dog }) => {
      paces.push(last === null ? 1 : apart(last, dog)); last = { x: dog.x, y: dog.y };
      if (dog.mood !== 'sniff' || rest > 0) { rest = Math.max(0, rest - 1); way = null; spent = 0; return next(dog); }
      way ??= { x: dog.dx, y: dog.dy }; spent += 1; held += 1;
      if (spent > 120) rest = 60;
      if (held > 10 && (paces.at(-1) ?? 0) > (paces.at(-9) ?? 0) + 0.005) { way = { x: -way.y, y: way.x }; held = 0; }
      return { x: dog.x + way.x * 20, y: dog.y + way.y * 20 };
    };
  },
  /** Knows where they lie, as on a second try. */
  knows: (): Lead => ({ dog, truffles }) => truffles.filter(({ found }) => !found).reduce<Spot>((best, one) => (apart(dog, one) < apart(dog, best) ? one : best), { x: 1e4, y: 1e4 }),
};
export type DailyPlayer = keyof typeof PLAYERS;
export interface Outing { readonly finds: number; readonly share: number; /** Leading, without the praise and the lifting. */ readonly seconds: number }
/** The whole day of a player. */
export function hunts(who: DailyPlayer, day: number, gap = 24): Outing {
  let ticks = 0;
  const fields = Array.from({ length: DAILY.fields }, (_, field) => {
    const hunt = dailyHunt(day, field), lead = PLAYERS[who](gap);
    for (let guard = 0; !hunt.over; guard += 1) {
      if (guard > 20_000) throw new Error(`Day ${day}, field ${field}: ${who} never ends`);
      if (hunt.lift !== null) pull(hunt, GENTLE); else if (hunt.dog.mood === 'sit') praise(hunt); else { stepHunt(hunt, lead(hunt)); ticks += 1; }
    }
    return fieldDone(hunt);
  });
  return { finds: fields.reduce((all, { grades }) => all + grades.length, 0), share: totalOf({ fields }).share, seconds: ticks / 30 };
}
