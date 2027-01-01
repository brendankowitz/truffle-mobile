/** The orchards on the title, and the island after them: large cards in a row, to be swiped through. The one in the middle is the one that opens. */
import { useEffect, useLayoutEffect, useRef, type KeyboardEvent, type ReactElement } from 'react';
import { PLACE_IDS, PLACES } from '@game/content';
import { AWAY, wasThere, type Stop } from '@game/island';
import { isOpen, type Profile } from '@progress/profile';
import { cardOf } from '@render/urls';
import { FLOWN } from '../../story/flown';
import { CARD } from '../../story/away';
import { PLACE_WORDS } from '../../story/places';
import type { Game } from '../Game';
import { count, filled, kilos, whenOf } from '../words';
import { STEPS } from './Chooser';
import { StarMarks } from './Stars';

/** The land in the frame of a card: the canvas itself behind it, or a picture. The one that was taken last of what the canvas showed, or else the one that every place has. */
function Scene({ place, live, still, open }: { readonly open: boolean; readonly place: Stop; readonly live: boolean; readonly still: HTMLCanvasElement | undefined }): ReactElement {
  const own = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => { own.current?.replaceChildren(...still === undefined ? [] : [still]); }, [still]);
  return <span className={live ? 'scene live' : 'scene'} aria-hidden="true">{still === undefined && <img src={cardOf(place)} alt="" draggable={false} />}<span ref={own} />{!open && <Padlock />}</span>;
}

const Padlock = (): ReactElement => <svg className="padlock" viewBox="0 0 64 76" aria-hidden="true"><path d="M17 34V23a15 15 0 0 1 30 0v11" fill="none" stroke="#3b2a22" strokeWidth="13" strokeLinecap="round" /><path d="M17 34V23a15 15 0 0 1 30 0v11" fill="none" stroke="#e9dfc4" strokeWidth="6" strokeLinecap="round" /><path d="M8 33 56 31l3 37-53 4z" fill="#c58a2c" stroke="#3b2a22" strokeWidth="4" strokeLinejoin="round" /><circle cx="32" cy="48" r="5" fill="#3b2a22" /><path d="M32 49v11" stroke="#3b2a22" strokeWidth="5" strokeLinecap="round" /></svg>;

/** What a card says: the name of the place, what there is to deal with, and how it stands there. */
function tellsOf(profile: Profile, place: Stop): readonly [name: string, line: string, under: string] {
  const open = isOpen(profile, place);
  if (place === AWAY) { const { island } = profile; return [CARD.name, CARD.line, [CARD.label, ...open ? [island.evening === null ? '' : CARD.on, wasThere(island) ? filled(CARD.best, { best: island.best }) : ''] : [CARD.locked]].filter((one) => one !== '').join('. ')]; }
  const { name, problem, locked } = PLACE_WORDS[place], run = profile.runs[place] ?? null, feats = profile.feats[place], best = feats === undefined || feats.bestKg === 0 ? '' : `${PLACES[place].box === null ? 'Best winter' : `${FLOWN.best},`} ${kilos(feats.bestKg)} kg${feats.wins > 0 ? `. ${count(feats.wins, 'win')}` : ''}`;
  const under = !open ? locked ?? '' : [run === null ? '' : run.phase === 'over' ? 'This run is over' : whenOf(run.season, place), best].filter((one) => one !== '').join('. ');
  return [name, problem, under === '' ? 'Not begun yet' : under];
}

export function Places({ game }: { readonly game: Game }): ReactElement {
  const { profile, card, calm } = game, strip = useRef<HTMLDivElement>(null), gap = useRef<HTMLElement>(null), now = useRef(card), going = useRef<Stop | null>(null), later = useRef(0), first = profile.place, order: readonly Stop[] = [first, ...PLACE_IDS.filter((place) => place !== first), AWAY];
  const boxOf = (place: Stop): HTMLElement | null => strip.current?.querySelector<HTMLElement>(`[data-testid=place-${place}]`) ?? null;
  const spot = (place: Stop): number => { const row = strip.current, one = boxOf(place); return row === null || one === null ? 0 : one.offsetLeft - (row.clientWidth - one.offsetWidth) / 2; };
  /** Tells the canvas where the frame of the card in the middle is. By where things are laid out, as a card grows a little when it gets there. */
  const settle = (): void => {
    const row = strip.current, one = boxOf(now.current), scene = one?.querySelector<HTMLElement>('.scene');
    if (row === null || one === null || scene === null || scene === undefined) return;
    const { left, top } = row.getBoundingClientRect(), above = row.closest('main')?.getBoundingClientRect().top ?? 0, hole = gap.current?.style;
    if (hole !== undefined) { hole.left = `${row.offsetLeft + (row.clientWidth - one.offsetWidth) / 2}px`; hole.top = `${row.offsetTop + one.offsetTop}px`; hole.width = `${one.offsetWidth}px`; hole.height = `${one.offsetHeight}px`; }
    game.frame({ x: left + (row.clientWidth - one.offsetWidth) / 2 + one.clientLeft, y: top - above + one.offsetTop + one.clientTop, w: scene.clientWidth, h: scene.clientHeight }); game.swipe(false);
  };
  /** At a card at once, wherever the row stands. */
  const arrive = (place: Stop): void => { going.current = null; if (place !== now.current) { game.swipe(true); game.turnTo(place); now.current = place; } if (strip.current !== null) strip.current.scrollLeft = spot(place); settle(); };
  /** The card nearest to the middle. */
  const nearest = (row: HTMLElement): Stop => { const middle = row.scrollLeft + row.clientWidth / 2, off = (place: Stop): number => { const one = boxOf(place); return one === null ? Infinity : Math.abs(one.offsetLeft + one.offsetWidth / 2 - middle); }; return order.reduce((best, place) => (off(place) < off(best) ? place : best)); };
  /** Once the row has been still for so long. A browser may give up a slide on the way or never begin it, and whoever chose a card is to get it all the same. Otherwise it is the card that is seen, whatever another window has saved meanwhile. */
  const rest = (ms: number): void => { window.clearTimeout(later.current); later.current = window.setTimeout(() => { const row = strip.current; if (row === null) return; const to = going.current ?? nearest(row); if (Math.abs(row.scrollLeft - spot(to)) < 2) arrive(to); else if (going.current !== null) put(row, to); }, ms); };
  /** At the card that was chosen, before the slide has brought it there. A slow Chromium still adds a slide that it had not begun, which throws the row a card too far. So the choice stands until the row has stayed there. */
  const put = (row: HTMLElement, to: Stop): void => { row.scrollLeft = spot(to); if (Math.abs(row.scrollLeft - spot(to)) < 2) { follow(); rest(300); } else arrive(to); };
  // Another window has saved, and the card in the middle is the open place again. A row at rest goes there too, or it would show one place while the button begins in another. One on its way ends where the player has it go.
  useLayoutEffect(() => { if (now.current === card) return; if (game.swiping || going.current !== null) now.current = card; else arrive(card); }, [card]); // eslint-disable-line react-hooks/exhaustive-deps -- Only when the card is another one.
  // Where the cards stand when they come up, or change places because another window has played on.
  useLayoutEffect(() => { going.current = null; if (strip.current !== null) strip.current.scrollLeft = spot(now.current); settle(); }, [first]); // eslint-disable-line react-hooks/exhaustive-deps -- Only when the row is another one.
  useEffect(() => {
    const row = strip.current;
    if (row === null || typeof ResizeObserver === 'undefined') return;
    // Its first report comes only with the next picture of the page, so a card can have been chosen before it.
    const watch = new ResizeObserver(() => { if (going.current === null) arrive(now.current); else put(row, going.current); });
    for (const one of [row, ...row.querySelectorAll('.scene')]) watch.observe(one);
    return () => { watch.disconnect(); window.clearTimeout(later.current); game.frame(null); game.swipe(false); };
  }, [game]); // eslint-disable-line react-hooks/exhaustive-deps -- What they ask is always the page as it is.
  /** The row slides there, and the card is turned to on the way. It counts as moving from the tap on, as nobody who has chosen another card is at this one any more. With less movement it is there at once. */
  const go = (place: Stop): void => { const row = strip.current; if (row === null) return; if (calm) arrive(place); else { going.current = place; if (place !== now.current) game.swipe(true); row.scrollTo({ left: spot(place), behavior: 'smooth' }); rest(300); } };
  /** From here on the row goes where the finger or the wheel takes it. */
  const hold = (): void => { going.current = null; };
  /** The card nearest to the middle, from the moment that it is. Once the row has come to rest, the canvas is behind it again. */
  const follow = (): void => {
    const row = strip.current;
    if (row === null || (!game.swiping && Math.abs(row.scrollLeft - spot(now.current)) < 2)) return;
    game.swipe(true);
    now.current = nearest(row); game.turnTo(now.current);
    rest(120);
  };
  const step = (event: KeyboardEvent): void => {
    const by = STEPS.get(event.key), to = by === undefined ? undefined : order[order.indexOf(going.current ?? now.current) + by];
    if (by === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (to !== undefined) { boxOf(to)?.focus({ preventScroll: true }); go(to); }
  };
  return (
    <>
    <div className={game.swiping ? 'wash off' : 'wash'} aria-hidden="true"><i ref={gap} /></div>
    <div className="places" role="radiogroup" aria-label="Places" ref={strip} onScroll={follow} onPointerDown={hold} onWheel={hold} onKeyDown={step}>
      {order.map((place) => {
        const open = isOpen(profile, place), [name, line, under] = tellsOf(profile, place);
        return (
          <button key={place} type="button" role="radio" aria-checked={place === card} tabIndex={place === card ? 0 : -1} className={open ? 'place' : 'place shut'} data-testid={`place-${place}`} onClick={() => { go(place); }}>
            <Scene place={place} live={place === card && game.live} still={place === AWAY ? undefined : game.stills.get(place)} open={open} />
            <span className="tells"><b>{name}{place !== AWAY && <StarMarks profile={profile} place={place} />}</b><span>{line}</span><small>{!open && <span className="unseen">Locked. </span>}{under}</small></span>
          </button>
        );
      })}
    </div>
    </>
  );
}
