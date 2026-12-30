/** Where truffle is flown out: the box between the mornings, what becomes of it, and what the forest has in mind. All words are in SOUTH, and without them nothing here is shown. */
import type { ReactElement } from 'react';
import { PLACES, seasonOf, yearOf, type Goal, type Place } from '@game/content';
import { bestFlown, flownBy, keptOf, takesOf, waitingCosts, winterNow } from '@game/box';
import { canPrepare, savedBy } from '@game/disaster';
import { lastOf } from '@game/money';
import type { Block, Box, Danger, GameState } from '@game/state';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { huntsOf } from '@game/stories';
import { boxOf } from '@render/urls';
import { SOUTH } from '../../story/apart';
import type { Game } from '../Game';
import { count, dollars, filled, kilos, onBox, springComes } from '../words';
import { Meter, Picture, Says, Sheet } from './Parts';
import { useCard } from './useCard';
import { useSlipsAfter } from './useSlips';

interface Props { readonly game: Game; readonly state: GameState }
type Words = NonNullable<typeof SOUTH>;
const flightOf = ({ place }: GameState): number => (PLACES[place] as Place).box?.flight ?? 0;
/** What a box with so much in it looks like, the same as on the land. */
const boxPicture = (kg: number): string => `box-${boxOf({ kg, gone: null })}`;
const flightsOf = ({ winters }: Box): number => winters.reduce((sum, { flights }) => sum + flights, 0);

/** What has flown in a year, for the ledger. */
export const flownIn = ({ box }: GameState, year: number): number => box?.winters.find((one) => one.year === year)?.flown ?? 0;
/** How far the goal is. It takes the place of the best winter in the header. */
export function FlownSoFar({ state }: { readonly state: GameState }): ReactElement | null {
  const goal: Goal = PLACES[state.place].goal, kg = flownBy(state);
  if (SOUTH === null || goal.kind !== 'flown') return null;
  return <><span data-testid="flown">{filled(SOUTH.BOX.goal, { kg: kilos(kg) })}</span><Meter of={kg / goal.kg} name={filled(SOUTH.BOX.goal, { kg: kilos(kg) })} /></>;
}

/** The question after a morning: send it now, or fill it first. Both sums are those of the rules. */
export function BoxCard({ game, state }: Props): ReactElement | null {
  const { box } = state;
  if (SOUTH === null || box === null) return null;
  const { BOX } = SOUTH, out = takesOf(state, true), hunts = huntsOf(state).length, more = Math.min(Math.floor(state.labour / HUNT_LABOUR), state.blocks.filter((block) => canHunt(state, block)).length);
  const price = takesOf({ ...state, signed: 0 }, true, 100).money / 100, first = box.winters.every(({ flights, home, lost }) => flights === 0 && home === 0 && lost === 0);
  return (
    <Sheet title={BOX.name} kicker={filled(BOX.morning, { morning: hunts, mornings: hunts + more })} name="flies" step={`${state.season} ${hunts}`}>
      <Picture name={boxPicture(box.kg)} place={state.place} className="box" />
      {first && <p>{filled(BOX.first, { flight: dollars(flightOf(state)) })}</p>}
      {box.was > 0 && <p>{filled(BOX.waited, { before: onBox(box.was), after: onBox(keptOf(state, box.was)) })}</p>}
      <p><b>{filled(BOX.holds, { kg: onBox(box.kg) })}</b> {filled(BOX.rate, { price: dollars(price) })}{!first && ` ${BOX.tomorrow}`}{out.promised > 0 && ` ${filled(BOX.promised, { kg: onBox(out.promised) })}`}</p>
      <p className="goal">{filled(BOX.sum, { waiting: dollars(Math.max(0, waitingCosts(state))), flight: dollars(flightOf(state)) })}</p>
      <div className="choices">
        <button type="button" data-testid="send" onClick={() => { game.do({ type: 'fly', now: true }); }}><Picture name="icon-send" /><b>{BOX.send.label}</b><small>{out.arrives >= 0 ? filled(BOX.send.does, { money: dollars(out.arrives) }) : filled(BOX.send.loses, { money: dollars(-out.arrives) })}</small></button>
        <button type="button" data-testid="fill" onClick={() => { game.do({ type: 'fly', now: false }); }}><Picture name="icon-fill" /><b>{BOX.fill.label}</b><small>{filled(BOX.fill.does, { kg: onBox(keptOf(state)) })}</small></button>
      </div>
    </Sheet>
  );
}

/** What became of the last box, and why nobody was asked where it went by itself. */
const goneWords = ({ BOX }: Words, state: GameState, gone: NonNullable<Box['gone']>): string => `${gone.why === 'sent' ? '' : `${BOX.alone[gone.why]} `}${gone.why === 'goal' ? '' : gone.flew ? filled(BOX.sent, { kg: onBox(flownBy(state)).replace('under', 'Under') }) : filled(BOX.sold, { money: dollars(gone.arrives) })}`.trim();
/** After a box that nobody was asked about, and after the first flight of all. */
export function BoxGone({ game, state }: Props): ReactElement | null {
  const { box } = state, gone = box?.gone ?? null;
  if (SOUTH === null || box === null || gone === null) return null;
  const banker = SOUTH.REGULARS.find(({ who }) => who === 'okafor');
  return (
    <Sheet title={SOUTH.BOX.name} name="flies" label={gone.flew ? SOUTH.FLOWN.gone.flew : SOUTH.FLOWN.gone.home} step="gone">
      <Picture name={`box-${boxOf({ kg: 0, gone })}`} place={state.place} className="box" />
      <p data-testid="gone">{goneWords(SOUTH, state, gone)}</p>
      {gone.flew && flightsOf(box) === 1 && banker !== undefined && <Says who={banker.who} line={banker.said} still={game.calm} />}
      <button type="button" className="go whole" data-testid="goon" onClick={() => { game.seeGone(); }}>{SOUTH.FIRE.button}</button>
    </Sheet>
  );
}

/** The end of the harvest: the box goes by itself, and what never gets into it is sold beside it. Each sum is to the dollar what the books then take. */
export function LastBox({ game, state, more }: Props & { readonly more: boolean }): ReactElement | null {
  const { box, crop } = state;
  if (SOUTH === null || box === null || crop === null) return null;
  const { BOX, FLOWN: { end } } = SOUTH, { flies, takes, sale, spares } = lastOf(state), beside = crop.over + crop.unripe + crop.rival, brings = sale.money - sale.lost - sale.freight;
  return (
    <Sheet title={BOX.name} name="flies" label={end.name}>
      <Picture name={boxPicture(box.kg)} place={state.place} className="box" />
      <p><b>{box.kg > 0 ? filled(BOX.holds, { kg: onBox(box.kg) }) : BOX.empty}</b></p>
      {box.kg > 0 && <p data-testid="last">{filled(!flies ? end.stays : takes.arrives < 0 ? end.costs : end.flies, { money: dollars(Math.abs(takes.arrives)) })}{flies && spares > 0 && takes.arrives < takesOf(state, false).arrives && ` ${filled(end.spares, { money: dollars(spares) })}`}</p>}
      {beside > 0 && <p data-testid="beside">{filled(SOUTH.AFTER.beside, { kg: onBox(beside) })} {filled(brings < 0 ? end.loses : end.beside, { money: dollars(Math.abs(brings)) })}</p>}
      {sale.fine > 0 && <p data-testid="short">{filled(end.short, { kg: onBox(sale.missing), fine: dollars(sale.fine) })}</p>}
      {more && <p className="goal">{end.over}</p>}
      <div className="row"><button type="button" className="go dim" data-testid="keep" onClick={() => { game.weigh(false); }}>Not yet</button><button type="button" className="go" data-testid="sell" onClick={() => { game.sell(); }}>{end.name}</button></div>
    </Sheet>
  );
}

/** The evening of a winter: where all of it went. Only what is not nothing is named, and the parts make up what was dug. Without a morning there was no flight, and a promise is broken all the same. Where there was neither fruit nor a promise there is nothing to say, and Ferris names a block only in a winter with fruit. */
export function AfterWinter({ state }: { readonly state: GameState }): ReactElement | null {
  const winter = winterNow(state), gone = state.box?.gone ?? null;
  if (SOUTH === null || state.box === null) return null;
  const { AFTER } = SOUTH, { flights, money } = winter, fine = -(state.news.find(({ what }) => what === 'Short on the contract')?.amount ?? 0);
  if (state.ferris === null && fine === 0) return null;
  // The parts are told as they are everywhere, and the sum is that of what is told.
  const all = ([[AFTER.flown, winter.flown], [AFTER.home, winter.home], [AFTER.lost, winter.lost], [AFTER.soft, winter.soft], [AFTER.beside, winter.beside]] as const).map(([line, kg]) => [line, Number(kilos(kg))] as const).filter(([, kg]) => kg > 0), parts = all.length === 0 ? [] : [[AFTER.dug, Math.round(all.reduce((sum, [, kg]) => sum + kg, 0) * 10) / 10] as const, ...all];
  return (
    <div data-testid="winter">
      {gone !== null && (gone.why === 'ended' || gone.why === 'goal') && winter.flown + winter.home > 0 && <p>{goneWords(SOUTH, state, gone)}</p>}
      {parts.length > 0 && <p>{parts.map(([line, kg]) => filled(line, { kg })).join(' ')}</p>}
      <p>{filled(flights === 0 ? AFTER.flights.none : flights === 1 ? AFTER.flights.one : AFTER.flights.more, { count: flights, money: dollars(money) })}</p>
      {fine > 0 && <p data-testid="broken">{filled(SOUTH.FLOWN.end.broken, { fine: dollars(fine) })}</p>}
    </div>
  );
}

// ---------------------------------------------------------------- the forest
const FORESTS = ['quiet', 'dry', 'weather'] as const, PICTURES = ['quiet', 'dry', 'windy'] as const;
const forestOf = ({ FOREST }: Words, { outlook }: Pick<Danger, 'outlook'>): Words['FOREST'][(typeof FORESTS)[number]] | null => (outlook === null ? null : FOREST[FORESTS[outlook]]);
/** What is foretold, in the header, from spring until the summer is over. */
export function ForestLine({ state }: { readonly state: GameState }): ReactElement | null {
  const forest = SOUTH === null || state.danger === null ? null : forestOf(SOUTH, state.danger);
  return SOUTH === null || forest === null ? null : <small className="forecast" data-testid="forest">{filled(SOUTH.FORECAST.card, { outlook: forest.name, odds: forest.odds })}</small>;
}
const isDue = (state: GameState): boolean => seasonOf(state.season) === 'spring' && state.danger?.outlook != null;
/** The strip among the jobs, in a spring with a forecast. */
export function StripTile({ game, state }: Props): ReactElement | null {
  if (SOUTH === null || !isDue(state)) return null;
  return <button type="button" className="tile" data-testid="job-strip" disabled={!canPrepare(state)} onClick={() => { game.openStrip(true); }}><Picture name="icon-mow" /><b>{SOUTH.STRIP.label}</b><small>{state.danger?.ready === true ? SOUTH.FLOWN.strip : dollars((PLACES[state.place] as Place).danger?.prepare.cost ?? 0)}</small></button>;
}
export const hasStrip = (state: GameState): boolean => SOUTH !== null && isDue(state);
/** What it costs and what it does, before any money goes out. */
export function Strip({ game, state }: Props): ReactElement | null {
  const { danger } = state, rules = (PLACES[state.place] as Place).danger, forest = SOUTH === null || danger === null ? null : forestOf(SOUTH, danger);
  useSlipsAfter(true);
  const card = useCard('job-strip', () => { game.openStrip(false); });
  if (SOUTH === null || danger === null || rules === null || forest === null) return null;
  const { STRIP, FORECAST } = SOUTH;
  return (
    <div className="holding strips" ref={card}>
      <div className="top"><Picture name={`icon-forest-${PICTURES[danger.outlook ?? 0]}`} /><div><b>{STRIP.label}</b><small>{filled(FORECAST.card, { outlook: forest.name, odds: forest.odds })}</small></div><button type="button" className="link" onClick={() => { game.openStrip(false); }}>Back</button></div>
      <p>{STRIP.does}.</p><p className="aside">{STRIP.more}</p>
      <button type="button" className="go whole" data-testid="strip" disabled={!canPrepare(state)} onClick={() => { game.do({ type: 'prepare' }); game.openStrip(false); }}>{STRIP.label}<small>{count(rules.prepare.labour, 'labour', 'labour')}, {dollars(rules.prepare.cost)}</small></button>
    </div>
  );
}

/** Whether the fire has come in the summer that is just over. */
export const hasBurnt = ({ danger, season }: GameState): boolean => SOUTH !== null && danger?.struck?.year === yearOf(season) && seasonOf(season) === 'summer';
/** The evening of the fire, before anything else. Nobody jokes here. */
export function AfterFire({ game, state, done }: Props & { readonly done: () => void }): ReactElement | null {
  const struck = state.danger?.struck ?? null, rules = (PLACES[state.place] as Place).danger;
  if (SOUTH === null || struck === null || rules === null) return null;
  const { FIRE } = SOUTH, hit = struck.blocks.length, saved = savedBy(state);
  return (
    <Sheet title={FIRE.title} name="fire">
      <Picture name="sky-evening" place={state.place} className="sky" />
      <Says who={FIRE.who} line={FIRE.said} still={game.calm} />
      <p>{[FIRE.told, hit === 0 ? FIRE.bare : filled(FIRE.hit, { blocks: count(hit, 'block') }), struck.ready && saved > 0 ? filled(FIRE.strip, { saved }) : ''].join(' ').trim()}</p>
      <p>{filled(FIRE.bill, { money: dollars(rules.bill[struck.ready ? 1 : 0]) })}</p>
      {hit > 0 && <p className="goal">{springComes(state) ? `${FIRE.next} ${FIRE.again}` : FIRE.next}</p>}
      <button type="button" className="go whole" data-testid="goon" onClick={done}>{FIRE.button}</button>
    </Sheet>
  );
}
/** What is said of a scorched block, on its card and in the list. */
export function scorchedWords({ danger, season, place }: Pick<GameState, 'danger' | 'season' | 'place'>, { barren, tended }: Pick<Block, 'barren' | 'tended'>): readonly string[] {
  if (SOUTH === null || barren === 0) return [];
  const { name, now, untended, tended: helped, still } = SOUTH.SCORCHED;
  return danger?.struck?.year === yearOf(season) ? [`${name}.`, now, ...springComes({ place, season }) ? [tended ? helped : untended] : []] : [`${name}.`, still];
}

/** At the end: what waiting cost, and what the forest had said. */
export function KnewOfBoth({ state }: { readonly state: GameState }): ReactElement | null {
  const { box, danger } = state, goal: Goal = PLACES[state.place].goal;
  if (SOUTH === null || box === null || goal.kind !== 'flown') return null;
  const { KNEW, FOREST } = SOUTH, sum = (of: 'lost' | 'home'): number => box.winters.reduce((all, winter) => all + winter[of], 0), lost = sum('lost'), home = sum('home'), short = goal.kg - flownBy(state), struck = danger?.struck ?? null, forest = struck === null ? null : FOREST[FORESTS[struck.outlook]], saved = savedBy(state);
  return (
    <>
      <h3>{KNEW.box.title}</h3>
      <p data-testid="knew-box">{[lost > 0 ? filled(KNEW.box.was, { kg: onBox(lost) }) : KNEW.box.none, short <= 0 ? lost > 0 ? KNEW.box.met : '' : lost >= short ? filled(KNEW.box.enough, { short: onBox(short) }) : lost > 0 ? filled(KNEW.box.less, { short: onBox(short) }) : '', home > 0 ? filled(KNEW.box.home, { kg: onBox(home) }) : '', short > 0 && lost > 0 ? KNEW.box.could : ''].filter((one) => one !== '').join(' ')}</p>
      {struck !== null && forest !== null && <><h3>{KNEW.fire.title}</h3><p data-testid="knew-fire">{[filled(KNEW.fire.was, { outlook: forest.name, odds: forest.odds }), saved === 0 ? KNEW.fire.few[struck.ready ? 'strip' : 'none'] : filled(struck.ready ? KNEW.fire.strip : KNEW.fire.none, { blocks: count(saved, 'block') }), struck.outlook === 0 ? KNEW.fire.luck : struck.ready ? '' : KNEW.fire.could].filter((one) => one !== '').join(' ')}</p></>}
    </>
  );
}
export const bestFlight = ({ box }: GameState): number => (box === null ? 0 : bestFlown(box));
