/** One of a few to be chosen, each on a button. */
import { useRef, type KeyboardEvent, type ReactElement, type ReactNode } from 'react';
import { STEPS } from './Chooser';

interface Props<T> { readonly name: string; readonly of: readonly T[]; readonly chosen: T; readonly pick: (one: T) => void; readonly children: (one: T) => ReactNode; readonly id?: (one: T) => string; readonly className?: string }
/** As radio buttons go: one stop for the Tab key, and the arrows choose, round and round. */
export function Picks<T extends string | number>({ name, of, chosen, pick, children, id, className = '' }: Props<T>): ReactElement {
  const row = useRef<HTMLDivElement>(null);
  // What is chosen may be none of them. Then the first is the way in.
  const stop = of.includes(chosen) ? chosen : of[0];
  const step = (event: KeyboardEvent): void => {
    const by = STEPS.get(event.key), at = by === undefined ? 0 : (Math.max(0, of.indexOf(chosen)) + by + of.length) % of.length, to = of[at];
    if (by === undefined || to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); pick(to); row.current?.querySelectorAll<HTMLElement>('button')[at]?.focus();
  };
  return <div className={`picks ${className}`} role="radiogroup" aria-label={name} ref={row} onKeyDown={step}>{of.map((one) => <button key={one} type="button" role="radio" aria-checked={one === chosen} tabIndex={one === stop ? 0 : -1} data-testid={id?.(one)} onClick={() => { pick(one); }}>{children(one)}</button>)}</div>;
}
