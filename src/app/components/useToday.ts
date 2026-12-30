/** The day on the phone, also for a screen that is still up when it turns. */
import { useEffect, useState } from 'react';
import { today } from '../daily';

export function useToday(): number {
  const day = today(), [turns, turn] = useState(0);
  useEffect(() => {
    const now = new Date(), midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1), then = setTimeout(() => { turn((n) => n + 1); }, midnight.getTime() - now.getTime() + 50);
    return () => { clearTimeout(then); };
  }, [day, turns]);
  return day;
}
