import { expect, it } from 'vitest';
import { GOAL } from '@game/content';
import { inBasket, kilos, markOf } from './words';

it('weighs the basket to a tenth, as the blocks in it are', () => {
  expect([0, 0.03, 1, 0.9, 12.3, 19.96, 20].map(inBasket)).toEqual(['0 kg', 'Under 50 g', '1.0 kg', '0.9 kg', '12.3 kg', '19.9 kg', '20.0 kg']);
});

it('writes on a searched block what it gave in few signs, and nothing where that is not known', () => {
  expect([undefined, 0, 0.03, 0.4, 2.14, 12.3].map(markOf)).toEqual(['', '0', '<0.1', '0.4', '2.1', '12']);
});

it('says a weight as short as it can, but never as the goal before it is reached', () => {
  expect([0.04, 0.05, 9.94, 9.96, 10.4, 15.5, 19.49, 20, 20.4, 20.5].map(kilos)).toEqual(['0', '0.1', '9.9', '10', '10', '16', '19', '20', '20', '21']);
  expect([19.5, 19.55, 19.96, 19.99].map(kilos)).toEqual(['19.5', '19.5', '19.9', '19.9']);
  for (let hundredths = 0; hundredths <= 4000; hundredths += 1) { const kg = hundredths / 100; expect(Number(kilos(kg)) >= GOAL.kg, String(kg)).toBe(kg >= GOAL.kg); }
});
