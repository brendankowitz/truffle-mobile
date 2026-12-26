import { useLayoutEffect } from 'react';
import { slips } from '../slips';

/** For whatever lies over the dock or the land. Says when it opens and closes, and when it becomes `another`. */
export function useSlips(another?: unknown): void { useLayoutEffect(() => { slips.changed(); return () => { slips.changed(); }; }, [another]); }
