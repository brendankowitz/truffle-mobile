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

/** The places whose gate does not stand open from the first. A test holds this to the places there are. */
export const LATER: readonly string[] = ['plenty', 'canterbury', 'manjimup', 'quercy'];
/** What else is listed apart: the island, and the wild animals, whose pictures come with the first of them. */
const APART: readonly string[] = [...LATER, 'cabbage', 'wild'];
/** What is not named after a place, but is seen at one alone and comes with it: the island's bird, and at Manjimup the four that live nowhere else, Sterling Vance, and the pictures of the box and the forest, and at Quercy its six, the buyer, Sterling Vance, who speaks there too (all of him but the strip of his small movements, for which there is no room), and the pictures of the rope and the gale. What two of them name is listed with both, and fetched once. A test holds the animals to where they live. */
const OWN = { cabbage: /^(?:wild-(?:puffin-|back-cabbage$)|moving-puffin-)/, manjimup: /^(?:wild-(?:(?:parrot|wren|kangaroo|quenda)-|back-manjimup$)|face-sterling-|icon-(?:send$|fill$|mow$|forest-))/, quercy: /^(?:wild-(?:(?:jay|squirrel|deer|robin|owl|lizard)-|back-quercy$)|face-buyer-|face-sterling-(?!more$)|icon-(?:nod$|rope$|props$|wind-))/ };
/** Each wild animal as it moves is a list of its own, `moving-<kind>`. */
const MOVING = /^moving-[a-z]+(?=-)/;
/** Which of them a picture belongs to, if any. The perch of the wild ones comes with the game itself, as animals of more than one list sit on it. */
function placesOf(name: string): readonly string[] {
  const own = Object.entries(OWN).filter(([, theirs]) => theirs.test(name)).map(([place]) => place);
  if (own.length > 0) return own;
  const place = (MOVING.exec(name) ?? /^(?!wild-post$)[a-z]+(?=-)/.exec(name))?.[0];
  return place !== undefined && (APART.includes(place) || MOVING.test(name)) ? [place] : [];
}
/** What the names of pictures are, or begin with, that wait for a place nobody can come to yet. `src/render/urls.ts` leaves the files out, and a test holds the two together. */
export const UNOPENED: readonly string[] = ['teruel', 'face-bea', 'wild-vulture', 'wild-hare', 'wild-ibex', 'wild-redstart', 'wild-chough', 'wild-lark', 'wild-back-teruel', 'moving-vulture', 'moving-hare', 'moving-ibex', 'moving-redstart', 'moving-chough', 'moving-lark'];
/** The page knows a picture by its frame too, so those go as well. */
const leaveOut = (): Plugin => ({ name: 'leave-out', enforce: 'pre', transform: (code, id) => {
  if (process.env['ORCHARDS'] === 'all' || !id.endsWith('design/art/frames.json')) return null;
  return JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(code) as Record<string, unknown>).filter(([name]) => !UNOPENED.some((begins) => name === begins || name.startsWith(`${begins}-`)))));
} });
/** For trying a place out before it opens: `ORCHARDS=all npm run dev`. It changes the list of places, their words, and which pictures are left out, in the source on its way into the page, so that nothing of it is in the game itself. */
const openAll = (): Plugin => ({ name: 'open-all', enforce: 'pre', transform: (code, id) => {
  if (process.env['ORCHARDS'] !== 'all') return null;
  if (id.endsWith('src/story/apart.ts')) return "import * as WORDS from './teruel';\nexport const TRAPPED = WORDS;";
  if (id.endsWith('src/render/urls.ts')) {
    const drawn = code.replace(/, '!\.\.\/\.\.\/design\/(?:art|cards)\/[^']*'/g, '');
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
      const places: Record<string, Record<string, string>> = {}, apart = new Map<string, readonly string[]>();
      for (const file of Object.values(bundle)) {
        if (file.type === 'asset') { const of = placesOf(/design\/art\/([^/]+)\.(?:webp|json)$/.exec(file.originalFileNames[0] ?? '')?.[1] ?? ''); if (of.length > 0) apart.set(file.fileName, of); }
        // The evening on the island is a piece of the program that nobody else needs, with a style of its own. So are the test games.
        else { const piece = /src\/app\/(island|trial)\/index\.ts$/.exec(file.facadeModuleId ?? '')?.[1]; if (piece !== undefined) for (const name of [file.fileName, ...file.viteMetadata?.importedCss ?? []]) apart.set(name, [piece === 'island' ? 'cabbage' : piece]); }
      }
      const worker = join(dir, 'sw.js');
      const page = join(dir, 'index.html'), list = (): Record<string, string> => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name)).filter((path) => path !== worker && !path.startsWith(join(dir, 'sound') + sep)).sort()
        .map((path) => [relative(dir, path).split(sep).join('/'), `sha256-${hash(readFileSync(path)).toString('base64')}`]));
      // The page says which release it is, so that it knows a new one from its own. A worker that was mended is a new one too.
      const version = hash(JSON.stringify(list()) + readFileSync(worker, 'utf8')).toString('hex').slice(0, 12);
      writeFileSync(page, readFileSync(page, 'utf8').replace('<head>', `<head>\n    <meta name="release" content="${version}" />`));
      const all = list(), files = Object.fromEntries(Object.entries(all).filter(([file]) => !apart.has(file)));
      for (const [file, of] of apart) for (const place of of) (places[place] ??= {})[file] = all[file] ?? '';
      const release = { version, files, sounds: sounds(), places };
      writeFileSync(worker, readFileSync(worker, 'utf8').replace('__RELEASE__', () => JSON.stringify(release)));
    },
  };
}

export default defineConfig({
  // Relative, so that one build runs from a GitHub Pages folder, a local preview and an app's own files alike.
  base: './',
  plugins: [openAll(), leaveOut(), react(), tsconfigPaths(), listSounds(), listRelease()],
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
