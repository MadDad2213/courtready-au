import { useEffect, useState } from 'react';
import { localIsoDate } from './auDate';

/** Today's local date, kept current when the app is left open past midnight. */
export function useToday(): string {
  const [today, setToday] = useState(() => localIsoDate());

  useEffect(() => {
    const refresh = () => setToday(localIsoDate());
    const timer = window.setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
