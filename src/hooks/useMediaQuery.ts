import { useEffect, useState } from 'react';

/** True while the window is at least `minWidth` pixels wide. */
export function useMinWidth(minWidth: number): boolean {
  const [matches, setMatches] = useState(() => typeof window === 'undefined' || window.innerWidth >= minWidth);
  useEffect(() => {
    const check = () => setMatches(window.innerWidth >= minWidth);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, [minWidth]);
  return matches;
}
