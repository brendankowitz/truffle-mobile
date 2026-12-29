import { useState, type ReactElement } from 'react';
import { FENCE, IRRIGATION, OFF_FARM, TOUR } from '@game/content';
import { tourPays } from '@game/money';
import type { GameState } from '@game/state';
import type { Game } from '../Game';
import { dollars } from '../words';
import { Picture } from './Parts';
import { Water, waterLine } from './Water';

export function Farm({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const tired = state.labour < 1, tours = state.firstTruffle !== null, { water } = state, [pouring, pour] = useState<number | null>(null);
  // It is about one season, and closes with it.
  if (water !== null && pouring === state.season) return <Water game={game} state={state} water={water} close={() => { game.sound('tap'); pour(null); }} />;
  const thing = (id: string, icon: string, name: string, line: string, off: boolean, act: () => void): ReactElement => <button type="button" className="tile wide" data-testid={id} disabled={off} onClick={act}><Picture name={`icon-${icon}`} /><span><b>{name}</b><small>{line}</small></span></button>;
  return (
    <div className="tiles two">
      {thing('fence', 'fence', 'Fence', state.fence ? 'Up. Pigs stay out' : `${dollars(FENCE)}, 1 labour. Keeps pigs out`, state.fence || tired || state.cash < FENCE, () => { game.do({ type: 'buy', what: 'fence' }); })}
      {water !== null ? thing('water', 'water', 'Water', waterLine(state, water), false, () => { game.sound('tap'); pour(state.season); }) : thing('water', 'water', 'Irrigation', state.irrigation ? 'Running. Summers hold' : `${dollars(IRRIGATION)}, 1 labour. For dry summers`, state.irrigation || tired || state.cash < IRRIGATION, () => { game.do({ type: 'buy', what: 'water' }); })}
      {thing('work', 'work', 'Work in town', state.worked >= OFF_FARM.most ? 'No more shifts this season' : `${dollars(OFF_FARM.pays)} for 1 labour`, tired || state.worked >= OFF_FARM.most, () => { game.do({ type: 'work', what: 'offFarm' }); })}
      {thing('tour', 'tour', 'Give a tour', !tours ? 'After the first truffle' : state.tours >= TOUR.most ? 'Nobody else is coming this season' : `${dollars(tourPays(state))} for 1 labour`, tired || !tours || state.tours >= TOUR.most, () => { game.do({ type: 'work', what: 'tour' }); })}
    </div>
  );
}
