/// <reference types="vitest/config" />
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

const hash = (text: Buffer | string): Buffer => createHash('sha256').update(text).digest(), SOUND = 'public/sound';
/** Music and voices, by an address that changes with the file. */
const sounds = (): Record<string, string> => Object.fromEntries((existsSync(SOUND) ? readdirSync(SOUND) : []).filter((name) => name.endsWith('.mp3')).sort()
  .map((name) => { const sum = hash(readFileSync(join(SOUND, name))); return [`sound/${name}?v=${sum.toString('hex').slice(0, 12)}`, `sha256-${sum.toString('base64')}`]; }));
/** Tells the page which of them there are. */
const listSounds = (): Plugin => ({ name: 'list-sounds', transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'sounds', content: Object.keys(sounds()).join(' ') }, injectTo: 'head' }] });

/** The places whose gate does not stand open from the first, and those that nobody can come to yet. A test holds this to the places there are. */
export const LATER: readonly string[] = ['plenty', 'canterbury', 'manjimup'];
/** What else is listed apart: the wild animals, whose pictures come with the first of them. */
const APART: readonly string[] = [...LATER, 'wild'];
/** What the names of pictures begin with that wait for a place nobody can come to yet. `src/render/urls.ts` leaves the files out, and a test holds the two together. */
export const UNOPENED: readonly string[] = ['manjimup', 'cabbage', 'face-sterling', 'icon-send', 'icon-fill', 'icon-mow', 'icon-forest', 'wild-parrot', 'wild-wren', 'wild-kangaroo', 'wild-quenda', 'wild-puffin', 'wild-back-manjimup', 'wild-back-cabbage'];
/** For trying out the island before it opens: `ISLAND=yes npm run dev`. It has to be asked for, so that nothing of it is in the game itself. */
const ISLAND = process.env['ISLAND'] === 'yes';
/** `ORCHARDS=all` opens the orchards, and leaves the island shut. */
const ORCHARDS = process.env['ORCHARDS'] === 'all', ISLES: readonly string[] = ['cabbage', 'wild-puffin', 'wild-back-cabbage'];
const waits = (begins: string): boolean => (ISLES.includes(begins) ? !(ISLAND && begins === 'cabbage') : !ORCHARDS);
const openIsland = (): Plugin => ({ name: 'open-island', enforce: 'pre', transform: (code, id) => {
  if (!ISLAND || !/src\/app\/apart\.ts$/.test(id)) return null;
  const open = code.replace(/(ISLAND: .* = )null;/, "$1() => import('./island/index');");
  if (open === code) throw new Error('The way to the island is not where it was');
  return open;
} });
/** The page knows a picture by its frame too, so those go as well. */
const leaveOut = (): Plugin => ({ name: 'leave-out', enforce: 'pre', transform: (code, id) => {
  if (!id.endsWith('design/art/frames.json')) return null;
  return JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(code) as Record<string, unknown>).filter(([name]) => !UNOPENED.some((begins) => waits(begins) && (name === begins || name.startsWith(`${begins}-`))))));
} });
/** For trying a place out before it opens: `ORCHARDS=all npm run dev`. It changes the list of places, their words, and which pictures are left out, in the source on its way into the page, so that nothing of it is in the game itself. */
const openAll = (): Plugin => ({ name: 'open-all', enforce: 'pre', transform: (code, id) => {
  if (process.env['ORCHARDS'] !== 'all') return null;
  if (id.endsWith('src/story/apart.ts')) return "import { FLOWN } from './flown';\nimport * as WORDS from './manjimup';\nexport const SOUTH = { ...WORDS, FLOWN };";
  if (id.endsWith('src/render/urls.ts')) {
    const drawn = code.replace(/, '!\.\.\/\.\.\/design\/(?:art|cards)\/([^']*?)(?:-\*)?\.webp'/g, (left, name: string) => (ISLES.includes(name) ? left : ''));
    if (drawn === code) throw new Error('The pictures that are left out are not where they were');
    return drawn;
  }
  if (!id.endsWith('src/game/content.ts')) return null;
  const all = code.replace(/(PLACE_IDS: readonly PlaceId\[\] = )\[[^\]]*\]/, '$1Object.keys(PLACES) as PlaceId[]');
  if (all === code) throw new Error('The list of open places is not where it was');
  return all;
} });
/** Tells the service worker, once everything else is written, which files make up this release and what each must contain. */
function listRelease(): Plugin {
  return {
    name: 'list-release', apply: 'build',
    writeBundle({ dir = 'dist' }, bundle) {
      // The pictures of a place that is not open from the first are listed apart, as not everybody fetches them.
      const places: Record<string, Record<string, string>> = {}, apart = new Map(Object.values(bundle).flatMap((file) => { const place = file.type === 'asset' ? /design\/art\/([a-z]+)-/.exec(file.originalFileNames[0] ?? '')?.[1] : undefined; return place !== undefined && APART.includes(place) ? [[file.fileName, place] as const] : []; }));
      const worker = join(dir, 'sw.js');
      const page = join(dir, 'index.html'), list = (): Record<string, string> => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name)).filter((path) => path !== worker && !path.startsWith(join(dir, 'sound') + sep)).sort()
        .map((path) => [relative(dir, path).split(sep).join('/'), `sha256-${hash(readFileSync(path)).toString('base64')}`]));
      // The page says which release it is, so that it knows a new one from its own. A worker that was mended is a new one too.
      const version = hash(JSON.stringify(list()) + readFileSync(worker, 'utf8')).toString('hex').slice(0, 12);
      writeFileSync(page, readFileSync(page, 'utf8').replace('<head>', `<head>\n    <meta name="release" content="${version}" />`));
      const all = list(), files = Object.fromEntries(Object.entries(all).filter(([file]) => !apart.has(file)));
      for (const [file, place] of apart) (places[place] ??= {})[file] = all[file] ?? '';
      const release = { version, files, sounds: sounds(), places };
      writeFileSync(worker, readFileSync(worker, 'utf8').replace('__RELEASE__', () => JSON.stringify(release)));
    },
  };
}

export default defineConfig({
  // Relative, so that one build runs from a GitHub Pages folder, a local preview and an app's own files alike.
  base: './',
  plugins: [openAll(), openIsland(), leaveOut(), react(), tsconfigPaths(), listSounds(), listRelease()],
  build: {
    assetsInlineLimit: 0, chunkSizeWarningLimit: 700,
    // Otherwise each piece of the program is fetched ahead by a `<link>` too, and when one of the island had failed so, WebKit did not ask for it again, not even after a new load. The styles of a piece still come before it.
    modulePreload: false,
    rollupOptions: {
      input: { index: 'index.html', sw: 'src/offline/worker.ts' },
      // A worker rules over the folder it is in, and is looked up by a name that never changes.
      output: { entryFileNames: ({ name }) => (name === 'sw' ? 'sw.js' : 'assets/[name]-[hash].js') },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    // Whole contracts and a lint run take seconds, and a busy machine takes several times longer.
    testTimeout: 30_000,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'tests/{lint,balance}/**/*.test.ts'],
  },
});
