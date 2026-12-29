import { render } from '@testing-library/react';
import { useRef, type ReactElement } from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Game } from '../Game';
import { surfacesOf, useSurfaces } from './useSurfaces';

const BOXES: Readonly<Record<string, readonly [number, number, number, number]>> = { canvas: [10, 20, 390, 844], head: [20, 30, 370, 90], go: [20, 700, 350, 60], gone: [20, 770, 350, 60], here: [60, 600, 300, 100], next: [400, 600, 300, 100], flat: [20, 800, 0, 0] };
const page = <><div className="canvas" id="canvas" /><header className="head" id="head" /><div className="menu"><button type="button" className="go" id="go" style={{ borderTopLeftRadius: '16px' }} /><button type="button" className="go gone" id="gone" /></div><div className="place" role="radio" aria-checked="true"><span className="tells" id="here" /></div><div className="place" role="radio" aria-checked="false"><span className="tells" id="next" /></div><div className="dock" id="flat" /></>;
const measured = (): void => { vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) { return new DOMRect(...(BOXES[this.id] ?? [0, 0, 0, 0])); }); };
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); });

it('finds what the rain can hit where it is on the canvas, and nothing that is not to be seen', () => {
  measured(); const { container } = render(page);
  expect(surfacesOf(container)).toEqual([
    { x: 10, y: 10, w: 370, h: 90, round: 0, airy: true },
    { x: 10, y: 680, w: 350, h: 60, round: 16, airy: false },
    { x: 50, y: 580, w: 300, h: 100, round: 0, airy: false },
  ]);
});
it('measures once for many changes, again when something comes or goes, and not from picture to picture', async () => {
  measured(); vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); disconnect = vi.fn(); });
  let due: FrameRequestCallback[] = []; vi.stubGlobal('requestAnimationFrame', (then: FrameRequestCallback) => due.push(then)); vi.stubGlobal('cancelAnimationFrame', vi.fn());
  const next = (): void => { const now = due; due = []; for (const then of now) then(0); }, surfaces = vi.fn(), game = { surfaces } as unknown as Game;
  const Page = ({ more }: { readonly more: boolean }): ReactElement => { const main = useRef<HTMLElement>(null); useSurfaces(game, main); return <main ref={main}>{page}{more && <div className="over"><div className="sheet" id="go" /></div>}</main>; };
  const { rerender, unmount } = render(<Page more={false} />); window.dispatchEvent(new Event('resize')); window.dispatchEvent(new Event('resize')); next(); expect(surfaces).toHaveBeenCalledTimes(1);
  next(); next(); expect(surfaces).toHaveBeenCalledTimes(1);
  rerender(<Page more />); await vi.waitFor(() => { expect(due).toHaveLength(1); }); next(); expect(surfaces).toHaveBeenCalledTimes(2); expect(surfaces.mock.lastCall?.[0]).toHaveLength(4);
  unmount(); window.dispatchEvent(new Event('resize')); expect(due).toHaveLength(0);
});
