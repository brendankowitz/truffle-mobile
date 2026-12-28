/** The player's companion: five to choose from, one to teach, and in winter somebody to go looking with. */
import type { ReactElement } from 'react';
import { COSTS, PUPPY } from '@game/content';
import { findRate, SCHOOL, STAGES, stageOf } from '@game/dog';
import type { GameState, Way } from '@game/state';
import { canHunt, HUNT_LABOUR } from '@game/step';
import { nameOf } from '@render/layout';
import { CALLED } from '../../story/companions';
import type { Game } from '../Game';
import { dollars, huntWhen } from '../words';
import { Animal } from './Animal';
import { Chooser } from './Chooser';
import { Meter, Picture } from './Parts';
import { useSlipsWhen } from './useSlips';

/** `still` is for less movement, and for as long as something lies over it. */
export function Kennel({ game, state, still }: { readonly game: Game; readonly state: GameState; readonly still: boolean }): ReactElement {
  const { dog } = state, tired = state.labour < 1;
  // The work with a dog comes up where it was bought, and the first lesson of a season makes that button wider.
  useSlipsWhen(dog === null ? 'none' : dog.lessons === 0 ? 'fresh' : 'taught');
  if (state.crop !== null || state.blocks.some((block) => canHunt(state, block))) return <Harvest game={game} state={state} still={still} />;
  const { line, more } = huntWhen(state), when = <p className="aside hunts" data-testid="hunts">{line}{more !== '' && <span className="more"> {more}</span>}</p>;
  if (dog === null) return <><Chooser price={PUPPY} off={state.cash < PUPPY} patient={game.profile.settings.patient} still={still} look={() => { game.sound('tap'); }} bring={(who) => { game.do({ type: 'buy', what: 'puppy', who }); game.speak(); }} />{when}</>;
  return (
    <><div className="kennel"><Animal who={dog.name} still={still} /><div>
      <b>{CALLED[dog.name].name}</b>
      <div className="line"><span>{STAGES[stageOf(dog)]}</span><Meter of={dog.schooling / SCHOOL} name="Schooling" /></div><div className="line"><span>Trust</span><Meter of={dog.bond / 10} name="Trust" tone="warm" /></div>
      <div className="row"><button type="button" className="go" data-testid="train" disabled={tired} onClick={() => { game.train(); }}>Train<small>{dog.lessons === 0 ? '1 labour' : 'Tired. Teaches less'}</small></button>
        <button type="button" className="go dim" data-testid="quick" disabled={tired} onClick={() => { game.quickLesson(); }}>Quick lesson<small>1 labour</small></button>
        <button type="button" className="go dim" data-testid="play" disabled={tired || dog.played} onClick={() => { game.do({ type: 'work', what: 'play' }); game.speak(); }}>Play<small>{dog.played ? 'Worn out' : '1 labour'}</small></button></div>
    </div></div>{when}</>
  );
}

function Harvest({ game, state, still }: { readonly game: Game; readonly state: GameState; readonly still: boolean }): ReactElement {
  const { way, chosen } = game, { dog } = state, weak = state.labour < HUNT_LABOUR, finds = findRate(state, 'mudge');
  const choice = (id: Way, icon: ReactElement, name: string, line: string, off: boolean): ReactElement => <button type="button" className="tile wide" data-testid={`way-${id}`} disabled={off || weak} onClick={() => { game.look(id); }}>{icon}<span><b>{name}</b><small>{line}</small></span></button>;
  const block = chosen === null ? undefined : state.blocks[chosen], open = block !== undefined && canHunt(state, block);
  if (way !== null) return (
    <div className="holding">
      <div className="top">{way === 'mudge' && dog !== null ? <span className="animal"><Animal who={dog.name} still={still} picked /></span> : <Picture name={way === 'rake' ? 'icon-basket' : 'icon-dog'} />}<div><b>{chosen === null ? 'Which block?' : open ? `Block ${nameOf(chosen)}` : state.hunted.includes(chosen) ? 'Searched this winter already' : 'Nothing is planted there'}</b><small>Pick a block. Bare rings and small flies are good signs.</small></div><button type="button" className="link" onClick={() => { game.look(null); }}>Back</button></div>
      {state.ferris !== null && <p className="aside">Ferris swears by block {nameOf(state.ferris)}.</p>}
      <button type="button" className="go whole" data-testid="setout" disabled={!open} onClick={() => { game.setOut(); }}>{way === 'rake' ? 'Rake it' : 'Set out'}</button>
    </div>
  );
  return (
    <>
      <p className="ask">{weak ? 'Each block takes 1 labour, and you have none.' : 'Who goes looking? Each block takes 1 labour.'}</p>
      <div className="tiles two">
        {choice('mudge', dog === null ? <Picture name="icon-dog" /> : <span className="animal"><Animal who={dog.name} still={still} /></span>, dog === null ? 'Your own' : CALLED[dog.name].name, dog === null ? 'Nobody in the Kennel yet' : `${STAGES[stageOf(dog)]}. ${finds >= 0.9 ? 'Finds nearly all' : finds >= findRate(state, 'hire') ? 'Finds most' : 'Misses some'}`, dog === null)}
        {choice('hire', <span className="animal"><Animal who="biscotti" still={still} aside={dog !== null} /></span>, 'Hire Biscotti', `${dollars(COSTS.hire)} a block`, state.cash < COSTS.hire)}
        {choice('rake', <Picture name="icon-basket" />, 'Rake', 'Free. Half of it unripe, and it tears roots', false)}
      </div>
      {state.crop !== null && <button type="button" className="go whole" data-testid="market" onClick={() => { game.weigh(true); }}>Take the basket to market</button>}
    </>
  );
}
