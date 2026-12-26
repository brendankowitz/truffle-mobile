import { useState, type SyntheticEvent } from 'react';
import { Pause, slips } from '../slips';

/**
 * For whatever costs something: the first tap asks, and the second one does it. A second tap that comes at once is
 * the same slip of the finger, and is ignored. `asked` is the question that is open now.
 */
export function useSure<Question extends string | number>(): { readonly asked: Question | null; readonly ask: (tap: SyntheticEvent, question: Question, yes: () => void) => void; readonly forget: () => void } {
  const [asked, setAsked] = useState<Question | null>(null), [pause] = useState(() => new Pause());
  const ask = ({ nativeEvent }: SyntheticEvent, question: Question, yes: () => void): void => {
    if (asked !== question) { pause.begin(); setAsked(question); return; }
    if (pause.has(slips.madeAt(nativeEvent))) return;
    setAsked(null);
    yes();
  };
  return { asked, ask, forget: () => { setAsked(null); } };
}
