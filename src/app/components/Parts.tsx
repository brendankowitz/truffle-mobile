/** What every panel is made of. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import type { PlaceId } from '@game/content';
import type { Murmur } from '@game/state';
import { pictureOf, urlOf } from '@render/urls';
import { nameOfSpeaker, type Speaker } from '../../story/speakers';
import { live } from '../alive';
import { adviser } from '../life';
import { useSlips, useSlipsWhen } from './useSlips';

/** With a `place`, that one's own picture where it has one. */
export const Picture = ({ name, place, className = '' }: { readonly name: string; readonly place?: PlaceId; readonly className?: string }): ReactElement => <img src={urlOf(place === undefined ? name : pictureOf(place, name))} alt="" draggable={false} className={className} />;

/** Somebody's face. It talks for as long as it takes to say the line, unless that has been `said`, and then blinks, looks at the land now and then, and smiles if the line is a `glad` one. */
export function Face({ who, line, still, glad = false, small = false, said }: { readonly who: Speaker | 'bea' | `buyer-${Murmur}`; readonly line: string; readonly still: boolean; readonly glad?: boolean; readonly small?: boolean; readonly said?: RefObject<string> }): ReactElement {
  const image = useRef<HTMLImageElement>(null);
  // Before the next picture, or the one who spoke last could still blink over the new face.
  useLayoutEffect(() => {
    if (still || image.current === null) return;
    const news = said?.current === line ? '' : line;
    // The tip comes and goes all the time, and there are only four of them. So what is made for them is kept.
    return live([[image.current, { rest: `face-${who}-look`, whole: { blink: `face-${who}-blink`, talk: `face-${who}-talk` }, strip: `face-${who}-more`, parts: ['talk2', 'glance', 'smile'], keep: true }]], (has) => adviser(news, glad, Math.random, has));
  }, [who, line, still, glad, said]);
  return <span className={`face ${small ? 'small' : ''}`} aria-hidden="true"><img ref={image} src={urlOf(`face-${who}-look`)} alt="" draggable={false} /></span>;
}
export function Says({ who, line, still, glad }: { readonly who: Speaker; readonly line: string; readonly still: boolean; readonly glad?: boolean }): ReactElement {
  return <div className="says"><Face who={who} line={line} still={still} glad={glad ?? false} /><div><small>{nameOfSpeaker(who)}</small><p>{line}</p></div></div>;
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
/** One line that gets smaller where it is too long for its place. A name can be ten of the widest letters. */
export function Fitted({ children }: { readonly children: string }): ReactElement {
  const line = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const { current } = line; if (current === null) return;
    const fit = (): void => { current.style.fontSize = ''; const { clientWidth: room, scrollWidth: wide } = current; if (wide > room && room > 0) current.style.fontSize = `${Math.floor((parseFloat(getComputedStyle(current).fontSize) * room * 10) / wide) / 10}px`; };
    fit(); // A name in letters that the page has yet to fetch.
    if ('fonts' in document) void document.fonts.ready.then(fit);
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); };
  });
  return <b ref={line}>{children}</b>;
}
export const Pencil = (): ReactElement => <svg viewBox="0 0 20 20" className="pencil" aria-hidden="true"><path d="M3 17l1-4L13.5 3.5l3 3L7 16zM11.5 5.5l3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" /></svg>;
/** Always there, and empty at first: a screen reader only tells of what changes in it. `at` is for where it lies over the orchard; on paper and on the title it stands in line, and may move what is under it. */
export function Unsaved({ saves, says = 'Nothing is saved', at = '' }: { readonly saves: boolean; readonly says?: string; readonly at?: '' | 'beside' | 'morning' }): ReactElement {
  const [said, setSaid] = useState('');
  useEffect(() => { const soon = setTimeout(() => { setSaid(saves ? '' : says); }, 100); return () => { clearTimeout(soon); }; }, [saves, says]);
  useSlipsWhen(at === '' ? said : '');
  return <p className={`unsaved ${at}`} aria-live="polite" data-testid="unsaved">{said}</p>;
}
/** It says 100 only when it is full. */
export const Meter = ({ of, name, tone = '' }: { readonly of: number; readonly name: string; readonly tone?: string }): ReactElement => <span className={`meter ${tone}`} role="meter" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.min(of < 1 ? 99 : 100, Math.round(of * 100)))}><i style={{ width: `${Math.max(0, Math.min(1, of)) * 100}%` }} /></span>;
