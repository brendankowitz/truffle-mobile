/** The pictures of the wild animals, which come only when one of them does. */
import { KINDS, type Kind } from '@game/content';
import type { Moment } from '@game/photo';
import { urlOf } from '@render/urls';

export const POSES = ['face', 'face-doing', 'away', 'away-doing', 'wary'] as const;
export type Pose = (typeof POSES)[number];
export type Posed = Pick<Moment, 'facing' | 'doing' | 'wary'>;
export const RESTING: Posed = { facing: true, doing: false, wary: false };
export const poseOf = ({ facing, doing, wary }: Posed): Pose => (wary ? 'wary' : `${facing ? 'face' : 'away'}${doing ? '-doing' : ''}`);
export const wildName = (kind: Kind, pose: Pose): string => `wild-${kind}-${pose}`;
const urlsOf = (kind: Kind): string[] => POSES.map((pose) => urlOf(wildName(kind, pose)));
/** Whether this build has all the pictures of a kind. */
export const isPainted = (kind: Kind): boolean => urlsOf(kind).every((url) => url !== '');
export const anyPainted = (): boolean => KINDS.some(isPainted);
const fetchOne = (url: string): Promise<void> => new Promise((done, fail) => { const image = new Image(); image.onload = () => { done(); }; image.onerror = () => { fail(new Error(url)); }; image.src = url; });
/** Has all of a kind at hand, so that no moment in the camera is without its picture. Fails when one cannot be had. */
export const fetchWild = async (kind: Kind, one = fetchOne): Promise<void> => { if (isPainted(kind)) await Promise.all(urlsOf(kind).map(one)); };
