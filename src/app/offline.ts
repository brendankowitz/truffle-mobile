/** The page's side of the service worker: asks for it once the title is up, and says when a new version waits. */
import { ownVersion, startAfresh } from './afresh';
import { isWrapped } from './wrapped';

const HOUR_MS = 3_600_000;
/** How long a new release may take to take over, before it is fetched from the net instead. */
const TAKES_MS = 10_000;
/** How long a waiting worker has to say which release it is. */
const SAYS_MS = 3000;

/** A page without https has none, which the types do not say. Where they are forbidden, even looking can fail. */
function allowed(): ServiceWorkerContainer | undefined {
  try { return navigator.serviceWorker; } catch { return undefined; }
}
/** Which release a worker belongs to, or null if it does not say. */
const versionOf = (worker: ServiceWorker): Promise<unknown> => new Promise((say) => {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = ({ data }) => { port1.close(); say(data); };
  setTimeout(() => { port1.close(); say(null); }, SAYS_MS);
  worker.postMessage('which', [port2]);
});

export class Offline {
  /** A whole new release has arrived, and waits for the game to be closed or for the player's word. */
  ready = false;
  /** Why the page starts afresh in a moment: the new release takes over, or somebody tries again. Until then nothing may be begun, as it would be lost where it cannot be saved. */
  leaving: 'new' | 'again' | null = null;
  #registration: ServiceWorkerRegistration | null = null;
  #asked = false;
  #looked = 0;
  /** Whether music and voices are wanted, and the worker that was told so since there was a net. */
  #sounds = false;
  #told: ServiceWorker | null = null;
  /** What the names of the pictures begin with that are wanted first. */
  #first = '';
  /** The places whose pictures are wanted, and those that a worker was told of since there was a net. */
  readonly #places = new Set<string>(); #toldOf: { readonly worker: ServiceWorker; readonly places: Set<string> } | null = null;
  readonly #watchers = new Set<() => void>();

  readonly watch = (watcher: () => void): (() => void) => { this.#watchers.add(watcher); return () => { this.#watchers.delete(watcher); }; };

  /** Harmless to call again. Without a worker, as in some private windows, the game is what it always was. */
  async start(): Promise<void> {
    if (this.#asked || isWrapped()) return;
    const workers = allowed();
    if (workers === undefined) return;
    this.#asked = true;
    // Only what was asked for here may start the page afresh.
    workers.addEventListener('controllerchange', () => { if (this.leaving !== null) location.reload(); else void this.#see(); });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.#look(); });
    window.addEventListener('online', () => { void this.#register(workers); this.#told = null; this.#toldOf = null; if (this.#sounds) this.keepSounds(); this.#keepPlaces(); });
    await this.#register(workers);
    // On the home screen it is somebody's game, and the phone should not clear it away to make room.
    if (window.matchMedia('(display-mode: standalone)').matches) try { await navigator.storage.persist(); } catch { /* Older phones cannot be asked. */ }
  }
  async #register(workers: ServiceWorkerContainer): Promise<void> {
    if (this.#registration?.active != null) return;
    try {
      const registration = await workers.register(new URL('sw.js', document.baseURI), { updateViaCache: 'none' });
      // Another window can have held on to a worker whose files were dropped.
      registration.active?.postMessage('mend');
      if (registration === this.#registration) return;
      this.#registration = registration;
      const follow = (): void => { registration.installing?.addEventListener('statechange', () => { void this.#see(); }); };
      registration.addEventListener('updatefound', follow);
      // One can be on its way already, asked for by another window or by the browser itself.
      follow();
      void this.#see();
      // Left to itself, a browser takes half a minute to look.
      this.#update();
    } catch { /* No net, no room, or not allowed. The next start asks again. */ }
  }
  /** Has the worker fetch music and voices for playing without a net. Not before the first touch, and as soon as there is a worker. */
  keepSounds(): void {
    this.#sounds = true;
    const worker = this.#registration?.active ?? null;
    if (worker !== null && worker !== this.#told) { this.#told = worker; worker.postMessage('keep sounds'); }
  }
  /** Has the worker fetch the pictures of a place that is open, so that it can be played without a net, and those whose names begin with `first` before the others. It is told each time, as it does not say whether it could, and it fetches only what is not here. */
  keepPlace(place: string, first = ''): void { this.#first = first === '' ? this.#first : first; this.#places.add(place); this.#toldOf?.places.delete(place); this.#keepPlaces(); }
  #keepPlaces(): void {
    const worker = this.#registration?.active ?? null;
    if (worker === null) return;
    if (this.#toldOf?.worker !== worker) this.#toldOf = { worker, places: new Set() };
    // By itself, as a worker of an earlier release does not know it.
    if (this.#first !== '' && [...this.#places].some((place) => this.#toldOf?.places.has(place) !== true)) worker.postMessage(`first ${this.#first}`);
    for (const place of this.#places) if (!this.#toldOf.places.has(place)) { this.#toldOf.places.add(place); worker.postMessage(`keep place ${place}`); }
  }
  async #see(): Promise<void> {
    this.#keepPlaces();
    if (this.#sounds) this.keepSounds();
    // Beside a worker at work, one that waits is another release. The first one never waits. But a page that came from the net
    // can be that release already, and one that was taken back can leave this very release waiting.
    const waiting = this.#registration?.active == null ? null : this.#registration.waiting;
    const ready = waiting !== null && await versionOf(waiting) !== ownVersion();
    if ((this.#registration?.waiting ?? null) === waiting) this.#tell({ ready });
  }
  #tell(now: { readonly ready?: boolean; readonly leaving?: 'new' | 'again' }): void {
    const { ready = this.ready, leaving = this.leaving } = now;
    if (ready === this.ready && leaving === this.leaving) return;
    Object.assign(this, { ready, leaving });
    for (const watcher of this.#watchers) watcher();
  }
  /** A game kept open for days still hears of a new version. */
  #look(): void {
    if (Date.now() - this.#looked >= HOUR_MS) this.#update();
  }
  #update(): void {
    if (this.#registration?.active == null) return;
    this.#looked = Date.now();
    this.#registration.update().catch(() => undefined);
  }

  /** Fetches the page anew, for something that only a new page asks for again. That can take ten seconds. */
  again(): void { if (this.leaving !== null) return; this.#tell({ leaving: 'again' }); startAfresh(false); }

  /** Lets the new release take over, and starts it. */
  takeOver(): void {
    const waiting = this.#registration?.waiting ?? null;
    // Another window was quicker.
    if (waiting === null) { location.reload(); return; }
    this.#tell({ leaving: 'new' });
    waiting.postMessage('take over');
    // A browser may never let go of the old worker while the page is open. The screen stays covered until the page goes, so nothing is being played.
    setTimeout(() => { startAfresh(false); }, TAKES_MS);
  }
}
export const offline = new Offline();
