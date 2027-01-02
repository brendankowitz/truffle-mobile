/**
 * The height of the page and the place of the header go by the status bar too, and an iPhone may tell of that later than of the window.
 * The canvas and `useRoom` hear of neither unless the window says so.
 */
export function tellOfInset(one: HTMLElement): () => void {
  const size = (): string => `${one.clientWidth} ${one.clientHeight}`, windowed = (): string => `${window.innerWidth} ${window.innerHeight}`;
  let was = size(), seen = windowed(), waiting = 0;
  const heard = (): void => { was = size(); seen = windowed(); };
  const tell = (): void => { if (size() !== was) window.dispatchEvent(new Event('resize')); };
  const watch = new ResizeObserver(() => {
    if (size() === was) return;
    // Where the window has changed too, it is about to say so itself, which WebKit may do only after this. It is given two frames, as nothing says that it will.
    if (windowed() === seen) tell();
    else if (waiting === 0) waiting = requestAnimationFrame(() => { waiting = requestAnimationFrame(() => { waiting = 0; tell(); }); });
  });
  window.addEventListener('resize', heard); watch.observe(one);
  return () => { cancelAnimationFrame(waiting); watch.disconnect(); window.removeEventListener('resize', heard); };
}
