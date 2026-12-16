import { useEffect, useState } from 'react';
import { fetchAndCache } from './image-cache';

export function useCachedImage(url: string | null | undefined): { src: string | null; loading: boolean; error: boolean } {
  // The result is tagged with the url it belongs to, so a changed url reads as "loading" without
  // resetting state inside the effect.
  const [result, setResult] = useState<{ url: string; src: string; error: boolean } | null>(null);

  useEffect(() => {
    if (!url) return;

    let cancelled = false;
    let objectUrl: string | null = null;

    fetchAndCache(url)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setResult({ url, src: objectUrl, error: false });
      })
      .catch(() => {
        if (cancelled) return;
        setResult({ url, src: url, error: true });
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  const current = url && result?.url === url ? result : null;
  return { src: current?.src ?? null, loading: !!url && !current, error: current?.error ?? false };
}
