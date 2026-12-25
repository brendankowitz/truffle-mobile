import { expect, it } from 'vitest';
import { nameOf } from './layout';

it('names the blocks by row and number', () => { expect([nameOf(0), nameOf(3), nameOf(4), nameOf(19)]).toEqual(['A1', 'A4', 'B1', 'E4']); });
