/** Who comes home: five to look at, and one button that pays. For the Kennel, and for the box by the road. */
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { COMPANIONS, COSTS, type Companion } from '@game/content';
import { CALLED, natureOf, schoolOf } from '../../story/companions';
import { dollars } from '../words';
import { lead, wait } from './Animal';
import { Picture } from './Parts';

export const STEPS: ReadonlyMap<string, number> = new Map([['ArrowRight', 1], ['ArrowDown', 1], ['ArrowLeft', -1], ['ArrowUp', -1]]);
interface Props { readonly price: number; readonly off?: boolean; readonly patient: boolean; readonly still: boolean; readonly look: () => void; readonly bring: (who: Companion) => void }
export function Chooser({ price, off = false, patient, still, look, bring }: Props): ReactElement {
  const [who, setWho] = useState<Companion>('mudge'), tiles = useRef<HTMLDivElement>(null), large = useRef<HTMLDivElement>(null), picked = useRef(false);
  // Whoever is chosen stands here twice, and does everything where it is large. On a small screen it is not large anywhere, and its tile does it.
  useLayoutEffect(() => {
    const at = COMPANIONS.indexOf(who), one = large.current?.querySelectorAll<HTMLImageElement>('.animal > img')[at], row = [...tiles.current?.querySelectorAll<HTMLImageElement>('.animal > img') ?? []].map((image, i) => [image, COMPANIONS[i] ?? who] as const), tile = row[at];
    if (still || one === undefined || tile === undefined) return;
    const isSeen = (): boolean => one.getClientRects().length > 0;
    const begin = (glad: boolean): (() => void) => { const stops = isSeen() ? [lead([one, who], glad), wait(row)] : [lead(tile, glad), wait(row.filter((other) => other !== tile))]; return () => { for (const stop of stops) stop(); }; };
    let was = isSeen(), stop = begin(picked.current);
    picked.current = false;
    const fit = (): void => { if (isSeen() === was) return; was = !was; stop(); stop = begin(false); };
    window.addEventListener('resize', fit);
    return () => { window.removeEventListener('resize', fit); stop(); };
  }, [who, still]);
  const pick = (one: Companion): void => { if (one !== who) { picked.current = !still; setWho(one); look(); } };
  // As radio buttons go: one stop for the Tab key, and the arrows choose, round and round.
  const step = (event: KeyboardEvent): void => {
    const by = STEPS.get(event.key), at = COMPANIONS.indexOf(who), to = by === undefined ? undefined : COMPANIONS.at((at + by) % COMPANIONS.length);
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); pick(to); tiles.current?.querySelector<HTMLElement>(`[data-testid=who-${to}]`)?.focus();
  };
  return (
    <div className="choose">
      <div className="whos" role="radiogroup" aria-label="Who comes home" ref={tiles} onKeyDown={step}>{COMPANIONS.map((one) => <button key={one} type="button" role="radio" aria-checked={one === who} aria-label={`${CALLED[one].name}. ${natureOf(one, patient)}`} tabIndex={one === who ? 0 : -1} data-testid={`who-${one}`} onClick={() => { pick(one); }}><span className="animal"><Picture name={`kennel-${one}`} /></span><b>{CALLED[one].name}</b></button>)}</div>
      {/* All five lie on top of each other, so that it is as high for one as for another. The land would jump under the finger otherwise. */}
      <div className="about" ref={large}>{COMPANIONS.map((one) => <div key={one} className={one === who ? '' : 'away'}><span className="animal"><Picture name={`kennel-${one}`} /></span><p><b>{CALLED[one].name}</b> <span>{natureOf(one, patient)}</span> <small>{schoolOf(one)} {dollars(COSTS.dog)} a season in biscuits.</small></p></div>)}</div>
      <button type="button" className="go whole" data-testid="puppy" disabled={off} onClick={() => { bring(who); }}>Bring {CALLED[who].the} home<small>{dollars(price)}</small></button>
    </div>
  );
}
