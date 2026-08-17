'use client';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { useCallback } from 'react';

/**
 * Sync a state value with a URL search param.
 * Persists across page refresh and enables shareable links.
 */
export function useUrlState(key: string, defaultValue = '') {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const value = searchParams.get(key) ?? defaultValue;

  const setValue = useCallback(
    (newValue: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (newValue && newValue !== defaultValue) {
        params.set(key, newValue);
      } else {
        params.delete(key);
      }
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname);
    },
    [key, defaultValue, router, pathname, searchParams],
  );

  return [value, setValue] as const;
}

/**
 * Sync numeric page state with URL.
 */
export function useUrlPageState(defaultPage = 1) {
  const [raw, setRaw] = useUrlState('page', String(defaultPage));
  const page = Math.max(1, parseInt(raw, 10) || defaultPage);
  const setPage = (p: number) => setRaw(p <= 1 ? '' : String(p));
  return [page, setPage] as const;
}
