/** Whatever wants an answer before the work goes on. */
import { useEffect, useRef, useState, type ReactElement } from 'react';
import { goalKgOf, GOODS, KITCHEN, LIFELINES, PLACES, seasonOf, STORY, yearOf, type Goal, type Good, type Lifeline, type PlaceId } from '@game/content';
import { has, isGrown } from '@game/farm';
import { canCook, hasJars, kitchenOf } from '@game/kitchen';
import { BOX, isCard } from '@game/cards';
import { canChoose, isStory, LABELS } from '@game/events';
import { readPh, isFound } from '@game/ground';
import { cleanWinters, harvestsOf } from '@game/beetles';
import { bestOf, flownBy } from '@game/box';
import { givesUp, goodWinters, saleOf } from '@game/money';
import { kiloPrice } from '@game/price';
import { replayOf } from '@game/replay';
import { hasDayLeft, wellSold } from '@game/rope';
import type { Crop, GameState, Note, EventId } from '@game/state';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { nameOf, rootsOf } from '@render/layout';
import { pictureOf, urlOf } from '@render/urls';
import * as ROPED from '../../story/quercy';
import { BASKET } from '../../story/basket';
import { cardWordsFor } from '../../story/cards';
import { FLOWN } from '../../story/flown';
import { NUMBERS } from '../../story/farm';
import { GOODS as GOOD_WORDS, KITCHEN as KITCHEN_WORDS, TILE } from '../../story/kitchen';
import * as SOUTH from '../../story/manjimup';
import { TRAPPED } from '../../story/apart';
import { DRY_CAUSES } from '../../story/water';
import { CAUSES, LIFELINE_WORDS, MENDING, SKY_WORDS, taleOf, THIN_FROM_THE_FIRST } from '../../story/endings';
import { PLACE_WORDS } from '../../story/places';
import { EVENT_WORDS, LABEL_WORDS, type EventWords } from '../../story/events';
import { NAMED } from '../../story/stories';
import type { Game } from '../Game';
import { count, dollars, filled, inBasket, kilos, onScales, weighed, whenOf, yearNameOf } from '../words';
import { noneRipe } from './Basket';
import { Chooser } from './Chooser';
import { Farmyard } from './Farmyard';
import { AfterFire, AfterWinter, BoxCard, BoxGone, hasBurnt, KnewOfBoth, LastBox } from './Flown';
import { Entries } from './Ledger';
import { AfterSummer } from './Water';
import { isWon, StarList } from './Stars';
import { Picture, Says, Sheet } from './Parts';
import { Photo } from './Photo';
import { AfterClean, hasSurged, SurgeCard } from './Beetled';
import { KnewOfNests } from './KnewOfNests';
import { TrapBoard } from './Traps';
import { AfterMarkets, GaleEvening, hasBlown, KnewOfRoped, LastDay, RopeFell, RopeUp, soldInAll } from './Roped';
import { Naming } from './Naming';
import { useSure } from './useSure';

interface Props { readonly game: Game; readonly state: GameState }
export function Sheets({ game, state }: Props): ReactElement | null {
  if (game.letter) return <Letter game={game} state={state} />;
  if (game.firstEver) return <First game={game} state={state} />;
  if (game.boxGone) return <BoxGone game={game} state={state} />;
  if (game.dayOver) return <RopeFell game={game} state={state} />;
  switch (state.phase) {
    case 'box': return <BoxCard game={game} state={state} />;
    case 'rope': return <RopeUp game={game} state={state} />;
    case 'traps': return <Trapping game={game} state={state} />;
    case 'event': return <Event game={game} state={state} />;
    case 'work': return game.visit !== null ? <Photo game={game} state={state} /> : game.beside !== null ? <Farmyard game={game} state={state} /> : game.selling ? <Market game={game} state={state} /> : null;
    case 'evening': return <Evening game={game} state={state} />;
    case 'lifeline': return <Saved game={game} state={state} />;
    case 'won': return <Won game={game} state={state} />;
    case 'over': return <Over game={game} state={state} />;
    default: return null;
  }
}

/** As winter opens in a beetle year, that is said before the traps go out. */
function Trapping({ game, state }: Props): ReactElement | null {
  const [read, setRead] = useState(false);
  return hasSurged(state) && !read ? <SurgeCard state={state} still={game.calm} done={() => { game.sound('card'); setRead(true); }} /> : <TrapBoard game={game} state={state} />;
}
function Letter({ game, state }: Props): ReactElement {
  const aim: Goal = PLACES[state.place].goal;
  return (
    <Sheet title="Trufflewick is yours" name="letter">
      <Picture name={game.painted ? 'gate-new' : 'gate-old'} place={state.place} className="gate" />{PLACE_WORDS[state.place].opening.map((line) => <p key={line}>{line}</p>)}
      <p className="goal">{aim.kind === 'flown' ? filled(FLOWN.goal, { kg: aim.kg }) : aim.kind === 'sold' ? ROPED.GOAL.letter : aim.kind === 'clean' ? `${TRAPPED?.GOAL.letter ?? ''} ${TRAPPED?.GOAL.clean ?? ''}` : goalKgOf(state.place) === null ? <>By the end of the last winter the orchard has to have <b>earned back all you put into it</b>, its price too, and the <b>loan has to be paid back</b>. It is counted when each winter ends.</> : <>{aim.kind === 'winters' ? <><b>Two winters</b> with</> : 'One winter with'} <b>{goalKgOf(state.place)} kg</b> of black truffle{aim.kind === 'winters' ? ' in each, in a row or not' : ''}, and the <b>loan paid back</b>.</>}</p>
      {state.box !== null && <p>{SOUTH.START}</p>}{state.rope !== null && <p>{ROPED.START}</p>}{state.beetles !== null && <p>{TRAPPED?.START}</p>}
      <button type="button" className="go whole" data-testid="letter" onClick={() => { game.readLetter(); }}>Walk in</button>
    </Sheet>
  );
}
function First({ game, state }: Props): ReactElement {
  return (
    <Sheet title="The first one" kicker="It is real" name="first"><Picture name="truffle-extra" className="big" />
      <p>Black, lumpy, still cold. You hold it up to the light, although there is nothing to see through. It smells of earth and a little of trouble.</p><p className="aside">{state.rope !== null ? ROPED.HERE.first : state.beetles !== null && TRAPPED !== null ? TRAPPED.HERE.first : 'All those years, it was under there, taking its time.'}</p>
      <button type="button" className="go whole" data-testid="first" onClick={() => { game.seeFirst(); }}>{state.box === null ? 'Put it in the basket' : FLOWN.put}</button></Sheet>
  );
}

/** What an event says. Behind the rope nobody buys the wrong truffle, so what is promised for it there differs. */
function eventWords({ rope }: GameState, id: EventId): EventWords {
  const words = EVENT_WORDS[id], here = id === 'wrong' && rope !== null ? ROPED.WRONG : undefined;
  return here === undefined ? words : { ...words, choices: words.choices.map((choice, i) => ({ ...choice, ...here.choices[i] })), outcomes: { ...words.outcomes, ...here.outcomes } };
}
function Event({ game, state }: Props): ReactElement | null {
  const { event } = state;
  if (event === null) return null;
  const words = eventWords(state, event.id), story = isStory(event.id) ? event.id : null, named = story === null ? undefined : NAMED[story], block = state.later.find(({ id }) => id === story)?.block ?? null;
  if (event.step === 'ask') return (
    <Sheet title={words.title} kicker={whenOf(state.season, state.place)} name="event" step={event.step}>
      <Says who={words.who} line={words.told[0] ?? ''} still={game.calm} glad={event.id === 'cabbage'} />{words.told.slice(1).map((line) => <p key={line}>{line}</p>)}
      <div className="choices">{words.choices.map((choice, i) => { const { label, does } = state.fence && choice.fenced !== undefined ? choice.fenced : choice; return <button key={label} type="button" data-testid={`choice-${i}`} disabled={!canChoose(state, event.id, i)} onClick={() => { game.do({ type: 'answer', choice: i }); }}><b>{label}</b><small>{filled(does, { cash: dollars(STORY.tenth), worth: dollars(STORY.worth) })}</small></button>; })}</div>
    </Sheet>
  );
  return (
    <Sheet title={words.title} kicker={whenOf(state.season, state.place)} name="event" label={`${words.title}, what came of it`} step={event.step}>
      {event.id === 'shiny' && event.outcome === 'lent' && <Picture name="teruel-trap-gilded" className="gilded" />}
      <p className="came">{words.outcomes[event.outcome]}{named !== undefined && block !== null && ` ${named} ${nameOf(block)}.`}</p>
      {event.step === 'told' ? (
        <div className="guess"><h3>True or Truffle?</h3><p>Did something like this really happen?</p><div className="choices">{(['true', 'inspired', 'tall'] as const).map((label) => <button key={label} type="button" data-testid={`guess-${label}`} onClick={() => { game.do({ type: 'guess', label }); game.sound(state.event?.right === true ? 'praise' : 'card'); }}><b>{LABEL_WORDS[label]}</b></button>)}</div></div>
      ) : (
        <div className="guess"><h3>{LABEL_WORDS[LABELS[event.id]]}</h3><p>{words.truth}</p><p className="aside">{!event.right ? 'Not what you guessed. Nobody saw.' : story === null ? 'You had it right. Word gets round that you know things.' : 'You had it right.'}</p><button type="button" className="go whole" data-testid="goon" onClick={() => { game.do({ type: 'goOn' }); }}>Back to work</button></div>
      )}
    </Sheet>
  );
}

/** Down to a tenth, so that 0.29 kg does not look like enough for the kitchen. */
const tenths = (kg: number): number => Math.floor(Math.round(kg * 100) / 10) / 10;
/** What there is to say of a winter that brought `own` of the `kg` in the title, the rest of them being winter truffle that is passed off. */
function harvestLine(own: number, kg: number, { rival }: Crop, { place, bestKg }: GameState): string {
  const goal = goalKgOf(place);
  if (own === 0) return kg + rival === 0 ? 'There is next to nothing on the scales.' : 'None of it is black truffle, and only that counts.';
  const passed = kilos(own) !== kilos(kg);
  if (passed && kilos(own) === '0') return 'Next to none of it is black truffle, and only that counts.';
  return `${passed ? `${kilos(own)} kg of it is black truffle, and only that counts. ` : ''}${goal !== null && own >= goal ? `That is a ${goal} kilo winter.` : own < 0.5 ? 'It is not much. It is not nothing, either.' : `The best winter so far is ${kilos(bestKg)} kg.`}`;
}
/** What the kitchen could make of the small ones. A tile is chosen by a tap and let go by another, and nothing happens until the rest is sold. */
function Kitchen({ game, state, chosen, choose }: Props & { readonly chosen: Good | null; readonly choose: (good: Good | null) => void }): ReactElement | null {
  const kitchen = kitchenOf(state), { jars } = state.farm;
  if (kitchen === 'shut') return null;
  if (kitchen === 'promised') return <p className="aside" data-testid="promised">{KITCHEN_WORDS.promised}</p>;
  return (
    <>
      <p data-testid="gives">{filled(KITCHEN_WORDS.sum, { money: dollars(givesUp(state)) })}</p>
      <div className="tiles" role="group" aria-label={KITCHEN_WORDS.tiles}>{GOODS.filter((good) => good !== 'honey' || has(state, 'hives') || hasJars(state)).map((good) => {
        const can = canCook(state, good), { name, does } = GOOD_WORDS[good];
        return <button key={good} type="button" className={`tile wide ${chosen === good ? 'sure' : ''}`} data-testid={`cook-${good}`} aria-pressed={chosen === good} disabled={!can} onClick={() => { game.sound('tap'); choose(chosen === good ? null : good); }}><Picture name={`kitchen-${good}`} /><span><b>{name}</b><small>{can ? filled(does, { money: dollars(KITCHEN.pays[good]) }) : jars === 0 ? TILE.none : filled(TILE.few, { have: NUMBERS[jars - 1] ?? String(jars) })}</small>{chosen === good && <small>{TILE.chosen}</small>}</span></button>;
      })}</div>
      {chosen !== null && goalKgOf(state.place) !== null && <p className="aside">{KITCHEN_WORDS.counts}</p>}
    </>
  );
}
function Market({ game, state }: Props): ReactElement | null {
  const { crop } = state, [chosen, choose] = useState<Good | null>(null);
  if (crop === null) return null;
  if (state.box !== null) return <LastBox game={game} state={state} more={state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block))} />;
  if (hasDayLeft(state)) return <LastDay game={game} state={state} />;
  // A row that the whole basket has stays when a tile is chosen, so that nothing moves under the finger.
  const all = saleOf(state), sale = saleOf(state, chosen), some = (was: number, now: number): string => (was > 0 ? now > 0 ? weighed(now) : 'None' : ''), kg = onScales(crop), more = state.labour >= HUNT_LABOUR && state.blocks.some((block) => canHunt(state, block)), own = Math.min(kg, state.years.at(-1)?.kg ?? kg), rows: readonly (readonly [string, string])[] = [
    ['Ripe', crop.black > 0 ? weighed(crop.black) : ''], [KITCHEN_WORDS.row, tenths(crop.small) >= 0.1 ? `${tenths(crop.small)} kg` : ''], ['Past its best', crop.over >= 0.05 ? `${kilos(crop.over)} kg` : ''], ['Unripe, not counted above', crop.unripe >= 0.05 ? `${kilos(crop.unripe)} kg` : ''], ['The wrong truffle, not counted above', crop.rival >= 0.05 ? `${kilos(crop.rival)} kg` : ''],
    ['To the restaurants', some(all.restaurant, sale.restaurant)], ['To the broker', some(all.broker, sale.broker)], ['Short of your promise', sale.missing > 0 ? weighed(sale.missing) : ''],
  ];
  return (
    <Sheet title={kg > 0 || crop.unripe + crop.rival === 0 ? inBasket(kg) : noneRipe(crop).short} kicker={BASKET.sheet.top} name="market" label="Market">
      <Picture name={crop.quality >= 0.95 ? 'truffle-extra' : crop.quality >= 0.8 ? 'truffle-good' : 'truffle-nicked'} className="big" />
      {more && <p className="goal">{BASKET.sheet.more}</p>}
      {/* Winter truffle that is passed off is on the scales, but not in the books. */}
      <p>{harvestLine(own, kg, crop, state)} A kilo fetches {dollars(kiloPrice(state))} this year.</p>
      <table className="entries"><tbody>{rows.filter(([, value]) => value !== '').map(([what, value]) => <tr key={what}><th scope="row">{what}</th><td>{value}</td></tr>)}
        <tr className="sum"><th scope="row">Sold for</th><td className="green">{dollars(sale.money - sale.lost)}</td></tr>{all.freight > 0 && <tr><th scope="row">Washing, grading, freight</th><td className="red">{dollars(sale.freight > 0 ? -sale.freight : 0)}</td></tr>}{sale.fine > 0 && <tr><th scope="row">For the broken promise</th><td className="red">{dollars(-sale.fine)}</td></tr>}</tbody></table>
      <Kitchen game={game} state={state} chosen={chosen} choose={choose} />
      {/* Without a kitchen the buttons come after the sum, wherever that is, so that nobody sells before it can be read. */}
      <div className={`row ${kitchenOf(state) === 'open' ? 'foot' : ''}`}><button type="button" className="go dim" data-testid="keep" onClick={() => { game.weigh(false); }}>{BASKET.sheet.keep}</button><button type="button" className="go" data-testid="sell" onClick={() => { game.sell(chosen); }}>{chosen === null ? KITCHEN_WORDS.sell : KITCHEN_WORDS.rest}</button></div>
    </Sheet>
  );
}

function Evening({ game, state }: Props): ReactElement {
  const { water } = state, season = seasonOf(state.season), sum = state.news.reduce((all, { amount }) => all + amount, 0), repairs = -(state.news.find(({ what }) => what === 'Storm repairs')?.amount ?? 0), last = season === 'winter', [box, setBox] = useState<number | null>(null), [naming, setNaming] = useState(false), [read, setRead] = useState(false), was = useRef<number | null>(null);
  // Opened, the box has the keys on whoever is chosen in it. Closed again, they are back on its card.
  useEffect(() => { if (box !== was.current) document.querySelector<HTMLElement>(box !== null ? '.box [aria-checked=true]' : `[data-testid=card-${was.current ?? 0}]`)?.focus(); was.current = box; }, [box]);
  // The gale comes first, as the line of a storm in the same evening says what the wind took besides.
  const told = state.tale.includes('gale') ? ['gale', ...state.tale.filter((id) => id !== 'gale')] : state.tale;
  const burnt = hasBurnt(state), blown = hasBlown(state), after = burnt ? SOUTH.FIRE.evening : blown ? ROPED.EVENING.season : undefined;
  // Nothing is paid and nothing saved until somebody has been chosen, so it is no phase of the game: a page that is closed here opens on the two cards.
  if (burnt && !read) return <AfterFire game={game} state={state} done={() => { game.sound('card'); setRead(true); }} />;
  if (blown && !read) return <GaleEvening game={game} state={state} done={() => { game.sound('card'); setRead(true); }} />;
  if (naming) return <Naming game={game} done={() => { game.sound('tap'); setNaming(false); }} />;
  if (box !== null) return (
    <Sheet title={cardWordsFor('puppy', '').title} name="box">
      <Chooser game={game} price={BOX} still={game.calm} rename={(who) => { game.openName(who); setNaming(true); }} bring={(who, called) => { game.do({ type: 'card', pick: box, who, called }); game.speak(); }} />
      <button type="button" className="go dim whole" data-testid="cards" onClick={() => { game.sound('card'); setBox(null); }}>Back to the two cards</button>
    </Sheet>
  );
  return (
    <Sheet title={after ?? SKY_WORDS[season][state.sky]} kicker={`${whenOf(state.season, state.place)} is over`} name="evening" label="Evening">
      {/* No kind summer, no golden autumn and no sun in a season with a fire or a gale. */}
      <Picture name={`sky-${season}${after === undefined ? '' : '-back'}`} place={state.place} className="sky" />
      {water !== null && season === 'summer' && <AfterSummer state={state} water={water} />}
      {last && <AfterWinter state={state} />}
      {last && <AfterMarkets state={state} />}
      {last && <AfterClean game={game} state={state} />}
      {told.filter((id) => id !== 'thirst' || water === null).map((id) => <p key={id}>{id === 'storm' && state.rope !== null ? ROPED.HERE.storm[state.tale.includes('gale') ? 'besides' : 'alone'] : taleOf(id, state.dog?.called ?? '')}{(id === 'storm' || id === 'bigStorm') && ` ${dollars(repairs)} ${MENDING[isGrown(state) ? 'halved' : 'whole']}`}</p>)}
      <details><summary>{last && state.cash < 0 ? 'The year ends below zero' : 'This season'}<b className={sum < 0 ? 'red' : 'green'}>{sum > 0 ? '+' : ''}{dollars(sum)}</b></summary><Entries news={state.news} /></details>
      <h3>Pick one</h3>
      <div className="cards">{state.cards.map((id, pick) => { if (!isCard(id)) return null; const { title, line, does } = { ...cardWordsFor(id, state.dog?.called ?? ''), ...(id === 'chef' && state.box !== null ? SOUTH.CARDS.chef : {}) }; return <button key={id} type="button" data-testid={`card-${pick}`} onClick={() => { game.sound('card'); if (id === 'puppy') setBox(pick); else game.do({ type: 'card', pick }); }}><b>{title}</b><em>{line}</em><small>{does}</small></button>; })}</div>
    </Sheet>
  );
}

function Saved({ game, state }: Props): ReactElement {
  const { asked, ask } = useSure<Lifeline>();
  return (
    <Sheet title="A second bad year" name="lifeline">
      <Says who="okafor" line="“I have to call it in. Unless somebody walks through that door.”" still={game.calm} /><p>Three people walk through that door. You are {dollars(-state.cash)} short, and this happens only once.</p>
      <div className="choices">{(Object.keys(LIFELINES) as Lifeline[]).map((way) => <button key={way} type="button" className={asked === way ? 'hot' : ''} data-testid={`way-${way}`} onClick={(event) => { ask(event, way, () => { game.lifeline(way); }); }}><b>{asked === way ? 'Shake on it?' : LIFELINE_WORDS[way].title}</b><em>{LIFELINE_WORDS[way].line}</em><small>{LIFELINE_WORDS[way].does}</small></button>)}</div>
    </Sheet>
  );
}
function Won({ game, state }: Props): ReactElement {
  const { won } = PLACE_WORDS[state.place].endings;
  return (
    <Sheet title={won.title} kicker={`Year ${yearOf(state.season)}`} name="won"><Picture name="gate-new" place={state.place} className="gate" /><Says who={won.who} line={won.said} still={game.calm} glad /><p>{won.told}</p>
      <div className="row"><button type="button" className="go dim" data-testid="stay" onClick={() => { game.do({ type: 'stay' }); }}>Stay a while</button><button type="button" className="go" data-testid="finish" onClick={() => { game.do({ type: 'finish' }); }}>Close the book</button></div></Sheet>
  );
}

const nameOfYear = ({ season, place }: GameState): string => { const name = yearNameOf(season, place); return name.charAt(0).toUpperCase() + name.slice(1); };
const NOTE_WORDS: Readonly<Record<Note['kind'], (value: number) => string>> = {
  planted: (ph) => `Planted, at pH ${readPh(ph).toFixed(1)}`, sour: (ph) => `Too sour: pH ${readPh(ph).toFixed(1)}`, dry: () => 'Too little water in summer', rival: (share) => `Winter truffle on ${Math.round(share)}% of the roots`, thin: (share) => `Black truffle on only ${Math.round(share)}% of the roots`,
  raked: () => 'Raked, and torn', pigs: () => 'Turned over by pigs', brule: () => 'A bare ring came up', mating: (share) => `Mating types ${Math.round(share)} to ${100 - Math.round(share)}`, rescued: () => 'You began to look after it',
  limed: () => 'Limed past pH 8.3', burnt: () => 'Scorched by the fire', broken: () => ROPED.BROKEN.name,
};
/** The roots as they are drawn under the grass: white on the picture, so they get their colour and their earth here. */
function Roots({ share, place }: { readonly share: number; readonly place: PlaceId }): ReactElement {
  const { name, tint } = rootsOf(share), url = `url("${urlOf(pictureOf(place, name))}")`;
  return <span className="earthy" aria-hidden="true"><i style={{ backgroundImage: url, backgroundColor: `#${tint.toString(16).padStart(6, '0')}`, maskImage: url, WebkitMaskImage: url }} /></span>;
}
/** The end of a run, and then what the ground knew all along. */
function Over({ game, state }: Props): ReactElement {
  const { ending } = state, [page, setPage] = useState<'end' | 'ground'>('end'), [text, setText] = useState(game.profile.note), replay = replayOf(state), isOld = state.blocks.some((block) => block.id === replay?.block && isFound(block)), summers = state.water?.summers ?? [], dry = summers.filter((one) => one.dry);
  const { endings, mags } = PLACE_WORDS[state.place], aim: Goal = PLACES[state.place].goal, whole = endings[ending ?? 'short'], words = { ...whole, ...(state.loan === 0 && ((aim.kind === 'winters' && goodWinters(state) < aim.times) || (aim.kind === 'flown' && flownBy(state) < aim.kg) || (aim.kind === 'sold' && wellSold(state) < aim.times) || (aim.kind === 'clean' && cleanWinters(state) < aim.times)) ? whole.clear : undefined) }, cause = replay?.cause ?? 'empty', why = (state.box === null || (cause !== 'sour' && cause !== 'young') ? undefined : SOUTH.LIMED_CAUSES[cause]) ?? (state.water === null ? undefined : DRY_CAUSES[cause]) ?? (state.rope === null ? undefined : ((isOld ? ROPED.OLD_CAUSES : ROPED.NEW_CAUSES) as Partial<typeof CAUSES> | undefined)?.[cause]) ?? (state.beetles === null ? undefined : (TRAPPED?.CAUSES as Partial<typeof CAUSES> | undefined)?.[cause]) ?? CAUSES[cause], leave = (): void => { if (text !== game.profile.note) game.write(text); game.title(); };
  if (page === 'end') return (
    <Sheet title={words.title} kicker={nameOfYear(state)} name="ending" solid>{/* As on the land and the title. */}<Picture name={game.painted ? 'gate-new' : 'gate-old'} place={state.place} className="gate" /><Says who={words.who} line={words.said} still={game.calm} glad={ending === 'won'} /><p>{words.told}</p>
      <dl><div><dt>{state.rope !== null ? ROPED.GOAL.best : state.beetles !== null && TRAPPED !== null ? TRAPPED.GOAL.best : state.box === null ? 'Best winter' : FLOWN.best}</dt><dd>{kilos(bestOf(state))} kg</dd></div><div><dt>{state.rope !== null ? ROPED.GOAL.all : state.beetles !== null && TRAPPED !== null ? TRAPPED.GOAL.all : state.box === null ? 'In all' : FLOWN.all}</dt><dd>{kilos(state.rope !== null ? soldInAll(state) : state.beetles !== null ? harvestsOf(state).reduce((all, { sound }) => all + sound, 0) : state.box === null ? state.years.reduce((all, { kg }) => all + kg, 0) : flownBy(state))} kg</dd></div><div><dt>Loan left</dt><dd>{dollars(state.loan)}</dd></div></dl>
      {isWon(game.profile, state.place) && <StarList profile={game.profile} state={state} />}
      <button type="button" className="go whole" data-testid="ground" onClick={() => { game.sound('card'); setPage('ground'); }}>What the ground knew</button></Sheet>
  );
  return (
    <Sheet title="What the ground knew" name="replay" solid>
      {replay === null ? <p>Nothing is growing here now, so the ground has nothing to say.</p> : (
        <>
          <p>Block <b>{nameOf(replay.block)}</b> {replay.cause === 'left' ? 'had the most truffle in the last winter, and none of it came home.' : `was the poorest: in an ordinary year, no other planted block would bear less. ${replay.given < 0.05 ? 'Nothing was ever found there.' : `Over the years, ${kilos(replay.given)} kg was found there.`}`}</p>
          <div className="under"><Roots share={replay.roots} place={state.place} /><p className="came">{filled(why.was, { share: Math.round(100 * replay.spoiled) })}</p></div>
          <ol className="notes">{replay.notes.map(({ at, kind, value }) => <li key={kind} className={at === replay.caught ? 'caught' : ''}><small>{whenOf(at, state.place)}</small>{NOTE_WORDS[kind](value)}</li>)}</ol>
          <p>{replay.cause === 'thin' && state.rope === null && isOld ? THIN_FROM_THE_FIRST : why.could}</p>
        </>
      )}
      <KnewOfBoth state={state} />
      <KnewOfRoped state={state} />
      {state.beetles !== null && aim.kind === 'clean' && <KnewOfNests state={state} clean={cleanWinters(state)} asked={aim.times} />}
      {summers.length > 0 && <p data-testid="summers">{dry.length === 0 ? `None of the ${count(summers.length, 'summer')} was dry.` : `${dry.length === summers.length ? `All ${count(summers.length, 'summer')} were` : `${dry.length} of the ${count(summers.length, 'summer')} ${dry.length === 1 ? 'was' : 'were'}`} dry. ${dry.length === 1 ? 'In it' : 'In the worst'}, ${count(Math.max(...dry.map(({ thirsty }) => thirsty)), 'block')} went thirsty.`}</p>}
      <label htmlFor="own">In the notebook, under Mags’s last line</label><p className="aside">{mags.at(-1)}</p><textarea id="own" rows={2} maxLength={400} value={text} onChange={(event) => { setText(event.target.value); }} />
      <button type="button" className="go whole" data-testid="leave" onClick={leave}>Close the gate</button>
      <p className="aside center">{count(state.years.length - 1, 'year')} at Trufflewick</p>
    </Sheet>
  );
}
