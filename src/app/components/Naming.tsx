/** What a companion is called. Nobody has to come here: each has a name to start with. */
import { useState, type ReactElement } from 'react';
import { COMPANION_NAMES, NAME_MOST, visible } from '@game/content';
import { KIND_NAMES } from '../../story/companions';
import type { Game } from '../Game';
import { Animal } from './Animal';
import { Sheet } from './Parts';

const letters = (text: string): readonly string[] => Array.from(text);
/** What only goes with the picture before it: a joiner, a mark for how it is drawn, a key around a number or the colour of a skin. */
const BOUND = /^(?:\u200D|\uFE0E|\uFE0F|\u20E3|\p{Emoji_Modifier})/u, JOINER = '\u200D';
/** So many letters of a text, and fewer where that would go through a picture that is put together from several. */
function cut(text: string, most: number): string {
  const all = letters(text); let end = Math.min(all.length, Math.max(0, most));
  while (end > 0 && end < all.length && (BOUND.test(all[end] ?? '') || all[end - 1] === JOINER)) end -= 1;
  return all.slice(0, end).join('');
}
/** Where the caret stands once everything is out that nobody sees, and not inside of a picture. */
function placed(text: string, whole: string, caret: number): number {
  let at = 0; for (let i = 0; i < caret; i += 1) if (text[i] === whole[at]) at += 1;
  while (at > 0 && at < whole.length && (BOUND.test(whole.slice(at)) || whole[at - 1] === JOINER)) at += letters(whole.slice(at))[0]?.length ?? 1;
  return at;
}
/** What is typed or pasted ends at the caret. Where the name gets too long, it is cut there, and what stands after it stays. Letters are counted as the rules count them: not as the browser does, and none that nobody sees. */
function fitted(text: string, caret: number): readonly [text: string, caret: number] {
  const whole = visible(text); if (letters(whole).length <= NAME_MOST) return [text, caret];
  const at = placed(text, whole, caret), after = whole.slice(at), before = cut(whole.slice(0, at).replace(/\s+/gu, ' ').trimStart(), NAME_MOST - letters(after).length);
  return [cut(before + after, NAME_MOST), before.length];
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
