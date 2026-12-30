/** What a companion is called. Nobody has to come here: each has a name to start with. */
import { useState, type ReactElement } from 'react';
import { COMPANION_NAMES, NAME_MOST, visible } from '@game/content';
import { KIND_NAMES } from '../../story/companions';
import type { Game } from '../Game';
import { Animal } from './Animal';
import { Sheet } from './Parts';

const letters = (text: string): readonly string[] => Array.from(text);
/** The signs as they are seen: a flag, a letter with its accent, or a picture that is put together from several is one of them. A browser that does not know of that has the letters. */
function signs(text: string): readonly string[] {
  const { Segmenter } = Intl as { readonly Segmenter?: typeof Intl.Segmenter };
  return Segmenter === undefined ? letters(text) : Array.from(new Segmenter(undefined, { granularity: 'grapheme' }).segment(text), ({ segment }) => segment);
}
/** As many whole signs from its start as have room for so many letters. */
function cut(text: string, most: number): string {
  let kept = '', room = most;
  for (const one of signs(text)) { room -= letters(one).length; if (room < 0) break; kept += one; }
  return kept;
}
/** What stands before the caret and after it, without anything that nobody sees. A sign that the caret stands in is before it. */
function parted(text: string, caret: number): readonly [before: string, after: string] {
  // Letter by letter, as what is left out can begin with the same half as what stays.
  const whole = visible(text), left = letters(whole); let found = 0, past = 0, before = '';
  for (const one of letters(text)) { if (past >= caret) break; past += one.length; if (one === left[found]) found += 1; }
  const at = left.slice(0, found).join('').length; for (const one of signs(whole)) { if (before.length >= at) break; before += one; }
  return [before, whole.slice(before.length)];
}
/** What is typed or pasted ends at the caret. Where the name gets too long, it is cut there, and what stands after it stays. Letters are counted as the rules count them: not as the browser does, and none that nobody sees. */
function fitted(text: string, caret: number): readonly [text: string, caret: number] {
  if (letters(visible(text)).length <= NAME_MOST) return [text, caret];
  const [typed, after] = parted(text, caret), before = visible(cut(typed.replace(/\s+/gu, ' ').trimStart(), NAME_MOST - letters(after).length));
  return [visible(before + cut(after, NAME_MOST)), before.length];
}

/** It stands at the top of the screen, as the keyboard of a phone comes up from the bottom. */
export function Naming({ game, done }: { readonly game: Game; readonly done: () => void }): ReactElement {
  const who = game.state?.dog?.name ?? game.naming, [text, setText] = useState(game.nameOf(who));
  const keep = (field: HTMLInputElement): void => {
    const [name, caret] = fitted(field.value, field.selectionStart ?? field.value.length);
    // The caret goes to the end where somebody else writes into the field, so it is put back.
    if (name !== field.value) { field.value = name; field.setSelectionRange(caret, caret); }
    setText(name);
  };
  return (
    <Sheet title="A name" kicker={`A ${KIND_NAMES[who]}`} name="naming">
      <form onSubmit={(event) => { event.preventDefault(); game.call(text); done(); }}>
        <span className="animal"><Animal who={who} still={game.calm} /></span>
        <div><label htmlFor="called">It answers to</label><input id="called" type="text" value={text} placeholder={COMPANION_NAMES[who]} autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" data-testid="called" 
          // A letter that is put together from several keys is left alone until it is whole.
          onChange={(event) => { if ((event.nativeEvent as InputEvent).isComposing) setText(event.target.value); else keep(event.target); }} onCompositionEnd={(event) => { keep(event.currentTarget); }} /><p className="aside">At most {NAME_MOST} letters. Left empty, it is {COMPANION_NAMES[who]}.</p></div>
        <div className="row"><button type="button" className="go dim" data-testid="unnamed" onClick={done}>Back</button><button type="submit" className="go" data-testid="named">Keep it</button></div>
      </form>
    </Sheet>
  );
}
