/** Market days, with examples of what the rules will give. */
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MARKET, OFFER, STREET } from '../../story/quercy';
import { stubMedia } from '../drive.testkit';
import { MarketDay, MarketEve, RopeDown, type Dropped, type Seen } from './MarketDay';

const DAY: Seen = { place: 'quercy', day: 2, street: 'few', offer: { level: 'high', price: 650 }, kg: 5.2, past: 0, nose: 'fair', money: 3380, well: 4, ends: false };
const DOWN: Dropped = { ...DAY, rope: 980, took: 'offer', verdict: 'not', owes: true, remark: null, last: false };
const up = (day: Partial<Seen> = {}): ReturnType<typeof vi.fn> => { const choose = vi.fn(); render(<MarketDay still day={{ ...DAY, ...day }} choose={choose} />); return choose; };
const down = (day: Partial<Dropped> = {}): void => { render(<RopeDown day={{ ...DOWN, ...day }} onward={vi.fn()} />); };
beforeEach(() => { stubMedia(); }); afterEach(cleanup);

it.each([['few', 'street-few', 'street-down-few'], ['some', 'street-some', 'street-down'], ['many', 'street-many', 'street-down-many']] as const)('shows as many baskets after the rope as before it: %s', (street, before, after) => {
  const shown = (): string | undefined => /quercy-([\w-]+)\.webp/.exec(document.querySelector<HTMLImageElement>('img.street')?.src ?? '')?.[1];
  up({ street }); expect(shown()).toBe(before); cleanup(); down({ street }); expect(shown()).toBe(after);
});
it('says the street and how the offer is meant in words, and the two buttons look the same', () => {
  for (const street of ['few', 'some', 'many'] as const) for (const level of ['low', 'high'] as const) {
    up({ street, offer: { level, price: 650 } }); expect(screen.getByRole('heading', { name: STREET[street].today })).toHaveFocus();
    expect(screen.getByTestId('murmur')).toHaveTextContent(OFFER[level].said.replace('{price}', '$650')); expect(screen.getByTestId('nod').className).toBe(screen.getByTestId('wait').className); cleanup();
  }
});
it('nods or waits by its buttons', () => { const choose = up(); expect(screen.getByTestId('nod')).toHaveTextContent('$3,380'); fireEvent.click(screen.getByTestId('nod')); fireEvent.click(screen.getByTestId('wait')); expect(choose.mock.calls).toEqual([[true], [false]]); });
it('says before the choice that a small basket does not count, and only then', () => { up({ kg: 0.6 }); expect(screen.getByTestId('holds')).toHaveTextContent(MARKET.small); cleanup(); up({ kg: 1 }); expect(screen.getByTestId('holds')).toHaveTextContent('Your basket holds 1.00 kg.'); });
it('has only the rope to watch with an empty basket', () => { up({ kg: 0, money: 0 }); expect(screen.getByRole('dialog')).toHaveTextContent(MARKET.empty); expect(screen.getAllByRole('button').map((one) => one.dataset['testid'])).toEqual(['watch']); });

it.each([
  ['offer', 'not', 650, 980, MARKET.nodded, 'It would have brought $980'], ['offer', 'not', 650, 980, MARKET.nodded, 'You took $650'], ['sterling', 'not', 650, 980, MARKET.nodded, 'Sterling pays $650'], ['sterling', 'well', 980, 650, MARKET.well, 'It brings $650'], ['rope', 'well', 650, 980, MARKET.well, 'It brings $980'], ['rope', 'not', 980, 650, MARKET.waited, 'You were offered $980'],
  ['offer', 'well', 980, 650, MARKET.well, 'You took $980'], ['offer', 'light', 980, 650, MARKET.light, 'You took $980'], ['none', 'none', 980, 650, MARKET.only, 'The offer was $980'],
] as const)('shows both prices, and which was better, after %s, %s', (took, verdict, price, rope, title, line) => {
  down({ took, verdict, offer: { level: 'high', price }, rope }); const [offer, other] = screen.getAllByRole('definition');
  expect(screen.getByRole('heading', { name: title })).toHaveFocus(); expect(screen.getByRole('dialog')).toHaveTextContent(line);
  if (offer === undefined || other === undefined) throw new Error('two prices'); expect(within(price > rope ? offer : other).getByText('Better')).toBeVisible(); expect(screen.getAllByText('Better')).toHaveLength(1);
  expect(screen.queryAllByText('You took it')).toHaveLength(took === 'none' || took === 'sterling' ? 0 : 1); expect(screen.queryAllByText(MARKET.marks.agreed)).toHaveLength(took === 'sterling' ? 1 : 0);
});
it.each([['well', 5.2, MARKET.well], ['light', 0.5, MARKET.even]] as const)('calls neither better when they are the same to the dollar, and says so once: %s', (verdict, kg, title) => { down({ rope: 650.2, verdict, kg }); expect(screen.getByRole('heading', { name: title })).toBeVisible(); expect(screen.queryByText('Better')).toBeNull(); expect(screen.getAllByText(MARKET.marks.same)).toHaveLength(1); });
it('has the day and the count at the top, also above twelve', () => { up(); expect(screen.getByRole('dialog')).toHaveTextContent('Market day 2 this winter · 4 of 12 well sold'); cleanup(); up({ well: 13 }); expect(screen.getByRole('dialog')).toHaveTextContent('Market day 2 this winter · 13 well sold'); });
it.each([[11, false, 'well', '11 of 12 baskets well sold.'], [12, true, 'well', MARKET.owes], [12, false, 'well', MARKET.done], [12, false, 'not', '12 of 12 baskets well sold.'], [13, false, 'well', '13 baskets well sold, and twelve were enough.']] as const)('counts to %i, owing %s, after %s', (well, owes, verdict, says) => { down({ well, owes, verdict }); expect(screen.getByTestId('count').textContent).toBe(says); });
it('says once what a basket well sold is, and lets the regulars disagree the day after', () => {
  const onward = vi.fn(); render(<MarketEve nth={1} still onward={onward} />); expect(screen.getByTestId('aim')).toHaveTextContent(MARKET.first); fireEvent.click(screen.getByTestId('stand-by')); expect(onward).toHaveBeenCalledOnce(); cleanup();
  render(<MarketEve nth={2} still onward={onward} />); expect(screen.getByRole('dialog')).toHaveTextContent('Shake the hand!'); expect(screen.getByRole('dialog')).toHaveTextContent('why the hurry?'); expect(screen.queryByTestId('aim')).toBeNull();
});
it('has a word of Ms Okafor’s after the first one that was not well sold, and says after the last one that the season has not ended', () => { down(); expect(screen.getByRole('dialog')).not.toHaveTextContent(MARKET.ends.after); expect(screen.getByRole('dialog')).not.toHaveTextContent('you would know'); cleanup(); down({ remark: 'wrong', last: true }); expect(screen.getByRole('dialog')).toHaveTextContent('If they wrote it down, you would know.'); expect(screen.getByRole('dialog')).toHaveTextContent(MARKET.ends.after); });
it('says why there is a market day when somebody ends the season with a basket', () => { up(); expect(screen.queryByTestId('ends')).toBeNull(); cleanup(); up({ ends: true }); expect(screen.getByTestId('ends').textContent).toBe(MARKET.ends.first); });
it('says of what is not fit for the rope that nobody pays for it, and not where that is next to nothing', () => {
  const holds = (day: Partial<Seen>): string => { cleanup(); up(day); return screen.getByTestId('holds').textContent; };
  expect(holds({ past: 0.4 })).toBe(`Your basket holds 5.20 kg. ${MARKET.beside.replace('{kg}', '0.40')}`); expect(holds({ past: 0.04 })).toBe('Your basket holds 5.20 kg.');
  expect(holds({ kg: 0, past: 0.4 })).toBe(MARKET.unfit.replace('{kg}', '0.40')); expect(screen.queryByTestId('nod')).toBeNull(); expect(holds({ kg: 0 })).toBe(MARKET.empty);
});
