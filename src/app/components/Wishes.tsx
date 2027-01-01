/** What people would like: a small tag over the land, and a sheet with the two that are open. Nothing here has to be done, so nothing here calls out. */
import type { ReactElement } from 'react';
import type { GameState, Wish } from '@game/state';
import { haveOf, isMet, isSure, RULES } from '@game/wishes';
import { nameOf, PERCH } from '@render/layout';
import { urlOf } from '@render/urls';
import { PEOPLE } from '../../story/people';
import { bringsOf, withName, WISH_WORDS } from '../../story/wishes';
import type { Game } from '../Game';
import { laden } from '../words';
import { Animal } from './Animal';
import { Picture, Sheet } from './Parts';

interface Props { readonly game: Game; readonly state: GameState }
/** How high it is on the screen, with the gap above it and one below. */
const HIGH = 60;
/** What the tag says of the two: the one that has come furthest, or how many there are. */
function nearest(state: GameState): string {
  const { open } = state.wishes, ready = open.filter((wish) => isMet(state, wish)).length;
  if (ready > 0) return `${String(ready)} done`;
  const [best] = open.map((wish) => ({ have: haveOf(state, wish), of: RULES[wish.id].of })).filter(({ have, of }) => have > 0 && of > 1).sort((a, b) => b.have / b.of - a.have / a.of);
  return best === undefined ? `${String(open.length)} open` : `${String(best.have)} of ${String(best.of)}`;
}
/** Across from the button that looks below. An animal goes first, and so does the word that nothing is being saved: where either would lie under it, it is not there. */
export function WishTag({ game, state, inert }: Props & { readonly inert: boolean }): ReactElement | null {
  const at = state.wild.visit === null ? null : game.perch();
  if (state.wishes.open.length === 0 || !game.saves || (at !== null && at.above - (at.named ? PERCH.name : 0) < HIGH)) return null;
  return <button type="button" className="below wishes" data-testid="wishes" inert={inert} onClick={() => { game.openFarm('wishes'); }}><b>Wishes</b><small>{nearest(state)}</small></button>;
}
/** The same way in, from the Kennel, as some wishes are met by hunting. Only there beside a basket, and only to be seen where that has taken the place of the tag. Without one it may not be there at all, or the keys would be sent to what nobody sees. */
export function WishLink({ game, state }: Props): ReactElement | false {
  return laden(state) && state.wishes.open.length > 0 && game.saves && <button type="button" className="link wishlink" data-testid="wishlink" onClick={() => { game.openFarm('wishes'); }}>Wishes</button>;
}
export function WishSheet({ game, state }: Props): ReactElement {
  const { open } = state.wishes;
  return (
    <Sheet title={open.length === 1 ? 'One wish' : 'Two wishes'} kicker="Whenever it suits you" name="yard">
      {open.map((wish) => <One key={wish.id} game={game} state={state} wish={wish} />)}
      <p className="aside">Nobody is cross if it takes years. One that cannot be done any more makes way for another.</p>
      <button type="button" className="go whole dim" data-testid="farm-back" onClick={() => { game.leaveFarm(); }}>Back to work</button>
    </Sheet>
  );
}
function One({ game, state, wish }: Props & { readonly wish: Wish }): ReactElement {
  const { who, of } = RULES[wish.id], { said, asks } = WISH_WORDS[wish.id], brings = bringsOf(wish.id, state.water !== null, state.reputation >= 10), have = haveOf(state, wish), dog = state.dog?.name ?? 'mudge';
  const far = isMet(state, wish) ? `${isSure(state, wish) ? 'Done.' : 'Done, as long as those trees stay.'} The thanks come as the season ends.` : wish.id === 'named' && state.ferris !== null ? `This winter it is block ${nameOf(state.ferris)}.` : of > 1 && have > 0 ? `${String(have)} of ${String(of)} so far.` : '';
  return (
    <section className="wish" data-testid={`wish-${wish.id}`}>
      {who === 'dog' ? <span className="animal"><Animal who={dog} still={game.calm} /></span> : who === 'mags' ? <Picture name="icon-book" /> : <span className="face small" aria-hidden="true"><img src={urlOf(`face-${who}-look`)} alt="" draggable={false} /></span>}
      <div><small>{who === 'dog' ? state.dog?.called ?? '' : who === 'mags' ? 'Mags’s notebook' : PEOPLE[who].name}</small><h3>{asks}</h3><p>{withName(said, state.dog?.called ?? '')}</p><p className="aside">Thanks: {brings.charAt(0).toLowerCase() + brings.slice(1)}.</p>{far !== '' && <p className="green"><b>{far}</b></p>}</div>
    </section>
  );
}
