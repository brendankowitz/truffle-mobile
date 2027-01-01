/** Water where it is bought: the offer in spring, the tanker and the straw in summer, and the pond. Every price stands on the button that pays it. */
import { useState, type ReactElement } from 'react';
import { WATER, seasonOf } from '@game/content';
import type { GameState, Offer, Water as Bought } from '@game/state';
import { blocksALot, canBid, canCallTanker, isLow, offerPrice, offerWins, paidForLots, pipeLabour, reachOf, usualPrice } from '@game/water';
import { OFFER_WORDS, OUTLOOK_WORDS, RIVER_WORDS } from '../../story/water';
import type { Game } from '../Game';
import { canWork } from '../works';
import { chance, count, dollars, springComes } from '../words';
import { Picture } from './Parts';
import { Picks } from './Picks';
import { useCard } from './useCard';
import { useSlipsAfter, useSlipsWhen } from './useSlips';

interface Props { readonly game: Game; readonly state: GameState; readonly water: Bought }
const forSale = (now: Pick<GameState, 'place' | 'season'>): string => (springComes(now) ? 'For sale again in spring' : 'No more summers to water');
/** What the tile on the Farm says. */
export function waterLine({ place, season }: GameState, water: Bought): string {
  const when = seasonOf(season), reach = reachOf(water);
  if (when === 'spring') return water.bid === null ? 'For sale now, for this summer' : reach > 0 ? `Enough for ${count(reach, 'block')}` : 'None for this summer yet';
  return when === 'summer' ? `${count(water.watered.length, 'block has', 'blocks have')} it` : forSale({ place, season });
}

/** What opening the pipes will take of the summer. A pond that is empty now may still fill before that, and then they reach further. */
function pipeWords(water: Bought, planted: number): string {
  const now = pipeLabour(Math.min(planted, reachOf(water))), most = water.pond && !water.full ? pipeLabour(Math.min(planted, reachOf(water) + WATER.pond.blocks)) : now;
  if (most === 0) return '';
  return now === 0 ? ` If the pond fills, opening the pipes takes ${most} labour in summer.` : ` Opening the pipes takes ${now} labour in summer${most > now ? `, ${most} if the pond fills` : ''}.`;
}

export function Water({ game, state, water, close }: Props & { readonly close: () => void }): ReactElement {
  const when = seasonOf(state.season), planted = state.blocks.filter(({ tree }) => tree !== null).length, more = springComes(state);
  // Other buttons come up here at one tap, and the dock changes its height with them.
  useSlipsWhen(`${when} ${water.bid === null} ${water.tanker} ${water.pond}`);
  useSlipsAfter(true);
  const card = useCard('water', close);
  return (
    <div className="holding water" ref={card}>
      <div className="top"><Picture name="icon-water" /><div><b>{when === 'summer' ? 'Water this summer' : when === 'spring' && water.bid === null ? planted === 0 ? 'Water, but nothing is planted yet' : `${count(planted, 'block')} to water` : 'Water'}</b><small data-testid="outlook">{when === 'spring' || when === 'summer' ? <>Dry summer: <b>{OUTLOOK_WORDS[water.outlook]}</b>, {chance(WATER.dry[water.outlook])}</> : forSale(state)}</small></div><button type="button" className="link" onClick={close}>Back</button></div>
      {when === 'spring' ? water.bid === null ? <Bid game={game} state={state} water={water} /> : <><p data-testid="answer">{water.bid.won ? <><b>The water is yours.</b> {count(water.lots, 'lot')}, enough for {count(water.lots * blocksALot(water), 'block')}.</> : <><b>Somebody offered more.</b> You paid nothing. In summer a tanker can water {WATER.tanker.blocks} blocks for {dollars(WATER.tanker.cost)}, and straw helps those without water.</>}{pipeWords(water, planted)}</p><div className="row"><Pond game={game} state={state} water={water} /></div></>
        : when === 'summer' ? <Summer game={game} state={state} water={water} planted={planted} />
          : more && <><p>Each spring you can buy water for the summer after it.{water.pond ? water.full ? ` The pond is full: ${WATER.pond.blocks} blocks next summer.` : ' The pond is empty. A wet or stormy autumn, winter or spring fills it.' : ''}</p>{!water.pond && <div className="row"><Pond game={game} state={state} water={water} /></div>}</>}
    </div>
  );
}

/** The evening of a summer: whether it was dry, who had water, and what that had cost. What was paid in the summer itself stands in the sums below. */
export function AfterSummer({ state, water }: { readonly state: GameState; readonly water: Bought }): ReactElement | null {
  const last = water.summers.at(-1), planted = state.blocks.filter(({ tree }) => tree !== null).length, paid = paidForLots(water);
  if (last === undefined || planted === 0) return null;
  const neither = planted - last.watered - last.straw, parts = ([[last.watered, 'water'], [last.straw, 'straw'], [neither, 'neither']] as const).filter(([blocks]) => blocks > 0).map(([blocks, what], i) => `${i === 0 ? count(blocks, 'block') : blocks} had ${what}`);
  return (
    <>
      <p data-testid="summer">{last.dry ? <><b>Dry.</b> {neither === planted ? `None of your ${count(planted, 'block')} had water or straw.` : `${parts.join(', ')}.`}{last.thirsty > 0 && ' Without water some roots die, and any crop is smaller this winter.'}</> : <><b>Not a dry summer.</b> No block went thirsty.</>}</p>
      {paid > 0 && <p className="aside">You paid {dollars(paid)} for the water in spring.</p>}
    </>
  );
}

function Bid({ game, state, water }: Props): ReactElement {
  const [lots, setLots] = useState(1), [offer, setOffer] = useState<Offer>(1), each = blocksALot(water), sum = lots * offerPrice(water, offer), wins = offerWins(offer), can = canBid(state, lots, offer), pond = Math.min(WATER.pond.blocks, state.blocks.filter(({ tree }) => tree !== null).length), all = Array.from({ length: WATER.most }, (_, i) => i + 1);
  return (
    <>
      {/* With large text there is room for three lines. So beside a full pond the river has only a few words, which say why a lot waters less and costs more. */}
      <p className="aside">{water.full ? pond === 0 ? `The pond is full.${isLow(water) ? ' The river is low.' : ''}` : `The pond is full: ${count(pond, 'block')} for ${pipeLabour(pond)} labour.${isLow(water) ? ' The river is low.' : ''}` : RIVER_WORDS[isLow(water) ? 'low' : 'full']} One offer a spring. Only if it loses can a tanker come: {WATER.tanker.blocks} blocks, {dollars(WATER.tanker.cost)}.{water.pond && !water.full && ' The pond is empty.'}</p>
      <Picks name="How much water" of={all} chosen={lots} id={(one) => `lots-${one}`} pick={(one) => { setLots(one); game.sound('tap'); }}>{(one) => <><b>{count(one, 'lot')}</b><small>{one * each} blocks</small></>}</Picks>
      <Picks name={`Your offer for a lot. Usually ${dollars(usualPrice(water))}`} of={[0, 1, 2] as const} chosen={offer} id={(one) => `offer-${one}`} pick={(one) => { setOffer(one); game.sound('tap'); }}>{(one) => <><b>{OFFER_WORDS[one]} {dollars(offerPrice(water, one))}</b><small>{offerWins(one) >= 1 ? 'Always wins' : `Wins ${chance(offerWins(one))}`}</small></>}</Picks>
      <div className="row">{!water.pond && <Pond game={game} state={state} water={water} />}<button type="button" className="go" data-testid="bid" disabled={!can} onClick={() => { game.do({ type: 'bid', lots, offer }); }}>Offer {dollars(sum)}<small>{can ? wins >= 1 ? `${lots * each} blocks` : `${lots * each} blocks, paid if it wins` : `You have ${dollars(state.cash)}`}</small></button></div>
    </>
  );
}
function Summer({ game, state, water, planted }: Props & { readonly planted: number }): ReactElement {
  const has = water.watered.length, straw = water.straw.length, bare = planted - has - straw, open = state.blocks.some((block) => canWork(state, 'straw', block));
  const { hazel, oak } = WATER.bears, percent = (share: number): string => `${Math.round(share * 100)}%`;
  return (
    <>
      <dl className="drinks"><div><dt>Water</dt><dd>{count(has, 'block')}</dd></div><div><dt>Straw</dt><dd>{count(straw, 'block')}</dd></div><div><dt>Neither</dt><dd className={bare > 0 ? 'red' : ''}>{count(bare, 'block')}</dd></div></dl>
      <p className="aside">If it stays dry, a hazel without water bears {percent(hazel[0])} of its crop, an oak {percent(oak[0])}. With straw {percent(hazel[1])} and {percent(oak[1])}.{water.pond ? water.full ? ' The pond is feeding the pipes.' : ' The pond is empty.' : ''}</p>
      <div className="row">
        {water.bid?.won === false && !water.tanker && <button type="button" className="go dim" data-testid="tanker" disabled={!canCallTanker(state) || planted === has} onClick={() => { game.do({ type: 'tanker' }); }}>Call a tanker<small>{dollars(WATER.tanker.cost)}, {WATER.tanker.blocks} blocks</small></button>}
        {!water.pond && springComes(state) && <Pond game={game} state={state} water={water} />}
        <button type="button" className="go" data-testid="straw" disabled={!open || state.labour < 1} onClick={() => { game.go('ground'); game.hold('straw'); }}>Spread straw<small>{dollars(WATER.straw.cost / WATER.straw.blocks)} a block</small></button>
      </div>
    </>
  );
}
function Pond({ game, state, water }: Props): ReactElement | null {
  if (water.pond) return <p>{water.full ? `The pond is full: ${WATER.pond.blocks} blocks this summer.` : 'The pond is empty. A wet or stormy autumn, winter or spring fills it.'}</p>;
  return <button type="button" className="go dim" data-testid="pond" disabled={state.labour < 1 || state.cash < WATER.pond.cost} onClick={() => { game.do({ type: 'buy', what: 'pond' }); }}>Dig a pond<small>{dollars(WATER.pond.cost)}, 1 labour</small></button>;
}
