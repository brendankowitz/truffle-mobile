import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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

const POSES = ['face', 'face-doing', 'away', 'away-doing', 'wary'];
/** What each script of the models writes for one of its words, as far as the game has it. A word that none of these knows is an error, and so a new one has to be put here. */
const WRITES: readonly (readonly [RegExp, (...of: readonly string[]) => readonly string[]])[] = [
  [/^land\.py fence$/, () => ['back', 'front', 'gate-open', 'gate-shut'].map((part) => `fence-${part}`)], [/^(?:land|trees)\.py (.+)$/, (_, name = '') => [name]],
  [/^bay\.py sky:(.+)$/, (_, season) => [`plenty-sky-${season}-back`, `plenty-hills-${season}`]], [/^bay\.py (.+):(.+)$/, (_, what, rest) => [`plenty-${what}-${rest}`]],
  [/^(canterbury|manjimup|quercy|teruel)\.py sky:(.+)$/, (_, place, season) => [`${place}-sky-${season}-back`, `${place}-hills-${season}`]], [/^(manjimup|quercy|teruel)\.py fence$/, (_, place) => [`${place}-fence-back`]],
  [/^manjimup\.py mown:(.+)$/, (_, season) => [`manjimup-land-mown-${season}`]], [/^manjimup\.py evening$/, () => ['manjimup-sky-evening']], [/^manjimup\.py tree:(.+)$/, (_, tree) => [`manjimup-${tree}-scorched`]],
  [/^quercy\.py oak:([kpg]?)(\d-.+)$/, (_, how = '', rest) => [`quercy-oak-${{ '': 'old', k: 'kept', p: 'prop', g: 'gale' }[how] ?? ''}-${rest}`]], [/^(canterbury|manjimup|quercy|teruel)\.py (.+):(.+)$/, (_, place, what, rest) => [`${place}-${what}-${rest}`]],
  [/^gale\.py (calm|about|gale)$/, (_, wind) => [`icon-wind-${wind}`]], [/^gale\.py evening$/, () => ['quercy-sky-gale']], [/^gale\.py (props|nod|rope)$/, (_, name) => [`icon-${name}`]], [/^gaston\.py (.+)$/, (_, pose) => [`quercy-gaston-${pose}`]],
  [/^teruel\.py gilded$/, () => ['teruel-trap-gilded']], [/^teruel\.py nest$/, () => ['teruel-nest']], [/^teruel\.py brule$/, () => ['teruel-brule']],
  [/^island\.py fence$/, () => ['cabbage-fence-back']], [/^island\.py butterfly$/, () => ['cabbage-butterfly-0', 'cabbage-butterfly-1']], [/^island\.py sky$/, () => ['cabbage-sky-back']], [/^island\.py sea$/, () => ['cabbage-hills']], [/^island\.py card$/, () => []], [/^island\.py (?:dug-)?(.+)$/, (_, name) => [`cabbage-${name}`]],
  [/^farm\.py (.+)$/, (_, name) => [`farm-${name}`]], [/^(?:birds|bush)\.py (.+)$/, (_, name) => [`wild-${name}`]], [/^backdrop\.py (.+)$/, (_, place) => [`wild-back-${place}`]],
  [/^moving\.py (.+):\d+$/, (_, who) => ['strip', 'ground'].map((part) => `moving-${who}-${part}`).concat(who === 'kangaroo' ? [] : POSES.filter((pose) => who !== 'harrier' || !pose.endsWith('doing')).map((pose) => `wild-${who}-${pose}`))],
  [/^people\.py (.+):up$/, (_, who) => [`cabbage-face-${who}-up`]], [/^people\.py (.+)$/, (_, who) => ['look', 'blink', 'talk'].map((how) => `face-${who}-${how}`)],
  [/^things\.py app$/, () => []], [/^things\.py ground$/, () => ['hunt-ground']], [/^things\.py (.+):(.+)$/, (_, what, rest) => [`${what}-${rest}`]],
  [/^companions\.py (.+)-kennel$/, (_, who) => [`kennel-${who}`]], [/^companions\.py (.+)$/, (_, name) => [`dog-${name}`]],
  [/^living\.py sky:(.+)$/, (_, season) => [`sky-${season}-back`, `hills-${season}`, ...season === 'spring' || season === 'winter' ? [`sun-${season}`] : []]], [/^living\.py air$/, () => ['leaf-autumn', 'petal-spring', 'butterfly-0', 'butterfly-1']], [/^living\.py lie:(.+)$/, (_, who) => [`cabbage-lie-${who}`]], [/^living\.py (.+):(.+)$/, (_, what, rest) => [`${what}-${rest}`]],
];
it('bakes every picture that the game has, and none that it has not', () => {
  expect(bake('python', 'my bake')).toMatchObject({ status: 0, stderr: '' });
  const calls = readdirSync(join(home, 'my bake/log')).flatMap((log) => { const [, script = '', words = ''] = /tools\/models: (\S+) .*?my bake (.+)\n$/.exec(readFileSync(join(home, 'my bake/log', log), 'utf8')) ?? []; return words.split(' ').map((word) => `${script} ${word}`); });
  const made = calls.flatMap((call) => { for (const [how, names] of WRITES) { const found = how.exec(call); if (found !== null) return names(...found); } throw new Error(`Nothing is known of ${call}`); });
  // The small movements are cut from those, as the head of the script says.
  const small = (/^# idle\.py <art dir> <other out dir> ([a-z ]+), and/m.exec(readFileSync('tools/models/bake-all.sh', 'utf8'))?.[1] ?? '').split(' ').map((who) => (existsSync(`design/art/kennel-${who}.webp`) ? `idle-${who}` : `face-${who}-more`));
  expect([...made, ...small].sort()).toEqual(readdirSync('design/art').flatMap((file) => /^(.+)\.webp$/.exec(file)?.[1] ?? []).sort());
});
