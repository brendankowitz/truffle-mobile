/** Where the pictures are. Apart from the rest, so that the panels can show them without waiting for Pixi. */
const URLS = import.meta.glob<string>('../../design/art/*.webp', { eager: true, query: '?url', import: 'default' });
export const urlOf = (name: string): string => URLS[`../../design/art/${name}.webp`] ?? '';
