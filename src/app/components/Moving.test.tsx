/** The animal that moves, on the land, in the camera and in the picture. jsdom has no canvas, so what is drawn is read off the frame's name. */
import '@testing-library/jest-dom/vitest';
import { readFileSync } from 'node:fs';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Kind, PlaceId } from '@game/content';
import { newGame } from '@game/newGame';
import { momentsOf } from '@game/photo';
import type { Settings } from '@progress/profile';
import { DIP, dipOf, POST, TAIL } from '@render/layout';
import { App } from '../App';
import { GRACE, STAYS, type Camera } from '../camera';
import { StageStub, store, stubMedia, stubPhone } from '../drive.testkit';
import { Game } from '../Game';
import { roomOf, type Moving, type Strip } from '../moving';
import { offline } from '../offline';
import { poseOf } from '../wild';

const numbers = JSON.parse(readFileSync('design/art/moving-fantail-strip.json', 'utf8')) as Strip, bird: Moving = { kind: 'fantail', numbers, cells: {} as CanvasImageSource, ground: {} as CanvasImageSource, room: roomOf(numbers) };
const net = vi.hoisted(() => ({ here: true, taken: false, asked: [] as string[], drawn: 0 }));
vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
vi.mock('../wild', async (load) => ({ ...await load<typeof import('../wild')>(), fetchWild: () => Promise.resolve() }));
vi.mock('../moving', async (load) => ({ ...await load<typeof import('../moving')>(), movingOf: (kind: string) => (net.here && !net.taken && kind === 'fantail' ? bird : null), wantMoving: (kind: string) => (net.here && !net.taken && kind === 'fantail' ? bird : null), fetchMoving: (kind: string) => { net.asked.push(kind); net.taken = false; return Promise.resolve(net.here); } }));
let clock = 0, frames: FrameRequestCallback[] = [];
beforeEach(() => {
  stubMedia(); net.here = true; net.taken = true; net.asked = []; net.drawn = 0; frames = []; clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((next) => frames.push(next)); vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => { frames[id - 1] = () => undefined; });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect: () => undefined, drawImage: () => { net.drawn += 1; } } as never);
});
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
const tap = (testid: string): void => { clock += 600; fireEvent.click(screen.getByTestId(testid)); }, canvas = (): HTMLCanvasElement | null => document.querySelector('canvas[data-frame]'), frame = (): string => canvas()?.dataset['frame'] ?? '';
const look = (): void => { act(() => { const now = frames; frames = []; for (const next of now) next(clock); }); };
const pass = (seconds: number): void => { const [on] = StageStub.last.onFrame.mock.calls[0] as [(seconds: number) => void]; act(() => { for (let left = seconds; left > 1e-6; left -= 0.05) on(Math.min(0.05, left)); }); look(); };
async function met(seed: number, settings: Partial<Settings> = {}, kind: Kind = 'fantail', place: PlaceId = 'gisborne'): Promise<Game> {
  const run = newGame(5, undefined, place); run.season = 1; run.wild.visit = { kind, seed };
  const kept = store({ run, settings: { ...store().profile().settings, calm: false, ...settings } }), game = new Game(kept); render(<App game={game} />); await screen.findByTestId('start'); tap('continue'); return game;
}
const SEEDS = Array.from({ length: 5_000 }, (_, i) => i), seedOf = (will: (moments: ReturnType<typeof momentsOf>) => boolean): number => SEEDS.find((seed) => will(momentsOf(seed))) ?? -1;
const turns = seedOf(([a, b]) => a !== undefined && b !== undefined && a.whole && !b.whole && poseOf(a) === 'face' && poseOf(b) === 'away'), swing = (): string => document.querySelector<HTMLElement>('.swing')?.style.transform ?? '';

describe('an animal that moves', () => {
  it('sits on the land, moves now and then, and is still under a card', async () => {
    await met(3); expect(screen.getByTestId('visitor').querySelector('img.wild')).toBeNull(); expect(frame()).toBe('face'); cleanup();
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }); render(<App game={await met(3)} />); const seen = new Set<string>(); for (let i = 0; i < 400; i += 1) { vi.advanceTimersByTime(75); seen.add(frame()); }
    expect(seen.size).toBeGreaterThan(3); for (const one of seen) expect(one.split(':')[0]).toBe('face');
  });
  it('is drawn only when its frame is another', async () => { await met(turns); tap('visitor'); tap('aim'); const before = net.drawn; look(); look(); look(); expect(net.drawn).toBe(before); });
  it('goes over from one moment to the next, while the camera swings', async () => {
    await met(turns); tap('visitor'); tap('aim'); expect(frame()).toBe('face'); expect(swing()).toBe('translateX(0%)'); expect(document.querySelector('.view')).toHaveClass('living');
    pass(STAYS); pass(0.16); expect(frame()).toMatch(/^face>away:/); const some = Math.abs(Number(/-?[\d.]+/.exec(swing())?.[0])); expect(some).toBeGreaterThan(0); expect(some).toBeLessThan(50);
    pass(1); expect(frame().split(':')[0]).toBe('away'); expect(swing()).toMatch(/translateX\(-?50%\)/);
  });
  it('is in the picture as it was seen at the tap', async () => {
    await met(turns); tap('visitor'); tap('aim'); pass(STAYS + 0.01); pass(GRACE + 0.01); const seen = frame(); expect(seen).toMatch(/^face>away:/); tap('shoot'); expect(screen.getByRole('dialog', { name: 'The picture' })).toBeVisible(); expect(frame()).toBe(seen); expect(swing()).toMatch(/translateX\(-?50%\)/); expect(document.querySelector('.view')).toHaveAttribute('data-whole', 'false');
    pass(3); expect(frame()).toBe(seen);
  });
  it('is in the picture as it was before, where the tap was meant for that', async () => { await met(turns); tap('visitor'); tap('aim'); pass(STAYS + 0.1); tap('shoot'); expect(frame()).toBe('face'); expect(swing()).toBe('translateX(0%)'); expect(document.querySelector('.view')).toHaveAttribute('data-whole', 'true'); });
  it('stands still one moment at a time, and moves again from the one that is here', async () => {
    await met(turns); tap('visitor'); tap('aim'); pass(STAYS + 0.1); tap('still'); expect(canvas()).toBeNull(); expect(document.querySelector('.view img.wild')).toHaveAttribute('src', expect.stringContaining('wild-fantail-away')); expect(document.querySelector('.view')).not.toHaveClass('living');
    tap('still'); expect(frame()).toBe('away'); expect(swing()).toMatch(/translateX\(-?50%\)/);
  });
  it.each([['calm', { calm: true }], ['one moment at a time', { patient: true }]] as const)('is the still in the camera of whoever has %s on', async (_, settings) => { await met(turns, settings); tap('visitor'); tap('aim'); expect(document.querySelector('.view canvas')).toBeNull(); expect(document.querySelector('.view img.wild')).toBeInTheDocument(); tap('shoot'); expect(document.querySelector('.view canvas')).toBeNull(); });
  it('stands still once the phone asks for less movement with the camera open, and runs again in stills for whoever lets it', async () => {
    const phone = stubPhone(), game = await met(turns); tap('visitor'); tap('aim'); pass(0.5); expect(canvas()).not.toBeNull(); act(() => { phone(true); });
    const still = (): string | null => screen.getByTestId('still').getAttribute('aria-pressed'), moment = (): number => (game.visit as Camera).at; expect(document.querySelector('.view canvas')).toBeNull(); expect(document.querySelector('.view')).not.toHaveClass('living'); expect(still()).toBe('true'); pass(2 * STAYS); expect(moment()).toBe(0);
    // Another setting does not stop it a second time.
    tap('still'); act(() => { game.set({ large: true }); }); expect(still()).toBe('false'); pass(STAYS + 0.1); expect(moment()).toBe(1); expect(document.querySelector('.view canvas')).toBeNull(); act(() => { phone(false); }); expect(still()).toBe('false');
  });
  it('stands still once less movement is switched on in the game', async () => { const game = await met(turns); tap('visitor'); tap('aim'); act(() => { game.set({ calm: true }); }); expect(document.querySelector('.view canvas')).toBeNull(); expect((game.visit as Camera).still).toBe(true); });
  it('still stops for the phone after everything was forgotten by somebody who had it calm', async () => {
    const phone = stubPhone(), game = await met(turns, { calm: true }); act(() => { game.forget(); game.begin(); });
    const run = game.state; if (run === null) throw new Error('No orchard'); run.season = 1; run.wild.visit = { kind: 'fantail', seed: turns };
    act(() => { game.aim(); }); const camera = game.visit as Camera; expect([game.calm, camera.still]).toEqual([false, false]); act(() => { phone(true); }); expect(camera.still).toBe(true);
  });
  it('leaves a picture that is taken as it is when the phone asks for less movement', async () => { const phone = stubPhone(); await met(turns); tap('visitor'); tap('aim'); pass(STAYS + 0.01); pass(GRACE + 0.01); tap('shoot'); const seen = frame(); expect(seen).toMatch(/^face>away:/); act(() => { phone(true); }); expect(frame()).toBe(seen); });
  it('is the still on the land of whoever wants it calm, and nothing is fetched for that', async () => { const keep = vi.spyOn(offline, 'keepPlace'); await met(3, { calm: true }); expect(canvas()).toBeNull(); expect(screen.getByTestId('visitor').querySelector('img.wild')).toBeInTheDocument(); expect(net.asked).toEqual([]); expect(keep.mock.calls.filter(([place]) => place.startsWith('moving-'))).toEqual([]); });
  it('is the still while its strip is not here, and does not begin to move in the middle of a visit to the camera', async () => {
    net.here = false; await met(turns); expect(screen.getByTestId('visitor').querySelector('img.wild')).toBeInTheDocument(); tap('visitor'); tap('aim'); net.here = true; pass(STAYS + 0.1); expect(document.querySelector('.view canvas')).toBeNull(); expect(document.querySelector('.view img.wild')).toBeInTheDocument(); tap('shoot'); expect(document.querySelector('.view canvas')).toBeNull();
  });
  it('is fetched when it comes, before the others of its orchard, which are kept for later', async () => { const keep = vi.spyOn(offline, 'keepPlace'); await met(3); expect(net.asked).toEqual(['fantail']); const kept = keep.mock.calls.map(([place]) => place).filter((place) => place.startsWith('moving-')); expect(kept[0]).toBe('moving-fantail'); expect(kept).not.toContain('moving-kangaroo'); });
  it('is fetched again once another has taken its place at hand, but not on the evening away of that one, and not where it cannot be had', async () => {
    const game = await met(3); expect(net.asked).toEqual(['fantail']); act(() => { game.go('farm'); }); expect(net.asked).toHaveLength(1);
    net.taken = true; const away = { on: { chosen: null, focused: null } } as never; game.evening = away; act(() => { game.go('ground'); }); expect(net.asked).toHaveLength(1);
    game.evening = null; await act(async () => { game.go('farm'); await Promise.resolve(); }); expect(net.asked).toHaveLength(2); expect(canvas()).not.toBeNull();
    cleanup(); net.asked = []; net.here = false; const none = await met(3); for (const tab of ['farm', 'ground', 'bank'] as const) await act(async () => { none.go(tab); await Promise.resolve(); }); expect(net.asked).toHaveLength(1);
  });
  it.each([1, 2, 3])('is drawn on the land in the pixels of a screen with %i to a point, never to less than a third in one step, and again once that changes', async (dense) => {
    const steps: number[] = []; vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(50); vi.stubGlobal('devicePixelRatio', dense);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ clearRect: () => undefined, drawImage: (from: unknown, ...at: number[]) => { if (from instanceof HTMLCanvasElement) steps.push(from.width / (at[2] ?? 0)); } } as never);
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }); await met(3);
    const wide = (): number[] => [canvas()?.width ?? 0, parseFloat(canvas()?.style.width ?? '') * window.devicePixelRatio], [, , room] = bird.room;
    const now = Math.round(room * 50 * dense / numbers.size); expect(wide()).toEqual([now, now]); expect(steps.length).toBeGreaterThan(0); expect(Math.max(...steps)).toBeLessThan(3); expect(steps.reduce((all, one) => all * one, 1)).toBeCloseTo(room / now, 5);
    vi.stubGlobal('devicePixelRatio', dense + 1); act(() => { vi.advanceTimersByTime(75); }); const then = Math.round(room * 50 * (dense + 1) / numbers.size); expect(wide()).toEqual([then, expect.closeTo(then, 5)]);
  });
  it.each([['canterbury', 'harrier', 0, 0], ['gisborne', 'pukeko', dipOf(0.86), 0], ['plenty', 'pukeko', DIP, 0], ['plenty', 'weka', DIP, 0], ['plenty', 'tui', POST.drop, 0], ['manjimup', 'kangaroo', TAIL.kangaroo.down, TAIL.kangaroo.right], ['manjimup', 'quenda', TAIL.quenda.down, TAIL.quenda.right], ['manjimup', 'kingfisher', dipOf(0.86), 0]] as const)('stands on the land as that is drawn at %s: %s', async (place, kind, down, right) => {
    net.here = false; await met(3, {}, kind, place);
    const { top, bottom, left, right: aside } = (screen.getByTestId('visitor').querySelector('.wild')?.parentElement as HTMLElement).style; expect([top, bottom, left, aside].map(parseFloat)).toEqual([down, 0 - down, right, 0 - right].map((to) => expect.closeTo(to, 5) as number));
  });
});
