/**
 * A finger, a mouse or a key that comes down twice at once means the first time only. The first tap closes a sheet, and
 * the second would press whatever lay under it. So for half a second after a sheet has closed or changed, no press and
 * no click gets through, wherever it lands: a dock button, the next sheet, or the picture. Nothing is made inert, and
 * scrolling, focus and reading go on as ever. What is marked `data-free` still takes a finger at any time, but not the
 * buttons on it. It is for where a finger is held and moved, and no tap costs anything.
 *
 * A press on the land (`data-land`) belongs to the land. A block that is chosen makes the panel grow, and by the time the
 * finger is up a button may lie under it that was not there before. Its click goes to nobody. One that
 * no finger made, as from a screen reader, counts none (`detail`), and is let through.
 *
 * Only the times are compared. A timer that comes late therefore holds nobody up.
 */
export const SLIP_MS = 500;
/** How long after it was made a tap may be handed over by a page that was busy, and still count as made in time. */
const LATE_MS = 1_000;
const PRESSES = ['Enter', ' '];
const isFree = (on: EventTarget | null): boolean => on instanceof Element && on.closest('button, [data-free]')?.hasAttribute('data-free') === true;

const isLand = (on: EventTarget | null): boolean => on instanceof Element && on.closest('[data-land]') !== null;

/** The half second itself, and the one rule for what falls into it. */
export class Pause {
  readonly #now: () => number;
  #until = 0;
  constructor(now: () => number = () => performance.now()) { this.#now = now; }
  begin(): void { this.#until = this.#now() + SLIP_MS; }
  end(): void { this.#until = 0; }
  get left(): number { return this.#until - this.#now(); }
  /** The browser dates a tap when it is made, and that counts, not when the page gets to it. The cap is for a browser whose clock does not agree with the page's. */
  has(made: number): boolean { const now = this.#now(); return now < this.#until || (made < this.#until && now < this.#until + LATE_MS); }
}

export class Slips {
  readonly #pause: Pause;
  /** For how long a click still belongs to the press before it, once that has ended. */
  readonly #after: Pause;
  #page: Document | null = null;
  /** The last press, until its click has come. */
  #press: { readonly made: number; readonly early: boolean; readonly land: boolean; held: boolean } | null = null;
  #click: { readonly event: Event; readonly made: number } | null = null;
  #timer = 0;

  constructor(now?: () => number) { this.#pause = new Pause(now); this.#after = new Pause(now); }

  /** A sheet has closed, or has made way for another. */
  changed(): void { if (this.#page === null) return; this.#pause.begin(); this.#say(this.#page); }
  /** Marks the page for as long as it lasts, so that the tests have something to wait for. */
  #say(page: Document): void {
    const { left } = this.#pause;
    clearTimeout(this.#timer);
    page.documentElement.toggleAttribute('data-settling', left > 0);
    if (left > 0) this.#timer = window.setTimeout(() => { this.#say(page); }, Math.ceil(left));
  }
  /** When the finger or the key came down that this click is from. A click without any, as a screen reader sends it, has only its own time. */
  madeAt(click: Event): number { return this.#click?.event === click ? this.#click.made : click.timeStamp; }

  /** Goes before everything else on the page. Returns how to stop. */
  listen(page: Document): () => void {
    const stop = new AbortController(), first = { capture: true, signal: stop.signal };
    this.#page = page; this.#pause.end(); this.#press = null; this.#click = null;
    const press = ({ target, timeStamp }: Event): boolean => { const early = !isFree(target) && this.#pause.has(timeStamp); this.#press = { made: timeStamp, early, land: isLand(target), held: true }; return early; };
    // The click comes right after this, and may be on its way when the half second ends.
    const release = (): void => { if (this.#press?.held === true) { this.#press.held = false; this.#after.begin(); } };
    // The picture goes by presses and not by clicks. Not `preventDefault`, or a finger could not scroll.
    page.addEventListener('pointerdown', (event) => { if (press(event)) event.stopImmediatePropagation(); }, first);
    page.addEventListener('pointerup', release, first);
    page.addEventListener('pointercancel', release, first);
    page.addEventListener('keydown', (event) => { if (!PRESSES.includes(event.key)) return; if (!event.repeat) press(event); else if (event.key === 'Enter') event.preventDefault(); }, first);
    page.addEventListener('keyup', ({ key }) => { if (PRESSES.includes(key)) release(); }, first);
    page.addEventListener('click', (event) => {
      const from = this.#press !== null && (this.#press.held || this.#after.has(event.timeStamp)) ? this.#press : null;
      this.#press = null; this.#click = { event, made: from?.made ?? event.timeStamp };
      if (from?.early === true || (from?.land === true && event.detail > 0 && !isLand(event.target)) || this.#pause.has(event.timeStamp)) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, first);
    return () => { stop.abort(); clearTimeout(this.#timer); page.documentElement.removeAttribute('data-settling'); this.#page = null; };
  }
}
export const slips = new Slips();
