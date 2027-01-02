// @vitest-environment node
/** What belongs to the island and to the later orchards comes after the game itself: this builds the game as `npm run build` does, and looks at what the service worker is told. */
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { build } from 'vite';
import { LIVING, PLACE_IDS, PLACES, type Kind } from '@game/content';
import type { Release } from '../../src/offline/release';
import { EVENT_WORDS } from '../../src/story/events';
import * as WORDS from '../../src/story/island';
import { PLACE_WORDS } from '../../src/story/places';
import { TRIAL } from '../../src/story/trial';

const DIR = mkdtempSync(join(tmpdir(), 'trufflewick-'));
let release: Release;
beforeAll(async () => {
  await build({ mode: 'production', logLevel: 'silent', build: { outDir: DIR, emptyOutDir: true } });
  // The list is written into the worker as one piece of JSON.
  const worker = readFileSync(join(DIR, 'sw.js'), 'utf8'), from = worker.indexOf('{"version"'); let to = from, deep = 0; do { deep += worker[to] === '{' ? 1 : worker[to] === '}' ? -1 : 0; to += 1; } while (deep > 0); release = JSON.parse(worker.slice(from, to)) as Release;
}, 180_000);
afterAll(() => { rmSync(DIR, { recursive: true, force: true }); });
const read = (file: string): string => readFileSync(join(DIR, file), 'utf8'), scripts = (files: object): string[] => Object.keys(files).filter((file) => file.endsWith('.js'));
/** Every line that is written for the evening. A short one, such as “Skip”, can be said elsewhere too. */
const linesOf = (of: unknown): readonly string[] => (typeof of === 'string' ? [of] : typeof of === 'object' && of !== null ? Object.values(of).flatMap(linesOf) : []);
const LINES = linesOf(WORDS).filter((line) => line.length > 24);

it('lists the pictures of the island, its bird and its piece of the program apart, in no more than a megabyte', () => {
  const own = Object.keys(release.places?.['cabbage'] ?? {}), names = own.map((file) => /^assets\/(.*)-[\w-]{8}\.\w+$/.exec(file)?.[1] ?? file);
  expect(names).toEqual(expect.arrayContaining(['cabbage-land', 'cabbage-gust', 'cabbage-puffins-left', 'cabbage-lie-mudge', 'wild-back-cabbage', ...['face', 'face-doing', 'away', 'away-doing', 'wary'].map((pose) => `wild-puffin-${pose}`)]));
  expect([own.filter((file) => file.endsWith('.js')).length, own.filter((file) => file.endsWith('.css')).length]).toEqual([1, 1]);
  expect(own.reduce((all, file) => all + statSync(join(DIR, file)).size, 0)).toBeLessThanOrEqual(1024 * 1024);
  expect(Object.keys({ ...release.files, ...release.places?.['wild'] }).filter((file) => /cabbage-(?!-)|puffin/.test(file) && !/^assets\/cabbage-[\w-]{8}\.webp$/.test(file))).toEqual([]);
});
it('lists the animals that live at one of the last two places alone with its pictures, and those that live elsewhere too with the wild ones', () => {
  const namesOf = (place: string): readonly string[] => Object.keys(release.places?.[place] ?? {}).flatMap((file) => /^assets\/(wild-.*)-[\w-]{8}\.webp$/.exec(file)?.[1] ?? []).sort(), APART = ['manjimup', 'quercy'] as const;
  const lives = (kind: Kind, place: (typeof PLACE_IDS)[number]): boolean => (PLACES[place].wild as readonly Kind[]).includes(kind), aloneAt = (home: (typeof PLACE_IDS)[number]): readonly Kind[] => LIVING.filter((kind) => PLACE_IDS.every((place) => lives(kind, place) === (place === home)));
  const posed = (kinds: readonly Kind[]): readonly string[] => kinds.flatMap((kind) => ['face', 'face-doing', 'away', 'away-doing', 'wary'].map((pose) => `wild-${kind}-${pose}`));
  expect(APART.map((place) => aloneAt(place).length)).toEqual([4, 6]); for (const place of APART) expect(namesOf(place), place).toEqual([...posed(aloneAt(place)), `wild-back-${place}`].sort());
  const alone = APART.flatMap(aloneAt);
  expect(namesOf('wild')).toEqual([...posed(LIVING.filter((kind) => !alone.includes(kind))), ...PLACE_IDS.filter((place) => !(APART as readonly string[]).includes(place)).map((place) => `wild-back-${place}`)].sort());
  // Animals of both lists sit on the perch.
  expect(Object.keys(release.files).filter((file) => file.startsWith('assets/wild-')).map((file) => file.replace(/-[\w-]{8}\.webp$/, ''))).toEqual(['assets/wild-post']);
});
it('lists the pictures of the box and the forest with Manjimup, and the faces of Sterling Vance there and with Quercy', () => {
  const namesOf = (files: object = {}): readonly string[] => Object.keys(files).flatMap((file) => /^assets\/((?:face-sterling|icon-(?:send|fill|mow|forest)).*)-[\w-]{8}\.webp$/.exec(file)?.[1] ?? []).sort();
  expect(namesOf(release.places?.['manjimup'])).toEqual(['face-sterling-blink', 'face-sterling-look', 'face-sterling-more', 'face-sterling-talk', 'icon-fill', 'icon-forest-dry', 'icon-forest-quiet', 'icon-forest-windy', 'icon-mow', 'icon-send']); expect(namesOf(release.files)).toEqual([]);
  // The face goes by whoever speaks, and that is Sterling Vance in one event of Manjimup and one of Quercy. Whoever has been to Manjimup may still not have all of its pictures, so both lists name him.
  expect(namesOf(release.places?.['quercy'])).toEqual(['face-sterling-blink', 'face-sterling-look', 'face-sterling-more', 'face-sterling-talk']);
  // The panels of the box and the strip are in one file, which shows nothing at a place without them.
  const files = (readdirSync('src', { recursive: true }) as string[]).filter((name) => /\.tsx?$/.test(name) && !/\.test\./.test(name)); expect(files.length).toBeGreaterThan(60);
  expect(files.filter((name) => /icon-(?:send|fill|mow|forest)/.test(readFileSync(join('src', name), 'utf8'))).map((name) => name.replaceAll('\\', '/'))).toEqual(['app/components/Flown.tsx']);
  expect(Object.entries(EVENT_WORDS).filter(([, { who }]) => who === 'sterling').map(([id]) => id)).toEqual(['ten', 'winter']);
});
it('has the words of the evening in that piece, and not in the game that everybody fetches', () => {
  const first = scripts(release.files).map(read).join('\n'), piece = scripts(release.places?.['cabbage'] ?? {}).map(read).join('\n');
  expect(LINES.length).toBeGreaterThan(50); expect(LINES.filter((line) => first.includes(line))).toEqual([]); expect(LINES.filter((line) => !piece.includes(line))).toEqual([]);
});
it('lists the pictures of every orchard but the first apart, in no more than two megabytes each, and has the words of all of them at once', () => {
  // What a list before it has is kept by its address and fetched once, so it counts there alone. Nothing but Sterling Vance may be shared, or more could slip past the limit that way.
  const seen = new Set<string>(), shared: string[] = [];
  for (const place of PLACE_IDS.slice(1)) { const named = Object.keys(release.places?.[place] ?? {}), own = named.filter((file) => !seen.has(file)); shared.push(...named.filter((file) => seen.has(file))); for (const file of named) seen.add(file); expect(own.length, place).toBeGreaterThan(10); expect(own.reduce((all, file) => all + statSync(join(DIR, file)).size, 0), place).toBeLessThanOrEqual(2 * 1024 * 1024); expect(Object.keys(release.files).filter((file) => file.startsWith(`assets/${place}-`) && !/^assets\/[a-z]+-[\w-]{8}\.webp$/.test(file)), place).toEqual([]); }
  expect(shared.map((file) => file.replace(/-[\w-]{8}\.webp$/, '')).sort()).toEqual(['blink', 'look', 'more', 'talk'].map((frame) => `assets/face-sterling-${frame}`));
  const first = scripts(release.files).map(read).join('\n'); for (const { name, opening } of Object.values(PLACE_WORDS)) for (const line of [name, ...opening]) expect(first).toContain(line);
});
it('fetches no piece of the program ahead by a `<link>`, only styles: see `modulePreload` in vite.config.ts', () => {
  const ahead = scripts({ ...release.files, ...release.places?.['cabbage'] }).flatMap((file) => [...read(file).matchAll(/m\.f=\[([^\]]*)\]/g)]).flatMap(([, list = '']) => list.split(',').filter((one) => one !== ''));
  expect(ahead.filter((one) => !one.endsWith('.css"'))).toEqual([]); expect(ahead).toContainEqual(expect.stringMatching(/island-[^/]*\.css"$/));
});
it('has the test games in a small piece of their own, with their words, that is not in the list of what everybody fetches', () => {
  const own = Object.keys(release.places?.['trial'] ?? {}), said = linesOf(TRIAL).filter((line) => line.length > 24), first = scripts(release.files).map(read).join('\n'), piece = scripts(release.places?.['trial'] ?? {}).map(read).join('\n');
  expect(own.map((file) => file.replace(/-[\w-]{8}\./, '.')).sort()).toEqual(['assets/trial.css', 'assets/trial.js']); expect(own.reduce((all, file) => all + statSync(join(DIR, file)).size, 0)).toBeLessThanOrEqual(32 * 1024);
  expect(said.length).toBeGreaterThan(3); expect(said.filter((line) => first.includes(line))).toEqual([]); expect(said.filter((line) => !piece.includes(line))).toEqual([]);
});
