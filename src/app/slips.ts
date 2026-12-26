/**
 * A finger, a mouse or a key that comes down twice at once means the first time only. The first tap closes a sheet, and
 * the second would press whatever lay under it. So for half a second after a sheet has closed or changed, no press and
 * no click gets through, wherever it lands: a dock button, the next sheet, or the picture. Nothing is made inert, and
 * scrolling, focus and reading go on as ever. What is marked `data-free` still takes a finger at any time, but not the
 * buttons on it. It is for where a finger is held and moved, and no tap costs anything.
 *
 * Only the times are compared. A timer that comes late therefore holds nobody up.
 */
export const SLIP_MS = 500;
/** How long after it was made a tap may be handed over by a page that was busy, and still count as made in time. */
const LATE_MS = 1_000;
const PRESSES = ['Enter', ' '];
const isFree = (on: EventTarget | null): boolean => on instanceof Element && on.closest('button, [data-free]')?.hasAttribute('data-free') === true;

export class Slips {
  readonly #now: () => number;
  #page: Document | null = null;
  /** When the game listens again. */
  #until = 0;
  /** Until when a click still belongs to a press that began too early. While that is held, there is no end to it. */
  #owed = 0;
  #timer = 0;

  constructor(now: () => number = () => performance.now()) { this.#now = now; }

  /** A sheet has closed, or has made way for another. */
  changed(): void { if (this.#page === null) return; this.#until = this.#now() + SLIP_MS; this.#say(this.#page); }
  /** Marks the page for as long as it lasts, so that the tests have something to wait for. */
  #say(page: Document): void {
    const left = this.#until - this.#now();
    clearTimeout(this.#timer);
    page.documentElement.toggleAttribute('data-settling', left > 0);
    if (left > 0) this.#timer = window.setTimeout(() => { this.#say(page); }, Math.ceil(left));
  }
  /** The browser dates a tap when it is made. The cap is for one whose clock does not agree with the page's. */
  #early({ timeStamp }: Event): boolean { const now = this.#now(); return now < this.#until || (timeStamp < this.#until && now < this.#until + LATE_MS); }

  /** Goes before everything else on the page. Returns how to stop. */
  listen(page: Document): () => void {
    const stop = new AbortController(), first = { capture: true, signal: stop.signal };
    this.#page = page; this.#until = 0; this.#owed = 0;
    const press = (event: Event): boolean => { const early = !isFree(event.target) && this.#early(event); this.#owed = early ? Infinity : 0; return early; };
    // The click comes right after this, and may be on its way when the half second ends.
    const release = (): void => { if (this.#owed === Infinity) this.#owed = this.#now() + SLIP_MS; };
    // The picture goes by presses and not by clicks. Not `preventDefault`, or a finger could not scroll.
    page.addEventListener('pointerdown', (event) => { if (press(event)) event.stopImmediatePropagation(); }, first);
    page.addEventListener('pointerup', release, first);
    page.addEventListener('pointercancel', release, first);
    page.addEventListener('keydown', (event) => { if (!PRESSES.includes(event.key)) return; if (!event.repeat) press(event); else if (event.key === 'Enter') event.preventDefault(); }, first);
    page.addEventListener('keyup', ({ key }) => { if (PRESSES.includes(key)) release(); }, first);
    page.addEventListener('click', (event) => { if (!this.#early(event) && this.#now() >= this.#owed) return; this.#owed = 0; event.preventDefault(); event.stopImmediatePropagation(); }, first);
    return () => { stop.abort(); clearTimeout(this.#timer); page.documentElement.removeAttribute('data-settling'); this.#page = null; };
  }
}
export const slips = new Slips();
