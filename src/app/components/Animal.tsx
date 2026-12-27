/** Animals that live where they are chosen, and where one of them is at home. */
import { useLayoutEffect, useRef, type ReactElement } from 'react';
import type { Companion } from '@game/content';
import { urlOf } from '@render/urls';
import { live, type Cast } from '../alive';
import { chosen, others } from '../life';

type Who = Companion | 'biscotti';
/** The tail first, as it wags when it is picked. */
const ALL = ['tail1', 'tail2', 'blink', 'blink+tail1', 'tilt1', 'tilt2', 'tilt3'], EYES = ['blink'];
const castOf = (who: Who, parts: readonly string[]): Cast => ({ rest: `kennel-${who}`, strip: `idle-${who}`, parts });
type Seat = readonly [HTMLImageElement, Who];
/** The one that is looked at does everything. */
export const lead = ([image, who]: Seat, picked: boolean): (() => void) => live([[image, castOf(who, ALL)]], (has) => chosen(picked, Math.random, has));
/** Those beside it only blink, and never two of them at once. One of them may blink while the chosen one moves. */
export const wait = (row: readonly Seat[]): (() => void) => live(row.map(([image, who]) => [image, castOf(who, EYES)]), () => others(row.length, Math.random));

/** Only the picture. Its poses go into a span beside it, so it stands in an `animal` or in the Kennel, which lay them over it. One that has just been `picked` wags its tail, and one `aside` is not the one that is looked at. */
export function Animal({ who, still, picked = false, aside = false }: { readonly who: Who; readonly still: boolean; readonly picked?: boolean; readonly aside?: boolean }): ReactElement {
  const image = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    if (still || image.current === null) return;
    return aside ? wait([[image.current, who]]) : lead([image.current, who], picked);
  }, [who, still, picked, aside]);
  return <img ref={image} src={urlOf(`kennel-${who}`)} alt="" draggable={false} />;
}
