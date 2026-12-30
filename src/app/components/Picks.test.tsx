import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { Picks } from './Picks';

afterEach(cleanup);
const picked = vi.fn();
function Three({ first }: { readonly first: number }): ReactElement { const [one, setOne] = useState(first); return <Picks name="How many" of={[1, 2, 3]} chosen={one} pick={(to) => { picked(to); setOne(to); }}>{(n) => `${n} lots`}</Picks>; }
const stops = (): string[] => screen.getAllByRole('radio').filter(({ tabIndex }) => tabIndex === 0).map(({ textContent }) => textContent);
const key = (name: string, more: object = {}): boolean => fireEvent.keyDown(document.activeElement ?? document.body, { key: name, ...more });

it('is one stop for the Tab key, and the arrows choose, round and round', () => {
  render(<Three first={2} />); expect(stops()).toEqual(['2 lots']); screen.getByText('2 lots').focus();
  for (const [name, now] of [['ArrowRight', '3 lots'], ['ArrowDown', '1 lots'], ['ArrowLeft', '3 lots'], ['ArrowUp', '2 lots']] as const) { expect(key(name)).toBe(false); expect([stops(), document.activeElement?.textContent, screen.getByRole('radio', { checked: true }).textContent]).toEqual([[now], now, now]); }
  picked.mockClear(); expect([key('ArrowRight', { altKey: true }), key('a')]).toEqual([true, true]); expect(picked).not.toHaveBeenCalled();
});
it('can be got into when none of them is chosen', () => { render(<Three first={9} />); expect(stops()).toEqual(['1 lots']); });
