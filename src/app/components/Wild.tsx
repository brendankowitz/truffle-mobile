/** A wild animal, as large as whatever it is put in. */
import type { ReactElement } from 'react';
import type { Kind } from '@game/content';
import type { Moment } from '@game/photo';
import { urlOf } from '@render/urls';

export type Pose = 'face' | 'own' | 'up' | 'away' | 'away-own' | 'away-up';
/** THE SEAM FOR THE ART: `wild-<kind>-<pose>.webp`, six for each kind, square, with the feet in the middle at `FEET` of the height. The first three face you, `own` is busy, and `up` looks up at you. Whatever is not there yet is drawn below. Half out of the frame, and close, are made of the same six. */
export const wildName = (kind: Kind, { facing, doing, wary }: Pick<Moment, 'facing' | 'doing' | 'wary'>): `wild-${Kind}-${Pose}` => { const act = doing ? 'own' : wary ? 'up' : null, pose: Pose = facing ? act ?? 'face' : act === null ? 'away' : `away-${act}`; return `wild-${kind}-${pose}`; };
export const FEET = 0.88;
const RESTING = { facing: true, doing: false, wary: false } as const;
export function Wild({ kind, moment = RESTING }: { readonly kind: Kind; readonly moment?: Pick<Moment, 'facing' | 'doing' | 'wary'> }): ReactElement {
  const url = urlOf(wildName(kind, moment));
  return url === '' ? <StandIn kind={kind} {...moment} /> : <img className="wild" src={url} alt="" draggable={false} />;
}

const LOOKS: Readonly<Record<Kind, { readonly back: string; readonly front: string; readonly head: string; readonly bill: string; readonly eye: string; readonly legs: number; readonly tail: number }>> = {
  fantail: { back: '#7d6a4e', front: '#d9a35c', head: '#4f4a45', bill: '#2a2320', eye: '#fffaf0', legs: 10, tail: 30 },
  weka: { back: '#7a5230', front: '#a9845a', head: '#8b6238', bill: '#c98f78', eye: '#c0392b', legs: 14, tail: 10 },
  kingfisher: { back: '#2f6f73', front: '#ead9ae', head: '#2b5f68', bill: '#23201e', eye: '#3a2d22', legs: 27, tail: 9 },
  shelduck: { back: '#33302e', front: '#b5652f', head: '#f6f3ea', bill: '#23201e', eye: '#3a2d22', legs: 9, tail: 11 },
  kereru: { back: '#3d7168', front: '#f4f1e8', head: '#2f5f5a', bill: '#c8452f', eye: '#c8452f', legs: 6, tail: 16 },
  pukeko: { back: '#20242c', front: '#33539c', head: '#2b3f78', bill: '#cf3a28', eye: '#cf3a28', legs: 24, tail: 8 },
  tui: { back: '#1e3438', front: '#2f5a5c', head: '#1b2c30', bill: '#23201e', eye: '#5a4a3a', legs: 9, tail: 18 },
};
const INK = { stroke: '#231b18', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
/** What each is busy with, beside its bill. */
const THINGS: Readonly<Record<Kind, ReactElement>> = {
  fantail: <g {...INK} fill="#fffaf0"><ellipse cx="88" cy="38" rx="6" ry="3" transform="rotate(-30 88 38)" /><ellipse cx="88" cy="46" rx="6" ry="3" transform="rotate(30 88 46)" /><circle cx="84" cy="42" r="2.4" fill="#231b18" /></g>,
  weka: <g {...INK} fill="#b5762f"><path d="M70 88q6-14 18-10q-4 12-18 10z" /><path d="M80 90q8-9 16-3q-6 7-16 3z" fill="#8a9a3c" /></g>,
  kingfisher: <g {...INK} fill="#3b4a24"><ellipse cx="86" cy="32" rx="6" ry="4" /><path d="M83 36l-2 4m5-4v5m3-5l2 4" fill="none" /></g>,
  shelduck: <path {...INK} stroke="#4f7a3a" strokeWidth="3" fill="none" d="M76 88q0-16-4-26m10 26q0-14 4-24m4 24q2-10 8-16" />,
  kereru: <g {...INK} fill="#7a2f5a"><path d="M96 28q-8 4-12 14" fill="none" stroke="#4f7a3a" strokeWidth="3" /><circle cx="85" cy="46" r="6.5" /></g>,
  pukeko: <g {...INK}><path d="M62 86l14-20" stroke="#cf3a28" strokeWidth="4" fill="none" /><path d="M76 72q2-16 10-24" stroke="#4f7a3a" strokeWidth="4" fill="none" /></g>,
  tui: <g {...INK} fill="#e0a030"><path d="M98 24q-8 6-10 14" fill="none" stroke="#4f7a3a" strokeWidth="3" /><path d="M80 44q2-9 11-8q3 8-3 13z" /></g>,
};
/** A plain bird with the colours of its kind, until the real ones are painted. */
function StandIn({ kind, facing, doing, wary }: { readonly kind: Kind } & Pick<Moment, 'facing' | 'doing' | 'wary'>): ReactElement {
  const { back, front, head, bill, eye, legs, tail } = LOOKS[kind], low = 88 - legs, post = kind === 'kingfisher', body = low - 18, up = wary ? -9 : doing ? 3 : 0, x = 50 + (doing ? 14 : 0), y = body - 25 + up, round = 12;
  const fan = <path {...INK} fill={kind === 'fantail' ? '#f4eedd' : back} d={facing ? `M50 ${body}L${50 - tail} ${body - tail}Q50 ${body - tail * 1.7} ${50 + tail} ${body - tail}Z` : `M50 ${body}L${50 - tail * 0.7} ${body + 14 + tail * 0.4}Q50 ${body + 20 + tail * 0.6} ${50 + tail * 0.7} ${body + 14 + tail * 0.4}Z`} />;
  const one = (at: number, r: number): ReactElement => <g><circle {...INK} cx={at} cy={y - 1} r={r} fill={eye} /><circle cx={at} cy={y - 1} r={r * 0.5} fill="#231b18" /></g>;
  return (
    <svg className="wild" viewBox="0 0 100 100" aria-hidden="true">
      {facing && fan}
      {post && <path {...INK} fill="#8a6a45" d={`M42 ${low}h16V88h-16z`} />}
      <path {...INK} stroke={kind === 'pukeko' ? '#cf3a28' : '#5f4a3a'} strokeWidth="3" fill="none" d={post ? `M46 ${low - 3}v4M54 ${low - 3}v4` : `M43 ${low - 3}V88h-5m5 0h5M57 ${low - 3}V88h-5m5 0h5`} />
      <ellipse {...INK} cx="50" cy={body} rx="20" ry="20" fill={back} />{facing && <ellipse cx="50" cy={body + 3} rx="13" ry="14" fill={front} />}
      <path stroke={head} strokeWidth="13" strokeLinecap="round" d={`M50 ${body - 12}L${x} ${y + 3}`} /><circle {...INK} cx={x} cy={y} r={round} fill={head} />
      {facing ? <>{one(x - 5.5, (wary ? 4 : 2.8))}{one(x + 5.5, (wary ? 4 : 2.8))}<path {...INK} fill={bill} d={doing ? `M${x + 6} ${y + 2}l11 3l-11 5z` : `M${x - 3.5} ${y + 3}h7L${x} ${y + 11}z`} />{kind === 'tui' && <circle {...INK} cx={x} cy={y + 14} r="4" fill="#fffaf0" />}</>
        : <>{fan}{wary && <><path {...INK} fill={bill} d={`M${x - 10} ${y - 2}l-10 4l10 4z`} />{one(x - 5, 4)}</>}{doing && <path {...INK} fill={bill} d={`M${x + 10} ${y}l9 4l-9 4z`} />}</>}
      {doing && THINGS[kind]}
    </svg>
  );
}
