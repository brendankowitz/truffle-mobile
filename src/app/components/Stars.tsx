import type { ReactElement } from 'react';
import type { PlaceId } from '@game/content';
import { canStill, STARS, type Star } from '@game/stars';
import type { GameState } from '@game/state';
import type { Profile } from '../../progress/profile';
import { STAR_NAMES, STARS_LINE } from '../../story/stars';
import { starSoFar, starWords } from '../words';

const Mark = ({ won }: { readonly won: boolean }): ReactElement => <svg className={won ? 'star won' : 'star'} viewBox="0 0 24 24" aria-hidden="true"><path d="M12.2 2.4 15 8.8l6.9.8-5.1 4.7 1.3 6.9-6-3.5-6.2 3.3 1.5-6.8-5-4.8 7-.6z" /></svg>;
/** The stars are for an orchard that has been won. Before that nothing but the ledger speaks of them. */
export const isWon = ({ feats, runs }: Profile, place: PlaceId): boolean => (feats[place]?.wins ?? 0) > 0 || runs[place]?.won === true;
/** Three quiet marks beside the name on a card. */
export function StarMarks({ profile, place }: { readonly profile: Profile; readonly place: PlaceId }): ReactElement | null {
  const mine = profile.stars[place] ?? [];
  if (!isWon(profile, place)) return null;
  return <span className="marks"><span className="unseen">{mine.length === 0 ? '. No star yet. ' : `. Stars: ${mine.map((star) => STAR_NAMES[star]).join(', ')}. `}</span>{STARS.map((star) => <Mark key={star} won={mine.includes(star)} />)}</span>;
}
/** What each star is for, and which of them are there. With a run that goes on, also how that one stands. */
export function StarList({ profile, state }: { readonly profile: Profile; readonly state: GameState }): ReactElement {
  const { place } = state, mine = profile.stars[place] ?? [], under = (star: Star): string => (mine.includes(star) ? 'Won, and kept' : state.phase === 'over' ? 'Still open' : canStill(state, star) ? starSoFar(state, star) : 'Not in this run any more');
  return (
    <section className="stars" data-testid="stars"><h3>Three stars</h3>
      <ul>{STARS.map((star) => <li key={star} className={mine.includes(star) ? 'won' : ''}><Mark won={mine.includes(star)} /><span><b>{STAR_NAMES[star]}</b> {starWords(place, star)}<small>{under(star)}</small></span></li>)}</ul>
      {mine.length < STARS.length && <p className="aside">{STARS_LINE}</p>}
    </section>
  );
}
