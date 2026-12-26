import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

/** The same seed has to give the same run in every browser, and browsers may give these a different last digit. */
it('src/game never uses the browser\'s own sines, powers and logarithms', () => {
  for (const file of readdirSync('src/game').filter((name) => name.endsWith('.ts') && !name.endsWith('.test.ts'))) {
    expect(readFileSync(`src/game/${file}`, 'utf8'), file).not.toMatch(/Math\.(sin|cos|tan|asin|acos|atan|atan2|sinh|cosh|tanh|exp|expm1|log|log2|log10|log1p|pow|cbrt|hypot|random)\b|[\w)\]] \*\* /);
  }
});
