/** What a companion is called. Nobody has to come here: each has a name to start with. */
import { useState, type ReactElement } from 'react';
import { COMPANION_NAMES, NAME_MOST } from '@game/content';
import { KIND_NAMES } from '../../story/companions';
import type { Game } from '../Game';
import { Animal } from './Animal';
import { Sheet } from './Parts';

/** It stands at the top of the screen, as the keyboard of a phone comes up from the bottom. */
export function Naming({ game, done }: { readonly game: Game; readonly done: () => void }): ReactElement {
  const who = game.state?.dog?.name ?? game.naming, [text, setText] = useState(game.nameOf(who));
  return (
    <Sheet title="A name" kicker={`A ${KIND_NAMES[who]}`} name="naming">
      <form onSubmit={(event) => { event.preventDefault(); game.call(text); done(); }}>
        <span className="animal"><Animal who={who} still={game.calm} /></span>
        <div><label htmlFor="called">It answers to</label><input id="called" type="text" value={text} maxLength={NAME_MOST} placeholder={COMPANION_NAMES[who]} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" data-testid="called" onChange={(event) => { setText(event.target.value); }} /><p className="aside">At most {NAME_MOST} letters. Left empty, it is {COMPANION_NAMES[who]}.</p></div>
        <div className="row"><button type="button" className="go dim" data-testid="unnamed" onClick={done}>Back</button><button type="submit" className="go" data-testid="named">Keep it</button></div>
      </form>
    </Sheet>
  );
}
