/** The gale over the old oaks: what the wind has in mind, the props, the evening after it, and what is said of it at the end. */
import type { ReactElement } from 'react';
import type { PlaceId } from '@game/content';
import { pictureOf, urlOf } from '@render/urls';
import { ROPED } from '../../story/apart';
import { count, dollars, filled } from '../words';
import { Picture, Says, Sheet } from './Parts';
import { useCard } from './useCard';
import { useSlipsAfter } from './useSlips';

type Words = NonNullable<typeof ROPED>;
export type WindId = keyof Words['WIND'];
/** A gale that has come. */
export interface Gale {
  readonly wind: WindId;
  /** Whether the limbs were propped. */
  readonly ready: boolean;
  /** How many blocks it broke limbs in, and how many more the props kept it from, or would have. */
  readonly hit: number; readonly saved: number;
  readonly bill: number;
}
const foretold = ({ WIND }: Words, line: string, wind: WindId): string => filled(line, { outlook: WIND[wind].name, odds: WIND[wind].odds });

/** What is foretold, in the header, in autumn. */
export const WindLine = ({ wind }: { readonly wind: WindId }): ReactElement | null => (ROPED === null ? null : <small className="forecast wind" data-testid="wind">{foretold(ROPED, ROPED.FORECAST.card, wind)}</small>);
/** Until it is painted there is none. */
const WindPicture = ({ wind }: { readonly wind: WindId }): ReactElement | null => (urlOf(`icon-wind-${wind}`) === '' ? null : <Picture name={`icon-wind-${wind}`} />);
/** The props among the jobs, in an autumn with a forecast. */
export const PropsTile = ({ ready, able, cost, open }: { readonly ready: boolean; readonly able: boolean; readonly cost: number; readonly open: () => void }): ReactElement | null => (ROPED === null ? null :
  <button type="button" className="tile" data-testid="job-props" disabled={!able} onClick={open}>{urlOf('icon-props') !== '' && <Picture name="icon-props" />}<b>{ROPED.PROPS.label}</b><small>{ready ? ROPED.PROPS.done : dollars(cost)}</small></button>
);
/** What they cost and what they do, before any money goes out. */
export function Props({ wind, able, price, prop, close }: { readonly wind: WindId; readonly able: boolean; /** The labour and the money, in words. */ readonly price: string; readonly prop: () => void; readonly close: () => void }): ReactElement | null {
  useSlipsAfter(true);
  const card = useCard('job-props', close);
  if (ROPED === null) return null;
  const { FORECAST, PROPS } = ROPED;
  return (
    <div className="holding props" ref={card}>
      <div className="top"><WindPicture wind={wind} /><div><b>{PROPS.label}</b><small>{foretold(ROPED, FORECAST.card, wind)}</small></div><button type="button" className="link" onClick={close}>Back</button></div>
      <p>{PROPS.does}.</p><p className="aside">{PROPS.more}</p>
      <button type="button" className="go whole" data-testid="props" disabled={!able} onClick={prop}>{PROPS.label}<small>{price}</small></button>
    </div>
  );
}

/** The evening of the gale, before anything else. Nobody jokes here. */
export function AfterGale({ place, gale: { ready, hit, saved, bill }, still, done }: { readonly place: PlaceId; readonly gale: Gale; readonly still: boolean; readonly done: () => void }): ReactElement | null {
  if (ROPED === null) return null;
  const { EVENING } = ROPED;
  return (
    <Sheet title={EVENING.title} name="gale">
      {urlOf(pictureOf(place, 'sky-gale')) !== '' && <Picture name="sky-gale" place={place} className="sky" />}
      <Says who={EVENING.who} line={EVENING.said} still={still} />
      <p data-testid="hit">{[EVENING.told, hit === 0 ? EVENING.bare : filled(EVENING.hit, { blocks: count(hit, 'block') }), ...ready && saved > 0 ? [filled(EVENING.props, { saved })] : []].join(' ')}</p>
      <p>{filled(EVENING.bill, { money: dollars(bill) })}</p>
      {hit > 0 && <p className="goal">{EVENING.next}</p>}
      <div className="foot"><button type="button" className="go whole" data-testid="goon" onClick={done}>{EVENING.button}</button></div>
    </Sheet>
  );
}
/** At the end: what the wind had said, and what props did or would have done. */
export function KnewOfGale({ gale: { wind, ready, saved } }: { readonly gale: Omit<Gale, 'hit' | 'bill'> }): ReactElement | null {
  if (ROPED === null) return null;
  const { gale } = ROPED.KNEW, did = ready ? 'props' : 'none';
  return <><h3>{gale.title}</h3><p data-testid="knew-gale">{[foretold(ROPED, gale.was, wind), saved === 0 ? gale.few[did] : filled(gale[did], { blocks: count(saved, 'block') }), ...wind === 'calm' ? [gale.luck] : ready ? [] : [gale.could]].join(' ')}</p></>;
}
