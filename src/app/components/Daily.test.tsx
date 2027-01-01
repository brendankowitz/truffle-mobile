/** The hunt of a day, from the title and back to it, with the run of the player beside it. */
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dailyHunt, dayOf, type Daily, type FieldDone } from '@game/daily';
import { newDog } from '@game/cards';
import type { Hunt } from '@game/hunt';
import { newGame } from '@game/newGame';
import { newProfile, type Profile } from '@progress/profile';
import { App } from '../App';
import { shareText, today } from '../daily';
import { StageStub, store, stubMedia, type Kept } from '../drive.testkit';
import { Game } from '../Game';

vi.mock('@render/Stage', async () => ({ Stage: (await import('../drive.testkit')).StageStub }));
const NOON = new Date(2027, 2, 14, 12), DAY = dayOf(2027, 2, 14);
let clock = 0;
const wait = (): void => { clock += 500; };
const zone = process.env['TZ'];
beforeEach(() => { stubMedia(); clock = 1000; vi.spyOn(performance, 'now').mockImplementation(() => clock); vi.useFakeTimers({ toFake: ['Date'], now: NOON }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); if (zone === undefined) delete process.env['TZ']; else process.env['TZ'] = zone; for (const name of ['share', 'clipboard']) Reflect.deleteProperty(navigator, name); });

const RUN = { ...newGame(5), season: 0, dog: newDog() };
async function title(more: Partial<Profile> = { painted: true }): Promise<{ game: Game; kept: Kept; frame: (seconds: number) => void }> {
  const kept = store({ run: RUN, ...more }), game = new Game(kept);
  render(<App game={game} />); await screen.findByTestId('continue');
  const frame = StageStub.last.onFrame.mock.calls[0]?.[0] as (seconds: number) => void;
  return { game, kept, frame: (seconds) => { act(() => { frame(seconds); }); } };
}
const tap = (id: string): void => { wait(); fireEvent.click(screen.getByTestId(id)); };
const setOut = async (game: Game): Promise<Hunt> => { tap('set-out'); await waitFor(() => { expect(game.outing?.ready).toBe(true); }); return game.outing?.hunt as Hunt; };
/** Lifts so many of the truffles whole and says that this is all. */
const field = async (game: Game, lifts: number): Promise<void> => { const hunt = await setOut(game); for (const truffle of hunt.truffles.slice(0, lifts)) { truffle.found = true; truffle.grade = truffle.fine > 0.5 ? 'extra' : 'first'; hunt.grades.push(truffle.grade); } tap('home'); tap('home'); };
const runs = (kept: Kept): string => JSON.stringify(kept.profile().runs);

describe('the button on the title', () => {
  it('is not there before the first truffle, and nothing says that it is missing', async () => {
    const { game } = await title({}); expect(screen.queryByTestId('daily')).toBeNull(); expect(document.body.textContent).not.toMatch(/hunt/i);
    act(() => { game.openDaily(); }); expect([game.screen, game.morning]).toEqual(['title', null]);
  });
  it.each([['a truffle at another place', { painted: true }], ['a truffle in the run', { runs: { gisborne: { ...RUN, firstTruffle: 0 } } }], ['a best winter', { bestKg: 0.4 }]])('is there after %s', async (_, more) => {
    await title(more); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt$/);
  });
  it('has no word of a day that was missed, however long ago the last one was', async () => {
    const done: FieldDone = { grades: ['first'], lay: 5, found: 80, of: 400, worth: 8_000, best: 40_000 };
    await title({ painted: true, daily: { day: DAY - 9, kind: 1, fields: [done, done, done] } }); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt$/);
    tap('daily'); expect(screen.getByRole('dialog').textContent).not.toMatch(/yesterday|missed|streak|in a row|last time|\d+ days|tomorrow/i);
  });
});

describe('a day', () => {
  it('is hunted with Biscotti while the companion at home minds the gate, by the name the player gave it', async () => {
    const { game } = await title({ painted: true, runs: { gisborne: { ...RUN, dog: newDog('beagle', 'Wilhelmina') } } }); tap('daily'); expect(screen.getByRole('dialog')).toHaveTextContent('Wilhelmina minds the gate.');
    await setOut(game); expect(screen.getByText(/^Lead /)).toHaveTextContent('Lead Biscotti with');
  });
  it('says before it begins that one try counts, and has its fields from the date', async () => {
    const { game } = await title(); tap('daily'); expect(screen.getByRole('dialog')).toHaveTextContent('14 March'); expect(screen.getByRole('dialog')).toHaveTextContent('You get one try that counts.');
    const hunt = await setOut(game); expect(hunt).toEqual(dailyHunt(DAY, 0)); expect(StageStub.last.openHunt.mock.lastCall?.slice(1, 3)).toEqual(['hazel', 'biscotti']); expect(document.body).toHaveTextContent('Field 1 of 3');
  });
  it('is the same with whatever companion and settings', async () => {
    const { game } = await title({ painted: true, settings: { ...newProfile().settings, calm: true, patient: false } }); tap('daily'); expect((await setOut(game)).setup).toEqual(dailyHunt(DAY, 0).setup); expect(game.outing?.who).toBe('biscotti');
  });
  it('goes over three fields to the card at the end, and leaves the run as it was, byte for byte', async () => {
    const { game, kept } = await title(), before = runs(kept), begun = JSON.stringify(game.profile.runs), { cash } = RUN; tap('daily');
    await field(game, 2); expect(screen.getByRole('dialog')).toHaveTextContent('Field 1 is done'); expect(kept.profile().daily?.fields).toHaveLength(1);
    await field(game, 5); await field(game, 0); expect(game.morning?.step).toBe('end');
    const { daily } = kept.profile(); expect([daily?.day, daily?.kind, daily?.fields.map(({ grades }) => grades.length)]).toEqual([DAY, 1, [2, 5, 0]]);
    expect(screen.getByRole('dialog')).toHaveTextContent(/worth \d+% of all that lay there/);
    tap('leave'); expect([game.screen, game.state, game.outing, game.morning]).toEqual(['title', null, null, null]); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt: \d+%$/);
    expect([runs(kept), JSON.stringify(game.profile.runs)]).toEqual([before, begun]); tap('continue'); expect(game.state).toEqual(RUN); expect(game.state?.cash).toBe(cash);
    expect([kept.profile().orchards, kept.profile().bestKg, kept.profile().pages]).toEqual([0, 0, []]);
  });
  it('ends a field by itself when the dog is tired, but not while a truffle is being lifted', async () => {
    const { game, frame } = await title(); tap('daily'); const hunt = await setOut(game); hunt.left = 0;
    hunt.over = true; hunt.lift = { up: 0.2, nicks: 0, dug: false } as Hunt['lift']; frame(1 / 30); expect(game.morning?.step).toBe('field'); hunt.lift = null; frame(1 / 30); expect(game.morning?.step).toBe('between'); expect(game.outing).toBeNull();
  });
  it('begins a field again that was broken off, and keeps those that are done, also after a reload', async () => {
    const { game, kept } = await title(), before = runs(kept); tap('daily'); await field(game, 3); const first = kept.profile().daily; await setOut(game);
    expect(screen.getByTestId('skip')).toHaveTextContent('Later today this field begins again'); tap('skip'); tap('skip'); expect([game.screen, game.outing]).toEqual(['title', null]); expect(kept.profile().daily).toEqual(first); expect(runs(kept)).toBe(before);
    expect(screen.getByTestId('daily')).toHaveTextContent('Today’s hunt: 1 of 3');
    const later = new Game(store(kept.text ?? '')); later.attach(document.createElement('div')); await waitFor(() => { expect(later.screen).toBe('title'); });
    later.openDaily(); later.goHunting(); expect(later.outing?.hunt).toEqual(dailyHunt(DAY, 1));
  });
  it('is walked again for fun without changing anything that is kept', async () => {
    const { game, kept } = await title(); tap('daily'); for (const lifts of [1, 1, 1]) await field(game, lifts);
    const text = kept.text; expect(screen.getByTestId('send')).toBeInTheDocument(); tap('for-fun'); await waitFor(() => { expect(game.outing?.ready).toBe(true); }); expect(game.outing?.hunt).toEqual(dailyHunt(DAY, 0));
    act(() => { game.finishField(); }); await field(game, 5); await field(game, 5); expect(kept.text).toBe(text);
    expect(screen.getByRole('dialog')).toHaveTextContent('This time does not count.'); expect(screen.queryByTestId('send')).toBeNull(); tap('leave'); expect(kept.profile().daily).toEqual((JSON.parse(text ?? '') as Profile).daily);
  });
  it('stays the first over midnight, and is the next one for whoever has not set out', async () => {
    vi.setSystemTime(new Date(2027, 2, 14, 23, 58)); const { game, kept } = await title(); tap('daily'); await field(game, 1); vi.setSystemTime(new Date(2027, 2, 15, 0, 10));
    await field(game, 1); await field(game, 1); expect(kept.profile().daily?.day).toBe(DAY); expect(screen.getByRole('dialog')).toHaveTextContent('14 March'); tap('leave'); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt$/);
    tap('daily'); expect(game.morning?.day).toBe(DAY + 1);
  });
  it('puts up the card of the new day before anybody sets out on it, where the old one was still there at midnight', async () => {
    const { game } = await title(); tap('daily'); await field(game, 1); tap('leave'); tap('daily'); expect(screen.getByTestId('set-out')).toHaveTextContent('Field 2 of 3');
    vi.setSystemTime(new Date(2027, 2, 15, 0, 1)); tap('set-out'); expect(game.outing).toBeNull(); expect(screen.getByRole('dialog')).toHaveTextContent('15 March'); expect(screen.getByTestId('set-out')).toHaveTextContent(/^Set out$/); expect(await setOut(game)).toEqual(dailyHunt(DAY + 1, 0));
  });
  it('promises to go on later only while that day lasts', async () => {
    vi.setSystemTime(new Date(2027, 2, 14, 23, 50)); const { game, frame } = await title(); tap('daily'); await setOut(game); expect(screen.getByTestId('skip')).toHaveTextContent('Later today this field begins again'); act(() => { game.finishField(); });
    expect(screen.getByTestId('leave')).toHaveTextContent('Later today you can go on from here'); vi.setSystemTime(new Date(2027, 2, 15, 0, 5)); const hunt = await setOut(game); hunt.left = 0.5; frame(1 / 30); expect(screen.getByTestId('skip')).toHaveTextContent('The day is over, and its hunt ends here');
    act(() => { game.finishField(); }); expect(screen.getByTestId('leave')).toHaveTextContent('The day is over, and its hunt ends here'); tap('leave'); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt$/);
  });
  it('turns by itself at midnight on a screen that is still up', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], shouldAdvanceTime: true, now: new Date(2027, 2, 14, 23, 59) }); const { game } = await title(); tap('daily'); for (const lifts of [1, 1, 1]) await field(game, lifts); tap('leave'); expect(screen.getByTestId('daily')).toHaveTextContent('%');
    act(() => { vi.advanceTimersByTime(61_000); }); expect(screen.getByTestId('daily')).toHaveTextContent(/^Today’s hunt$/);
    tap('daily'); expect(screen.getByRole('dialog')).toHaveTextContent('15 March'); act(() => { vi.advanceTimersByTime(86_400_000); }); expect(screen.getByRole('dialog')).toHaveTextContent('16 March');
  });
  it('waits for a place that is on its way, and not for one that did not come', async () => {
    const { game } = await title({ painted: true, feats: { gisborne: { bestKg: 21, wins: 1 } } }), { go } = StageStub.last; vi.spyOn(console, 'error').mockImplementation(() => undefined); let come: () => void = () => undefined, fail: () => void = () => undefined;
    go.mockImplementationOnce(() => new Promise((_, no) => { fail = () => { no(new Error('no net')); }; })); act(() => { game.turnTo('plenty'); }); expect(screen.getByTestId('daily')).toBeDisabled(); act(() => { game.openDaily(); }); expect(game.screen).toBe('title');
    fail(); await waitFor(() => { expect(game.arrival).toBe('missing'); }); expect(screen.getByTestId('daily')).toBeEnabled(); tap('daily'); expect(await setOut(game)).toEqual(dailyHunt(DAY, 0)); act(() => { game.leaveDaily(); });
    go.mockImplementationOnce(() => new Promise((yes) => { come = () => { yes(); }; })); act(() => { game.again(); }); expect(screen.getByTestId('daily')).toBeDisabled(); come(); await waitFor(() => { expect(screen.getByTestId('daily')).toBeEnabled(); });
    // Nor does a field begin from a card that is already up.
    tap('daily'); game.arrival = 'coming'; tap('set-out'); expect([game.outing, game.morning?.step]).toEqual([null, 'start']); game.arrival = 'here'; expect(await setOut(game)).toEqual(dailyHunt(DAY, 0));
  });
  it('cannot count a field while its pictures are still coming, and holds nobody there', async () => {
    const { game, kept } = await title(); tap('daily'); StageStub.last.openHunt.mockReturnValueOnce(new Promise(() => undefined)); tap('set-out'); expect(game.outing?.ready).toBe(false);
    expect(screen.getByTestId('home')).toBeDisabled(); act(() => { game.endOuting(); }); expect([game.morning?.step, game.morning?.fields, kept.profile().daily]).toEqual(['field', [], null]);
    expect(screen.getByTestId('skip')).toBeEnabled(); tap('skip'); tap('skip'); expect([game.screen, game.outing, kept.profile().daily]).toEqual(['title', null, null]);
  });
  it('says on the cards between and at the end that nothing is saved, but not of a walk for fun', async () => {
    const { game, kept } = await title(); tap('daily'); await setOut(game); kept.full = true; tap('home'); tap('home'); expect(screen.getByRole('dialog')).toHaveTextContent('Field 1 is done'); await waitFor(() => { expect(screen.getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); });
    await field(game, 1); await field(game, 1); expect(game.morning?.step).toBe('end'); await waitFor(() => { expect(screen.getByTestId('unsaved')).toHaveTextContent('Nothing is saved'); });
    tap('for-fun'); await waitFor(() => { expect(game.outing?.ready).toBe(true); }); act(() => { game.finishField(); }); await new Promise((go) => { setTimeout(go, 150); }); expect(screen.getByTestId('unsaved')).toBeEmptyDOMElement();
  });
  it('says so where the pictures of a field do not come, and can be tried again', async () => {
    const { game } = await title(); vi.spyOn(console, 'error').mockImplementation(() => undefined); StageStub.last.openHunt.mockRejectedValueOnce(new Error('no net')); tap('daily'); tap('set-out'); await screen.findByRole('alert');
    expect([game.outing, game.morning?.step]).toEqual([null, 'start']); expect(await setOut(game)).toEqual(dailyHunt(DAY, 0));
  });
});

it.each([
  // Each is a moment at which it is another date by UTC.
  ['Pacific/Auckland', '2027-03-13T19:30:00Z', DAY], ['Pacific/Kiritimati', '2027-03-13T11:00:00Z', DAY], ['Pacific/Pago_Pago', '2027-03-15T10:00:00Z', DAY], ['America/Los_Angeles', '2027-03-15T05:00:00Z', DAY], ['UTC', '2027-03-14T23:59:00Z', DAY],
])('takes the date of the phone, not that of Greenwich: %s', async (tz, at, day) => {
  process.env['TZ'] = tz; vi.setSystemTime(new Date(at)); expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe(tz); expect(today()).toBe(day);
  const { game } = await title(); tap('daily'); expect(screen.getByRole('dialog')).toHaveTextContent('14 March'); expect(await setOut(game)).toEqual(dailyHunt(day, 0));
});

describe('what is shown to somebody', () => {
  const done = (grades: FieldDone['grades']): FieldDone => ({ grades, lay: 5, found: grades.length * 50, of: 400, worth: grades.length * 10_000, best: 40_000 }), DONE: Daily = { day: DAY, kind: 1, fields: [done(['extra', 'first']), done(['first']), done([])] };
  const TEXT = 'Trufflewick, 14 March, hunt 1\n★●···\n●····\n·····\n25%', has = (name: 'share' | 'clipboard', value: unknown): void => { Object.defineProperty(navigator, name, { value, configurable: true }); };
  const end = async (): Promise<void> => { await title({ painted: true, daily: DONE, note: 'my note' }); tap('daily'); };
  it('goes to the sheet of the phone, and only when that is tapped', async () => {
    const share = vi.fn(() => Promise.resolve()); has('share', share); await end(); expect(shareText(DONE)).toBe(TEXT); expect(share).not.toHaveBeenCalled(); expect(screen.getByTestId('send')).toHaveTextContent('Show somebody');
    tap('send'); expect(share.mock.calls).toEqual([[{ text: TEXT }]]); await act(async () => { await Promise.resolve(); }); expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('is copied where there is no such sheet', async () => {
    const writeText = vi.fn(() => Promise.resolve()); has('clipboard', { writeText }); await end(); expect(screen.getByTestId('send')).toHaveTextContent('Copy'); expect(writeText).not.toHaveBeenCalled(); tap('send'); await screen.findByText(/^Copied/); expect(writeText.mock.calls).toEqual([[TEXT]]);
  });
  it('is left alone when somebody closes that sheet, and copied when it will not open', async () => {
    const writeText = vi.fn(() => Promise.resolve()), share = vi.fn(() => Promise.reject(new DOMException('', 'AbortError'))); has('share', share); has('clipboard', { writeText }); await end(); tap('send'); await act(async () => { await Promise.resolve(); }); expect(writeText).not.toHaveBeenCalled();
    share.mockImplementation(() => Promise.reject(new DOMException('', 'NotAllowedError'))); tap('send'); await screen.findByText(/^Copied/);
  });
  it('is there to be read where neither works', async () => { await end(); tap('send'); expect((await screen.findByText(/hunt 1/)).textContent).toBe(TEXT); });
});
