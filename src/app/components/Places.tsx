/** The orchards on the title: large cards in a row, to be swiped through. The one in the middle is the one that opens. */
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactElement } from 'react';
import { PLACE_IDS, seasonOf, type PlaceId, type Season } from '@game/content';
import type { GameState } from '@game/state';
import { isOpen } from '@progress/profile';
import { BACK_TO_FRONT, placeOf } from '@render/layout';
import { framed, sizeOf, tileOf } from '@render/framed';
import { PLACE_WORDS } from '../../story/places';
import type { Game } from '../Game';
import { count, kilos, whenOf } from '../words';
import { STEPS } from './Chooser';
import { Picture } from './Parts';

/** How much of the board a card shows, and how far its middle lies below the middle of the blocks. */
const LAND = { w: 480, h: 372, up: 6 };
/** What stands on the blocks of a place that nobody has begun with yet. */
const FOUND: Readonly<Partial<Record<PlaceId, ReadonlyMap<number, string>>>> = {
  plenty: new Map([[2, 'oak-3'], [4, 'hazel-0'], [6, 'hazel-2'], [8, 'hazel-3'], [11, 'oak-2'], [13, 'hazel-1'], [15, 'oak-1'], [17, 'hazel-3']]),
};
/** The pictures of the land, from back to front, each by its name and the block that it stands on. */
function standing(place: PlaceId, run: GameState | null, season: Season): readonly (readonly [name: string, id: number | null])[] {
  const found = run === null ? FOUND[place] : undefined, tiles: [string, number][] = [], trees: [string, number][] = [];
  for (const id of BACK_TO_FRONT) {
    const old = found?.get(id), block = run?.blocks[id];
    if (old !== undefined) { tiles.push([`tile-old-${season}`, id]); trees.push([`old-${old}-${season}`, id]); }
    if (run === null || block === undefined) continue;
    const tile = tileOf(block, run.season);
    if (tile !== null) tiles.push([tile, id]);
    if (block.tree !== null) trees.push([`${block.tree}-${sizeOf(block, run.season)}-${season}`, id]);
  }
  return [[found === undefined ? `land-${season}` : `land-old-${season}`, null], ...tiles, ...trees];
}

/** The land as it was left, or as it is found. It is drawn as large as on the canvas, and then made to fit. */
function Scene({ place, run }: { readonly place: PlaceId; readonly run: GameState | null }): ReactElement {
  const season = run === null ? 'summer' : seasonOf(run.season), view = useRef<HTMLSpanElement>(null), land = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const box = view.current, one = land.current;
    if (box === null || one === null) return;
    const fit = (): void => { one.style.transform = `scale(${Math.min(box.clientWidth / LAND.w, box.clientHeight / LAND.h)})`; };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit); watch.observe(box);
    return () => { watch.disconnect(); };
  }, []);
  return (
    <span className="scene" aria-hidden="true" ref={view}>
      <Picture name={`sky-${season}-back`} place={place} className="far" /><Picture name="cloud-1" className="cloud" /><Picture name={`hills-${season}`} place={place} className="hills" />
      <span className="ground" ref={land}>{standing(place, run, season).map(([name, id]) => { const { url, left, top, scale } = framed(place, name), { x, y } = id === null ? { x: 0, y: 0 } : placeOf(id); return <img key={`${name} ${id ?? ''}`} src={url} alt="" draggable={false} style={{ transform: `translate(${x + left}px, ${y + top - LAND.up}px) scale(${scale})` }} />; })}</span>
    </span>
  );
}

const Padlock = (): ReactElement => <svg className="padlock" viewBox="0 0 64 76" aria-hidden="true"><path d="M17 34V23a15 15 0 0 1 30 0v11" fill="none" stroke="#3b2a22" strokeWidth="13" strokeLinecap="round" /><path d="M17 34V23a15 15 0 0 1 30 0v11" fill="none" stroke="#e9dfc4" strokeWidth="6" strokeLinecap="round" /><path d="M8 33 56 31l3 37-53 4z" fill="#c58a2c" stroke="#3b2a22" strokeWidth="4" strokeLinejoin="round" /><circle cx="32" cy="48" r="5" fill="#3b2a22" /><path d="M32 49v11" stroke="#3b2a22" strokeWidth="5" strokeLinecap="round" /></svg>;

export function Places({ game }: { readonly game: Game }): ReactElement {
  const { profile, card, calm } = game, strip = useRef<HTMLDivElement>(null), now = useRef(card), first = profile.place, order = [first, ...PLACE_IDS.filter((place) => place !== first)];
  const cardOf = (place: PlaceId): HTMLElement | null => strip.current?.querySelector<HTMLElement>(`[data-testid=place-${place}]`) ?? null;
  const spot = (place: PlaceId): number => { const row = strip.current, one = cardOf(place); return row === null || one === null ? 0 : one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2; };
  // Where the cards stand when they come up, or change places because another window has played on.
  useLayoutEffect(() => { if (strip.current !== null) strip.current.scrollLeft = spot(now.current); }, [first]); // eslint-disable-line react-hooks/exhaustive-deps -- Only when the row is another one.
  useEffect(() => { now.current = card; }, [card]);
  /** The row slides there, and the card is turned to on the way. With less movement it is there at once. */
  const go = (place: PlaceId): void => { const row = strip.current; if (row === null) return; if (calm) { row.scrollLeft = spot(place); game.turnTo(place); } else row.scrollTo({ left: spot(place), behavior: 'smooth' }); };
  /** The card nearest to the middle, from the moment that it is. */
  const follow = (): void => {
    const row = strip.current;
    if (row === null) return;
    const middle = row.scrollLeft + row.clientWidth / 2, off = (place: PlaceId): number => { const one = cardOf(place); return one === null ? Infinity : Math.abs(one.offsetLeft + one.offsetWidth / 2 - middle); };
    game.turnTo(order.reduce((best, place) => (off(place) < off(best) ? place : best)));
  };
  const step = (event: KeyboardEvent): void => {
    const by = STEPS.get(event.key), to = by === undefined ? undefined : order[order.indexOf(card) + by];
    if (by === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (to !== undefined) { cardOf(to)?.focus({ preventScroll: true }); go(to); }
  };
  return (
    <div className="places" role="radiogroup" aria-label="Orchards" ref={strip} onScroll={follow} onKeyDown={step}>
      {order.map((place) => {
        const { name, problem, locked } = PLACE_WORDS[place], open = isOpen(profile, place), run = profile.runs[place] ?? null, feats = profile.feats[place], best = feats === undefined || feats.bestKg === 0 ? '' : `Best winter ${kilos(feats.bestKg)} kg${feats.wins > 0 ? `. ${count(feats.wins, 'win')}` : ''}`, under = !open ? locked ?? '' : [run === null ? '' : run.phase === 'over' ? 'This run is over' : whenOf(run.season), best].filter((one) => one !== '').join('. ');
        return (
          <button key={place} type="button" role="radio" aria-checked={place === card} tabIndex={place === card ? 0 : -1} className={open ? 'place' : 'place shut'} data-testid={`place-${place}`} onClick={() => { go(place); }}>
            <Scene place={place} run={run} />{!open && <Padlock />}
            <span className="tells"><b>{name}</b><span>{problem}</span><small>{open ? under === '' ? 'Not begun yet' : under : <><span className="unseen">Locked. </span>{under}</>}</small></span>
          </button>
        );
      })}
    </div>
  );
}
