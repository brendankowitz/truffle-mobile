/** Serves a build from a folder, and can lack one of its files. A request that a test stops by `page.route` never leaves the browser, and WebKit takes that for something else than a net that fails. */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test as base, type Page } from '@playwright/test';

export const TYPES: Readonly<Record<string, string>> = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
export interface Site { readonly url: string; /** What cannot be had, and whether the net fails there or a new release has no such file. */ lacks: { readonly what: RegExp; readonly how: 'drop' | 'gone' } | null; readonly close: () => void }

export async function serve(dir: string): Promise<Site> {
  const site = { url: '', lacks: null, close: () => { server.closeAllConnections(); server.close(); } } as { -readonly [Key in keyof Site]: Site[Key] };
  const server = createServer((request, response) => {
    const name = new URL(request.url ?? '/', 'http://site').pathname.slice(1) || 'index.html', { lacks } = site, lacking = lacks?.what.test(name) === true;
    if (lacking && lacks.how === 'drop') { request.socket.destroy(); return; }
    try { if (lacking) throw new Error('Gone'); response.writeHead(200, { 'content-type': TYPES[name.split('.').at(-1) ?? ''] ?? 'application/octet-stream', 'cache-control': 'max-age=600' }).end(readFileSync(join(dir, name))); } catch { response.writeHead(404).end(); }
  });
  await new Promise<void>((ready) => { server.listen(0, '127.0.0.1', ready); });
  site.url = `http://localhost:${String((server.address() as AddressInfo).port)}/`;
  return site;
}
/** All that the page asks for of these files and writes down, in order, to be told when a test fails. */
export function listen(page: Page, what: RegExp): readonly string[] {
  const told: string[] = [];
  page.on('console', (one) => { if (one.type() === 'error') told.push(`error: ${one.text()}`); }); page.on('pageerror', ({ message }) => { told.push(`thrown: ${message}`); }); page.on('load', () => { told.push('loaded'); });
  page.on('request', (one) => { if (what.test(one.url())) told.push(`asked: ${one.url()}`); }); page.on('requestfailed', (one) => { if (what.test(one.url())) told.push(`failed: ${one.url()}, ${one.failure()?.errorText ?? ''}`); }); page.on('response', (one) => { if (what.test(one.url())) told.push(`answered: ${String(one.status())} ${one.url()}`); });
  return told;
}
/** With the game as built where the island can be tried. */
export const test = base.extend<object, { tried: string }>({
  // Built once for each worker, in a folder of its own.
  // eslint-disable-next-line no-empty-pattern -- Playwright asks for the braces.
  tried: [async ({}, give) => { const dir = mkdtempSync(join(tmpdir(), 'trufflewick-')); execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dir, '--emptyOutDir', '--logLevel', 'silent'], { env: { ...process.env, ISLAND: 'yes', NODE_ENV: 'production' } }); await give(dir); rmSync(dir, { recursive: true }); }, { scope: 'worker', timeout: 120_000 }],
});
