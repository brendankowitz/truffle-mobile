// @vitest-environment jsdom
/** The pictures of a market day. They are left out of the game until the place opens, and so here they are only names. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { GameState } from '@game/state';
import type { Lair } from '@render/layout';
import { GASTON } from '../../story/quercy';
import { winter } from '../../../tests/e2e/roped';
import type { Game } from '../Game';
import { basketOf, MarketDay, noseFor, type Seen } from './MarketDay';
import { Gaston, RopeUp } from './Roped';

vi.mock('../../story/apart', async () => ({ ROPED: await import('../../story/quercy') }));
vi.mock('@render/urls', async () => ({ ...await vi.importActual<object>('@render/urls'), urlOf: (name: string) => name, pictureOf: (place: string, name: string) => `${place}-${name}` }));
afterEach(cleanup);
it('shows a basket by its weight, and a face that goes by the offer and by nothing else', () => {
  expect([0, 0.4, 1, 4.9, 5, 20].map(basketOf)).toEqual(['empty', 'low', 'half', 'half', 'full', 'full']);
  const face = (day: Partial<Seen>): string => { cleanup(); render(<MarketDay still day={{ place: 'quercy', day: 2, street: 'few', offer: { level: 'low', price: 1600 }, kg: 5.2, past: 0, nose: 'fair', money: 8320, well: 4, ends: false, ...day }} choose={() => undefined} />); return document.querySelector('.face img')?.getAttribute('src') ?? ''; }, high = { level: 'high', price: 2100 } as const;
  const low = face({}); expect(low).toBe('face-buyer-low-look'); expect(face({ offer: high })).toBe('face-buyer-high-look');
  for (const street of ['few', 'some', 'many'] as const) { expect(face({ street })).toBe(low); expect(face({ street, offer: high, well: 11, kg: 1 })).toBe(face({ offer: high })); }
});
const upOf = (state: GameState): { readonly said: string | null; readonly picture: string | null | undefined } => {
  cleanup(); render(<RopeUp state={state} game={{ calm: true, sound: () => undefined, do: () => undefined } as unknown as Game} />);
  return { said: screen.queryByTestId('nose')?.textContent ?? null, picture: document.querySelector('.gaston')?.getAttribute('src') };
};
it('lets Gaston go by the grade of the basket, and lift his nose for a good one alone', () => {
  expect([0.4, 0.92, 0.93, 0.98, 0.99, 1.2].map(noseFor)).toEqual(['poor', 'poor', 'fair', 'fair', 'good', 'good']);
  const run = winter({ days: 2 }); for (const [quality, said, picture] of [[1.1, GASTON.good, 'nose'], [0.95, GASTON.fair, 'lie'], [0.85, GASTON.poor, 'lie']] as const) { if (run.crop !== null) run.crop.quality = quality; expect(upOf(run)).toEqual({ said, picture: `quercy-gaston-${picture}` }); }
});
it('has no hint from Gaston: he says the same whatever the street, the offer and the rope are', () => {
  const ropes = new Set<unknown>(), days = new Set<string>();
  for (const quality of [1.1, 0.95, 0.85]) {
    const said = new Set<string | null>();
    for (let seed = 1; seed <= 12; seed += 1) for (const street of ['few', 'some', 'many'] as const) for (const offer of ['low', 'high'] as const) {
      const run = winter({ days: 2, seed }); if (run.crop === null || run.rope.today === null) throw new Error('no market day');
      run.crop.quality = quality; Object.assign(run.rope.today, { street, offer }); ropes.add(run.seed); days.add(street + offer); said.add(upOf(run).said);
    }
    expect([...said]).toEqual([GASTON[noseFor(quality)]]);
  }
  expect(days.size).toBe(6); expect(ropes.size).toBe(12);
});
it('has Gaston say nothing of an empty basket', () => { const run = winter({ days: 2 }); if (run.crop !== null) run.crop.black = 0; expect(upOf(run)).toEqual({ said: null, picture: undefined }); });

const lying = (state: GameState, at: Lair | null = { left: 336, top: 260, w: 25, h: 16, at: { x: 339, y: 265 } }, inert = false): void => { cleanup(); render(<Gaston game={{ lair: () => at, sound: () => undefined } as unknown as Game} state={state} inert={inert} />); };
it('says who Gaston is at a tap on him, until the next thing is done', () => {
  lying(winter()); const him = screen.getByRole('button', { name: 'Gaston, by the wall' }), is = screen.getByTestId('gaston-is'); expect(him.querySelector('img')).toHaveAttribute('src', 'quercy-gaston-lie'); expect(is).toHaveTextContent(/^$/); expect(him).toHaveStyle({ width: '44px', height: '44px' });
  fireEvent.pointerDown(him); fireEvent.click(him); expect(is).toHaveTextContent(GASTON.is); expect(him).toHaveAttribute('aria-expanded', 'true'); fireEvent.click(him); expect(is).toHaveTextContent(/^$/);
  for (const away of [() => fireEvent.pointerDown(document.body), () => fireEvent.keyDown(document.body, { key: 'Tab' })]) { fireEvent.click(him); expect(is).toHaveTextContent(GASTON.is); away(); expect(is).toHaveTextContent(/^$/); }
});
it('has no Gaston where there is no room for him, nor where there is no rope', () => { lying(winter(), null); expect(screen.queryByTestId('gaston')).toBeNull(); lying({ ...winter(), rope: null }); expect(screen.queryByTestId('gaston')).toBeNull(); });
