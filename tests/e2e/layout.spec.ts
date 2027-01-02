/** Every screen and sheet on a tall phone and on a small one, with plain and with large text: all of it can be read, and reached with a thumb. */
import type { Crop, GameState, Outlook } from '../../src/game/state';
import { expect, test, type Page } from '@playwright/test';
import { BLOCKS, COMPANIONS, CONTRACTS, KINDS, PLACE_IDS, type Good, type StoryId } from '@game/content';
import { begin } from '@game/events';
import { newGame } from '@game/newGame';
import { isRun } from '@game/saved';
import { apply } from '@game/step';
import { newProfile, openRun, type Profile } from '@progress/profile';
import { BESIDE, fitOf, HALF, nameOf, placeOf } from '@render/layout';
import { CARDS, newDog, type CardId } from '@game/cards';
import { CARD_WORDS, cardWordsFor } from '../../src/story/cards';
import { CAUSES, TALES } from '../../src/story/endings';
import { PLACE_WORDS } from '../../src/story/places';
import { EVENT_WORDS } from '../../src/story/events';
import { answer, awake, comes, drawn, ease, free, graphics, lead, pick, placesOf, press as touch, sure, tab, tap, tapBlock } from './playing';
import { open as southern, reach } from './southern';
import { autumn } from './roped';
import { after, at, dig, EVERY_PAGE, goOn, kept, KEY, lay, morningOf, TOO_SOON, walk, type Moment } from './saves';

const SIZES = [{ width: 390, height: 844 }, { width: 360, height: 640 }] as const;

/** Looks over whatever is up, and says in words what is wrong with it. */
const faults = (page: Page): Promise<string[]> => page.evaluate(() => {
  // What lies over the rest is all that can be used: a sheet, or the advice while it is open, which another tap closes.
  const LEAST = 44, wrong = new Set<string>(), { innerWidth: wide, innerHeight: high } = window, main = document.querySelector('main') ?? document.body;
  const dialogs = [...document.querySelectorAll('.tw :is([role=dialog], [role=alert])')], top = dialogs.at(-1) ?? main.querySelector('[data-testid=advice][aria-expanded=true]') ?? main;
  /** The blocks as buttons for a screen reader are out of sight on purpose, and so are words for it alone. An orchard's card beside the middle waits to be swiped there: 'every card in the middle' looks at it then. */
  const seen = (one: Element): boolean => one.closest('[inert], [aria-hidden=true], [aria-label=Blocks], .unseen, .place[aria-checked=false]') === null && one.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && one.getBoundingClientRect().width > 0;
  const nameOf = (one: Element): string => `${one.tagName.toLowerCase()} "${(one.getAttribute('aria-label') ?? one.textContent).trim().replace(/\s+/g, ' ').slice(0, 40)}"`;
  const px = (n: number): string => String(Math.round(n * 10) / 10);
  const parents = (one: Element): Element[] => { const all: Element[] = []; for (let at = one.parentElement; at !== null; at = at.parentElement) all.push(at); return all; };
  /** What a finger cannot scroll. A page can, which would hide that something is out of reach. */
  const stuck = (one: Element): readonly [across: boolean, down: boolean] => { const { overflowX, overflowY } = getComputedStyle(one), page = one === document.documentElement; return [page || overflowX === 'hidden', page || overflowY === 'hidden']; };
  /** Whether it stays where it is, because nothing round it scrolls. */
  const still = (one: Element): boolean => getComputedStyle(one).overflowY !== 'auto';
  const show = (one: Element): boolean => { one.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); let moved = false; for (const at of parents(one)) { const [across, down] = stuck(at); if (across && at.scrollLeft !== 0) { at.scrollLeft = 0; moved = true; } if (down && at.scrollTop !== 0) { at.scrollTop = 0; moved = true; } } return moved; };
  /** The part of the screen in which something can be seen, after whatever is round it has cut off the rest. */
  const windowOf = (one: Element): { left: number; right: number; top: number; bottom: number } => {
    const view = { left: 0, right: wide, top: 0, bottom: high };
    for (const at of parents(one)) if (getComputedStyle(at).overflowY !== 'visible' && at !== document.documentElement && at !== document.body) { const box = at.getBoundingClientRect(); view.left = Math.max(view.left, box.left); view.right = Math.min(view.right, box.right); view.top = Math.max(view.top, box.top); view.bottom = Math.min(view.bottom, box.bottom); }
    return view;
  };
  const hit = (one: Element, x: number, y: number): Element | null => { const on = document.elementFromPoint(x, y); return on === null || one.contains(on) || on.contains(one) ? null : on; };

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!one.matches('button, a[href], summary, textarea, input, [role=switch], [role=radio], [role=tab]') || !seen(one) || one.matches(':disabled')) continue;
    const moved = show(one), box = one.getBoundingClientRect(), view = windowOf(one), name = nameOf(one);
    if (box.width < LEAST - 0.5 || box.height < LEAST - 0.5) wrong.add(`too small: ${name} is ${px(box.width)} by ${px(box.height)}`);
    const over = Math.max(view.left - box.left, box.right - view.right, view.top - box.top, box.bottom - view.bottom);
    if (over > 1) { wrong.add(`out of reach: ${name} by ${px(over)}${moved ? ', and nothing there scrolls' : ''}`); continue; }
    const cover = hit(one, box.left + box.width / 2, box.top + box.height / 2);
    if (cover !== null) wrong.add(`covered: ${name} by ${nameOf(cover)}`);
  }

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!seen(one) || one === main || one.textContent.trim() === '') continue;
    const { overflowY, fontSize } = getComputedStyle(one);
    if ((overflowY === 'hidden' || overflowY === 'clip') && one.scrollHeight > one.clientHeight + parseFloat(fontSize) * 0.3) wrong.add(`cuts off its own text: ${nameOf(one)}, ${one.scrollHeight} in ${one.clientHeight}`);
  }

  const words = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  while (words.nextNode() !== null) {
    const text = words.currentNode, one = text.parentElement;
    if (one === null || (text.textContent ?? '').trim() === '' || !seen(one) || one.closest('textarea') !== null) continue;
    show(one);
    const range = document.createRange(); range.selectNodeContents(text);
    // A font draws in a taller box than its line has.
    const box = range.getBoundingClientRect(), slack = parseFloat(getComputedStyle(one).fontSize) * 0.3, name = `"${(text.textContent ?? '').trim().slice(0, 40)}"`, view = windowOf(one);
    if (box.width === 0) continue;
    if (box.left < view.left - 1 || box.right > view.right + 1) wrong.add(`cut off at the side: ${name} by ${px(Math.max(view.left - box.left, box.right - view.right))}`);
    // What is taller than its window can be scrolled through.
    if (box.height <= view.bottom - view.top && (box.top < view.top - slack || box.bottom > view.bottom + slack)) wrong.add(`cut off above or below: ${name} by ${px(Math.max(view.top - box.top, box.bottom - view.bottom))}`);
    const holder = one.closest('button, summary, [role=switch], td, th, dd, dt');
    if (holder !== null && getComputedStyle(one).position !== 'absolute') { const round = holder.getBoundingClientRect(); if (box.left < round.left - 1 || box.right > round.right + 1 || box.top < round.top - slack || box.bottom > round.bottom + slack) wrong.add(`spills out of its ${holder.tagName.toLowerCase()}: ${name}`); }
    if (getComputedStyle(one).pointerEvents === 'none') continue;
    const [line] = range.getClientRects();
    if (line === undefined) continue;
    const x = line.left + line.width / 2, y = line.top + line.height / 2, cover = y > view.top && y < view.bottom ? hit(one, x, y) : null;
    if (cover !== null) wrong.add(`covered: ${name} by ${nameOf(cover)}`);
  }

  for (const one of [top, ...top.querySelectorAll('*')]) {
    if (!seen(one) || one.closest('[data-testid=board], svg') !== null) continue;
    const { left, right, top: above, bottom } = one.getBoundingClientRect(), { overflowX, overflowY } = getComputedStyle(one);
    if (left < -1 || right > wide + 1) wrong.add(`wider than the screen: ${nameOf(one)} from ${px(left)} to ${px(right)}`);
    if (overflowY === 'auto' && parents(one).every(still) && (above < -1 || bottom > high + 1)) wrong.add(`leaves the screen: ${nameOf(one)} from ${px(above)} to ${px(bottom)}`);
    if ((overflowX !== 'visible' || overflowY !== 'visible') && one.scrollWidth > one.clientWidth + 1 && one !== main && !one.matches('.places')) wrong.add(`scrolls sideways: ${nameOf(one)}, ${one.scrollWidth} in ${one.clientWidth}`);
  }
  return [...wrong];
});
/** For looking at the panels, which are laid out by the next picture. Whoever goes by where the land lies waits until it is `drawn`. */
const settled = (page: Page): Promise<void> => page.evaluate(async () => { for (let i = 0; i < 3; i += 1) await new Promise(requestAnimationFrame); });
/** Both sizes in one go. What is up stays up when the screen changes. */
async function onEach(page: Page, look: () => Promise<string[]>): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize(size);
    await expect.poll(() => page.evaluate(() => { const main = document.querySelector('main')?.getBoundingClientRect(); return [main?.width, main?.height]; })).toEqual([size.width, size.height]);
    await settled(page);
    expect.soft(await look(), `${size.width}x${size.height}`).toEqual([]);
  }
}

/** How high a block has to be, and how far from its middle the taps go that prove it: a pixel short of its corners, where it is wide enough for a finger that is rounded. */
const THUMB = 44, REACH = THUMB / 2 - 1;
/** One test each, as twenty taps are enough for one on a slow machine. Not left and right: a block is only a few pixels wide so near its tips, so these say as much about its place across. */
const SIDES = [['in the middle', 0], ['above it', -1], ['below it', 1]] as const;
type Side = (typeof SIDES)[number];
/** The blocks that are marked. Waits for the ones that are hoped for, but only as long as a missed tap deserves. */
const marks = (page: Page, hoped: readonly number[]): Promise<number[]> => page.evaluate(async (all) => {
  for (let frame = 0; ; frame += 1) {
    const now = [...document.querySelectorAll('[data-testid^=block-][aria-pressed=true]')].map((one) => Number(one.getAttribute('data-testid')?.slice(6)));
    if (now.join() === all.join() || frame === 10) return now;
    await new Promise(requestAnimationFrame);
  }
}, hoped);
/**
 * Says which blocks are too low for a thumb, by the places that the game gives, unless they may be `small`. Then taps
 * every block of the picture on one side, or those places could be wrong, and says which taps did not reach it. No tap
 * finds its block marked already by the one before.
 * None of these taps may spend anything. On the Ground `tidy` puts the panel back after each tap, and the land with it,
 * because a chosen block has one of another height there.
 */
async function missed(page: Page, toggles: boolean, [where, dy]: Side, small = false, tidy?: () => Promise<void>): Promise<string[]> {
  const all: string[] = [], ids = Array.from({ length: BLOCKS }, (_, id) => id), places = await placesOf(page, ids);
  if (!small) all.push(...places.flatMap(({ up }, id) => (up * 2 < THUMB ? [`${nameOf(id)} is ${(up * 2).toFixed(1)} high`] : [])));
  const run = openRun(await kept(page));
  let before = await marks(page, []);
  for (const [id, { x, y }] of places.entries()) {
    const hoped = toggles ? ids.filter((one) => before.includes(one) !== (one === id)) : [id];
    // On whole pixels, towards the middle. WebKit cuts off the rest of them.
    await page.touchscreen.tap(Math.round(x), dy < 0 ? Math.ceil(y - REACH) : Math.floor(y + dy * REACH));
    const now = await marks(page, hoped), hit = toggles ? ids.filter((one) => before.includes(one) !== now.includes(one)) : now;
    if (hit.join() !== String(id)) all.push(`${nameOf(id)}, ${where}: ${hit.length === 0 ? 'nothing' : hit.map(nameOf).join()}`);
    await tidy?.();
    before = tidy === undefined ? now : [];
  }
  expect(openRun(await kept(page)), 'only looking and marking').toEqual(run);
  return all;
}

type Go = (page: Page, more: Partial<Profile>) => Promise<void>;
/** Goes on with a save, and then to wherever in it is to be looked at. */
const from = (moment: Moment, then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => async (page, more) => { await goOn(page, at(moment), more); await then(page); };
const title = (moment: Moment | null, then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => async (page, more) => { await lay(page, moment === null ? null : at(moment), more); await page.goto('./'); await expect(page.getByTestId('start')).toBeVisible(); await then(page); };
const press = async (page: Page, name: string | RegExp): Promise<void> => { await touch(page.getByRole('button', { name })); };
/** The basket goes to market when somebody says so, from the Kennel. */
const weigh = (page: Page): Promise<void> => tap(page, 'market');
/** A tap on the first block that was searched, as a screen reader makes it. */
const searched = (page: Page): Promise<void> => page.getByTestId(`block-${at('market').hunted[0] ?? 0}`).dispatchEvent('click');
const end = async (page: Page): Promise<void> => { await pick(page); await comes(page, 'over'); };
/** To the lift of the first truffle, by a patient dog. */
const digging = async (page: Page, moment: Moment): Promise<ReturnType<typeof morningOf>> => { const twin = morningOf(at(moment), { patient: true }); await lead(page, walk(twin)); await tap(page, 'praise'); await expect(page.getByTestId('lift')).toBeVisible(); return twin; };

/** Another window, already of the next release, saves while this one is on the title. */
/** What a save from the next version may look like. */
const NEWER = JSON.stringify({ version: newProfile().version + 1 });
const overtaken = (page: Page): Promise<void> => page.evaluate(([key, text]) => { localStorage.setItem(key, text); window.dispatchEvent(new StorageEvent('storage', { key })); }, [KEY, NEWER] as const);

/** The phone is full, or lets no page keep anything. */
const full = (page: Page): Promise<void> => page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); }; });
/** To the scales, with this much of each on them and nothing else. */
const scales = (lies: Partial<Crop>): Go => async (page, more) => {
  const state = at('market'), crop: Crop = { black: 0, small: 0, over: 0, unripe: 0, rival: 0, quality: 1, way: 'hire', ...lies };
  Object.assign(state, { signed: 0, crop }); Object.assign(state.years.at(-1) ?? {}, { kg: crop.black + crop.over });
  await goOn(page, state, more);
  await weigh(page);
};

/** To the scales with 3 kg, some of it small, and hives with so many jars. A tile may be chosen, or so much be promised. */
const kitchen = (jars: number, good: Good | null = null, signed = 0): Go => async (page, more) => {
  const state = at('market'); state.wild.visit = null; Object.assign(state.farm, { places: [{ what: 'hives', since: 4 }, null], boxes: 2, weak: false, tired: false, crowded: false, frames: null, taken: null, jars, batch: null });
  Object.assign(state, { signed, crop: { black: 3, small: 0.8, over: 0.2, unripe: 0.1, rival: 0, quality: 0.95, way: 'hire' } satisfies Crop }); Object.assign(state.years.at(-1) ?? {}, { kg: 3.2 });
  await goOn(page, state, more); await tab(page, 'Kennel'); await weigh(page); if (good !== null) await tap(page, `cook-${good}`);
};

/** The same orchard, with the first ten blocks at that pH, and just tested. */
const limedTo = (state: GameState, ph: number): GameState => { for (const block of state.blocks.slice(0, 10)) Object.assign(block, { ph, known: { ...block.known, ph: { value: ph, at: state.season, added: 0 } } }); return state; };

/** The same orchard with no lime put on since any test, so that none is expected to be at the most. */
const justTested = (state: GameState): GameState => { for (const { known } of state.blocks) if (known.ph !== null) known.ph = { ...known.ph, added: 0 }; return state; };
/** The old orchard in its second spring, all tested, with 14 blocks that are past help. */
function oldOrchard(): GameState {
  const state = newGame(9, undefined, 'plenty');
  for (const { id, known } of state.blocks) Object.assign(known, { roots: id < 14 ? { lo: 2, hi: 14, at: 0 } : { lo: 45, hi: 60, at: 0 }, rival: { lo: 0, hi: 5, at: 0 }, mating: { value: 50, at: 0 }, ph: { value: 7.8, at: 0, added: 0 } });
  const there = (): boolean => state.season >= 4 && state.phase === 'work';
  for (let guard = 0; !there() && guard < 60; guard += 1) for (const command of [{ type: 'end' }, { type: 'card', pick: 0 }, { type: 'answer', choice: 2 }, { type: 'answer', choice: 1 }, { type: 'guess', label: 'true' }, { type: 'goOn' }] as const) if (!there()) apply(state, command);
  return state;
}

/** The interface breaks although the newest release has been fetched, over what is stored. */
async function broken(page: Page, stored: string): Promise<void> {
  await page.goto('./');
  await expect(page.getByTestId('start')).toBeVisible();
  await page.evaluate(([key, text]) => { localStorage.setItem(key, text); sessionStorage.setItem('trufflewick.afresh', document.querySelector<HTMLMetaElement>('meta[name=release]')?.content ?? ''); }, [KEY, stored] as const);
  // Leaving the page saves too, which must not write over a newer save.
  await page.addInitScript(() => { window.matchMedia = () => ({ addEventListener: () => undefined, get matches() { throw new Error('broken'); } }) as unknown as MediaQueryList; });
  await page.reload();
}

/** Back on the title from a run that has come to its end, with its gate still open. */
const finished: Go = (page, more) => title('lastEvening', async () => { await tap(page, 'continue'); await end(page); await page.reload(); await expect(page.getByTestId('start')).toBeVisible(); })(page, { ...EVERY_PAGE, ...more });

/** Sets out on a winter morning, which is saved as it begins. */
const setOut = async (page: Page): Promise<void> => { await tap(page, 'way-hire'); await page.getByTestId('block-6').dispatchEvent('click'); await tap(page, 'setout'); };
const UNSAVED = '[data-testid=unsaved]:has-text("Nothing is saved")';
/** Back on the title after something that could not be saved, and then wherever from there. */
const unkept = (then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => title('tested', async (page) => { await full(page); await press(page, 'Settings'); await press(page, 'Done'); await then(page); });

/** A sheet by its name, and the orchard with none over it. */
const GONE = '[role=alert]:has-text("The picture is gone")', sheet = (name: string): string => `[role=dialog][aria-label="${name}"]`, FREE = 'main:not(:has([role=dialog]))';
/** How to get to each screen, after what only that screen has. A tap that was not taken would leave the one before it, and that may well be without a fault. */
/** An orchard with a bird by it, whose first moment is a good one, and which has been photographed once before. */
const visited = (known = false): GameState => { const run = at('young'); run.wild.visit = { kind: 'pukeko', seed: 21 }; if (known) run.wild.photos.pukeko = { marks: 1, seed: 1, at: 1, close: false, place: 'gisborne' }; return run; };
const bird = (known: boolean, ...taps: readonly string[]): Go => async (page, more) => { await goOn(page, visited(known), more); for (const id of taps) await tap(page, id); };
/** Which frames are ripe. */
const HONEY = [true, false, true, true, false, true, true, false];
/** The same run at the work of a later season, with nothing done until then. */
const untilSeason = (run: GameState, season: number): GameState => {
  for (let guard = 0; (run.season < season || run.phase !== 'work') && guard < 90; guard += 1) for (const command of [{ type: 'end' }, { type: 'card', pick: 0 }, { type: 'answer', choice: 2 }, { type: 'answer', choice: 1 }, { type: 'guess', label: 'true' }, { type: 'goOn' }] as const) if (run.season < season || run.phase !== 'work') apply(run, command);
  return run;
};
/** An orchard with something of the farm beside it, in a season that asks for something. */
const farmed = (season: number, change: (run: GameState) => void, ...taps: readonly string[]): Go => async (page, more) => {
  const run = untilSeason(newGame(5), season);
  run.wild.visit = null; Object.assign(run.farm, { places: [{ what: 'hives', since: 4 }, null], boxes: 2 }); change(run);
  await goOn(page, run, more); for (const id of taps) await tap(page, id);
};
/** One of the smaller events, asked about in an orchard that bears, and gone on with by these taps. */
const story = (id: StoryId, ...taps: readonly string[]): Go => async (page, more) => {
  const run = at('tested'); run.wild.visit = null; run.cash = Math.max(run.cash, 5_000); run.labour = 4; begin(run, id);
  await goOn(page, run, more); for (const tapped of taps) { await tap(page, tapped); await awake(page); }
};
const SCREENS = {
  ...Object.fromEntries((['wet', 'bottle', 'guests', 'broker'] as const).map((id) => [`the event ${id}`, [`${sheet(EVENT_WORDS[id].title)} [data-testid=choice-1]`, story(id)]])) as Record<string, readonly [string, Go]>,
  'an event with three answers': [`${sheet(EVENT_WORDS.lunch.title)} [data-testid=choice-2]`, story('lunch')],
  'a block that somebody has named': [`${sheet(`${EVENT_WORDS.gaston.title}, what came of it`)} .came:has-text("He sits in block")`, story('gaston', 'choice-0')],
  'what is true of an event': [`${sheet(`${EVENT_WORDS.guests.title}, what came of it`)} [data-testid=goon]`, story('guests', 'choice-0', 'guess-inspired')],
  'an evening on which much comes back': ['.sheet:has-text("Gaston has gone home") [data-testid=card-0]', async (page, more) => { const run = at('evening'); run.tale = ['storm', 'friends', 'favour', 'gaston']; run.news = [{ what: 'Storm repairs', amount: -500 }, ...run.news]; await goOn(page, run, more); }],
  'the Farm tab with the stand': [`${FREE} .tiles:has([data-testid=yard])`, async (page, more) => { await farmed(8, () => undefined)(page, more); await tab(page, 'Farm'); }],
  'a question of the farm above the jobs': [`${FREE} [data-testid=asks]`, farmed(5, (run) => { run.farm.frames = [...HONEY]; })],
  'the farm stand': [`${sheet('The farm stand')} [data-testid=ask-shelf]`, async (page, more) => { await farmed(6, (run) => { run.farm.jars = 14; run.wild.photos.pukeko = { marks: 1, seed: 1, at: 1, close: false, place: 'gisborne' }; })(page, more); await page.getByTestId('stand').dispatchEvent('click'); }],
  'an empty place': [`${sheet('An empty place')} [data-testid=put-shelter]`, async (page, more) => { await farmed(8, () => undefined)(page, more); await page.getByTestId('stand').dispatchEvent('click'); await tap(page, 'place-1'); }],
  'the hives, asking twice': [`${sheet('Hives')} [data-testid=put-none].hot`, async (page, more) => { await farmed(8, () => undefined)(page, more); await page.getByTestId('stand').dispatchEvent('click'); await tap(page, 'place-0'); await tap(page, 'put-none'); }],
  'a crowded hive': [`${sheet('A crowded hive')} [data-testid=box]`, farmed(8, (run) => { run.farm.crowded = true; }, 'asks')],
  'the honey harvest': [`${sheet('The honey harvest')} .comb`, farmed(5, (run) => { run.farm.frames = [...HONEY]; }, 'asks', 'frame-0', 'frame-take', 'frame-1')],
  'the honey to sell or to keep': [`${sheet('40 jars of honey')} [data-testid=keep-jars]`, farmed(6, (run) => { run.farm.jars = 40; }, 'asks')],
  'where the sheep graze': [`${sheet('Where shall they graze?')} [data-testid=graze-19]`, async (page, more) => { const was = at('tested'), run = untilSeason(was, Math.ceil((was.season + 1) / 4) * 4); run.wild.visit = null; run.cash = 5_000; run.farm.places[1] = { what: 'sheep', since: 4 }; await goOn(page, run, more); await tap(page, 'asks'); }],
  'an animal by the orchard': ['[data-testid=visitor]', bird(false)],
  'the card of an animal': [`${sheet('A pūkeko')} :text("Your best picture")`, bird(true, 'visitor')],
  'the camera, one moment at a time': [`${sheet('The camera')} [data-testid=wait]`, (page, more) => bird(false, 'visitor', 'aim')(page, { ...more, settings: { ...newProfile().settings, ...more.settings, patient: true } })],
  'the camera, asking whether to leave': [`${sheet('The camera')} :text("It goes too")`, (page, more) => bird(false, 'visitor', 'aim', 'leave')(page, { ...more, settings: { ...newProfile().settings, ...more.settings, patient: true } })],
  'a picture': [`${sheet('The picture')} [data-testid=paid]`, bird(true, 'visitor', 'aim', 'shoot')],
  'the Almanac, with pictures of every animal': [`${sheet('Almanac')} .album article:nth-of-type(7)`, (page, more) => title(null, (one) => press(one, /^Almanac/))(page, { ...EVERY_PAGE, ...more, photos: Object.fromEntries(KINDS.map((kind, i) => [kind, { marks: 2, seed: i * 7 + 2, at: i, close: i % 2 === 0, place: i % 2 === 0 ? 'plenty' : 'gisborne' }])) })],
  'the title, for the first time': ['[data-testid=start]:has-text("Open the gate")', title(null)],
  'the title, with a run and unread pages': ['main:has([data-testid=continue]) [aria-label="2 new pages"]', (page, more) => title('tested')(page, { ...EVERY_PAGE, ...more })],
  'the title, with a run that is over': ['[data-testid=continue]:has-text("How it ended")', finished],
  'the title, asking twice': ['[data-testid=start]:has-text("Leave the old one?")', title('tested', (page) => tap(page, 'start'))],
  'the title, asking twice over a run that is over': ['[data-testid=start]:has-text("Only its ending")', async (page, more) => { await finished(page, more); await tap(page, 'start'); }],
  'the title, after a command over a save from a newer version': ['main:has([data-testid=start]):not(:has([data-testid=continue])) .best:has-text("Close this window")', from('market', async (page) => { await weigh(page); await page.evaluate(([key, text]) => { localStorage.setItem(key, text); }, [KEY, NEWER] as const); await tap(page, 'sell'); })],
  'the title, with a save from a newer version': ['main:has([data-testid=start]):not(:has([data-testid=continue])) .best:has-text("Close this window")', title('tested', overtaken)],
  'the letter': [sheet('Trufflewick is yours'), title(null, (page) => tap(page, 'start'))],
  'the Ground at the start': [`${FREE} .dock:not(:has(.news)) .tiles:has([data-testid=job-lime]):not(:has([data-testid=job-roots]))`, title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); })],
  'the Ground with every job': [`${FREE} .tiles:has([data-testid=job-clear]):has([data-testid=job-traps]:enabled)`, from('tested')],
  'the Ground, while nothing is being saved': [`${FREE} [data-testid=unsaved]:has-text("Nothing is saved")`, from('tested', async (page) => { await full(page); await tab(page, 'Farm'); await tap(page, 'work'); await tab(page, 'Ground'); })],
  'the title, while nothing is being saved': [`main:has([data-testid=continue]) ${UNSAVED}`, unkept()],
  'the Almanac, while nothing is being saved': [`${sheet('Almanac')} ${UNSAVED}:has-text("your notebook line included")`, unkept((page) => press(page, /^Almanac/))],
  'the notebook, while nothing is being saved': [`${sheet('Almanac')}:has(.notebook) ${UNSAVED}`, unkept(async (page) => { await press(page, /^Almanac/); await touch(page.getByRole('tab', { name: /notebook/ })); })],
  'the settings, while nothing is being saved': [`${sheet('Settings')} ${UNSAVED}:has-text("these settings included")`, unkept((page) => press(page, 'Settings'))],
  'a morning, while nothing is being saved': [`main:has([data-testid=skip]:enabled) ${UNSAVED}`, from('winter', async (page) => { await full(page); await setOut(page); })],
  'the settings, where the save could not be cleared': [`${sheet('Settings')} [role=alert]:has-text("The save could not be cleared")`, title('tested', async (page) => { await full(page); await press(page, 'Settings'); await press(page, 'Clear the save'); await page.waitForTimeout(700); await press(page, /^Forget everything/); })],
  'the advice, all of it': ['[data-testid=advice][aria-expanded=true] em', from('tested', (page) => tap(page, 'advice'))],
  'the advice on a promise': ['[data-testid=advice][aria-expanded=true] em:has-text("Rings are not")', from('promising', (page) => tap(page, 'advice'))],
  'the work, when the advice is closed again': [`${FREE} .dock:has([data-testid=job-traps]) [data-testid=advice][aria-expanded=false]`, from('tested', async (page) => { await tap(page, 'advice'); await expect(page.getByTestId('advice')).toHaveAttribute('aria-expanded', 'true'); await tap(page, 'advice'); })],
  'a header with a forecast': [`${FREE} [data-testid=forecast]`, from('forecast')],
  'a header just short of the goal': [`${FREE} .aim b:text-is("19.9")`, async (page, more) => { await goOn(page, { ...at('autumn'), bestKg: 19.96 }, more); }],
  'news from the Almanac': [`${FREE} .advice:has-text("New in the Almanac")`, title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); await tap(page, 'job-lime'); await tap(page, 'all'); await tap(page, 'do'); })],
  'leaving the truffles, asked twice': ['[data-testid=end]:has-text("Leave the truffles?")', from('winter', (page) => tap(page, 'end'))],
  'a game that could not start': ['[role=alert]:has-text("The game could not start")', async (page, more) => { await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await lay(page, null, more); await page.goto('./'); }],
  'the picture gone': [`${GONE}:has-text("The orchard is saved.")`, from('tested', (page) => graphics(page, true))],
  'the picture gone, before there is an orchard': [`${GONE}:not(:has-text("orchard"))`, title(null, (page) => graphics(page, true))],
  'the picture gone, while nothing is being saved': [`${GONE}:has-text("Nothing is saved just now")`, from('tested', async (page) => { await full(page); await tab(page, 'Farm'); await tap(page, 'work'); await graphics(page, true); })],
  'the picture gone on a morning': [`${GONE}:has-text("the morning starts again")`, from('hunt', (page) => graphics(page, true))],
  'the picture gone in a lesson': [`${GONE}:has-text("the lesson has to begin again")`, from('untrained', async (page) => { await tab(page, 'Kennel'); await tap(page, 'train'); await expect(page.getByTestId('skip')).toBeEnabled(); await graphics(page, true); })],
  'something that broke twice': ['[role=alert] button:has-text("Clear the save")', (page) => broken(page, '')],
  'something that broke twice, in the app from a shop': ['[role=alert]:has-text("An update of the app may mend this") button:has-text("Clear the save")', async (page) => { await page.addInitScript(() => { Object.assign(window, { Capacitor: {} }); }); await broken(page, ''); }],
  'something that broke twice, with a save from a newer version': ['[role=alert]:not(:has(button:has-text("Clear the save"))):has-text("This version broke too.") .aside:has-text("Close this window")', (page) => broken(page, NEWER)],
  'something that broke twice, where the save could not be cleared': ['[role=alert]:has-text("The save could not be cleared") button:has-text("Clear the save")', async (page) => { await broken(page, ''); await full(page); await press(page, 'Clear the save'); await page.waitForTimeout(700); await press(page, 'Really lose everything?'); }],
  'planting': ['.holding:has([aria-label=Seedlings]) [data-testid=do]:enabled', from('limed', async (page) => { await tab(page, 'Ground'); await tap(page, 'job-plant'); await tap(page, 'all'); })],
  'a job without choices': ['.holding:not(:has([role=radiogroup])) [data-testid=do]', from('young', (page) => tap(page, 'job-soil'))],
  'a block that has been tested': ['.known dd:text-matches("^[0-9]+ to [0-9]+$")', from('tested', async (page) => { await tap(page, 'job-roots'); await tap(page, 'all'); await tap(page, 'do'); await awake(page); await page.getByTestId('block-1').dispatchEvent('click'); })],
  'topping up the lime': ['.holding small:text-is("pH up 0.3. Sinks in slowly, so twice a year. Past 8.3 is too much")', async (page, more) => { await goOn(page, justTested(at('tested')), more); await tap(page, 'job-top'); }],
  'topping up where some have had theirs, and a tap on one of them': ['.holding .why:text-is("Topped up twice this year. Lime on top sinks in slowly. Again in spring")', async (page, more) => { const run = justTested(at('tested')); for (const block of run.blocks.slice(0, 9)) Object.assign(block, { topped: 2 }); await goOn(page, run, more); await tap(page, 'job-top'); await page.getByTestId('block-1').dispatchEvent('click'); }],
  'topping up where some have had theirs, some wait and some are at their most': ['.holding .why:has-text("All skips 8.6")', async (page, more) => { const run = limedTo(at('tested'), 8.6); for (const [i, block] of run.blocks.entries()) Object.assign(block, { topped: i > 8 && i < 13 ? 2 : 0, limed: i > 12 }); await goOn(page, run, more); await tap(page, 'job-top'); }],
  'a tap on a block topped up this season': ['.holding .why:text-is("Limed this season. Lime on top sinks in slowly, so once a season")', async (page, more) => { const run = justTested(at('tested')); for (const block of run.blocks.slice(0, 9)) Object.assign(block, { topped: 1, limed: true }); await goOn(page, run, more); await tap(page, 'job-top'); await page.getByTestId('block-1').dispatchEvent('click'); }],
  'a block that has had its top-ups': ['.known [data-testid=limed]:has-text("Lime on top sinks in slowly. Again in spring")', async (page, more) => { const run = justTested(at('tested')); for (const block of run.blocks) block.topped = 2; await goOn(page, run, more); await page.getByTestId('block-1').dispatchEvent('click'); }],
  'topping up where the lime is at its most': ['.holding small:text-is("Past 8.3 is too much. All skips 8.6")', async (page, more) => { await goOn(page, limedTo(at('tested'), 8.6), more); await tap(page, 'job-top'); }],
  'a block with too much lime': ['.known dd.red:text-is("8.5")', async (page, more) => { await goOn(page, limedTo(at('tested'), 8.5), more); await page.getByTestId('block-1').dispatchEvent('click'); }],
  'the advice on sour ground, all of it': ['[data-testid=advice][aria-expanded=true] em:has-text("past pH 8.3 is too much")', async (page, more) => { await goOn(page, limedTo(at('young'), 7.2), more); await tap(page, 'advice'); }],
  'the advice on blocks that are past help, all of it': ['[data-testid=advice][aria-expanded=true]:has-text("14 blocks have little to rescue") em:has-text("you lose by it")', async (page, more) => { await goOn(page, oldOrchard(), { ...more, feats: { gisborne: { bestKg: 21, wins: 1 } } }); await tap(page, 'advice'); }],
  'the Farm': [`${FREE} [data-testid=fence]`, from('young', (page) => tab(page, 'Farm'))],
  'the Kennel without a dog': [`${FREE} [data-testid=puppy]`, title(null, async (page) => { await tap(page, 'start'); await tap(page, 'letter'); await tab(page, 'Kennel'); })],
  'the Kennel without a dog, looking at the piglet': [`${FREE} [data-testid=who-piglet][aria-checked=true]`, from('young', async (page) => { await tab(page, 'Kennel'); await tap(page, 'who-piglet'); })],
  'the box by the road': [`${sheet(CARD_WORDS.puppy.title)} [data-testid=who-piglet][aria-checked=true]`, from('roadside', async (page) => { await tap(page, 'card-1'); await tap(page, 'who-piglet'); })],
  'the Kennel with Mudge': [`${FREE} [data-testid=train]`, from('untrained', (page) => tab(page, 'Kennel'))],
  'the Kennel in winter': [`${FREE} [data-testid=way-hire]`, from('winter')],
  'where to start looking': ['.holding [data-testid=setout]', from('winter', (page) => tap(page, 'way-hire'))],
  'back at the choice of who goes, with a basket': [`${FREE} .asks:has([data-testid=found]) ~ .tiles [data-testid=way-rake]`, from('market')],
  'back at the choice of a block, with a basket': ['.holding:has([data-testid=found]) [data-testid=market]', from('market', (page) => tap(page, 'way-rake'))],
  'a searched block tapped for a hunt': ['.holding:has-text("Searched this winter already") [data-testid=market]', from('market', async (page) => { await tap(page, 'way-rake'); await searched(page); })],
  'the card of a searched block': ['.known [data-testid=searched]:has-text("Searched this winter")', from('market', async (page) => { await tab(page, 'Ground'); await searched(page); })],
  'the Bank in autumn': [`${FREE} [aria-label="Kilograms to promise"]`, from('autumn', (page) => tab(page, 'Bank'))],
  'the Bank with a caravan to buy back': [`${FREE} button:has-text("Buy back the caravan")`, from('indebted', (page) => tab(page, 'Bank'))],
  'the ledger of an old orchard, with what counts for its stars': [`${sheet('The ledger')} .stars:has-text("limed, weeded, given spores or cleared")`, async (page, more) => { await goOn(page, oldOrchard(), { ...more, feats: { gisborne: { bestKg: 21, wins: 1 } } }); await tap(page, 'cash'); }],
  'the ledger': [`${sheet('The ledger')} .years`, from('autumn', (page) => tap(page, 'cash'))],
  'the ledger, with money from the bank and back to it': [`${sheet('The ledger')} .moved.now:has-text("Borrowed $30,000, repaid $30,000")`, async (page, more) => { const run = at('autumn'); for (const year of run.years) Object.assign(year, { borrowed: 30_000, repaid: 30_000 }); await goOn(page, run, more); await tap(page, 'cash'); }],
  'a morning': ['[data-testid=skip]:enabled', from('hunt')],
  'a morning by keys': ['.mood:has-text("with the arrow keys")', from('hunt', async (page) => { await expect(page.getByTestId('skip')).toBeEnabled(); await page.keyboard.press('Tab'); })],
  'leaving it to the dog, asked twice': ['[data-testid=skip].hot:has-text("basket counts, not yours")', from('hunt', (page) => tap(page, 'skip'))],
  'leaving it to the one with the longest name, asked twice': ['[data-testid=skip].hot:has-text("WWWWWWWWWW\'s basket counts, not yours")', async (page, more) => { const run = at('mudge'); await goOn(page, { ...run, dog: run.dog && { ...run.dog, name: 'dachshund', called: 'WWWWWWWWWW' } }, more); await tap(page, 'skip'); }],
  'going home, asked twice': ['[data-testid=home].hot .tag:has-text("What stays in the ground")', from('hunt', (page) => tap(page, 'home'))],
  'a dog that sits': ['[data-testid=praise]', from('hunt', async (page) => { await lead(page, walk(morningOf(at('hunt'), { patient: true }))); })],
  'the lift': ['[data-testid=lift]', from('hunt', (page) => digging(page, 'hunt'))],
  'the basket': [`${sheet('The basket')} [data-testid=done]:has-text("Weigh it")`, from('hunt', async (page) => { const twin = await digging(page, 'hunt'); await ease(page); dig(twin); while (!twin.over) { await lead(page, walk(twin)); await tap(page, 'praise'); await ease(page); dig(twin); } })],
  'the basket of a lesson': [`${sheet('The basket')} [data-testid=done]:has-text("Home")`, from('untrained', async (page) => { const twin = morningOf(at('untrained'), { lesson: true, patient: true }); await tab(page, 'Kennel'); await tap(page, 'train'); while (!twin.over) { await lead(page, walk(twin)); await tap(page, 'praise'); await ease(page); dig(twin); } })],
  'the first truffle': [sheet('The first one'), from('firstHunt', (page) => sure(page, 'skip'))],
  'the pigs': [`${sheet(EVENT_WORDS.pigs.title)} [data-testid=choice-0]`, from('pigs')],
  'the wrong truffle': [`${sheet(EVENT_WORDS.wrong.title)} [data-testid=choice-0]`, from('wrong')],
  'cabbage day': [`${sheet(EVENT_WORDS.cabbage.title)} [data-testid=choice-0]`, from('cabbage')],
  'what came of an event': [`${sheet(`${EVENT_WORDS.wrong.title}, what came of it`)} [data-testid=guess-true]`, from('wrong', (page) => answer(page))],
  'what came of passing it off, found out': [`${sheet(`${EVENT_WORDS.wrong.title}, what came of it`)}:has-text("goes back with an apology") [data-testid=guess-true]`, from('foundOut', (page) => answer(page, 2))],
  'the truth about an event': [`${sheet(`${EVENT_WORDS.pigs.title}, what came of it`)} [data-testid=goon]`, from('pigs', async (page) => { await answer(page); await tap(page, 'guess-true'); })],
  'the market': [sheet('Market'), from('market', weigh)],
  'the market, with none of it black truffle': [`${sheet('Market')} p:has-text("None of it is black truffle")`, scales({ rival: 0.2 })],
  'the market, with a few grams': [`${sheet('Market')}:has(h2:has-text("Under 50 g"))`, scales({ black: 0.03, rival: 0.2 })],
  'the market, with the wrong truffle passed off': [`${sheet('Market')} p:has-text("of it is black truffle")`, from('unnoticed', async (page) => { await answer(page, 2); await tap(page, 'guess-true'); await tap(page, 'goon'); await tab(page, 'Kennel'); await weigh(page); })],
  'the market, when passing it off was found out': [`${sheet('Market')}:not(:has-text("of it is black truffle")):not(:has(tr:has-text("The wrong truffle")))`, from('foundOut', async (page) => { await answer(page, 2); await tap(page, 'guess-true'); await tap(page, 'goon'); await tab(page, 'Kennel'); await weigh(page); })],
  'the market, with something for the kitchen': [`${sheet('Market')}:has([data-testid=cook-honey]:disabled) [data-testid=cook-cheese]`, kitchen(4)],
  'the market, with a good for the kitchen chosen': [`${sheet('Market')}:has([data-testid=sell]:has-text("Sell the rest")) [data-testid=cook-honey][aria-pressed=true]`, kitchen(14, 'honey')],
  'the market, with all of it promised': [`${sheet('Market')} [data-testid=promised]`, kitchen(14, null, 3)],
  'the farm stand with truffle cheese': [`${sheet('The farm stand')} p:has-text("sold as autumn ends")`, async (page, more) => { await farmed(8, (run) => { run.farm.batch = { what: 'cheese', ready: 10 }; })(page, more); await page.getByTestId('stand').dispatchEvent('click'); }],
  'an evening': [`${sheet('Evening')} details[open]`, from('evening', (page) => touch(page.locator('summary')))],
  'an evening after a promise too soon': [`${sheet('Evening')} p:has-text("${TALES['barren'] ?? 'no such tale'}")`, async (page, more) => { await goOn(page, after(at('barrenComing'), ...TOO_SOON), more); }],
  'the Lifeline': [`${sheet('A second bad year')}:not(:has(.hot))`, from('lifeline')],
  'the Lifeline, asked twice': [`${sheet('A second bad year')} [data-testid=way-coop]:has-text("Shake on it?")`, from('lifeline', (page) => tap(page, 'way-coop'))],
  'the loan cleared': [`${sheet(PLACE_WORDS.gisborne.endings.won.title)} [data-testid=finish]`, from('won')],
  'the end: won': [`${sheet(PLACE_WORDS.gisborne.endings.won.title)} [data-testid=ground]`, from('won', async (page) => { await tap(page, 'finish'); await comes(page, 'over'); })],
  'the end: short': [sheet(PLACE_WORDS.gisborne.endings.short.title), from('lastEvening', end)],
  'the end: fallow': [sheet(PLACE_WORDS.gisborne.endings.fallow.title), from('helped', end)],
  'what the ground knew': [`${sheet('What the ground knew')} .came`, from('lastEvening', async (page) => { await end(page); await tap(page, 'ground'); })],
  'what sour ground knew': [`${sheet('What the ground knew')} p:has-text("${CAUSES.sour.could}")`, from('helped', async (page) => { await end(page); await tap(page, 'ground'); })],
  'the Almanac': [`${sheet('Almanac')} .pages .open`, (page, more) => title(null, () => press(page, /^Almanac/))(page, { ...EVERY_PAGE, ...more })],
  'the notebook': [`${sheet('Almanac')} .notebook:has(p)`, (page, more) => title(null, async () => { await press(page, /^Almanac/); await touch(page.getByRole('tab', { name: /notebook/ })); })(page, { ...EVERY_PAGE, ...more })],
  'the settings': [`${sheet('Settings')} button:has-text("Clear the save")`, title(null, (page) => press(page, 'Settings'))],
  'the settings, with a save from a newer version': [`${sheet('Settings')}:not(:has(button:has-text("Clear the save")))`, title('tested', async (page) => { await overtaken(page); await press(page, 'Settings'); })],
  'the settings, asking twice': [`${sheet('Settings')}:has([aria-expanded=true]) button:has-text("Forget everything?")`, title(null, async (page) => { await press(page, 'Settings'); await press(page, 'Clear the save'); await press(page, /^Add to your home screen/); })],
} satisfies Record<string, readonly [string, Go]>;
const LOST = { lots: 2, offer: 0, won: false } as const, DRY = { year: 0, outlook: 2, low: true, offer: 0, asked: 2, lots: 0, tanker: false, pond: false, dry: true, watered: 0, straw: 3, thirsty: 8 } as const;
/** North Canterbury, with trees on eight blocks and a river that is low, taken to a moment. */
function dryLand(season: number, change: (state: GameState, water: NonNullable<GameState['water']>, planted: readonly number[]) => void = () => undefined): GameState {
  const state = newGame(5, undefined, 'canterbury'), planted = state.blocks.slice(0, 8).map(({ id }) => id); apply(state, { type: 'job', job: 'plant', blocks: planted, tree: 'hazel', stock: 'certified' });
  if (state.water === null) throw new Error('No water is bought here');
  const [first] = state.years, year = Math.floor(season / 4), summers = (many: number): object[] => Array.from({ length: many }, (_, at) => ({ ...DRY, year: at }));
  Object.assign(state, { season, labour: 5, years: Array.from({ length: year + 1 }, (_, at) => ({ ...first, year: at })) }); Object.assign(state.water, { outlook: 2, dry: 1, summers: summers(year + (season % 4 > 1 ? 1 : 0)) });
  change(state, state.water, planted); if (!isRun(state)) throw new Error('No save that the game would take'); return state;
}
const inDry = (state: () => GameState, then: (page: Page) => Promise<unknown> = () => Promise.resolve()): Go => async (page, more) => { await goOn(page, state(), { ...more, place: 'canterbury', feats: { gisborne: { bestKg: 21, wins: 1 }, plenty: { bestKg: 21, wins: 1 } } }); await then(page); };
const toWater = async (page: Page): Promise<void> => { await tab(page, 'Farm'); await tap(page, 'water'); };
const DRY_SCREENS: Readonly<Record<string, readonly [string, Go]>> = {
  'water for sale': ['.water [data-testid=bid]:enabled', inDry(() => dryLand(4), toWater)],
  'water for sale, with an empty pond': ['.water:has-text("The pond is empty.") [data-testid=bid]', inDry(() => dryLand(4, (_, water) => { water.pond = true; }), toWater)],
  'water for sale, with a full pond': ['.water:has-text("The pond is full: ") [data-testid=bid]', inDry(() => dryLand(4, (_, water) => { water.pond = water.full = true; }), toWater)],
  'an offer that lost': ['.water [data-testid=answer]:has-text("Somebody offered more.")', inDry(() => dryLand(4, (_, water) => { water.bid = LOST; }), toWater)],
  'an offer that won': ['.water [data-testid=answer]:has-text("The water is yours.")', inDry(() => dryLand(4, (_, water) => { water.bid = { lots: 2, offer: 1, won: true }; water.lots = 2; }), toWater)],
  'a dry summer coming, with a tanker to call': ['.water [data-testid=tanker]:enabled', inDry(() => dryLand(5, (_, water) => { water.bid = LOST; }), toWater)],
  'a summer with a full pond': ['.water .aside:has-text("The pond is feeding the pipes")', inDry(() => dryLand(5, (_, water, planted) => { water.pond = water.full = true; water.watered = [...planted]; }), toWater)],
  'the water in autumn': ['.water [data-testid=pond]', inDry(() => dryLand(6), toWater)],
  'straw, on every block': ['.holding [data-testid=do]:has-text("Straw 8 blocks")', inDry(() => dryLand(5), async (page) => { await toWater(page); await tap(page, 'straw'); await tap(page, 'all'); })],
  'the advice on straw, all of it': ['[data-testid=advice][aria-expanded=true] em:has-text("under straw")', inDry(() => dryLand(13), (page) => tap(page, 'advice'))],
  'the evening of a dry summer': [`${sheet('Evening')} [data-testid=summer]:has-text("had neither")`, inDry(() => dryLand(5, (state, water, planted) => { water.bid = { lots: 1, offer: 1, won: true }; water.lots = 1; water.watered = planted.slice(0, 3); water.straw = planted.slice(3, 5); water.summers.push({ ...DRY, year: 1, offer: 1, asked: 1, lots: 1, watered: 3, straw: 2, thirsty: 5 }); Object.assign(state, { phase: 'evening', sky: 'dry', tale: ['thirst'], cards: ['rest', 'tank'], news: [{ what: 'Straw', amount: -40 }] }); }))],
  'sheep to buy, for three blocks': [`${sheet('An empty place')} [data-testid=put-sheep]:has-text("Grass is short in dry country.")`, inDry(() => dryLand(8), async (page) => { await page.getByTestId('stand').dispatchEvent('click'); await tap(page, 'place-1'); })],
  'where the sheep graze, in dry country': [`${sheet('Where shall they graze?')} :text("3 of 3 marked")`, inDry(() => dryLand(8, (state) => { state.farm.places[1] = { what: 'sheep', since: 4 }; }), (page) => tap(page, 'asks'))],
  'the neighbour who asks for water': [`${sheet(EVENT_WORDS.neighbour.title)} [data-testid=choice-0]`, inDry(() => dryLand(9, (state, water) => { water.lots = 2; water.bid = { lots: 2, offer: 1, won: true }; Object.assign(state, { phase: 'event', event: { id: 'neighbour', step: 'ask', choice: 0, outcome: '', right: false } }); }))],
  'the Truffle Weeks': [`${sheet(EVENT_WORDS.weeks.title)} [data-testid=choice-0]`, inDry(() => dryLand(23, (state) => { Object.assign(state, { phase: 'event', event: { id: 'weeks', step: 'ask', choice: 0, outcome: '', right: false } }); }))],
  'the ledger, with a winter that counts': [`${sheet('The ledger')} .years i`, inDry(() => dryLand(6, (state) => { state.years = state.years.map((year, at) => ({ ...year, kg: at === 1 ? 31.5 : 12 })); }), (page) => tap(page, 'cash'))],
  'what dry ground knew': [`${sheet('What the ground knew')} [data-testid=summers]`, inDry(() => dryLand(43, (state, _, planted) => { Object.assign(state, { phase: 'over', ending: 'short' }); for (const id of planted) Object.assign(state.blocks[id] ?? {}, { planted: 0, thirsty: true, given: 1, roots: 80 }); }), (page) => tap(page, 'ground'))],
};
const proven = (page: Page, name: keyof typeof SCREENS): Promise<void> => expect(page.locator(SCREENS[name][0]), `this is ${name}`).toBeVisible();
/** Goes to a screen, and makes sure that it is up. */
async function show(page: Page, name: keyof typeof SCREENS, more: Partial<Profile>): Promise<void> { await SCREENS[name][1](page, more); await proven(page, name); }

test('looking a screen over finds what is wrong with it', async ({ page }) => {
  await goOn(page, at('young'));
  expect(await faults(page)).toEqual([]);
  const after = async (css: string): Promise<string> => { const style = await page.addStyleTag({ content: css }), found = (await faults(page)).join('\n'); await style.evaluate((element) => { (element as Element).remove(); }); return found; };
  expect(await after('[data-testid=cash] { width: 40px !important }')).toMatch(/too small: button "Ledger[^]*spills out of its button/);
  expect(await after('[data-testid=end] { position: relative; top: 60px }')).toContain('out of reach: button "End season');
  expect(await after('[data-testid=job-soil] small { max-height: 8px; overflow: hidden }')).toContain('cuts off its own text: small');
  expect(await after('[data-testid=job-soil] small { max-height: 8px; overflow: clip }')).toContain('cuts off its own text: small');
  expect(await after('nav { width: 130% }')).toContain('wider than the screen: nav');
  expect(await after('[data-testid=board] { z-index: 9 }')).toContain('covered: button "Ledger');
  expect(await after('[data-testid=advice] { height: 20px; min-height: 0 !important; overflow: hidden }')).toMatch(/too small: button[^]*cut off above or below/);
});

test('a tap on the lowest block never lands on what comes up under the finger', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  for (const asks of [false, true]) {
    const run = at('young'); if (asks) Object.assign(run.farm, { places: [{ what: 'hives', since: 4 }, null], boxes: 2, frames: Array.from({ length: 8 }, () => true) });
    await goOn(page, run); await tab(page, 'Ground');
    const [e4, a1] = await placesOf(page, [19, 0]); if (e4 === undefined || a1 === undefined) throw new Error('It is not on the screen');
    await page.touchscreen.tap(Math.round(e4.x), Math.floor(e4.y + 21));
    await expect(page.getByTestId('block-19')).toHaveAttribute('aria-pressed', 'true'); await drawn(page);
    // The panel has come up over the place that was tapped.
    expect(await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.closest('.advice') !== null, [Math.round(e4.x), Math.floor(e4.y + 21)] as const)).toBe(true);
    await expect(page.locator('.sheet')).toHaveCount(0); if (!asks) await expect(page.getByTestId('advice')).toHaveAttribute('aria-expanded', 'false');
    // And so the next tap is not taken for a slip.
    await tab(page, 'Ground'); await drawn(page); await page.touchscreen.tap(Math.round(a1.x), Math.round(a1.y));
    await expect(page.getByTestId('block-0')).toHaveAttribute('aria-pressed', 'true');
  }
});
for (const size of SIZES) test(`a finger finds what stands beside the orchard, and all of it is in sight: ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  await SCREENS['the Farm tab with the stand'][1](page, {});
  for (const [at, name] of [[0, 'The farm stand'], [1, 'Hives'], [2, 'An empty place']] as const) {
    const [first] = await placesOf(page, [0]), { x: onX, y: onY } = placeOf(0), beside = BESIDE[at];
    if (first === undefined || beside === undefined) throw new Error('It is not on the screen');
    const scale = first.up / HALF.h; await page.mouse.click(first.x + (beside.x - onX) * scale, first.y + (beside.y - 10 - onY) * scale);
    await expect(page.locator(sheet(name))).toBeVisible();
    await tap(page, 'farm-back'); await awake(page);
  }
});

for (const large of [false, true]) for (const [width, height] of [[320, 568], [360, 560], [360, 640], [375, 667], [390, 700], [390, 844], [667, 375], [844, 390]] as const) test(`there is a way to the farm: ${width}x${height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await farmed(8, (run) => { run.farm.grazed = true; })(page, { settings: { ...newProfile().settings, large } }); await tab(page, 'Farm'); await drawn(page);
  const tile = page.getByTestId('yard'), [first] = await placesOf(page, [0]), { x: onX, y: onY } = placeOf(0), [stand] = BESIDE;
  if (first === undefined || stand === undefined) throw new Error('It is not on the screen');
  const scale = first.up / HALF.h, x = first.x + (stand.x - onX) * scale, y = first.y + (stand.y - onY) * scale;
  // The middle of what takes a tap for the stand is a little to the right of it, as the corner of a block is behind its left side.
  const byTile = await tile.isVisible(), way = byTile ? 'by the tile' : `by the stand, at ${x.toFixed(1)}, ${y.toFixed(1)}, drawn at ${scale.toFixed(3)}`;
  if (byTile) { await expect(tile).toBeInViewport({ ratio: 0.99 }); expect((await tile.boundingBox())?.height).toBeGreaterThanOrEqual(44); await touch(tile); }
  else { for (const up of [0, 36]) expect(await page.evaluate(([over, down]) => document.elementFromPoint(over, down)?.tagName, [x, y - up * scale] as const)).toBe('CANVAS'); await page.touchscreen.tap(x + 8 * scale, y - 4 * scale); }
  await expect(page.locator(sheet('The farm stand')), way).toBeVisible();
});

test('there is a way to the farm below the grass, where the stand takes no tap', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await farmed(8, (run) => { run.farm.grazed = true; })(page, { settings: newProfile().settings }); await tab(page, 'Farm'); await drawn(page);
  const tile = page.getByTestId('yard'); await expect(tile).toBeHidden();
  await press(page, 'Look below'); await expect(tile).toBeInViewport({ ratio: 0.99 }); await touch(tile); await expect(page.locator(sheet('The farm stand'))).toBeVisible();
  await touch(page.getByTestId('farm-back')); await press(page, 'Put the grass back'); await expect(tile).toBeHidden();
});

// Whichever way the dock has come to its height, and by a pixel more or less, there is one way or the other, and it does not come and go. At each of these sizes it changes over somewhere.
for (const [width, height, large] of [[320, 680, false], [360, 640, false], [360, 690, true], [375, 667, true], [390, 700, true]] as const) test(`the way to the farm holds while the dock grows and shrinks: ${width}x${height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await farmed(8, (run) => { run.farm.grazed = true; })(page, { settings: { ...newProfile().settings, large } }); await tab(page, 'Farm'); await drawn(page);
  // A machine without a graphics card is slow to draw, whatever has changed. So first in steps, and then by the pixel round where it changes over, up and down.
  const { ways, near } = await page.evaluate(async () => {
    const dock = document.querySelector('.dock'), gap = document.createElement('i'), near: [number, string][] = [], ways: string[] = []; gap.style.display = 'block'; dock?.append(gap);
    // Two pictures to settle, and two to change its mind: what comes and goes does so from one to the next.
    const at = async (tall: number): Promise<string> => {
      gap.style.height = `${tall}px`; const saw = new Set<string>();
      for (let i = 0; i < 4; i += 1) { await new Promise(requestAnimationFrame); if (i > 1) saw.add(document.querySelector('.tile.yard')?.getClientRects().length === 0 ? 'stand' : 'tile'); }
      return [...saw].join(' and ');
    };
    for (let tall = 0; tall <= 90; tall += 6) ways.push(await at(tall));
    const turn = 6 * ways.findIndex((way) => way !== ways[0]), from = Math.max(0, turn - 9), round = turn > 0 ? Array.from({ length: turn + 4 - from }, (_, i) => from + i) : [];
    ways.push(await at(0)); for (const tall of [...round, ...[...round].reverse()]) near.push([tall, await at(tall)]);
    return { ways, near };
  });
  for (const way of ways) expect(['stand', 'tile']).toContain(way);
  expect(ways.at(-1), 'back at the first height').toBe(ways[0]); expect(near, 'It changes over nowhere here: take another size').not.toEqual([]);
  for (const [tall, way] of near) { expect(['stand', 'tile'], `${tall} more`).toContain(way); expect(near.filter(([other]) => other === tall).map(([, one]) => one), `${tall} more, up and down`).toEqual([way, way]); }
});

for (const [width, large] of [[320, true], [390, false]] as const) test(`the farm's words keep off the edge and can be read: ${width}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await farmed(5, (run) => { run.farm.frames = [...HONEY]; })(page, { settings: { ...newProfile().settings, large } }); await drawn(page);
  /** For each: how far its words are from the left edge, how much further they are from the left than from the right, and the least contrast. */
  const read = (within: string): Promise<{ readonly left: number; readonly off: number; readonly contrast: number }[]> => page.locator(within).evaluateAll((all) => all.map((one) => {
    const light = (color: string): number => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map((n) => Number(n) / 255).map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4)).reduce((sum, n, i) => sum + n * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);
    const box = one.getBoundingClientRect(), back = light(getComputedStyle(one).backgroundColor), words = [...one.querySelectorAll('b, small')];
    const sides = words.map((word) => { const range = document.createRange(); range.selectNodeContents(word); const at = range.getBoundingClientRect(); return [at.left - box.left, box.right - at.right] as const; });
    return { left: Math.min(...sides.map(([left]) => left)), off: Math.max(...sides.map(([left, right]) => Math.abs(left - right))), contrast: Math.min(...words.map((word) => { const ink = light(getComputedStyle(word).color); return (Math.max(ink, back) + 0.05) / (Math.min(ink, back) + 0.05); })) };
  }));
  for (const { left, contrast } of await read('[data-testid=asks]')) { expect(left).toBeGreaterThanOrEqual(56); expect(contrast).toBeGreaterThanOrEqual(4.5); }
  await tap(page, 'asks'); await tap(page, 'frame-0'); const frames = await read('.frames button'); expect(frames).toHaveLength(8);
  for (const { left, off, contrast } of frames) { expect(left).toBeGreaterThanOrEqual(3); expect(off).toBeLessThanOrEqual(3); expect(contrast).toBeGreaterThanOrEqual(4.5); }
  await tap(page, 'farm-back'); await awake(page); await page.getByTestId('stand').dispatchEvent('click');
  for (const { left, contrast } of await read('.yard .tile')) { expect(left).toBeGreaterThanOrEqual(56); expect(contrast).toBeGreaterThanOrEqual(4.5); }
});

test('a frame of honey is taken by a stroke that ends far outside it, with a mouse too', async ({ page }) => {
  await farmed(5, (run) => { run.farm.frames = [...HONEY]; })(page, {}); await tap(page, 'asks'); await tap(page, 'frame-0'); await awake(page);
  const box = await page.getByTestId('lifted').boundingBox(); if (box === null) throw new Error('No frame is up');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2, 4, { steps: 4 }); await page.mouse.up();
  await expect(page.getByTestId('lifted')).toHaveText('Tap a frame to draw it up.'); await expect(page.getByTestId('frame-0')).toHaveAccessibleName(/taken/i);
});

// Where the land has no room for it, a line above the jobs stands for the animal, and keeps no job from the finger.
for (const large of [false, true]) for (const [width, height] of [[320, 568], [360, 560], [667, 375], [844, 390], [390, 844]] as const) test(`an animal can be met, and every job be reached: ${width}x${height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await goOn(page, visited(false), { settings: { ...newProfile().settings, large } }); await settled(page);
  const animal = page.locator('[data-testid=visitor], [data-testid=passing]'); await expect(animal).toHaveCount(1); await expect(animal).toBeInViewport({ ratio: 0.99 });
  const box = await animal.boundingBox(); expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  for (const job of await page.locator('[data-testid^=job-]').all()) await expect.soft(job).toBeInViewport({ ratio: 0.99 });
  await touch(animal); await expect(page.locator(sheet('A pūkeko'))).toBeVisible(); await tap(page, 'let-be'); await expect(animal).toBeFocused();
});

/** The words of the header, each with the box round its letters, and how high the header is. */
const header = (page: Page): Promise<{ readonly words: readonly { readonly text: string; readonly left: number; readonly right: number; readonly top: number; readonly bottom: number }[]; readonly height: number }> => page.evaluate(() => ({
  words: [...document.querySelectorAll('.when b, .when small, .cash b, .cash small, .forecast, .aim span')].map((one) => { const letters = document.createRange(); letters.selectNodeContents(one); const { left, right, top, bottom } = letters.getBoundingClientRect(); return { text: one.textContent, left, right, top, bottom }; }), height: document.querySelector('.head')?.getBoundingClientRect().height ?? NaN,
}));
/** Which words of the header come nearer than four pixels to others on the same line. The boxes of two lines may touch, as no letter fills its own. */
const crowded = ({ words }: Awaited<ReturnType<typeof header>>): string[] => words.flatMap((a, i) => words.slice(i + 1).filter((b) => a.left < b.right + 4 && b.left < a.right + 4 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.bottom - a.top, b.bottom - b.top) / 3).map((b) => `${a.text} | ${b.text}`));
const SUMS: readonly (readonly [name: string, season: number, cash: number, outlook: Outlook])[] = [
  ...(['unlikely', 'possible', 'likely'] as const).map((word, outlook) => [`a dry summer ${word}`, 41, 123_456, outlook as Outlook] as const),
  ...[102_859, -11_859].flatMap((cash) => [['summer, unlikely', 41, 0], ['summer, likely', 41, 2], ['autumn', 42, 0]].map(([name, season, outlook]) => [`${String(name)}, ${String(cash)}`, Number(season), cash, outlook as Outlook] as const)),
];
for (const large of [false, true]) for (const [width, height] of [[320, 568], [360, 640], [390, 844]] as const) for (const [name, season, cash, outlook] of SUMS) test(`the words of the header keep apart: ${name}, ${width}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  await inDry(() => dryLand(season, (state, water) => { state.cash = cash; water.outlook = outlook; }))(page, { settings: { ...newProfile().settings, large } }); await settled(page);
  if (season === 41) await expect(page.getByTestId('forecast')).toHaveText(`Dry summer: ${['unlikely', 'possible', 'likely'][outlook] ?? ''}`);
  const head = await header(page); expect(head.words.length).toBeGreaterThan(5); expect(crowded(head)).toEqual([]);
  // No higher than with the outlook under the year, where it stood before: the land loses nothing.
  expect(head.height).toBeLessThanOrEqual(!large ? 92.6 : width === 320 ? 123.9 : 105);
});
// Beside a forest two outlooks stand in the header in spring, one under the other.
for (const large of [false, true]) for (const [width, height] of [[320, 568], [360, 640], [390, 844]] as const) test(`the two outlooks of a spring keep apart: ${width}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  const run = reach(({ phase, season, danger }) => phase === 'work' && season % 4 === 0 && danger?.outlook != null); run.perks.forecast = 'fair';
  await southern(page, run, large); await settled(page);
  const rain = await page.getByTestId('forecast').boundingBox(), fire = await page.getByTestId('forest').boundingBox();
  expect((fire?.y ?? 0) - ((rain?.y ?? 0) + (rain?.height ?? 0))).toBeGreaterThanOrEqual(2); expect(crowded(await header(page))).toEqual([]);
});
for (const large of [false, true]) for (const name of ['water for sale', 'water for sale, with an empty pond', 'water for sale, with a full pond']) test(`an offer for water is seen whole before it is paid, on the smallest screen: ${name}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await DRY_SCREENS[name]?.[1](page, { settings: { ...newProfile().settings, large } }); await settled(page);
  expect(await page.locator('.panel').evaluate((panel) => panel.scrollHeight - panel.clientHeight)).toBeLessThanOrEqual(0); await expect(page.getByTestId('bid')).toBeInViewport({ ratio: 1 });
  const { top } = await free(page); expect((await page.locator('.dock').boundingBox())?.y).toBeGreaterThan(top);
});
for (const large of [false, true]) for (const width of [320, 360, 390]) test(`the padlock keeps off the name of the place: ${width}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height: width === 320 ? 568 : 640 }); await lay(page, null, { settings: { ...newProfile().settings, large } }); await page.goto('./');
  for (const place of PLACE_IDS.slice(1)) {
    await page.getByTestId(`place-${PLACE_IDS[PLACE_IDS.indexOf(place) - 1] ?? ''}`).press('ArrowRight'); await settled(page); const card = page.getByTestId(`place-${place}`), lock = await card.locator('.padlock').boundingBox(), name = await card.locator('.tells').boundingBox();
    expect((name?.y ?? NaN) - ((lock?.y ?? NaN) + (lock?.height ?? NaN)), place).toBeGreaterThanOrEqual(4); expect(lock?.height).toBeGreaterThan(40);
  }
});
for (const place of ['gisborne', 'plenty'] as const) test(`the loan keeps within the header on the narrowest screen, with large text: ${place}`, async ({ page }) => {
  const run = place === 'gisborne' ? at('young') : newGame(5, undefined, 'plenty'); Object.assign(run, { loan: 30_000, bestKg: 19.9 }); run.wild.visit = null;
  await page.setViewportSize({ width: 320, height: 568 }); await goOn(page, run, { settings: { ...newProfile().settings, large: true }, feats: { gisborne: { bestKg: 21, wins: 1 } } });
  expect(await page.locator('.aim').evaluate((aim) => (aim.lastElementChild?.getBoundingClientRect().right ?? Infinity) - aim.getBoundingClientRect().right)).toBeLessThanOrEqual(0);
  expect(await page.locator('.head').evaluate((head) => (head.querySelector('.aim')?.lastElementChild?.getBoundingClientRect().right ?? Infinity) - head.getBoundingClientRect().right)).toBeLessThan(-6);
});
for (const [width, least] of [[320, 17], [360, 20], [390, 22]] as const) test(`the title of every card keeps within it, and is as large as it can be, with large text: ${width}`, async ({ page }) => {
  await page.setViewportSize({ width, height: 640 }); await goOn(page, at('evening'), { settings: { ...newProfile().settings, large: true } });
  const titles = (Object.keys(CARDS) as CardId[]).map((id) => cardWordsFor(id, 'Mudge').title);
  expect(await page.locator('[data-testid=card-0] b').evaluate((one, all) => all.filter((title) => { one.textContent = title; return one.scrollWidth > one.clientWidth; }), titles)).toEqual([]);
  expect(await page.locator('[data-testid=card-0] b').evaluate((one) => parseFloat(getComputedStyle(one).fontSize))).toBeGreaterThan(least);
});

// Winter opens on the Kennel, and the other tabs have no row to spare for it.
for (const large of [false, true]) for (const [width, height] of [[320, 568], [360, 560], [360, 640]] as const) test(`whoever has come by is said in every tab, and takes nothing for it: ${width}x${height}, ${large ? 'large' : 'plain'}`, async ({ page, browser, baseURL }) => {
  const without = await browser.newPage({ viewport: { width, height }, hasTouch: true, isMobile: true, ...(baseURL === undefined ? {} : { baseURL }) }); await page.setViewportSize({ width, height });
  const run = at('winter'), dock = async (on: Page): Promise<number | undefined> => (await on.locator('.dock').boundingBox())?.height, animal = page.locator('[data-testid=visitor], [data-testid=passing]');
  run.cash = Math.max(run.cash, 1_000); run.wild.visit = null; await goOn(without, run, { settings: { ...newProfile().settings, large } });
  const heights: Record<string, number | undefined> = {}; for (const its of ['Farm', 'Kennel', 'Bank'] as const) { await tab(without, its); await drawn(without); heights[its] = await dock(without); }
  await without.close(); run.wild.visit = { kind: 'pukeko', seed: 21 }; await goOn(page, run, { settings: { ...newProfile().settings, large } });
  for (const its of ['Farm', 'Kennel', 'Bank'] as const) {
    await tab(page, its); await drawn(page); await expect(animal).toHaveCount(1); await expect(animal).toBeInViewport({ ratio: 0.99 }); expect(await dock(page), its).toBe(heights[its]);
    const box = await animal.boundingBox(); expect(Math.min(box?.width ?? 0, box?.height ?? 0)).toBeGreaterThanOrEqual(44);
  }
  await touch(animal); await expect(page.locator(sheet('A pūkeko'))).toBeVisible();
});

// Under an opaque dock Chromium leaves out the wrong end of the canvas: a black band comes up under the header.
for (const [name, moment] of [['work', 'young'], ['a morning', 'hunt']] as const) test(`the dock is a hair short of opaque: ${name}`, async ({ page }) => {
  await goOn(page, at(moment));
  const alpha = await page.locator('.dock').evaluate((dock) => { const said = /^rgba\(.*, ([\d.]+)\)$/.exec(getComputedStyle(dock).backgroundColor); return said === null ? 1 : Number(said[1]); });
  expect(alpha).toBeLessThan(1);
  expect(alpha).toBeGreaterThan(0.98);
});

for (const large of [false, true]) for (const size of SIZES) test(`asking whether to go home moves nothing and covers no words: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('hunt'), { settings: { ...newProfile().settings, large } });
  const head = page.locator('.head'), was = await head.boundingBox();
  await tap(page, 'home');
  await expect(page.getByTestId('home')).toHaveClass(/hot/);
  expect(await head.boundingBox()).toEqual(was);
  // The words themselves. Their box gives way to the button, and they would run on under it.
  const ends = await head.locator('.when b').evaluate((one) => { const words = document.createRange(); words.selectNodeContents(one); return words.getBoundingClientRect().right; });
  expect(ends).toBeLessThan((await page.getByTestId('home').boundingBox())?.x ?? 0);
});

for (const large of [false, true]) for (const size of SIZES) test(`the pH line is read out, seen or not: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('tested'), { settings: { ...newProfile().settings, large } });
  await tab(page, 'Ground');
  await tapBlock(page, 9);
  const line = page.getByRole('img', { name: /Good is 7\.5 to 8\.3/ });
  await expect(line).toHaveCount(1);
  expect(((await line.boundingBox())?.height ?? 0) > 1, 'seen').toBe(!large || size.height > 700);
});

for (const large of [false, true]) for (const size of SIZES) test(`what says that nothing is being saved lies beside the land: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('tested'), { settings: { ...newProfile().settings, large } });
  await full(page);
  await tab(page, 'Farm');
  await tap(page, 'work');
  await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved');
  for (const go of [() => tab(page, 'Farm'), () => tab(page, 'Bank'), () => tab(page, 'Ground'), () => tap(page, 'job-soil')]) {
    await go();
    await drawn(page);
    await settled(page);
    // The words come a moment after their place, which is as wide as the page while it is empty.
    await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved');
    const box = await page.getByTestId('unsaved').boundingBox(), look = await page.locator('.below').boundingBox();
    if (box === null || look === null) throw new Error('It is not on the screen');
    expect(box.x + box.width).toBeLessThan(look.x);
    // The edge of a block goes down by HALF.h for every HALF.w aside.
    for (const { x, y, up } of await placesOf(page, Array.from({ length: BLOCKS }, (_, id) => id))) {
      const dx = Math.max(box.x - x, 0, x - box.x - box.width), dy = Math.max(box.y - y, 0, y - box.y - box.height);
      expect(dx / ((up * HALF.w) / HALF.h) + dy / up, 'how far it is from a block').toBeGreaterThan(1);
    }
  }
});

// A finger goes through it, so looking a screen over cannot tell what it lies over.
for (const large of [false, true]) for (const size of SIZES) test(`what says so on a morning lies in the header, over no button and no row: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('winter'), { settings: { ...newProfile().settings, large } });
  await full(page);
  await setOut(page);
  await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved');
  await expect(page.getByTestId('skip')).toBeEnabled();
  await settled(page);
  const boxOf = async (css: string): Promise<{ x: number; y: number; width: number; height: number }> => { const box = await page.locator(css).boundingBox(); if (box === null) throw new Error(`${css} is not on the screen`); return box; };
  const line = await boxOf('[data-testid=unsaved]'), head = await boxOf('.head.hunt');
  // The rows are drawn from the bottom of the header down.
  expect(line.y).toBeGreaterThan(head.y);
  expect(line.y + line.height).toBeLessThan(head.y + head.height);
  for (const css of ['[data-testid=home]', '.head .when b', '.head .left']) { const other = await boxOf(css); expect(line.y >= other.y + other.height || line.x >= other.x + other.width || line.x + line.width <= other.x, `clear of ${css}`).toBe(true); }
});

// "Go home?" hangs a tag under its button, which is where the header has made a line for this.
for (const large of [false, true]) for (const size of SIZES) test(`what asks about going home does not lie over what says so: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, at('winter'), { settings: { ...newProfile().settings, large } });
  await full(page);
  await setOut(page);
  await expect(page.getByTestId('unsaved')).toHaveText('Nothing is saved');
  await expect(page.getByTestId('skip')).toBeEnabled();
  await settled(page);
  const boxOf = async (css: string): Promise<{ x: number; y: number; width: number; height: number }> => { const box = await page.locator(css).boundingBox(); if (box === null) throw new Error(`${css} is not on the screen`); return box; };
  const head = await boxOf('.head.hunt');
  await tap(page, 'home');
  await expect(page.locator('[data-testid=home] .tag')).toBeVisible();
  await settled(page);
  const tag = await boxOf('[data-testid=home] .tag'), line = await boxOf('[data-testid=unsaved]');
  expect(tag.y, 'the tag begins below the line').toBeGreaterThanOrEqual(line.y + line.height);
  expect(await boxOf('.head.hunt')).toEqual(head);
  expect(Math.min(tag.x, tag.y)).toBeGreaterThanOrEqual(0);
  expect(tag.x + tag.width).toBeLessThanOrEqual(size.width);
  expect(tag.y + tag.height).toBeLessThanOrEqual(size.height);
});

// It comes a moment after the title does, when a thumb may be on its way to a button.
for (const large of [false, true]) for (const size of SIZES) test(`what says so on the title moves no button: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await page.clock.install();
  await goOn(page, at('tested'), { settings: { ...newProfile().settings, large } });
  await full(page);
  // Found before the clock is held: after that no picture comes for `press` to wait for.
  const menu = await page.getByRole('button', { name: 'Menu' }).boundingBox();
  if (menu === null) throw new Error('There is no menu');
  // Held, so that the title can be looked at before the line has come.
  await expect(async () => { await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 100); }).toPass();
  await page.touchscreen.tap(menu.x + menu.width / 2, menu.y + menu.height / 2);
  const line = page.getByTestId('unsaved'), places = (): Promise<number[][]> => page.locator('.menu button').evaluateAll((all) => all.map((one) => { const { x, y, width, height } = one.getBoundingClientRect(); return [x, y, width, height]; }));
  await expect(page.getByTestId('continue')).toBeVisible();
  await expect(line).toBeEmpty();
  const before = await places();
  await page.clock.runFor(150);
  await expect(line).toHaveText('Nothing is saved');
  await expect(line).toBeVisible();
  expect(await places()).toEqual(before);
});

/** Orchards in which every job there is can be done on every block, for the longest numbers and the shortest: the jobs on trees, and those on bare ground. */
const rich = (state: GameState): GameState => ({ ...state, cash: 99_000, labour: 7 }), poor = (state: GameState): GameState => ({ ...rich(state), perks: { ...state.perks, limeHalf: true } });
const trees = (): GameState => { const state = at('tested'); return { ...state, blocks: state.blocks.map((block) => ({ ...block, limed: false, topped: 0, tended: false, known: { ...block.known, ph: null, roots: null, mating: { value: 80, at: 0 } } })) }; };
const JOBS_ON = [['trees', trees, ['top', 'soil', 'roots', 'tend', 'traps', 'clear']], ['bare ground', () => newGame(5), ['lime', 'soil', 'plant']]] as const;
// One test for each job, as all of them together take minutes where there is no graphics chip.
for (const large of [false, true]) for (const size of SIZES) for (const [on, orchard, jobs] of JOBS_ON) for (const job of jobs) test(`the land stays where it is while blocks are marked: ${on}, ${job}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await goOn(page, (jobs.length > 3 ? rich : poor)(orchard()), { settings: { ...newProfile().settings, large } });
  await tab(page, 'Ground');
  const marked = page.locator('[data-testid^=block-][aria-pressed=true]'), lies = async (): Promise<unknown> => (await placesOf(page, [9]))[0];
  for (const stock of job === 'plant' ? ['Certified', 'Bargain nursery', 'Do it yourself'] : [null]) {
    await tap(page, `job-${job}`);
    if (stock !== null) await touch(page.getByRole('radio', { name: stock }));
    const what = `${job}${stock === null ? '' : `, ${stock}`}`, still = await lies();
    for (const id of Array.from({ length: 10 }, (_, one) => one)) {
      await page.getByTestId(`block-${id}`).dispatchEvent('click');
      await expect(marked).toHaveCount(id + 1);
      if ([0, 1, 9].includes(id)) expect.soft(await lies(), `${what}, ${id + 1} marked`).toEqual(still);
    }
    await tap(page, 'all');
    await expect(marked).toHaveCount(BLOCKS);
    expect.soft(await lies(), `${what}, all marked`).toEqual(still);
    expect.soft(await faults(page), `${what}, all marked`).toEqual([]);
    await tap(page, 'all');
    await expect(marked).toHaveCount(0);
    expect.soft(await lies(), `${what}, none again`).toEqual(still);
    await press(page, /^Back$/);
  }
});

/** Both sizes, and phones between and beyond them, one of them only just tall enough for the tabs to stay. */
const PHONES = [...SIZES, { width: 360, height: 710 }, { width: 360, height: 740 }, { width: 375, height: 812 }, { width: 412, height: 915 }, { width: 430, height: 932 }];
for (const large of [false, true]) for (const size of PHONES) test(`the land stays where it is whatever is to be planted: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await goOn(page, rich(newGame(5)), { settings: { ...newProfile().settings, large } });
  await tap(page, 'job-plant');
  await page.setViewportSize(size);
  await expect.poll(() => page.evaluate(() => { const canvas = document.querySelector('canvas')?.getBoundingClientRect(); return [canvas?.width, canvas?.height]; })).toEqual([size.width, size.height]);
  const lies: Record<string, unknown> = {};
  for (const tree of ['Hazel', 'English oak']) for (const stock of ['Certified', 'Bargain nursery', 'Do it yourself']) {
    for (const name of [tree, stock]) await touch(page.getByRole('radio', { name }));
    lies[`${tree}, ${stock}`] = (await placesOf(page, [9]))[0];
  }
  expect(lies).toEqual(Object.fromEntries(Object.keys(lies).map((what) => [what, lies['Hazel, Certified']])));
});

/** The screens on which the land is only looked at: from where, and the tab. */
const AT_REST = { Ground: ['young', 'Ground'], Farm: ['young', 'Farm'], Bank: ['autumn', 'Bank'], 'empty Kennel': ['young', 'Kennel'], 'empty Kennel under a forecast': ['forecast', 'Kennel'], 'summer Kennel': ['untrained', 'Kennel'], 'winter Kennel': ['winter', 'Kennel'], 'winter Kennel with a basket': ['market', 'Kennel'] } as const;
/**
 * Where blocks at rest may be lower than a thumb for now, and how high they are there: screen, size and text. Nothing is
 * spent there by a tap, and picking makes them large. They may not shrink any further, and whatever reaches 44 with a
 * line to spare has to leave the list. Everything else is held to 44.
 * The winter Kennel in plain text is as high as a thumb, but has no line to spare, so it stays.
 */
const SMALL_AT_REST: Readonly<Record<string, number>> = { 'Bank, 360x640, plain': 20.2, 'Bank, 360x640, large': 17.3, 'winter Kennel, 360x640, plain': 44.5, 'winter Kennel, 360x640, large': 41.7, 'winter Kennel with a basket, 360x640, plain': 44.5, 'winter Kennel with a basket, 360x640, large': 40.7, 'Ground, 360x640, large': 40 };
/**
 * About a line of large text, in pixels. Browsers do not agree on how wide a text is, so one that only just fits is
 * a line longer or shorter elsewhere: with hinted letters, as on GitHub, "$150 for 1 labour" on the Farm took one line
 * instead of two. That was 18 px more room, and blocks of 44.5 instead of 42.1, which is as high as they ever get here.
 * So the room has to tell, not the height: with both texts that are near it on one line, 44 is reached by 12 px.
 */
const LINE = 23;
/** Whether the blocks would still be large enough with one more line of text on the screen. */
async function mended(page: Page): Promise<boolean> {
  const { w, h, top, dock } = await page.evaluate(() => {
    const bar = document.querySelector('.dock'), above = (one: Element | null | undefined): number => one?.getBoundingClientRect().top ?? NaN;
    return { w: innerWidth, h: innerHeight, top: document.querySelector('.head')?.getBoundingClientRect().bottom ?? NaN, dock: Math.min(above(bar), above(bar?.firstElementChild)) };
  });
  expect(dock - top, 'the room for the land').toBeGreaterThan(0);
  return fitOf({ w, h, top, bottom: h - dock + LINE, near: true }).scale * 2 * HALF.h >= THUMB;
}

for (const large of [false, true]) {
  test.describe(large ? 'large text' : 'plain text', () => {
    test.use({ viewport: SIZES[0], contextOptions: { reducedMotion: 'reduce' } });
    for (const name of Object.keys(SCREENS) as (keyof typeof SCREENS)[]) test(name, async ({ page }) => { await show(page, name, { settings: { ...newProfile().settings, large, patient: true } }); await onEach(page, async () => { const found = await faults(page); await proven(page, name); return found; }); });
    for (const [name, [seen, go]] of Object.entries(DRY_SCREENS)) test(`North Canterbury: ${name}`, async ({ page }) => { await go(page, { settings: { ...newProfile().settings, large, patient: true } }); await expect(page.locator(seen)).toBeVisible(); await onEach(page, async () => { const found = await faults(page); await expect(page.locator(seen)).toBeVisible(); return found; }); });
    for (const wins of [0, 1]) test(`every card in the middle, the others ${wins === 0 ? 'locked' : 'open'}`, async ({ page }) => {
      await lay(page, at('autumn'), { settings: { ...newProfile().settings, large, patient: true }, feats: { gisborne: { bestKg: 21.4, wins }, plenty: { bestKg: 35.2, wins } }, stars: { gisborne: ['early'] } });
      await page.goto('./');
      for (const [i, place] of PLACE_IDS.entries()) {
        if (i > 0) await page.getByTestId(`place-${PLACE_IDS[i - 1] ?? ''}`).press('ArrowRight');
        await expect(page.getByTestId(`place-${place}`)).toHaveAttribute('aria-checked', 'true');
        await onEach(page, async () => { const found = await faults(page), box = await page.getByTestId(`place-${place}`).boundingBox(), wide = page.viewportSize()?.width ?? NaN; expect(Math.abs((box?.x ?? NaN) + ((box?.width ?? NaN) - wide) / 2)).toBeLessThan(1.5); return found; });
      }
    });
    for (const name of ['planting', 'where to start looking'] as const) for (const size of SIZES) for (const side of SIDES) test(`every block is large enough for a thumb: ${name}, ${size.width}x${size.height}, ${side[0]}`, async ({ page }) => {
      await page.setViewportSize(size);
      await show(page, name, { settings: { ...newProfile().settings, large } });
      if (name === 'planting') await tap(page, 'all');
      expect(await missed(page, name === 'planting', side)).toEqual([]);
    });
    for (const [name, [moment, its]] of Object.entries(AT_REST)) for (const size of SIZES) {
      const here = `${name}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, low = SMALL_AT_REST[here];
      const open = async (page: Page): Promise<void> => { await page.setViewportSize(size); await goOn(page, at(moment), { settings: { ...newProfile().settings, large } }); await tab(page, its); };
      for (const side of low !== undefined ? SIDES.slice(0, 1) : SIDES.slice(1)) test(`blocks at rest ${low !== undefined ? 'can be hit, small as they are' : 'are large enough for a thumb'}: ${here}, ${side[0]}`, async ({ page }) => {
        await open(page);
        if (low !== undefined) {
          const high = Math.min(...(await placesOf(page, [5, 6])).map(({ up }) => up * 2));
          expect(high).toBeGreaterThan(low - 1);
          expect(await mended(page), 'Large enough now: take it off the list').toBe(false);
        }
        const tidy = async (): Promise<void> => { await tab(page, its); await expect(page.locator('[data-testid^=block-][aria-pressed=true]')).toHaveCount(0); await drawn(page); };
        expect(await missed(page, false, side, low !== undefined, its === 'Ground' ? tidy : undefined)).toEqual([]);
      });
      test(`a tap on a block at rest spends nothing: ${here}`, async ({ page }) => {
        await open(page);
        const before = await kept(page), cash = await page.getByTestId('cash').innerText();
        // The front ones lie next to the dock, and the last is tapped twice.
        for (const id of [0, 3, 10, 16, 19]) { await tapBlock(page, id); await expect(page.getByTestId(`block-${id}`)).toHaveAttribute('aria-pressed', 'true'); }
        await tapBlock(page, 19);
        await expect(page.getByTestId('block-19')).toHaveAttribute('aria-pressed', 'false');
        const run = openRun(await kept(page)), was = openRun(before);
        expect([run?.cash, run?.labour, run?.season, run?.phase]).toEqual([was?.cash, was?.labour, was?.season, was?.phase]);
        expect(run).toEqual(was);
        expect(await page.getByTestId('cash').innerText()).toBe(cash);
        await expect(page.getByLabel(`${was?.labour ?? NaN} labour left`)).toHaveCount(1);
        // Leaving for the title saves whatever had not been saved yet.
        await press(page, 'Menu');
        await expect(page.getByTestId('continue')).toBeVisible();
        expect(openRun(await kept(page))).toEqual(was);
      });
    }
    test('the Bank shows every promise without scrolling, with all its buttons there', async ({ page }) => {
      await page.setViewportSize(SIZES[1]);
      await goOn(page, { ...at('autumn'), cash: 27_500, owed: 9_000, lifeline: 'caravan' }, { settings: { ...newProfile().settings, large } });
      await tab(page, 'Bank');
      await expect(page.getByRole('button', { name: /^(Borrow|Repay|Buy back)/ })).toHaveCount(5);
      const promises = page.getByRole('radiogroup', { name: 'Kilograms to promise' }).getByRole('radio');
      await expect(promises).toHaveCount(CONTRACTS.length);
      for (const one of await promises.all()) await expect(one).toBeInViewport({ ratio: 0.99 });
      await settled(page);
      expect(await faults(page)).toEqual([]);
    });
  });
}

const NARROW = [...SIZES, { width: 320, height: 568 }] as const;
for (const large of [false, true]) for (const size of NARROW) test(`the wishes lie beside the land, and open with a tap: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  const run = at('young'); run.wishes = { open: [{ id: 'named', since: 0, count: 0 }, { id: 'play', since: 0, count: 1 }], done: [], gone: [], half: false };
  await page.setViewportSize(size); await goOn(page, run, { settings: { ...newProfile().settings, large } }); await settled(page);
  const tag = page.getByTestId('wishes'), box = await tag.boundingBox(), look = await page.getByRole('button', { name: 'Look below' }).boundingBox(); if (box === null || look === null) throw new Error('It is not on the screen');
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44); expect(box.x + box.width + 8).toBeLessThan(look.x);
  for (const { x, y, up } of await placesOf(page, Array.from({ length: BLOCKS }, (_, id) => id))) { const aside = Math.max(0, x - box.x - box.width), over = y - up + aside * (HALF.h / HALF.w); expect(over, 'a block under it').toBeGreaterThan(box.y + box.height); }
  await tap(page, 'wishes'); await settled(page); expect(await faults(page)).toEqual([]); await expect(page.getByTestId('wish-play')).toContainText('1 of 3 so far.'); await tap(page, 'farm-back'); await expect(tag).toHaveText('Wishes1 of 3');
});
// With large text on the smallest screen an autumn at Quercy has a line for the wind, two rows of jobs and three lines of what is said.
for (const large of [false, true]) for (const size of NARROW) for (const [wind, outlook] of [['calm', 0], ['unsettled', 1], ['a gale warning', 2]] as const) test(`the advice leaves the wishes and the look below whole in an autumn with ${wind}: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  const run = autumn(outlook); run.wishes = { open: [{ id: 'named', since: 0, count: 0 }, { id: 'play', since: 0, count: 1 }], done: [], gone: [], half: false };
  await goOn(page, run, { settings: { ...newProfile().settings, large } }); await settled(page);
  const advice = await page.locator('.dock .advice').boundingBox(), above = [page.getByTestId('wishes'), page.getByRole('button', { name: 'Look below' })];
  for (const button of above) { const box = await button.boundingBox(); expect((advice?.y ?? 0) - ((box?.y ?? NaN) + (box?.height ?? NaN))).toBeGreaterThanOrEqual(0); }
  expect(await faults(page)).toEqual([]);
});
// And at Manjimup, where two outlooks stand in the header in spring and summer.
for (const large of [false, true]) for (const size of NARROW) for (const [when, quarter] of [['spring', 0], ['summer', 1]] as const) test(`the advice leaves the wishes and the look below whole in a ${when} with two outlooks: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  const run = reach(({ phase, season, danger, crop }) => phase === 'work' && season % 4 === quarter && danger?.outlook != null && crop === null); run.perks.forecast = 'fair';
  run.wishes = { open: [{ id: 'named', since: 0, count: 0 }, { id: 'play', since: 0, count: 1 }], done: [], gone: [], half: false };
  await southern(page, run, large); await settled(page);
  const advice = await page.locator('.dock .advice').boundingBox(), above = [page.getByTestId('wishes'), page.getByRole('button', { name: 'Look below' })];
  // On a short screen whatever is carried has the place of the wishes until it is gone.
  for (const button of above) { if (button !== above[1] && !await button.isVisible()) continue; const box = await button.boundingBox(); expect((advice?.y ?? 0) - ((box?.y ?? NaN) + (box?.height ?? NaN))).toBeGreaterThanOrEqual(0); }
  expect(await faults(page)).toEqual([]);
});
for (const size of NARROW) test(`the longest wishes fit with large text, also where the good name is at its best: ${size.width}x${size.height}`, async ({ page }) => {
  const run = at('young'); run.reputation = 10; run.wishes = { open: [{ id: 'savings', since: 0, count: 0 }, { id: 'named', since: 0, count: 0 }], done: [], gone: [], half: false };
  await page.setViewportSize(size); await goOn(page, run, { settings: { ...newProfile().settings, large: true } }); await tap(page, 'wishes'); await settled(page); expect(await faults(page)).toEqual([]);
  await expect(page.getByTestId('wish-savings')).toContainText('Thanks: a good word. Your reputation is at its best already.'); await tap(page, 'farm-back');
});
// The header has a line more there, for the outlook.
for (const large of [false, true]) for (const size of NARROW) test(`the wishes lie clear of the header where water is bought, and promise no weather: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await inDry(() => { const run = newGame(5, undefined, 'canterbury'); run.wishes = { open: [{ id: 'noLoan', since: 0, count: 0 }, { id: 'both', since: 0, count: 0 }], done: [], gone: [], half: false }; return run; })(page, { settings: { ...newProfile().settings, large } }); await settled(page);
  const box = await page.getByTestId('wishes').boundingBox(), head = await page.locator('.head').boundingBox(), look = await page.getByRole('button', { name: 'Look below' }).boundingBox(); if (box === null || head === null || look === null) throw new Error('It is not on the screen');
  expect([box.y >= head.y + head.height, box.x + box.width + 8 < look.x, Math.min(box.width, box.height) >= 44]).toEqual([true, true, true]); expect(await faults(page)).toEqual([]);
  await tap(page, 'wishes'); await settled(page); expect(await faults(page)).toEqual([]); await expect(page.getByTestId('wish-noLoan')).toContainText('Thanks: reputation up.');
});

/** Ten of the widest letters. */
const WIDEST = 'WWWWWWWWWW';
/** What is wrong with the values that stand beside a label, or below it: a word or an amount that goes on in the next line, or that leaves its row or lies over its label. */
const split = (page: Page): Promise<string[]> => page.locator('.tw dl > div').evaluateAll((rows) => rows.flatMap((row) => {
  const [label, value] = row.children, words = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT), wrong: string[] = []; if (label === undefined || value === undefined) return ['a row without a value'];
  for (let text = words.nextNode(); text !== null; text = words.nextNode()) for (const { index, 0: word } of (text.textContent ?? '').matchAll(/\S+/g)) { const range = document.createRange(); range.setStart(text, index); range.setEnd(text, index + word.length); if (new Set([...range.getClientRects()].map(({ top }) => Math.round(top))).size > 1) wrong.push(`${word} breaks`); }
  const own = document.createRange(), beside = document.createRange(); own.selectNodeContents(value); beside.selectNodeContents(label); const box = own.getBoundingClientRect(), whole = row.getBoundingClientRect(), said = beside.getBoundingClientRect(), what = `${label.textContent}: ${value.textContent}`;
  if (box.right > whole.right + 0.5 || said.left < whole.left - 0.5 || whole.right > innerWidth) wrong.push(`${what} leaves its row`); if (said.right > box.left + 0.5 && label.getBoundingClientRect().bottom > value.getBoundingClientRect().top + 0.5) wrong.push(`${what} lies over its label`);
  if (/^[−$\d.,]+( kg| blocks?)?$/.test(value.textContent) && new Set([...own.getClientRects()].map(({ top }) => Math.round(top))).size > 1) wrong.push(`${what} is in two lines`);
  return wrong;
}));
for (const large of [false, true]) for (const size of NARROW) for (const loan of [60_000, 168_450]) test(`no value breaks beside its label, with a loan of ${loan}: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size); const more = { settings: { ...newProfile().settings, large } };
  // The bank, and all that a soil card can say.
  const run = at('winter'); run.loan = loan; const block = run.blocks.find(({ tree }) => tree !== null); if (block === undefined) throw new Error('No block has a tree');
  block.known = { ph: { value: 7.4, added: 0.3, at: 0 }, water: { value: 45, at: 0 }, roots: { lo: 12, hi: 34, at: 0 }, rival: { lo: 12, hi: 34, at: 0 }, mating: { value: 50, at: 0 } };
  await goOn(page, run, more); await tab(page, 'Bank'); expect(await split(page)).toEqual([]);
  await tab(page, 'Ground'); await tapBlock(page, block.id); await expect(page.locator('.known dl > div')).toHaveCount(5); expect(await split(page)).toEqual([]);
});
for (const large of [false, true]) for (const size of NARROW) for (const [has, straw] of [[20, 0], [0, 20], [10, 10], [0, 0]] as const) test(`no value breaks below its label, where ${has} blocks have water and ${straw} straw: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size);
  await inDry(() => dryLand(5, (state, water) => { const [planted] = state.blocks, all = state.blocks.map(({ id }) => id); for (const block of state.blocks) Object.assign(block, structuredClone({ ...planted, id: block.id })); water.pond = water.full = true; water.watered = all.slice(0, has); water.straw = all.slice(has, has + straw); }), toWater)(page, { settings: { ...newProfile().settings, large } });
  await expect(page.locator('.drinks dd')).toHaveText([has, straw, 20 - has - straw].map((many) => `${many} blocks`)); expect(await split(page)).toEqual([]);
});
for (const large of [false, true]) for (const size of NARROW) for (const loan of [60_000, 168_450]) for (const place of PLACE_IDS) test(`no value breaks on the last page, with a loan of ${loan}: ${place}, ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size); const run = { ...newGame(5, undefined, place), phase: 'over', ending: 'short', loan, bestKg: 34.6 } satisfies GameState; run.years = run.years.map((year) => ({ ...year, kg: 1_034.6 }));
  // Where truffle is flown out, or sold behind the rope, the page tells of that alone.
  if (run.box !== null) run.box.winters.push({ year: 0, soft: 0, flown: 1_034.6, home: 0, lost: 0, beside: 0, flights: 4, money: 0 });
  run.rope?.days.push({ year: 0, street: 'some', offer: 'low', how: 'nod', kg: 1_034.6, price: 700, rope: 800, money: 0, well: false });
  await goOn(page, run, { settings: { ...newProfile().settings, large } }); await expect(page.locator('.sheet dl dd')).toHaveText([run.box === null && run.rope === null ? '34.6 kg' : '1035 kg', '1035 kg', loan === 60_000 ? '$60,000' : '$168,450']); expect(await split(page)).toEqual([]);
});
for (const size of NARROW) test(`the longest name fits wherever it stands, with large text: ${size.width}x${size.height}`, async ({ page }) => {
  await page.setViewportSize(size);
  /** Whether each piece of text with the name in it lies inside what it stands in, and that inside the page. */
  const cut = (): Promise<string[]> => page.evaluate((name) => [...document.querySelectorAll<HTMLElement>('.tw *')].filter((one) => one.childElementCount === 0 || [...one.childNodes].some((node) => node.nodeType === 3 && node.textContent?.includes(name) === true)).filter((one) => one.textContent.includes(name) && one.getClientRects().length > 0 && one.closest('.unseen, .away') === null).filter((one) => { const words = document.createRange(); words.selectNodeContents(one); const box = words.getBoundingClientRect(), round = (one.closest('button, .sheet, .panel, .advice') ?? document.body).getBoundingClientRect(); return box.left < round.left - 0.5 || box.right > round.right + 0.5; }).map((one) => `${one.tagName} ${one.className} ${one.textContent}`), WIDEST);
  const run = at('untrained'); if (run.dog !== null) run.dog.called = WIDEST; await goOn(page, run, { settings: { ...newProfile().settings, large: true } }); await settled(page); await tab(page, 'Kennel'); await settled(page); expect(await cut()).toEqual([]); await expect(page.getByTestId('rename')).toHaveText(WIDEST);
  expect((await page.getByTestId('rename').boundingBox())?.height).toBeGreaterThanOrEqual(44);
  await tap(page, 'rename'); await settled(page); expect(await cut()).toEqual([]); expect(await faults(page)).toEqual([]);
  const field = page.getByTestId('called'), box = await field.boundingBox(); expect(await field.evaluate((one) => parseFloat(getComputedStyle(one).fontSize)), 'or the phone comes nearer').toBeGreaterThanOrEqual(18); expect(await field.evaluate((one) => getComputedStyle(one).fontWeight)).toBe('700'); expect(await field.evaluate((one: HTMLInputElement) => one.scrollWidth - one.clientWidth)).toBeLessThanOrEqual(0);
  // The keyboard takes about half of the page, from below.
  expect((box?.y ?? NaN) + (box?.height ?? NaN)).toBeLessThan(size.height / 2);
});
test('a name that is full can be written over, and loses nothing to a letter in its middle', async ({ page }) => {
  await goOn(page, at('young')); await tab(page, 'Kennel'); await tap(page, 'rename'); const field = page.getByTestId('called'), caret = (): Promise<number | null> => field.evaluate((one: HTMLInputElement) => one.selectionStart);
  await field.fill('Wilhelmina'); for (let i = 0; i < 6; i += 1) await field.press('ArrowLeft'); await page.keyboard.type('xy'); await expect(field).toHaveValue('Wilhelmina'); expect(await caret()).toBe(4);
  await field.press('ControlOrMeta+a'); await page.keyboard.insertText('Bartholomew the dog'); await expect(field).toHaveValue('Bartholome'); await field.press('Backspace'); await page.keyboard.type('ä'); await expect(field).toHaveValue('Bartholomä');
});
for (const large of [false, true]) for (const size of SIZES) test(`the picker is whole with other names in it: ${size.width}x${size.height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize(size); await goOn(page, at('young'), { settings: { ...newProfile().settings, large } }); await settled(page); await tab(page, 'Kennel'); await settled(page);
  for (const who of COMPANIONS) for (const name of ['Strudel', 'Wilhelmina']) {
    await tap(page, `who-${who}`); await tap(page, 'rename'); await page.getByTestId('called').fill(name); await tap(page, 'named'); await settled(page);
    expect.soft(await page.evaluate(() => { const panel = document.querySelector('.panel:has(.choose)'), row = panel?.querySelector('.choose .row')?.getBoundingClientRect(), words = panel?.querySelector('.about > div:not(.away) p')?.getBoundingClientRect(); return panel === null || row === undefined || words === undefined ? null : [Math.max(0, Math.round(panel.scrollHeight - panel.clientHeight)), Math.max(0, Math.round(words.bottom - row.top))]; }), `${who}, ${name}`).toEqual([0, 0]);
  }
});
for (const [moment, change] of [['evening', { cards: ['rest', 'oldDog'] }], ['winter', {}]] as const) for (const size of NARROW) test(`the longest name fits in ${moment}, with large text: ${size.width}x${size.height}`, async ({ page }) => {
  const run = at(moment); Object.assign(run, structuredClone(change)); run.dog = { ...(run.dog ?? newDog('beagle')), called: WIDEST };
  await page.setViewportSize(size); await goOn(page, run, { settings: { ...newProfile().settings, large: true } }); await settled(page); if (moment === 'winter') await tab(page, 'Kennel');
  expect(await faults(page)).toEqual([]); await expect(page.getByText(WIDEST).first()).toBeVisible();
  expect(await page.evaluate((name) => [...document.querySelectorAll<HTMLElement>('.tw *')].filter((one) => one.childElementCount === 0 && one.textContent.includes(name) && one.getClientRects().length > 0 && one.closest('.unseen') === null).filter((one) => one.getBoundingClientRect().right > innerWidth || one.scrollWidth > one.clientWidth + 1 && getComputedStyle(one).display !== 'inline').map((one) => one.textContent), WIDEST)).toEqual([]);
});
for (const [width, height, large] of [[320, 568, true], [320, 568, false], [360, 640, true], [390, 844, false]] as const) for (const signed of [0, 2]) test(`the scales say above the buttons that no more hunts will come: ${width}x${height}, ${large ? 'large' : 'plain'}, ${signed} kg promised`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await kitchen(14, null, signed)(page, { settings: { ...newProfile().settings, large } }); await settled(page);
  const [line, table, gives, foot] = await page.evaluate(() => ['.market .goal', '.market table', '[data-testid=gives]', '.market .foot'].map((name) => document.querySelector(name)?.getBoundingClientRect()));
  expect(line?.top).toBeGreaterThanOrEqual(0); expect(line?.bottom).toBeLessThanOrEqual(foot?.top ?? 0); expect(line?.bottom).toBeLessThanOrEqual(table?.top ?? 0);
  // Something of the kitchen shows too, so that one sees that there is more below.
  expect(gives?.top).toBeLessThan((foot?.top ?? 0) - 16);
});
for (const [width, height, large] of [[320, 568, true], [320, 568, false], [360, 640, true], [667, 375, true], [390, 844, false]] as const) test(`every good for the kitchen can be chosen, and the rest be sold: ${width}x${height}, ${large ? 'large' : 'plain'}`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await kitchen(14)(page, { settings: { ...newProfile().settings, large } }); await settled(page);
  const button = page.getByTestId('sell');
  for (const good of ['cook-butter', 'cook-honey', 'cook-cheese']) {
    const tile = page.getByTestId(good); await tap(page, good); await expect(tile).toHaveAttribute('aria-pressed', 'true'); await expect(button).toHaveText('Sell the rest');
    const box = await tile.boundingBox(); if (box === null) throw new Error('no tile'); expect(box.height).toBeGreaterThanOrEqual(44); expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(await tile.evaluate((one) => [...one.querySelectorAll('b, small')].every((text) => text.scrollWidth <= text.clientWidth + 1))).toBe(true);
  }
  await button.scrollIntoViewIfNeeded(); await tap(page, 'sell'); await expect(page.getByRole('dialog', { name: 'Market' })).toBeHidden();
  await expect.poll(async () => page.evaluate((key) => localStorage.getItem(key), KEY)).toContain('"batch":{"what":"cheese"');
});

