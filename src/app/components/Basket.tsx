/** What has been dug and not sold: a button over the land, on every tab, for as long as there is something in the basket or the box. A tap on it asks what to do with that. */
import { useEffect, useLayoutEffect, useRef, type ReactElement } from 'react';
import type { Crop, GameState } from '@game/state';
import { boxOf } from '@render/urls';
import { ROPED } from '../../story/apart';
import { BASKET } from '../../story/basket';
import type { Game } from '../Game';
import { filled, inBasket, laden, onBox, onScales } from '../words';
import { toTheGram } from './MarketDay';
import { Picture } from './Parts';

interface Held { readonly picture: string; /** On the button. */ readonly shows: string; /** For whoever does not see it. */ readonly name: string }
/** The words for a basket with nothing in it that can be weighed as black truffle. */
export const noneRipe = ({ unripe }: Pick<Crop, 'unripe'>): typeof BASKET.unripe | typeof BASKET.wrong => (unripe > 0 ? BASKET.unripe : BASKET.wrong);
/** What there is, or null. Where nothing in it is ripe black truffle it says so, as “0 kg” would look like a fault. */
export function heldIn(state: GameState): Held | null {
  const { crop, box } = state;
  if (crop === null || !laden(state)) return null;
  if (box !== null) return box.kg > 0 ? { picture: `box-${boxOf({ kg: box.kg, gone: null })}`, shows: `${onBox(box.kg)} kg`, name: filled(BASKET.box.holds, { kg: onBox(box.kg) }) } : { picture: 'box-empty', shows: BASKET.box.short, name: BASKET.box.none };
  const picture = crop.quality >= 0.8 ? 'truffle-good' : 'truffle-nicked';
  // Behind the rope only ripe black truffle is bought, and it is weighed to ten grams wherever it is said.
  if (ROPED !== null && state.rope !== null) { const weight = toTheGram(crop.black); return { picture, shows: `${weight} kg`, name: filled(ROPED.MARKET.basket, { kg: weight }) }; }
  const kg = onScales(crop);
  if (kg > 0) return { picture, shows: inBasket(kg), name: filled(BASKET.holds, { weight: inBasket(kg) }) };
  const { short, none } = noneRipe(crop);
  return { picture: 'truffle-nicked', shows: short, name: none };
}

/** What the button said last in each window, so that it knows a basket that has grown while a morning took its place. */
const last = new WeakMap<Game, { readonly seed: number; readonly kg: number }>();

export function Basket({ game, state, inert }: { readonly game: Game; readonly state: GameState; readonly inert: boolean }): ReactElement | null {
  const button = useRef<HTMLButtonElement>(null), opened = useRef(false), held = heldIn(state), kg = held === null ? 0 : state.box?.kg ?? (state.rope === null ? onScales(state.crop) : state.crop?.black ?? 0), { seed } = state, { calm, selling } = game;
  // A short welcome for what a hunt has added, once it can be seen. None for a save that is opened with a basket in it.
  useLayoutEffect(() => {
    if (inert) return;
    const was = last.get(game); last.set(game, { seed, kg });
    if (calm || was?.seed !== seed || kg <= was.kg) return;
    button.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  }, [game, seed, kg, calm, inert]);
  // Whoever goes by keys comes back to where they were. After a sale the button is gone, and the keys go on as after any sheet.
  useEffect(() => {
    if (selling || inert || !opened.current) return;
    opened.current = false;
    if (document.activeElement === document.body) button.current?.focus({ preventScroll: true });
  }, [selling, inert]);
  if (held === null) return null;
  return <button type="button" ref={button} className="below carried" data-testid="basket" inert={inert} aria-label={held.name} onClick={() => { opened.current = true; game.weigh(true); }}><Picture name={held.picture} {...state.box !== null && { place: state.place }} /><b>{held.shows}</b></button>;
}
