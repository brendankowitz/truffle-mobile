/** The player's companion: five to choose from, one to teach, and in winter somebody to go looking with. */
import type { ReactElement } from 'react';
import { COSTS, PUPPY } from '@game/content';
import { findRate, SCHOOL, STAGES, stageOf } from '@game/dog';
import type { GameState, Way } from '@game/state';
import { hasFruit, HARVEST_LABOUR } from '@game/step';
import { nameOf } from '@render/layout';
import { CALLED } from '../../story/companions';
import type { Game } from '../Game';
import { dollars } from '../words';
import { Chooser } from './Chooser';
import { Meter, Picture } from './Parts';
import { useSlipsWhen } from './useSlips';

export function Kennel({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const { dog } = state, tired = state.labour < 1;
  // The work with a dog comes up where it was bought, and the first lesson of a season makes that button wider.
  useSlipsWhen(dog === null ? 'none' : dog.lessons === 0 ? 'fresh' : 'taught');
  if (hasFruit(state) && !state.harvested) return <Harvest game={game} state={state} />;
  if (dog === null) return <Chooser price={PUPPY} off={state.cash < PUPPY} patient={game.profile.settings.patient} look={() => { game.sound('tap'); }} bring={(who) => { game.do({ type: 'buy', what: 'puppy', who }); game.speak(); }} />;
  return (
    <div className="kennel"><Picture name={`kennel-${dog.name}`} /><div>
      <b>{CALLED[dog.name].name}</b>
      <div className="line"><span>{STAGES[stageOf(dog)]}</span><Meter of={dog.schooling / SCHOOL} name="Schooling" /></div><div className="line"><span>Trust</span><Meter of={dog.bond / 10} name="Trust" tone="warm" /></div>
      <div className="row"><button type="button" className="go" data-testid="train" disabled={tired} onClick={() => { game.train(); }}>Train<small>{dog.lessons === 0 ? '1 labour' : 'Tired. Teaches less'}</small></button>
        <button type="button" className="go dim" data-testid="quick" disabled={tired} onClick={() => { game.quickLesson(); }}>Quick lesson<small>1 labour</small></button>
        <button type="button" className="go dim" data-testid="play" disabled={tired || dog.played} onClick={() => { game.do({ type: 'work', what: 'play' }); game.speak(); }}>Play<small>{dog.played ? 'Worn out' : '1 labour'}</small></button></div>
      {state.harvested && <p className="aside">The harvest is in.</p>}
    </div></div>
  );
}

function Harvest({ game, state }: { readonly game: Game; readonly state: GameState }): ReactElement {
  const { way, chosen } = game, { dog } = state, weak = state.labour < HARVEST_LABOUR, finds = findRate(state, 'mudge');
  const choice = (id: Way, icon: ReactElement, name: string, line: string, off: boolean): ReactElement => <button type="button" className="tile wide" data-testid={`way-${id}`} disabled={off || weak} onClick={() => { game.look(id); }}>{icon}<span><b>{name}</b><small>{line}</small></span></button>;
  if (way !== null) return (
    <div className="holding">
      <div className="top"><Picture name={way === 'rake' ? 'icon-basket' : way === 'mudge' && dog !== null ? `kennel-${dog.name}` : 'icon-dog'} /><div><b>{chosen === null ? 'Where do you start?' : `Start in block ${nameOf(chosen)}`}</b><small>Tap a block. Bare rings and small flies are good signs.</small></div><button type="button" className="link" onClick={() => { game.look(null); }}>Back</button></div>
      {state.ferris !== null && <p className="aside">Ferris swears by block {nameOf(state.ferris)}.</p>}
      <button type="button" className="go whole" data-testid="setout" disabled={chosen === null} onClick={() => { game.setOut(); }}>{way === 'rake' ? 'Rake it all' : 'Set out'}</button>
    </div>
  );
  return (
    <>
      <p className="ask">{weak ? 'Looking for truffles takes 2 labour, and you have spent it.' : 'The ground is ready. Who goes looking? It takes 2 labour.'}</p>
      <div className="tiles two">
        {choice('mudge', <Picture name={dog === null ? 'icon-dog' : `kennel-${dog.name}`} />, dog === null ? 'Your own' : CALLED[dog.name].name, dog === null ? 'Nobody in the Kennel yet' : `${STAGES[stageOf(dog)]}. ${finds >= 0.9 ? 'Finds nearly all' : finds >= findRate(state, 'hire') ? 'Finds most' : 'Misses some'}`, dog === null)}
        {choice('hire', <Picture name="kennel-biscotti" />, 'Hire Biscotti', `${dollars(COSTS.hire)}. Knows the work`, state.cash < COSTS.hire)}
        {choice('rake', <Picture name="icon-basket" />, 'Rake', 'Free. Half of it unripe, and it tears roots', false)}
      </div>
    </>
  );
}
