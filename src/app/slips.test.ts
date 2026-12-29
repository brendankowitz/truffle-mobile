/** The half second after a sheet, by a clock that only moves when it is told to. */
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Slips } from './slips';

let now = 0, stop: () => void, button: HTMLButtonElement;
const slips = new Slips(() => now), pressed = vi.fn(), clicked = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  now = 1000; stop = slips.listen(document);
  button = document.body.appendChild(document.createElement('button'));
  button.addEventListener('pointerdown', pressed); button.addEventListener('click', clicked);
});
afterEach(() => { stop(); button.remove(); vi.clearAllMocks(); vi.useRealTimers(); });

/** As the browser sends it. It was made at `made`, which is not always when the page gets to it. */
function send(type: string, more: { readonly key?: string; readonly repeat?: boolean; readonly made?: number } = {}): Event {
  const { made = now, ...rest } = more, event = type.startsWith('key') ? new KeyboardEvent(type, { bubbles: true, cancelable: true, ...rest }) : new MouseEvent(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'timeStamp', { value: made });
  button.dispatchEvent(event);
  return event;
}
const tap = (made = now): void => { for (const type of ['pointerdown', 'pointerup', 'click']) send(type, { made }); };
const heard = (): readonly number[] => [pressed.mock.calls.length, clicked.mock.calls.length];
const waits = (): boolean => document.documentElement.hasAttribute('data-settling');

it('lets everything through while no sheet has closed', () => { tap(); expect(heard()).toEqual([1, 1]); });
it.each([0, 120, 400, 499])('takes no tap %i ms after a sheet has closed', (gap) => { slips.changed(); now += gap; tap(); expect(heard()).toEqual([0, 0]); });
it('takes the first tap after half a second, and every one from then on', () => { slips.changed(); now += 500; tap(); tap(); expect(heard()).toEqual([2, 2]); });
it('takes that tap also when one before it was held back', () => { slips.changed(); now += 100; tap(); now += 400; tap(); expect(heard()).toEqual([1, 1]); });
it('counts anew from the next sheet', () => { slips.changed(); now += 400; slips.changed(); now += 400; tap(); expect(heard()).toEqual([0, 0]); now += 100; tap(); expect(heard()).toEqual([1, 1]); });

it('lets a finger through at any time where one is held and moved, but not to a button there', () => {
  const rows = document.body.appendChild(document.createElement('div')), drag = vi.fn(), down = (on: Element): void => { on.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true })); };
  rows.addEventListener('pointerdown', drag);
  slips.changed(); down(rows);
  expect(drag).not.toHaveBeenCalled();
  rows.dataset['free'] = ''; down(rows);
  expect(drag).toHaveBeenCalledOnce();
  rows.append(button); down(button);
  expect(drag).toHaveBeenCalledOnce(); expect(pressed).not.toHaveBeenCalled();
  rows.remove();
});
it('holds back a press that begins inside it and ends long after', () => {
  slips.changed(); now += 300; send('pointerdown'); now += 5000; send('pointerup'); send('click');
  expect(heard()).toEqual([0, 0]);
  tap();
  expect(heard()).toEqual([1, 1]);
});
it('does not keep a click for itself after a scroll, which has none', () => {
  slips.changed(); now += 300;
  expect(send('pointerdown').defaultPrevented).toBe(false);
  now += 1000; send('pointercancel'); now += 500; send('click');
  expect(clicked).toHaveBeenCalledOnce();
});
it('gives nobody the click of a press on the land, however long the finger was down', () => {
  const land = document.body.appendChild(document.createElement('div')), tapped = vi.fn(); land.dataset['land'] = ''; land.addEventListener('click', tapped);
  const on = (what: Element, type: string): void => { const event = new MouseEvent(type, { bubbles: true, cancelable: true, detail: type === 'click' ? 1 : 0 }); Object.defineProperty(event, 'timeStamp', { value: now }); what.dispatchEvent(event); };
  for (const held of [40, 2_000]) { on(land, 'pointerdown'); now += held; on(land, 'pointerup'); on(button, 'click'); expect(clicked).not.toHaveBeenCalled(); }
  // What a screen reader sends has no finger to it.
  on(land, 'pointerdown'); send('click'); expect(clicked).toHaveBeenCalledOnce(); clicked.mockClear();
  // A tap on the button itself is one again at once, and the land still has its own.
  tap(); expect(clicked).toHaveBeenCalledOnce(); on(land, 'pointerdown'); on(land, 'pointerup'); on(land, 'click'); expect(tapped).toHaveBeenCalledOnce();
  land.remove();
});
it('is not stuck when the end of a press never comes', () => { slips.changed(); send('pointerdown'); now += 900; send('click'); send('click'); expect(clicked).toHaveBeenCalledOnce(); });

it('holds back Space that goes down inside it and comes up after', () => {
  slips.changed(); now += 300; send('keydown', { key: ' ' });
  for (let i = 0; i < 9; i += 1) { now += 60; send('keydown', { key: ' ', repeat: true }); }
  send('keyup', { key: ' ' }); send('click');
  expect(clicked).not.toHaveBeenCalled();
  now += 1; send('keydown', { key: ' ' }); send('keyup', { key: ' ' }); send('click');
  expect(clicked).toHaveBeenCalledOnce();
});
it('never lets a held Enter press again, inside it or after', () => {
  expect(send('keydown', { key: 'Enter' }).defaultPrevented).toBe(false);
  slips.changed(); now += 400;
  expect(send('keydown', { key: 'Enter', repeat: true }).defaultPrevented).toBe(true);
  now += 400;
  expect(send('keydown', { key: 'Enter', repeat: true }).defaultPrevented).toBe(true);
});
it('leaves the other keys alone', () => { slips.changed(); expect(send('keydown', { key: 'Tab' }).defaultPrevented).toBe(false); now += 500; send('click'); expect(clicked).toHaveBeenCalledOnce(); });

it('goes by when a tap was made, on a page that was too busy to take it', () => {
  slips.changed(); now += 800; tap(now - 400);
  expect(heard()).toEqual([0, 0]);
  tap();
  expect(heard()).toEqual([1, 1]);
});
it('keeps a click with its press, also when the page was busy between the two', () => {
  slips.changed(); now += 490; send('pointerdown'); now += 50; send('pointerup');
  const made = now; now += 550; send('click', { made });
  expect(clicked).not.toHaveBeenCalled();
});
it('gives up on a clock that does not agree with the page', () => { slips.changed(); now += 1500; tap(3); expect(heard()).toEqual([1, 1]); });

it('ends without its timer, and says that it waits for no longer than it does', () => {
  slips.changed();
  expect(waits()).toBe(true);
  // A timer can come too early as well as too late.
  now += 499; vi.advanceTimersByTime(500);
  expect(waits()).toBe(true);
  now += 1; tap();
  expect(heard()).toEqual([1, 1]);
  vi.advanceTimersByTime(1);
  expect(waits()).toBe(false);
});
it('leaves the page alone once the game is gone', () => { slips.changed(); stop(); expect(waits()).toBe(false); slips.changed(); expect(waits()).toBe(false); tap(); expect(heard()).toEqual([1, 1]); });
