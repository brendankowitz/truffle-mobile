// @vitest-environment jsdom
/** The pictures of a market day. They are left out of the game until the place opens, and so here they are only names. */
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { basketOf, MarketDay, type Seen } from './MarketDay';

vi.mock('../../story/apart', async () => ({ ROPED: await import('../../story/quercy') }));
vi.mock('@render/urls', async () => ({ ...await vi.importActual<object>('@render/urls'), urlOf: (name: string) => name, pictureOf: (place: string, name: string) => `${place}-${name}` }));
afterEach(cleanup);
it('shows a basket by its weight, and a face that goes by the offer and by nothing else', () => {
  expect([0, 0.4, 1, 4.9, 5, 20].map(basketOf)).toEqual(['empty', 'low', 'half', 'half', 'full', 'full']);
  const face = (day: Partial<Seen>): string => { cleanup(); render(<MarketDay still day={{ place: 'quercy', day: 2, street: 'few', offer: { level: 'low', price: 1600 }, kg: 5.2, past: 0, nose: 'fair', money: 8320, well: 4, ends: false, ...day }} choose={() => undefined} />); return document.querySelector('.face img')?.getAttribute('src') ?? ''; }, high = { level: 'high', price: 2100 } as const;
  const low = face({}); expect(low).toBe('face-buyer-low-look'); expect(face({ offer: high })).toBe('face-buyer-high-look');
  for (const street of ['few', 'some', 'many'] as const) { expect(face({ street })).toBe(low); expect(face({ street, offer: high, well: 11, kg: 1 })).toBe(face({ offer: high })); }
});
