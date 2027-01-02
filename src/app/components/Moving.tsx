/** A wild animal that moves, as large as whatever it is put in, and the camera that swings after it. */
import { useLayoutEffect, useRef, type CSSProperties, type ReactElement, type RefObject } from 'react';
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
const blank = (wide: number, high: number): HTMLCanvasElement => { const made = document.createElement('canvas'); made.width = wide; made.height = high; return made; };
/** The same picture in as many pixels as the screen has for it, as a browser that shrinks a canvas takes only some of its pixels and leaves the fine lines ragged. It is put together at its full size first, so that nothing of the cells beside it gets in, and halved for as long as it is three times as large or more, as not every browser looks at all of the pixels then. Less than that is best done at once: each step more makes it softer. `box` is how large the square of a still is, in points. */
function shrink(at: HTMLCanvasElement | null, whole: HTMLCanvasElement, { room: [, , wide, high], numbers: { size } }: Moving, box: number): void {
  const dense = window.devicePixelRatio || 1, scale = box * dense / size, w = Math.max(1, Math.round(wide * scale)), h = Math.max(1, Math.round(high * scale)), now = `${whole.dataset['frame'] ?? ''} ${w} ${h} ${dense}`;
  if (at === null || at.dataset['drawn'] === now) return;
  if (at.width !== w) at.width = w;
  if (at.height !== h) at.height = h;
  // A whole number of pixels on the screen too, or the browser would stretch it after all.
  at.style.width = `${w / dense}px`; at.style.height = `${h / dense}px`;
  const on = at.getContext('2d'); if (on === null) return;
  let from = whole;
  while (from.width >= 3 * w) { const half = blank(Math.round(from.width / 2), Math.round(from.height / 2)); half.getContext('2d')?.drawImage(from, 0, 0, half.width, half.height); from = half; }
  on.imageSmoothingQuality = 'high'; on.clearRect(0, 0, w, h); on.drawImage(from, 0, 0, w, h);
  at.dataset['drawn'] = now; at.dataset['frame'] = whole.dataset['frame'] ?? '';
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
  useLayoutEffect(() => {
    const { numbers, room: [, , wide, high] } = moving, whole = blank(wide, high); let step = 0;
    // Its size is asked for each time, as the page can be zoomed or taken to another screen.
    const show = (frame: string): void => { paint(whole, moving, frame); shrink(canvas.current, whole, moving, canvas.current?.parentElement?.clientWidth ?? 0); };
    show('face');
    const clock = window.setInterval(() => { if (document.hidden) return; step += 1; show(restingOf(numbers, step * numbers.tick, seed)); }, numbers.tick * 1000);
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
