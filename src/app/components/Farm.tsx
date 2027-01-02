import { useState, type ReactElement } from 'react';
import { FARM, FENCE, IRRIGATION, OFF_FARM, PLACES, TOUR } from '@game/content';
import { asksOf } from '@game/farm';
import { tourPays } from '@game/money';
import type { GameState } from '@game/state';
import { ASKS } from '../../story/farm';
import type { Game } from '../Game';
import { dollars } from '../words';
import { asking, stand } from './Farmyard';
import { Picture } from './Parts';
import { Water, waterLine } from './Water';

export function Farm({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const tired = state.labour < 1, tours = state.firstTruffle !== null, { water } = state, waits = asksOf(state)[0] ?? null, empty = state.farm.places.filter((place) => place === null).length, [pouring, pour] = useState<number | null>(null);
  // It is about one season, and closes with it.
  if (water !== null && pouring === state.season) return <Water game={game} state={state} water={water} close={() => { game.sound('tap'); pour(null); }} />;
  const thing = (id: string, icon: string, name: string, line: string, off: boolean, act: () => void): ReactElement => <button type="button" className="tile wide" data-testid={id} disabled={off} onClick={act}><Picture name={`icon-${icon}`} /><span><b>{name}</b><small>{line}</small></span></button>;
  return (
    <div className="tiles two">
      {thing('fence', 'fence', 'Fence', state.fence ? 'Up. Pigs stay out' : `${dollars(FENCE)}, 1 labour. Keeps pigs out`, state.fence || tired || state.cash < FENCE, () => { game.do({ type: 'buy', what: 'fence' }); })}
      {water !== null ? thing('water', 'water', 'Water', waterLine(state, water), false, () => { game.sound('tap'); pour(state.season); }) : PLACES[state.place].pipes && thing('water', 'water', 'Irrigation', state.irrigation ? 'Running. Summers hold' : `${dollars(IRRIGATION)}, 1 labour. For dry summers`, state.irrigation || tired || state.cash < IRRIGATION, () => { game.do({ type: 'buy', what: 'water' }); })}
      {thing('work', 'work', 'Work in town', state.worked >= OFF_FARM.most ? 'No more shifts this season' : `${dollars(OFF_FARM.pays)} for 1 labour`, tired || state.worked >= OFF_FARM.most, () => { game.do({ type: 'work', what: 'offFarm' }); })}
      {thing('tour', 'tour', 'Give a tour', !tours ? 'After the first truffle' : state.tours >= TOUR.most ? 'Nobody else is coming this season' : `${dollars(tourPays(state))} for 1 labour`, tired || !tours || state.tours >= TOUR.most, () => { game.do({ type: 'work', what: 'tour' }); })}
      <button type="button" className={`tile wide yard ${game.standFree && game.farmTaps ? 'spare' : ''}`} data-testid="yard" onClick={() => { game.openFarm('all'); }}>{waits === null ? stand(state) : asking(state, waits)}<span><b>{waits === null ? 'Beside the orchard' : ASKS[waits].about}</b><small>{waits !== null ? ASKS[waits].line : state.season < FARM.from ? 'The stand, and room for two things' : `The stand, ${empty === 0 ? 'and two things' : empty === 2 ? 'and two empty places' : 'one thing, and an empty place'}`}</small></span></button>
    </div>
  );
}
