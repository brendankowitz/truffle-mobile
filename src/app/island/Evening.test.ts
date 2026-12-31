import { beforeEach, describe, expect, it, vi } from 'vitest';
import { answerOf, basketsOf, dig, goOn, ISLAND, isDone, lift, newEvening, NOWHERE, seen, spokenOf, type Evening as Played, type Island } from '@game/island';
import { BLOCKS } from '@game/content';
import { marksOf, momentsOf, worthOf } from '@game/photo';
import type { FarPhoto } from '@game/state';
import type { Stage } from '@render/Stage';
import type { Sight } from '@render/Island';
import type { CueName } from '../audio/cues';
import { Evening, LOOKS_UP, SAYS } from './Evening';

const net = vi.hoisted(() => ({ down: false }));
vi.mock('../wild', () => ({ fetchWild: () => (net.down ? Promise.reject(new Error('no net')) : Promise.resolve()) }));

const SEED = 7;
let calm = false, photo: FarPhoto | undefined;
let kept: Island, sights: Sight[], cues: CueName[], left: number, opens: () => Promise<void>, closed: number;
const make = (): Evening => new Evening({ stage: { openEvening: () => opens(), closeHunt: () => { closed += 1; }, drawEvening: (sight: Sight) => { sights.push(sight); } } as unknown as Stage, who: 'mudge', name: 'Mudge', calm: () => calm, patient: () => false, best: () => photo, photo: (one) => { photo = one; }, changed: () => undefined, sound: (cue) => { cues.push(cue); }, seed: () => SEED, kept: () => kept, keep: (island) => { kept = island; }, leave: () => { left += 1; } });
beforeEach(() => { net.down = false; calm = false; photo = undefined; kept = NOWHERE; sights = []; cues = []; left = 0; closed = 0; opens = () => Promise.resolve(); });
const walk = async (evening = make()): Promise<Evening> => { await evening.lookAround(); evening.read(null); return evening; };
const wait = (evening: Evening, seconds: number): void => { for (let past = 0; past < seconds; past += 0.05) evening.frame(0.05); };
const now = (): Played => { if (kept.evening === null) throw new Error('No evening'); return kept.evening; };
/** Where something lies that is still in the ground, which the player can't know, and where nothing does. */
const lies = (evening: Played, field = evening.digs.length - 1): number[] => { let over = evening; while (!seen(over).over) over = (seen(over).lifting !== null ? lift(over, false) : dig(over, Array.from({ length: BLOCKS }, (_, at) => at).find((at) => seen(over).holes.every((hole) => hole.at !== at)) ?? 0)); return (answerOf(over, field) ?? []).map(({ at }) => at).filter((at) => seen(evening).holes.every((hole) => hole.at !== at)); };
const bare = (evening: Played): number => Array.from({ length: BLOCKS }, (_, at) => at).find((at) => !lies(evening).includes(at) && seen(evening).holes.every((hole) => hole.at !== at)) ?? -1;
const digAt = (evening: Evening, at: number): void => { evening.tap(at); evening.dig(); };
/** Only until it is out. */
const out = (evening: Evening): void => { evening.ease(); while (evening.up !== null) evening.frame(0.05); };
const raise = (evening: Evening): void => { evening.ease(); wait(evening, 3); };

describe('an evening', () => {
  it('begins with a page, then the pictures come, and the first field says what is new', async () => {
    const evening = make(); expect(evening.step).toBe('arrival'); expect(kept.evening).toBeNull();
    await evening.lookAround(); expect(evening.step).toBe('field'); expect(evening.page).toBe('new'); expect(now()).toEqual(newEvening(SEED));
  });
  it('stays at its page where the pictures do not come, begins nothing, and can be tried again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined); opens = () => Promise.reject(new Error('no net'));
    const evening = make(); await evening.lookAround(); expect([evening.step, evening.arrival, closed]).toEqual(['arrival', 'missing', 1]); expect(kept).toEqual(NOWHERE);
    opens = () => Promise.resolve(); await evening.lookAround(); expect(evening.step).toBe('field');
  });
  it('does not begin for whoever has gone back before the pictures were there', async () => {
    let come = (): void => undefined; opens = () => new Promise((done) => { come = done; });
    const evening = make(), coming = evening.lookAround(); evening.leave(); come(); await coming; expect([evening.step, left]).toEqual(['arrival', 1]); expect(kept).toEqual(NOWHERE);
  });
  it('is played to its end, field by field, and is then put away with what it brought', async () => {
    const evening = await walk();
    for (let field = 0; field < ISLAND.fields; field += 1) {
      evening.read(null);
      for (let digs = 0; digs < ISLAND.digs && evening.seen?.over !== true; digs += 1) { digAt(evening, lies(now())[0] ?? -1); if (evening.up !== null) raise(evening); evening.skip(); }
      evening.goOn();
    }
    expect(evening.step).toBe('end'); expect(kept.evening).toBeNull(); expect(kept.evenings).toBe(1);
    const { over } = evening; if (over === null) throw new Error('Nothing to read'); expect(isDone(over)).toBe(true); expect(kept.best).toBe(basketsOf(over).you); expect(evening.baskets).toEqual({ you: basketsOf(over).you, ferris: basketsOf(over).ferris });
    await evening.lookAround(); expect([evening.step, evening.over]).toEqual(['field', null]); expect(now().digs).toEqual([[]]);
  });
});
describe('a dig', () => {
  it('takes a tap on a patch and one on the button, and a second tap on the patch lets go of it', async () => {
    const evening = await walk(); evening.dig(); expect(now().digs).toEqual([[]]);
    evening.tap(4); expect(evening.canDig).toBe(true); evening.tap(4); expect(evening.chosen).toBeNull(); evening.tap(4); evening.tap(null); expect(evening.chosen).toBeNull();
  });
  it('is kept with Ferris’s before he is shown, and nothing on the screen gives his away', async () => {
    const evening = await walk(), at = bare(now()); digAt(evening, at);
    const his = seen(now()).holes[1]; expect(his?.by).toBe('ferris'); expect(evening.waiting).toBe(true); expect(evening.mine?.truffle).toBe(false); expect(evening.his).toBeNull();
    wait(evening, LOOKS_UP - 0.2); expect(sights.every(({ seen: { holes } }) => holes.length < 2)).toBe(true); expect(evening.baskets.ferris).toBe(0);
    wait(evening, 0.4); expect(sights.at(-1)?.seen.holes[1]).toEqual(his); expect(evening.his).toEqual(his); expect(evening.waiting).toBe(false);
  });
  it('has his truffle in his basket only when he is shown', async () => {
    let found = 0;
    for (let seed = 1; seed < 60 && found < 3; seed += 1) {
      kept = { ...NOWHERE, evening: newEvening(seed) }; const at = bare(now()), then = dig(now(), at); if (basketsOf(then).ferris === 0) continue;
      found += 1; const evening = await walk(); digAt(evening, at); expect(evening.baskets.ferris).toBe(0); expect(evening.seen?.left).toBe(3); evening.tap(2); expect(evening.waiting).toBe(false); expect(evening.baskets.ferris).toBe(1); expect(evening.chosen).toBeNull();
    }
    expect(found).toBe(3);
  });
  it('is not possible while he looks about, nor on a hole', async () => {
    const evening = await walk(), at = bare(now()); digAt(evening, at); const was = now(); evening.dig(); expect(now()).toBe(was);
    evening.skip(); evening.tap(at); expect(evening.canDig).toBe(false); evening.dig(); expect(now()).toBe(was);
  });
  it('goes on after somebody has left in the middle of his turn, with the same holes', async () => {
    const evening = await walk(); digAt(evening, bare(now())); const was = now(); evening.leave();
    const again = await walk(); expect(now()).toBe(was); expect([again.waiting, again.page]).toEqual([false, null]); expect(again.seen).toEqual(seen(was));
  });
  it('does not go on to the next field before his last dig has been shown', async () => {
    const evening = await walk(); for (let digs = 0; digs < ISLAND.digs; digs += 1) { evening.skip(); digAt(evening, bare(now())); }
    const was = now(); expect(seen(was).over).toBe(true); expect([evening.waiting, evening.seen?.over]).toEqual([true, false]); evening.goOn(); expect(now()).toBe(was); evening.skip(); evening.goOn(); expect(now().digs).toHaveLength(2);
  });
  it('waits with his turn while the rules are read', async () => {
    const evening = await walk(); digAt(evening, bare(now())); evening.read('all'); wait(evening, 5); expect(evening.waiting).toBe(true); evening.read(null); wait(evening, 2); expect(evening.waiting).toBe(false);
  });
});
it('shows with a chosen patch what its signs speak of, and nothing more once it is let go', async () => {
  const evening = await walk(), ring = seen(now()).rings[0] ?? 0; evening.tap(ring); wait(evening, 0.1); expect(sights.at(-1)?.spoken).toEqual(spokenOf(seen(now()), ring, 0)); expect(sights.at(-1)?.spoken.length).toBeGreaterThan(2); evening.tap(ring); wait(evening, 0.1); expect(sights.at(-1)?.spoken).toEqual([]);
});
describe('a truffle', () => {
  it('leaves time to read what Ferris says of it, and a tap still skips that', async () => {
    const evening = await walk(); digAt(evening, lies(now())[0] ?? -1); out(evening); expect(evening.waiting).toBe(true);
    wait(evening, SAYS - 0.2); expect(evening.waiting).toBe(true); wait(evening, 0.3); expect(evening.waiting).toBe(false);
    digAt(evening, lies(now())[0] ?? -1); out(evening); evening.tap(null); expect(evening.waiting).toBe(false);
  });
  const found = async (): Promise<Evening> => { const evening = await walk(); digAt(evening, lies(now())[0] ?? -1); return evening; };
  it('has to be lifted before it is in the basket and before Ferris digs', async () => {
    const evening = await found(); expect(evening.up).toEqual({ up: 0, nicks: 0, calm: 0 }); wait(evening, 5); expect([evening.waiting, evening.baskets.you]).toEqual([false, 0]);
    raise(evening); expect([evening.up, evening.baskets.you]).toEqual([null, 1]); expect(now().digs[0]?.[0]?.torn).toBe(false); expect(cues).toContain('lift');
  });
  it('comes back to be lifted again to whoever left meanwhile, and no page lies over it', async () => { await found(); const again = make(); await again.lookAround(); expect(again.up).toEqual({ up: 0, nicks: 0, calm: 0 }); expect(again.page).toBeNull(); });
  it('is torn by three jerks, as in the mark of the Daily Hunt, and not by two', async () => {
    for (const jerks of [2, 3]) {
      kept = NOWHERE; const evening = await found();
      for (let i = 0; i < jerks; i += 1) { evening.pull(0.2, performance.now() - 1, performance.now()); evening.frame(0.034); wait(evening, 0.6); evening.dropPull(); }
      expect(evening.up?.nicks).toBe(jerks); raise(evening); expect(now().digs[0]?.[0]?.torn).toBe(jerks === 3);
    }
  });
  it('does not come up by itself after the one before was lifted by the button', async () => {
    const evening = await found(); raise(evening); evening.skip(); const next = lies(now())[0]; if (next === undefined) throw new Error('None left'); digAt(evening, next); wait(evening, 2); expect(evening.up?.up).toBe(0);
  });
});
it('shows the answer once a field is over, and the gust on the last field only', async () => {
  kept = { ...NOWHERE, evening: newEvening(3) }; const evening = await walk();
  for (let digs = 0; digs < ISLAND.digs && evening.seen?.over !== true; digs += 1) { digAt(evening, bare(now())); wait(evening, 0.1); expect(sights.at(-1)?.answer).toBeNull(); evening.skip(); }
  evening.frame(0.05); expect(sights.at(-1)?.answer).toEqual(answerOf(now())); expect(sights.at(-1)?.gust).toBe(false);
  kept = { ...NOWHERE, evening: goOn({ ...now(), digs: [now().digs[0] ?? [], now().digs[0] ?? []] }) }; (await walk()).frame(0.05); expect(sights.at(-1)?.gust).toBe(kept.evening?.digs.length === 3);
});

describe('the puffin', () => {
  /** An evening at its end, with nothing found. */
  const ended = async (): Promise<Evening> => { const evening = await walk(); for (let field = 0; field < ISLAND.fields; field += 1) { evening.read(null); while (evening.seen?.over !== true) { digAt(evening, bare(now())); evening.skip(); } evening.goOn(); } expect(evening.step).toBe('end'); return evening; };
  it('comes once an evening, at its end, and its picture is kept', async () => {
    const evening = await walk(); await Promise.resolve(); expect(evening.bird).toBe(false); evening.aim(); expect(evening.camera).toBeNull();
    const over = await ended(); expect(over.bird).toBe(true); over.aim(); expect([over.bird, over.camera?.still]).toEqual([false, false]); const seed = over.camera?.seed ?? 0; over.shoot();
    expect(over.camera?.taken).toMatchObject({ why: 'taken', paid: 0, known: false }); const marks = marksOf(seed, { nearer: null, at: 0 }); expect(photo).toEqual({ seed, at: 0, close: false, place: null, marks: marks === null ? -1 : worthOf(marks) }); expect(over.better).toBe(true);
    over.shoot(); over.nearer(); expect(over.camera?.taken?.shot).toEqual({ nearer: null, at: 0 }); over.leaveCamera(); expect([over.camera, over.bird, over.step]).toEqual([null, false, 'end']); over.aim(); expect(over.camera).toBeNull();
    await over.lookAround(); expect(over.bird).toBe(false); expect(now().digs).toEqual([[]]);
  });
  it('says of a picture that is no better that the other one stays', async () => { photo = { marks: 4, seed: 1, at: 0, close: true, place: null }; const over = await ended(); over.aim(); over.shoot(); expect([over.better, over.camera?.taken?.known]).toEqual([false, true]); });
  it('goes when it has been watched for too long, with moments that run by themselves or one at a time', async () => {
    const over = await ended(); over.aim(); wait(over, 1); expect(over.camera?.at).toBe(0); wait(over, 60); expect(over.camera?.taken).toMatchObject({ why: 'late', marks: null }); expect(photo).toBeUndefined();
    calm = true; const slow = await ended(); slow.aim(); wait(slow, 60); expect([slow.camera?.still, slow.camera?.at]).toEqual([true, 0]); for (let i = 0; i < 99 && slow.camera?.taken === null; i += 1) slow.waitMoment(); expect(slow.camera?.taken?.why).toBe('late');
  });
  it('is off when somebody steps nearer while it looks up', async () => {
    calm = true; const over = await ended(); over.aim(); const { camera } = over, wary = momentsOf(camera?.seed ?? 0).findIndex((one) => one.wary); expect(wary).toBeGreaterThanOrEqual(0); for (let i = 0; i < wary; i += 1) over.waitMoment();
    over.nearer(); expect(over.camera?.taken).toMatchObject({ why: 'scared', marks: null }); expect(photo).toBeUndefined();
  });
  it('stays away where its pictures do not come, and nobody hears of it', async () => { net.down = true; const over = await ended(); await Promise.resolve(); expect(over.bird).toBe(false); over.aim(); expect(over.camera).toBeNull(); });
});
