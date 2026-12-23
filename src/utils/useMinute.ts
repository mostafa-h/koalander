import { useEffect, useState } from 'react';

const MINUTE = 60_000;

/** The time now, renewed at the start of each minute. */
export function useMinute(): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), MINUTE - (Date.now() % MINUTE) + 20);
    return () => clearTimeout(timer);
  }, [now]);
  return now;
}
