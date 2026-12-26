/** What a finger pulls is judged by how fast the finger was, however the page gets to hear of it. Real morning, real finger events, and pictures that come when the test says so. */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createElement, createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GENTLE, type Hunt } from '@game/hunt';
import { HuntView } from './components/HuntView';
import { reach, StageStub, store, stubMedia } from './drive.testkit';
import { Game } from './Game';

vi.mock('@render/Stage', async () => ({ Stage: (await import('./drive.testkit')).StageStub }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const run = reach((s) => s.phase === 'hunt'), PICTURE = 1000 / 60, REACH = 300, BOTTOM = 600;
interface Finger { readonly at: number; readonly y: number }
const ORDERS = ['moves first', 'moves first, into a picture of an old date', 'picture first', 'picture first, and the next one late too', 'two late pictures first'] as const;
type Order = (typeof ORDERS)[number];

/** A lift under way, its clock, and what the browser does to it. */
class Morning {
  now = 1000; y = BOTTOM; #waiting: Finger[] = [];
  readonly game: Game; readonly hunt: Hunt; readonly #singly: boolean;
  readonly #frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
  constructor(game: Game, singly: boolean) {
    const { outing } = game;
    if (outing === null) throw new Error('Nobody is out');
    this.game = game; this.hunt = outing.hunt; this.#singly = singly;
    vi.spyOn(performance, 'now').mockImplementation(() => this.now);
    this.picture(PICTURE); this.lift();
    render(createElement(HuntView, { game, outing, top: createRef<HTMLDivElement>(), bottom: createRef<HTMLDivElement>() }));
    // jsdom has none.
    screen.getByTestId('lift').setPointerCapture = () => undefined;
    this.send('pointerdown');
  }
  lift(): void { const [one] = this.hunt.truffles; if (one === undefined) throw new Error('There is nothing to lift'); this.hunt.at = one; this.hunt.lift = { up: 0, nicks: 0, calm: 0, dug: false }; }
  get up(): number { return this.hunt.lift?.up ?? 1; }
  get nicks(): number { return this.hunt.lift?.nicks ?? NaN; }
  picture(ms: number): void { this.#frame(Math.min(0.25, ms / 1000)); }
  send(type: string, made: readonly Finger[] = [{ at: this.now, y: this.y }]): void {
    const last = made.at(-1);
    if (last === undefined) return;
    const dated = ({ at, y }: Finger): Event => { const event = new MouseEvent(type, { bubbles: true }); Object.defineProperties(event, { clientY: { value: y }, timeStamp: { value: at } }); return event; }, event = dated(last);
    if (this.#singly) Object.defineProperty(event, 'getCoalescedEvents', { value: () => made.map(dated) });
    fireEvent(screen.getByTestId('lift'), event);
  }
  /** The finger goes on for a while at so many times GENTLE, sixty times a second, and nothing hears of it yet. */
  move(speed: number, ms: number): void { for (const end = this.now + ms - 1; this.now < end;) { this.now += PICTURE; this.y -= speed * GENTLE * REACH * PICTURE / (1000 / 30); if (speed > 0) this.#waiting.push({ at: this.now, y: this.y }); } }
  hand(): void { this.send('pointermove', this.#waiting); this.#waiting = []; }
  /** A page that keeps up. */
  smooth(speed: number, ms: number): void { for (const end = this.now + ms - 1; this.now < end;) { this.move(speed, PICTURE); this.hand(); this.picture(PICTURE); } }
  /** The page is held up while the finger goes on. The first move after it is handed over by itself, as WebKit does. */
  held(speed: number, ms: number, order: Order): void {
    const from = this.now, late = order === 'picture first, and the next one late too' || order === 'two late pictures first';
    this.move(speed, ms);
    const took = this.now - from;
    if (late) { this.picture(took); this.move(speed, 50); }
    const all = this.#waiting, moves = (): void => { this.#waiting = all.slice(0, 1); this.hand(); this.#waiting = all.slice(1); this.hand(); };
    if (order === 'two late pictures first') { this.picture(50); moves(); } else if (late) { moves(); this.picture(50); } else if (order === 'picture first') { this.picture(took); moves(); } else { moves(); if (order !== 'moves first') this.picture(PICTURE); this.picture(took); }
  }
}
async function lifting(singly: boolean): Promise<Morning> {
  stubMedia();
  const game = new Game(store({ run: structuredClone(run) }));
  game.attach(document.createElement('div'));
  await vi.waitFor(() => { expect(game.screen).toBe('title'); });
  game.goOn();
  await vi.waitFor(() => { expect(game.outing?.ready).toBe(true); });
  return new Morning(game, singly);
}

describe.each([['that hands over merged moves singly too', true], ['that does not', false]] as const)('in a browser %s', (_, singly) => {
  describe.each(ORDERS)('with the page held up, %s', (order) => {
    it.each([30, 50, 80, 120, 200, 400])('an even pull stays whole over %i ms, and all of it counts', async (ms) => {
      for (const before of [100, 100 + PICTURE]) {
        const morning = await lifting(singly);
        morning.smooth(0.5, before); morning.held(0.5, ms, order); morning.smooth(0.5, 300);
        // It hangs behind for no longer than what is gentle takes to make up for it.
        morning.smooth(0, ms);
        const way = (BOTTOM - morning.y) / REACH;
        expect([morning.nicks, morning.up]).toEqual([0, expect.closeTo(way, 5)]);
        cleanup();
      }
    });
    it.each([1.2, 2])('a pull at %f times what is gentle tears', async (speed) => {
      const morning = await lifting(singly);
      morning.held(speed, 200, order); morning.smooth(0, 100);
      expect(morning.nicks).toBeGreaterThan(0);
    });
    it('so does a jerk right after it, and one before', async () => {
      const after = await lifting(singly);
      after.held(0.5, 200, order); after.smooth(3, 50); after.smooth(0, 300);
      expect(after.nicks).toBeGreaterThan(0);
      cleanup();
      const before = await lifting(singly);
      before.smooth(3, 50);
      expect(before.nicks).toBeGreaterThan(0);
    });
  });
  it('a finger that rests and then jerks tears, as pictures came all the while', async () => {
    const morning = await lifting(singly);
    morning.smooth(0.5, 100); morning.smooth(0, 400); morning.move(3, 50); morning.hand(); morning.smooth(0, 100);
    expect(morning.nicks).toBeGreaterThan(0);
  });
  it.each([['is cancelled', (morning: Morning) => { morning.send('pointercancel'); }], ['has brought it out', (morning: Morning) => { morning.hunt.lift = null; morning.smooth(0, 50); morning.lift(); }]])('leaves nothing for the next one when a finger %s', async (_what, ends) => {
    const morning = await lifting(singly);
    morning.held(0.5, 400, 'picture first');
    ends(morning);
    const { up } = morning;
    morning.smooth(0, 200);
    expect([morning.nicks, morning.up]).toEqual([0, up]);
  });
});
/** Without the single moves, one merged move does not say when in the held-up time the finger went. On the whole of it this one was gentle. */
it.each([['tears', true, 1], ['passes for an even pull', false, 0]] as const)('a rest and a jerk, both while the page is held up and handed over as one move, %s: singly %s', async (_, singly, nicks) => {
  const morning = await lifting(singly);
  morning.move(0, 150); morning.move(2, 50); morning.picture(200); morning.hand(); morning.smooth(0, 200);
  expect(morning.nicks).toBe(nicks);
});
/** Half a second at three times what is gentle is not gentle on any reckoning. */
it('a jerk through the whole of the held-up time tears also as one move', async () => {
  const morning = await lifting(false);
  morning.move(3, 500); morning.picture(500); morning.hand(); morning.smooth(0, 100);
  expect(morning.nicks).toBeGreaterThan(0);
});
