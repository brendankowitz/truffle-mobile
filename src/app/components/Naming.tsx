/** What a companion is called. Nobody has to come here: each has a name to start with. */
import { useRef, useState, type ReactElement } from 'react';
import { COMPANION_NAMES, NAME_MOST } from '@game/content';
import { KIND_NAMES } from '../../story/companions';
import type { Game } from '../Game';
import { Animal } from './Animal';
import { Sheet } from './Parts';

const letters = (text: string): readonly string[] => Array.from(text);
/** What the field holds after so much was typed or pasted: no more than a name may have, and where that was there already, what was there. Counted as the rules count, which is not as the browser does. */
const fitted = (text: string, before: string): string => (letters(text).length <= NAME_MOST ? text : letters(before).length === NAME_MOST ? before : letters(text.replace(/\s+/gu, ' ').trimStart()).slice(0, NAME_MOST).join(''));

/** It stands at the top of the screen, as the keyboard of a phone comes up from the bottom. */
export function Naming({ game, done }: { readonly game: Game; readonly done: () => void }): ReactElement {
  const who = game.state?.dog?.name ?? game.naming, [text, setText] = useState(game.nameOf(who)), before = useRef(text);
  const keep = (typed: string): void => { before.current = fitted(typed, before.current); setText(before.current); };
  return (
    <Sheet title="A name" kicker={`A ${KIND_NAMES[who]}`} name="naming">
      <form onSubmit={(event) => { event.preventDefault(); game.call(text); done(); }}>
        <span className="animal"><Animal who={who} still={game.calm} /></span>
        <div><label htmlFor="called">It answers to</label><input id="called" type="text" value={text} placeholder={COMPANION_NAMES[who]} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" data-testid="called" 
          // A letter that is put together from several keys is left alone until it is whole.
          onChange={(event) => { if ((event.nativeEvent as InputEvent).isComposing) setText(event.target.value); else keep(event.target.value); }} onCompositionEnd={(event) => { keep(event.currentTarget.value); }} /><p className="aside">At most {NAME_MOST} letters. Left empty, it is {COMPANION_NAMES[who]}.</p></div>
        <div className="row"><button type="button" className="go dim" data-testid="unnamed" onClick={done}>Back</button><button type="submit" className="go" data-testid="named">Keep it</button></div>
      </form>
    </Sheet>
  );
}
