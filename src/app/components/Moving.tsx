/** A wild animal that moves, as large as whatever it is put in, and the camera that swings after it. */
import { useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactElement, type RefObject } from 'react';
import type { Camera, Sitter } from '../camera';
import { drawFrame, movingOf, printOf, restingOf, sightOf, type Moving, type Sight } from '../moving';
import { Wild } from './Wild';

const share = (part: number, of: number): string => `${part / of * 100}%`;
const placed = (x: number, y: number, w: number, h: number, size: number): CSSProperties => ({ position: 'absolute', left: share(x, size), top: share(y, size), width: share(w, size), height: share(h, size), maxWidth: 'none' });
/** Draws a frame, and nothing where that one is there already. */
function paint(at: HTMLCanvasElement | null, moving: Moving, frame: string): void {
  const on = at?.dataset['frame'] === frame ? null : at?.getContext('2d') ?? null;
  if (at === null || on === null) return;
  const { room: [left, top], ground, numbers: { ground: [x, y, w, h] } } = moving;
  // The cells clear what they take the place of, and that must not be the ground. So that goes underneath, last.
  on.globalCompositeOperation = 'source-over'; drawFrame(on, moving, frame);
  on.globalCompositeOperation = 'destination-over'; on.drawImage(ground, x - left, y - top, w, h);
  at.dataset['frame'] = frame;
}
function Sheet({ moving: { room: [left, top, wide, high], numbers: { size } }, canvas }: { readonly moving: Moving; readonly canvas: RefObject<HTMLCanvasElement | null> }): ReactElement {
  return <span className="wild alive"><canvas ref={canvas} width={wide} height={high} style={placed(left, top, wide, high, size)} /></span>;
}

/** On the land, where it mostly sits still. It rests too while something lies over it. */
export function Resting({ kind, seed, still }: { readonly kind: Sitter; readonly seed: number; readonly still: boolean }): ReactElement {
  const moving = movingOf(kind);
  return still || moving === null ? <Wild kind={kind} /> : <Quiet key={kind} moving={moving} seed={seed} />;
}
function Quiet({ moving, seed }: { readonly moving: Moving; readonly seed: number }): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const { numbers } = moving; let step = 0;
    paint(canvas.current, moving, 'face');
    const clock = window.setInterval(() => { if (document.hidden) return; step += 1; paint(canvas.current, moving, restingOf(numbers, step * numbers.tick, seed)); }, numbers.tick * 1000);
    return () => { window.clearInterval(clock); };
  }, [moving, seed]);
  return <Sheet moving={moving} canvas={canvas} />;
}

/** What a camera sees while the animal moves, and the picture once it is taken. */
export function Living({ camera, moving }: { readonly camera: Camera; readonly moving: Moving }): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null), swung = useRef<HTMLDivElement>(null), near = useRef<HTMLSpanElement>(null), shot = camera.taken?.shot.at ?? null;
  useLayoutEffect(() => {
    let next = 0, was = '';
    const show = ({ frame, swing, near: step }: Sight): void => {
      paint(canvas.current, moving, frame);
      const now = `${swing} ${step}`; if (now === was) return;
      was = now;
      if (swung.current !== null) swung.current.style.transform = `translateX(${swing * 50}%)`;
      if (near.current !== null) near.current.style.transform = `translateX(-50%) scale(${1 + step * (88 / 58 - 1)})`;
    };
    if (shot !== null) { show(printOf(moving, camera, shot)); return undefined; }
    const look = (): void => { show(sightOf(moving, camera)); next = requestAnimationFrame(look); };
    look();
    return () => { cancelAnimationFrame(next); };
  }, [camera, moving, shot]);
  return <div className="swing" ref={swung}><i /><i /><i /><span ref={near}><Sheet moving={moving} canvas={canvas} /></span></div>;
}
