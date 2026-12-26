/** What every panel is made of. */
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { urlOf } from '@render/urls';
import { PEOPLE, type Person } from '../../story/people';
import { useSlips, useSlipsWhen } from './useSlips';

export const Picture = ({ name, className = '' }: { readonly name: string; readonly className?: string }): ReactElement => <img src={urlOf(name)} alt="" draggable={false} className={className} />;

/** Somebody's face. It talks for as long as it takes to say the line, and blinks now and then. */
export function Face({ who, line, still, small = false }: { readonly who: Person; readonly line: string; readonly still: boolean; readonly small?: boolean }): ReactElement {
  const [look, setLook] = useState<'look' | 'blink' | 'talk'>('look');
  useEffect(() => {
    if (still) return;
    let tick = 0;
    const words = Math.min(16, Math.ceil(line.length / 7)), timer = setInterval(() => { tick += 1; setLook(tick < words ? (tick % 2 === 1 ? 'talk' : 'look') : (tick - words) % 26 === 20 ? 'blink' : 'look'); }, 150);
    return () => { clearInterval(timer); };
  }, [line, still]);
  const now = still ? 'look' : look;
  // All three are there from the start, or the first word would come without a mouth.
  return <span className={`face ${small ? 'small' : ''}`} aria-hidden="true">{(['look', 'blink', 'talk'] as const).map((one) => <img key={one} src={urlOf(`face-${who}-${one}`)} alt="" draggable={false} style={{ visibility: one === now ? 'visible' : 'hidden' }} />)}</span>;
}
export function Says({ who, line, still }: { readonly who: Person; readonly line: string; readonly still: boolean }): ReactElement {
  return <div className="says"><Face who={who} line={line} still={still} /><div><small>{PEOPLE[who].name}</small><p>{line}</p></div></div>;
}

/** A sheet of paper over the orchard. Whoever plays without seeing lands on its heading. `step` is for one that asks several things in turn: each time the button that was pressed is gone. */
export function Sheet({ title, children, solid = false, kicker, name = '', label, step }: { readonly title: string; readonly children: ReactNode; readonly solid?: boolean; readonly kicker?: string; readonly name?: string; readonly label?: string; readonly step?: string }): ReactElement {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, [title, step]);
  useSlips(`${label ?? title} ${step ?? ''}`);
  return (
    <div className={`over ${solid ? 'solid' : ''}`} role="dialog" aria-modal="true" aria-label={label ?? title}>
      <div className={`sheet ${name}`}>{kicker !== undefined && <p className="kicker">{kicker}</p>}<h2 ref={heading} tabIndex={-1}>{title}</h2>{children}</div>
    </div>
  );
}
/** Always there, and empty at first: a screen reader only tells of what changes in it. `at` is for where it lies over the orchard; on paper and on the title it stands in line, and may move what is under it. */
export function Unsaved({ saves, says = 'Nothing is saved', at = '' }: { readonly saves: boolean; readonly says?: string; readonly at?: '' | 'beside' | 'morning' }): ReactElement {
  const [said, setSaid] = useState('');
  useEffect(() => { const soon = setTimeout(() => { setSaid(saves ? '' : says); }, 100); return () => { clearTimeout(soon); }; }, [saves, says]);
  useSlipsWhen(at === '' ? said : '');
  return <p className={`unsaved ${at}`} aria-live="polite" data-testid="unsaved">{said}</p>;
}
/** It says 100 only when it is full. */
export const Meter = ({ of, name, tone = '' }: { readonly of: number; readonly name: string; readonly tone?: string }): ReactElement => <span className={`meter ${tone}`} role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(of < 1 ? 99 : 100, Math.round(of * 100)))}><i style={{ width: `${Math.max(0, Math.min(1, of)) * 100}%` }} /></span>;
