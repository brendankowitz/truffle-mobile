import { useLayoutEffect } from 'react';
import { slips } from '../slips';

/** For whatever lies over the dock or the land. Says when it opens and closes, and when it becomes `another`. */
export function useSlips(another?: unknown): void { useLayoutEffect(() => { slips.changed(); return () => { slips.changed(); }; }, [another]); }
/** For what may be tapped as soon as it is there, and only leaves something else under the finger when it goes. */
export function useSlipsAfter(open: boolean): void { useLayoutEffect(() => { if (open) return () => { slips.changed(); }; }, [open]); }
