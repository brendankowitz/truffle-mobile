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

/** Tells the service worker, once everything else is written, which files make up this release and what each must contain. */
function listRelease(): Plugin {
  return {
    name: 'list-release', apply: 'build',
    writeBundle({ dir = 'dist' }) {
      const worker = join(dir, 'sw.js');
      const page = join(dir, 'index.html'), list = (): Record<string, string> => Object.fromEntries(readdirSync(dir, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name)).filter((path) => path !== worker && !path.startsWith(join(dir, 'sound') + sep)).sort()
        .map((path) => [relative(dir, path).split(sep).join('/'), `sha256-${hash(readFileSync(path)).toString('base64')}`]));
      // The page says which release it is, so that it knows a new one from its own. A worker that was mended is a new one too.
      const version = hash(JSON.stringify(list()) + readFileSync(worker, 'utf8')).toString('hex').slice(0, 12);
      writeFileSync(page, readFileSync(page, 'utf8').replace('<head>', `<head>\n    <meta name="release" content="${version}" />`));
      const release = { version, files: list(), sounds: sounds() };
      writeFileSync(worker, readFileSync(worker, 'utf8').replace('__RELEASE__', () => JSON.stringify(release)));
    },
  };
}

export default defineConfig({
  // Relative, so that one build runs from a GitHub Pages folder, a local preview and an app's own files alike.
  base: './',
  plugins: [react(), tsconfigPaths(), listSounds(), listRelease()],
  build: {
    assetsInlineLimit: 0, chunkSizeWarningLimit: 700,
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
