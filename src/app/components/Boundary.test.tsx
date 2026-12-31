import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { KEY, newProfile } from '@progress/profile';
import { tapMade } from '../drive.testkit';
import { Boundary } from './Boundary';

let clock = 0;
const again = vi.fn<(broke: boolean) => void>(), reload = vi.fn(), broke = vi.fn(), clear = vi.fn(() => true);
function Child({ breaks }: { readonly breaks: boolean }): React.ReactElement { if (breaks) throw new Error('broken'); return <p>all well</p>; }
const show = (breaks = true): void => { render(<Boundary broke={broke} clear={clear}><Child breaks={breaks} /></Boundary>); };
const button = (name: string): HTMLElement => screen.getByRole('button', { name });
/** As if the page had been fetched afresh because it broke. */
const triedAfresh = (): void => { sessionStorage.setItem('trufflewick.afresh', ''); };

beforeEach(() => {
  clock = 1000;
  window.again = again;
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubGlobal('location', { reload });
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.clearAllMocks(); sessionStorage.clear(); localStorage.clear(); });

it('stays out of the way while all is well, and forgets the last breakage after a minute of it', () => {
  vi.useFakeTimers();
  triedAfresh();
  show(false);
  expect(screen.getByText('all well')).toBeInTheDocument();
  act(() => { vi.advanceTimersByTime(59_000); });
  expect(sessionStorage.getItem('trufflewick.afresh')).toBe('');
  act(() => { vi.advanceTimersByTime(1000); });
  expect(sessionStorage.getItem('trufflewick.afresh')).toBeNull();
});
it('saves what it can, and offers to try again but not yet to clear', () => {
  show();
  expect(screen.getByRole('alert')).toHaveTextContent('Something broke');
  expect(broke).toHaveBeenCalled();
  expect(screen.queryByRole('button', { name: 'Clear the save' })).toBeNull();
  fireEvent.click(button('Try again'));
  expect(again).toHaveBeenCalledExactlyOnceWith(true);
  expect(button('One moment')).toBeDisabled();
});
it('offers clearing once the newest release has broken too, and asks twice', () => {
  triedAfresh();
  show();
  expect(screen.getByRole('alert')).toHaveTextContent('The newest version broke too.');
  fireEvent.click(button('Clear the save'));
  clock += 499;
  fireEvent.click(button('Really lose everything?'));
  expect([clear.mock.calls.length, reload.mock.calls.length]).toEqual([0, 0]);
  clock += 1;
  fireEvent.click(button('Really lose everything?'));
  expect([clear.mock.calls.length, reload.mock.calls.length]).toEqual([1, 1]);
});
it('says so when the save could not be cleared, and lets one try again', () => {
  triedAfresh();
  clear.mockReturnValueOnce(false);
  show();
  const twice = (): void => { fireEvent.click(button('Clear the save')); clock += 500; fireEvent.click(button('Really lose everything?')); };
  twice();
  expect(reload).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toHaveTextContent('The save could not be cleared. Everything is still there.');
  twice();
  expect([clear.mock.calls.length, reload.mock.calls.length]).toEqual([2, 1]);
});
it('does not offer to clear a save from a newer version, and says what to do', () => {
  localStorage.setItem(KEY, JSON.stringify({ version: newProfile().version + 1 }));
  triedAfresh();
  show();
  expect(screen.queryByRole('button', { name: 'Clear the save' })).toBeNull();
  expect(screen.getByRole('alert')).toHaveTextContent('This version broke too.');
  expect(screen.getByRole('alert')).toHaveTextContent('Your save is from a newer version. Close this window and open the game again.');
  expect(screen.getByRole('alert')).not.toHaveTextContent('newest');
  expect(screen.getByRole('alert')).not.toHaveTextContent('damaged');
  expect(button('Try again')).toBeEnabled();
});
it('does not clear for a finger that came down too early, on a page too busy to take it', () => {
  triedAfresh();
  show();
  fireEvent.click(button('Clear the save'));
  clock += 600; tapMade(button('Really lose everything?'), clock - 110, clock - 40);
  expect(clear).not.toHaveBeenCalled();
  tapMade(button('Really lose everything?'), clock);
  expect(clear).toHaveBeenCalledOnce();
});
it('claims nothing of a newest version in the app, where the same files start again, and speaks of an update before clearing', () => {
  vi.stubGlobal('Capacitor', {});
  show();
  expect(screen.getByRole('alert')).toHaveTextContent('Try again, and the game picks up from your last save.');
  expect(screen.getByRole('alert')).not.toHaveTextContent(/newest|connection/);
  cleanup(); triedAfresh(); show();
  expect(screen.getByRole('alert')).toHaveTextContent('It broke again.');
  expect(screen.getByRole('alert')).toHaveTextContent('An update of the app may mend this, so look for one first.');
  expect(screen.getByRole('alert')).not.toHaveTextContent('newest');
  expect(button('Clear the save')).toBeEnabled();
  cleanup(); localStorage.setItem(KEY, JSON.stringify({ version: newProfile().version + 1 })); show();
  expect(screen.getByRole('alert')).toHaveTextContent('Your save is from a newer version. Update the app and open the game again.');
  expect(screen.queryByRole('button', { name: 'Clear the save' })).toBeNull();
});

it('looks at the save that it is given, and not at the real one', () => {
  triedAfresh(); localStorage.setItem(KEY, JSON.stringify({ ...newProfile(), version: 999 }));
  render(<Boundary broke={broke} clear={clear} store={{ read: () => JSON.stringify(newProfile()), write: () => true }}><Child breaks /></Boundary>);
  expect(screen.getByRole('alert')).not.toHaveTextContent('newer version'); expect(screen.getByRole('button', { name: /^Clear/ })).toBeVisible();
});
