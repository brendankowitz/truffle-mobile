/** A wild animal, as large as whatever it is put in. */
import { useState, type ReactElement } from 'react';
import { urlOf } from '@render/urls';
import type { Sitter } from '../camera';
import { isPainted, poseOf, RESTING, wildName, type Posed } from '../wild';

/** THE SEAM FOR THE ART: `wild-<kind>-<pose>.webp`, five for each kind, square, with the feet in the middle at 88% of the height. Half out of the frame, and close, are made of the same five. A kind of which one is missing in the build is drawn below. */
export function Wild({ kind, moment = RESTING }: { readonly kind: Sitter; readonly moment?: Posed }): ReactElement {
  const [lost, setLost] = useState<string | null>(null), url = urlOf(wildName(kind, poseOf(moment)));
  if (!isPainted(kind)) return <StandIn kind={kind} {...moment} />;
  return lost === url ? <small className="wild">The picture is not here just now.</small> : <img className="wild" src={url} alt="" draggable={false} onError={() => { setLost(url); }} />;
}

const LOOKS: Readonly<Record<Sitter, { readonly back: string; readonly front: string; readonly head: string; readonly bill: string; readonly eye: string; readonly legs: number; readonly tail: number }>> = {
  vulture: { back: '#8a6f4e', front: '#b59a74', head: '#eee6d6', bill: '#6b6a66', eye: '#3a2d22', legs: 9, tail: 9 },
  hare: { back: '#a07f52', front: '#f1e8d6', head: '#a07f52', bill: '#4a3626', eye: '#3a2d22', legs: 12, tail: 6 },
  ibex: { back: '#8f6a45', front: '#c9a983', head: '#8a6542', bill: '#2a2320', eye: '#c9923a', legs: 24, tail: 5 },
  redstart: { back: '#4a4a4e', front: '#33302e', head: '#3a393c', bill: '#23201e', eye: '#23201e', legs: 11, tail: 16 },
  chough: { back: '#22232a', front: '#2b2c34', head: '#22232a', bill: '#c8382a', eye: '#3a2d22', legs: 11, tail: 11 },
  lark: { back: '#8a6a48', front: '#efe4cc', head: '#8a6a48', bill: '#5a4634', eye: '#23201e', legs: 9, tail: 9 },
  fantail: { back: '#7d6a4e', front: '#d9a35c', head: '#4f4a45', bill: '#2a2320', eye: '#fffaf0', legs: 10, tail: 30 },
  weka: { back: '#7a5230', front: '#a9845a', head: '#8b6238', bill: '#c98f78', eye: '#c0392b', legs: 14, tail: 10 },
  kingfisher: { back: '#2f6f73', front: '#ead9ae', head: '#2b5f68', bill: '#23201e', eye: '#3a2d22', legs: 27, tail: 9 },
  shelduck: { back: '#33302e', front: '#b5652f', head: '#f6f3ea', bill: '#23201e', eye: '#3a2d22', legs: 9, tail: 11 },
  kereru: { back: '#3d7168', front: '#f4f1e8', head: '#2f5f5a', bill: '#c8452f', eye: '#c8452f', legs: 6, tail: 16 },
  pukeko: { back: '#20242c', front: '#33539c', head: '#2b3f78', bill: '#cf3a28', eye: '#cf3a28', legs: 24, tail: 8 },
  tui: { back: '#1e3438', front: '#2f5a5c', head: '#1b2c30', bill: '#23201e', eye: '#5a4a3a', legs: 9, tail: 18 },
  harrier: { back: '#6b4a30', front: '#c79a68', head: '#7a5a3c', bill: '#23201e', eye: '#e0b030', legs: 27, tail: 20 },
  puffin: { back: '#23252b', front: '#f6f3ea', head: '#d9d6cc', bill: '#e0662a', eye: '#3a2d22', legs: 8, tail: 6 },
  parrot: { back: '#3f7a3a', front: '#5b4a9a', head: '#a83228', bill: '#b9b4a6', eye: '#3a2d22', legs: 9, tail: 24 },
  wren: { back: '#2a4fae', front: '#3f7fd0', head: '#2a4fae', bill: '#23201e', eye: '#23201e', legs: 12, tail: 22 },
  kangaroo: { back: '#7a6a58', front: '#a8977e', head: '#7a6a58', bill: '#4a3d33', eye: '#23201e', legs: 24, tail: 30 },
  quenda: { back: '#6f5a3e', front: '#cdbb98', head: '#6f5a3e', bill: '#8a6f5c', eye: '#23201e', legs: 8, tail: 12 },
  jay: { back: '#a98a78', front: '#c9a898', head: '#b8988a', bill: '#23201e', eye: '#8fb8d8', legs: 11, tail: 16 },
  squirrel: { back: '#a8502a', front: '#f1e6d2', head: '#a8502a', bill: '#5a3222', eye: '#23201e', legs: 8, tail: 28 },
  deer: { back: '#9a6a44', front: '#c9a27c', head: '#8d6242', bill: '#2a2320', eye: '#23201e', legs: 28, tail: 5 },
  robin: { back: '#7a6a50', front: '#d8622e', head: '#d8622e', bill: '#3a2d22', eye: '#23201e', legs: 12, tail: 10 },
  owl: { back: '#7c6750', front: '#e2d6be', head: '#86705a', bill: '#c9b26a', eye: '#e8c832', legs: 14, tail: 7 },
  lizard: { back: '#5f8a3c', front: '#c8cf8a', head: '#6b8a44', bill: '#4a5a30', eye: '#23201e', legs: 6, tail: 34 },
};
const INK = { stroke: '#231b18', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
/** What each is busy with, beside its bill, unless it is busy by itself. */
const THINGS: Readonly<Partial<Record<Sitter, ReactElement>>> = {
  weka: <g {...INK} fill="#b5762f"><path d="M70 88q6-14 18-10q-4 12-18 10z" /><path d="M80 90q8-9 16-3q-6 7-16 3z" fill="#8a9a3c" /></g>,
  shelduck: <path {...INK} stroke="#4f7a3a" strokeWidth="3" fill="none" d="M76 88q0-16-4-26m10 26q0-14 4-24m4 24q2-10 8-16" />,
  kereru: <g {...INK} fill="#7a2f5a"><path d="M96 28q-8 4-12 14" fill="none" stroke="#4f7a3a" strokeWidth="3" /><circle cx="85" cy="46" r="6.5" /></g>,
  pukeko: <g {...INK}><path d="M62 86l14-20" stroke="#cf3a28" strokeWidth="4" fill="none" /><path d="M76 72q2-16 10-24" stroke="#4f7a3a" strokeWidth="4" fill="none" /></g>,
  tui: <g {...INK} fill="#e0a030"><path d="M98 24q-8 6-10 14" fill="none" stroke="#4f7a3a" strokeWidth="3" /><path d="M80 44q2-9 11-8q3 8-3 13z" /></g>,
};
/** A plain bird with the colours of its kind, until the real ones are painted. */
function StandIn({ kind, facing, doing, wary }: { readonly kind: Sitter } & Posed): ReactElement {
  const { back, front, head, bill, eye, legs, tail } = LOOKS[kind], low = 88 - legs, post = kind === 'kingfisher' || kind === 'harrier', body = low - 18, up = wary ? -9 : doing ? 3 : 0, x = 50 + (doing ? 14 : 0), y = body - 25 + up, round = 12;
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
        : <>{fan}{doing && <path {...INK} fill={bill} d={`M${x + 10} ${y}l9 4l-9 4z`} />}</>}
      {doing && THINGS[kind]}
    </svg>
  );
}
