/** Who comes home: five to look at, and one button that pays. For the Kennel, and for the box by the road. */
import { useRef, useState, type KeyboardEvent, type ReactElement } from 'react';
import { COMPANIONS, COSTS, type Companion } from '@game/content';
import { CALLED, natureOf, schoolOf } from '../../story/companions';
import { dollars } from '../words';
import { Picture } from './Parts';

const STEPS: ReadonlyMap<string, number> = new Map([['ArrowRight', 1], ['ArrowDown', 1], ['ArrowLeft', -1], ['ArrowUp', -1]]);
interface Props { readonly price: number; readonly off?: boolean; readonly patient: boolean; readonly look: () => void; readonly bring: (who: Companion) => void }
export function Chooser({ price, off = false, patient, look, bring }: Props): ReactElement {
  const [who, setWho] = useState<Companion>('mudge'), tiles = useRef<HTMLDivElement>(null);
  const pick = (one: Companion): void => { if (one !== who) { setWho(one); look(); } };
  // As radio buttons go: one stop for the Tab key, and the arrows choose, round and round.
  const step = (event: KeyboardEvent): void => {
    const by = STEPS.get(event.key), at = COMPANIONS.indexOf(who), to = by === undefined ? undefined : COMPANIONS.at((at + by) % COMPANIONS.length);
    if (to === undefined || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault(); pick(to); tiles.current?.querySelector<HTMLElement>(`[data-testid=who-${to}]`)?.focus();
  };
  return (
    <div className="choose">
      <div className="whos" role="radiogroup" aria-label="Who comes home" ref={tiles} onKeyDown={step}>{COMPANIONS.map((one) => <button key={one} type="button" role="radio" aria-checked={one === who} aria-label={`${CALLED[one].name}. ${natureOf(one, patient)}`} tabIndex={one === who ? 0 : -1} data-testid={`who-${one}`} onClick={() => { pick(one); }}><Picture name={`kennel-${one}`} /><b>{CALLED[one].name}</b></button>)}</div>
      {/* All five lie on top of each other, so that it is as high for one as for another. The land would jump under the finger otherwise. */}
      <div className="about">{COMPANIONS.map((one) => <div key={one} className={one === who ? '' : 'away'}><Picture name={`kennel-${one}`} /><p><b>{CALLED[one].name}</b> <span>{natureOf(one, patient)}</span> <small>{schoolOf(one)} to train. {dollars(COSTS.dog)} a season in biscuits.</small></p></div>)}</div>
      <button type="button" className="go whole" data-testid="puppy" disabled={off} onClick={() => { bring(who); }}>Bring {CALLED[who].the} home<small>{dollars(price)}</small></button>
    </div>
  );
}
