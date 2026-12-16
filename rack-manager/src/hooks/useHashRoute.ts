import { useCallback, useEffect, useState } from 'react';

export const VIEW_IDS = ['rack', 'games', 'components', 'devices', 'settings'] as const;
export type ViewId = (typeof VIEW_IDS)[number];

const DEFAULT_VIEW: ViewId = 'rack';

function parseHash(hash: string): ViewId {
  const id = hash.replace(/^#\/?/, '') as ViewId;
  return (VIEW_IDS as readonly string[]).includes(id) ? id : DEFAULT_VIEW;
}

export function useHashRoute(): [ViewId, (value: string) => void] {
  const [view, setView] = useState<ViewId>(() =>
    typeof window === 'undefined' ? DEFAULT_VIEW : parseHash(window.location.hash),
  );

  useEffect(() => {
    function onHashChange() {
      setView(parseHash(window.location.hash));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const update = useCallback((value: string) => {
    const next = (VIEW_IDS as readonly string[]).includes(value)
      ? (value as ViewId)
      : DEFAULT_VIEW;
    setView(next);
    const target = `#/${next}`;
    if (window.location.hash !== target) {
      window.history.pushState(null, '', target);
    }
  }, []);

  return [view, update];
}
