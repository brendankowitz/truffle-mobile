/**
 * The pictures that Pixi holds, and how many ask for each. Two orchards overlap while one makes way for the other, and may share a picture,
 * also one that is still on its way. It goes when the last who asked for it gives it back, and not before.
 */
import { Assets, type Texture } from 'pixi.js';

interface Picture { users: number; readonly load: Promise<Texture> }
export const pictures = new Map<string, Picture>();
/** Pixi hands out a picture that is just being unloaded as if it would stay, so whoever wants it again waits for that. */
const leaving = new Map<string, Promise<void>>();

/** Whoever has got a picture gives it back once. One that could not be had is nobody's. */
export async function take(url: string): Promise<Texture> {
  let one = pictures.get(url);
  if (one === undefined) { const gone = leaving.get(url), load = (): Promise<Texture> => Assets.load<Texture>(url); one = { users: 0, load: gone === undefined ? load() : gone.then(load) }; pictures.set(url, one); }
  one.users += 1;
  try { return await one.load; } catch (error) { if (pictures.get(url) === one) pictures.delete(url); throw error; }
}
/** Unloading drops the decoded picture and the texture on the graphics card. */
export async function give(urls: readonly string[]): Promise<void> {
  const last = urls.filter((url) => { const one = pictures.get(url); if (one === undefined) return false; one.users -= 1; return one.users === 0 && pictures.delete(url); });
  if (last.length === 0) return;
  const going = Assets.unload(last), gone = going.catch(() => undefined).then(() => { for (const url of last) if (leaving.get(url) === gone) leaving.delete(url); });
  for (const url of last) leaving.set(url, gone);
  await going;
}
