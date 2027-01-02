import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PHOTO } from '@game/content';
import { marksOf, momentsOf, type Moment } from '@game/photo';
import { Camera, GRACE, STAYS, type Sitter } from './camera';
import { canMove, fetchMoving, frameOf, LONGEST, movingOf, printOf, restingOf, roomOf, sideOf, sightOf, wayOf, type Moving, type Strip } from './moving';
import { POSES, poseOf, type Pose } from './wild';

const KINDS = readdirSync('design/art').flatMap((name) => /^moving-([a-z]+)-strip\.json$/.exec(name)?.[1] ?? []) as Sitter[];
const numbersIn = (kind: Sitter): Strip => JSON.parse(readFileSync(`design/art/moving-${kind}-strip.json`, 'utf8')) as Strip;
const moving = (kind: Sitter): Moving => { const numbers = numbersIn(kind); return { kind, numbers, cells: {} as CanvasImageSource, ground: {} as CanvasImageSource, room: roomOf(numbers) }; };
const SEEDS = Array.from({ length: 120 }, (_, i) => i * 31 + 7), run = (camera: Camera, seconds: number): void => { for (let left = seconds; left > 1e-6; left -= 1 / 60) camera.tick(Math.min(left, 1 / 60)); };

describe.each(KINDS)('the strip of the %s', (kind) => {
  const strip = numbersIn(kind), file = readFileSync(`design/art/moving-${kind}-strip.webp`), sheet = { w: file.readUIntLE(24, 3) + 1, h: file.readUIntLE(27, 3) + 1 };
  it('has every frame that it speaks of, inside its picture', () => {
    for (const pose of POSES) { expect(strip.frames[pose], pose).toBeDefined(); for (const small of strip.rests[pose].small) for (const [frame, n] of small) { expect(strip.frames[frame], frame).toBeDefined(); expect(n).toBeGreaterThan(0); } }
    for (const frame of Object.values(strip.ways).flat()) expect(strip.frames[frame], frame).toBeDefined();
    for (const [x, y, w, h] of Object.values(strip.frames).flat()) { expect(Math.min(x, y)).toBeGreaterThanOrEqual(0); expect(x + w).toBeLessThanOrEqual(sheet.w); expect(y + h).toBeLessThanOrEqual(sheet.h); }
  });
  it('leads from every pose to every other, in half a second at most, and back the same way', () => {
    for (const from of POSES) for (const to of POSES) {
      const way = wayOf(strip, from, to); if (from === to) { expect(way).toEqual([]); continue; }
      expect(way.length, `${from}>${to}`).toBeGreaterThan(0); expect(way.length).toBeLessThanOrEqual(LONGEST); expect([...wayOf(strip, to, from)].reverse()).toHaveLength(way.length);
    }
    expect(wayOf(strip, 'away', 'face')).toEqual([...wayOf(strip, 'face', 'away')].reverse());
  });
  it('stands in the pose of the moment between its small movements, and again before the next moment comes, so that nothing jumps', () => {
    for (const seed of SEEDS) { const moments = momentsOf(seed); for (let at = 1; at < PHOTO.moments; at += 1) {
      const pose = poseOf(moments[at] ?? { facing: true, doing: false, wary: false }), seen = Array.from({ length: Math.floor(STAYS / strip.tick + 1e-6) }, (_, i) => frameOf(strip, moments, at - 1, at, (i + 0.5) * strip.tick)), way = wayOf(strip, poseOf(moments[at - 1] ?? { facing: true, doing: false, wary: false }), pose);
      expect(seen.slice(0, way.length)).toEqual(way); for (const frame of seen.slice(way.length)) expect(frame.split(':')[0]).toBe(pose);
      expect(seen[way.length]).toBe(pose); expect(frameOf(strip, moments, at - 1, at, STAYS + 0.01)).toBe(pose);
    } }
  });
  it('makes some small movement in every moment, whatever it comes from and however long it pauses first', () => {
    const momentIn = (pose: Pose): Moment => ({ facing: !pose.startsWith('away'), doing: pose.endsWith('doing'), wary: pose === 'wary', whole: true }), hung: string[] = [];
    for (const from of POSES) for (const to of POSES) for (const turn of [0, 1, 2, 3]) {
      const moments = Array.from({ length: PHOTO.moments }, (_, i) => momentIn(i < turn + 1 ? from : to)), way = wayOf(strip, from, to).length; expect([poseOf(momentIn(from)), poseOf(momentIn(to))]).toEqual([from, to]);
      const seen = Array.from({ length: Math.floor(STAYS / strip.tick + 1e-6) - way }, (_, i) => frameOf(strip, moments, turn, turn + 1, (way + i + 0.5) * strip.tick)); if (new Set(seen).size === 1) hung.push(`${from}>${to}, turn ${turn}`);
    }
    expect(hung).toEqual([]);
  });
  it('is more than half way there when a tap begins to count for the new moment', () => { for (const from of POSES) for (const to of POSES) if (from !== to) { const way = wayOf(strip, from, to); expect(Math.floor(GRACE / strip.tick + 1e-6) + 1, `${from}>${to}`).toBeGreaterThan(way.length / 2); } });
  it('mostly sits still on the land, and moves a little every few seconds', () => {
    const steps = Array.from({ length: 4000 }, (_, i) => restingOf(strip, i * strip.tick + 0.001, 41)), still = steps.filter((frame) => frame === 'face').length / steps.length; expect(still).toBeGreaterThan(0.8); expect(still).toBeLessThan(1);
    expect(new Set(steps.map((frame) => frame.split(':')[0]))).toEqual(new Set(['face'])); expect(restingOf(strip, 0, 59)).toBe('face');
    let quiet = 0, longest = 0; for (const frame of steps) { quiet = frame === 'face' ? quiet + 1 : 0; longest = Math.max(longest, quiet); } expect(longest * strip.tick).toBeLessThan(10);
  });
});

describe('what the camera sees', () => {
  const kind: Sitter = 'kangaroo', ready = moving(kind), { numbers } = ready;
  it('is the moment of the rules at every time from which a tap counts for it', () => {
    for (const seed of SEEDS) { const camera = new Camera(kind, seed, false, ready); for (let i = 0; i < PHOTO.moments * STAYS * 60 - 30; i += 1) {
      camera.tick(1 / 60);
      const { frame, swing } = sightOf(ready, camera), pose = poseOf(camera.moment), { since, from } = camera.clock, way = wayOf(numbers, poseOf(camera.moments[from] ?? camera.moment), pose);
      if (since > LONGEST * numbers.tick) { expect(frame.split(':')[0]).toBe(pose); expect(Math.abs(swing)).toBeCloseTo(camera.moment.whole ? 0 : 1, 1); } else if (way.length > 0) expect([...way, pose]).toContain(frame.split(':')[0] === pose ? pose : frame);
      if (camera.meant === camera.at) expect(Math.abs(swing) < 0.5).toBe(camera.moment.whole);
    } }
  });
  it('is what the picture shows, and what the marks say of it', () => {
    for (const seed of SEEDS) for (const wait of [0.2, 1, STAYS + 0.1, STAYS + 0.4, 3 * STAYS + 0.3, 5 * STAYS + 1.1]) for (const closer of [false, true]) {
      const camera = new Camera(kind, seed, false, ready); run(camera, wait); if (closer && !camera.step()) continue;
      const shot = camera.shoot(), marks = marksOf(seed, shot), at = shot.at ?? 0, { frame } = sightOf(ready, camera), print = printOf(ready, camera, at), moment = camera.moments[at];
      if (marks === null || moment === undefined) throw new Error('no picture');
      expect([print.swing === 0, print.near === 1]).toEqual([marks.whole, marks.close]);
      if (at === camera.at) expect(print.frame).toBe(frame); else expect(print.frame).toBe(poseOf(moment));
    }
  });
  it('does not go back over a way when the moments run again from the one that is here', () => {
    for (const seed of SEEDS.slice(0, 20)) { const camera = new Camera(kind, seed, false, ready); run(camera, STAYS + 0.1); camera.hold(true); camera.hold(false); const { frame, swing } = sightOf(ready, camera); expect(frame.split(':')[0]).toBe(poseOf(camera.moment)); expect(Math.abs(swing)).toBe(camera.moment.whole ? 0 : 1); }
  });
  it('comes nearer over more than one frame, and stays there', () => { const camera = new Camera(kind, SEEDS.find((seed) => momentsOf(seed)[0]?.wary === false) ?? 0, false, ready); expect(sightOf(ready, camera).near).toBe(0); camera.step(); run(camera, 0.3); expect(sightOf(ready, camera).near).toBeCloseTo(0.5, 1); run(camera, 2); expect(sightOf(ready, camera).near).toBe(1); });
  it('comes nearer over as many frames after the moments were stopped and let run again', () => {
    const calm = SEEDS.find((seed) => momentsOf(seed)[0]?.wary === false) ?? 0, camera = new Camera(kind, calm, false, ready); run(camera, 0.2); camera.hold(true); camera.hold(false); run(camera, 0.2); camera.step(); expect(sightOf(ready, camera).near).toBe(0); run(camera, 0.3); expect(sightOf(ready, camera).near).toBeCloseTo(0.5, 1);
    camera.hold(true); camera.hold(false); expect(sightOf(ready, camera).near).toBe(1);
    const held = new Camera(kind, calm, true, ready); held.step(); held.hold(false); expect(sightOf(ready, held).near).toBe(1);
  });
  it('keeps one half of the animal beyond the same edge for as long as it is half out', () => {
    let runs = 0;
    for (const seed of SEEDS) { const moments = momentsOf(seed); for (let at = 1; at < moments.length; at += 1) if (moments[at]?.whole === false && moments[at - 1]?.whole === false) { runs += 1; expect(sideOf(moments, at)).toBe(sideOf(moments, at - 1)); } else expect(sideOf(moments, at)).toBe(at); }
    expect(runs).toBeGreaterThan(20);
  });
});

describe('the files of it', () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const picture = (): Promise<CanvasImageSource> => Promise.resolve({} as CanvasImageSource), from = (): Promise<Strip> => Promise.resolve(numbersIn('kangaroo'));
  it('are asked for once, and only the last animal is kept unpacked', async () => {
    const asked: string[] = [], look = (url: string): Promise<CanvasImageSource> => { asked.push(url); return picture(); };
    expect(movingOf('kangaroo')).toBeNull(); expect(await fetchMoving('kangaroo', look, from)).toBe(true); expect(asked).toHaveLength(2); expect(movingOf('kangaroo')?.room).toEqual(roomOf(numbersIn('kangaroo')));
    await fetchMoving('kangaroo', look, from); expect(asked).toHaveLength(2); expect(await fetchMoving('fantail', look, from)).toBe(true); expect([movingOf('kangaroo'), movingOf('fantail')?.kind]).toEqual([null, 'fantail']);
  });
  it.each([['a picture', () => Promise.reject(new Error('net')), from], ['the numbers', picture, () => Promise.reject(new Error('net'))]] as const)('leave the animal as it always was without %s', async (_, look, numbers) => { expect(await fetchMoving('kangaroo', look, numbers)).toBe(false); expect(movingOf('kangaroo')).toBeNull(); });
  it('are not asked for where a kind has none', async () => { expect(canMove('weka')).toBe(KINDS.includes('weka')); if (!canMove('weka')) { const look = vi.fn(picture); expect(await fetchMoving('weka', look, from)).toBe(false); expect(look).not.toHaveBeenCalled(); } });
});
