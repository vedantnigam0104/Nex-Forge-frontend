import { useEffect, type DependencyList } from 'react';

export const useEscapeKey = (active: boolean, handler: () => void, deps?: DependencyList) => {
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handler();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, handler, ...(deps ?? [])]);
};
