import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, it } from 'vitest';

let home = '';
/** A copy of the script, and a Python that only says how it was called. */
beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'bake '));
  for (const folder of ['tools/models', 'my env/bin']) mkdirSync(join(home, folder), { recursive: true });
  copyFileSync('tools/models/bake-all.sh', join(home, 'tools/models/bake-all.sh'));
  writeFileSync(join(home, 'my env/bin/python'), '#!/bin/sh\necho "$PWD: $*"\n'); chmodSync(join(home, 'my env/bin/python'), 0o755);
});
afterEach(() => { rmSync(home, { recursive: true, force: true }); });
const bake = (python: string, out: string): { readonly status: number | null; readonly stderr: string } => spawnSync('sh', ['tools/models/bake-all.sh', python, out], { cwd: home, encoding: 'utf8', env: { ...process.env, PATH: `${join(home, 'my env/bin')}:${process.env['PATH'] ?? ''}` } });

it.each<readonly [string, () => string, () => string]>([
  ['both from where the caller is', () => 'my env/bin/python', () => 'my bake'],
  ['both in full', () => join(home, 'my env/bin/python'), () => join(home, 'my bake')],
  ['a Python by its name', () => 'python', () => './my bake'],
])('finds the Python and the folder for the pictures, given %s', (_, python, out) => {
  const { status, stderr } = bake(python(), out());
  expect([status, stderr]).toEqual([0, '']);
  expect(readFileSync(join(home, 'my bake/log/land.py-land-spring.txt'), 'utf8')).toMatch(/tools\/models: land\.py \/.*my bake land-spring land-summer\n$/);
  expect(existsSync(join(home, 'tools/models/my bake'))).toBe(false);
});
it('says how it is called when something is missing', () => {
  for (const [python, out] of [['no-such-python', 'bake'], ['python', '']] as const) expect(bake(python, out)).toMatchObject({ status: 2, stderr: expect.stringContaining('usage:') as string });
  expect(existsSync(join(home, 'bake'))).toBe(false);
});
