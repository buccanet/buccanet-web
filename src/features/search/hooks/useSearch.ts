import { useDeferredValue, useEffect, useState } from 'react';

import type { SearchResults } from '@/sdk/messageTypes';
import { useSession } from '@/sdk/useBuccanet';

import { searchAll } from '../api/search';

/** What the device holds for a query, read again as the person types; an older answer never replaces a newer one. */
export const useSearch = (query: string): SearchResults | null => {
  const session = useSession();
  const wanted = useDeferredValue(query.trim());
  const [results, setResults] = useState<SearchResults | null>(null);
  useEffect(() => {
    if (!wanted) {
      setResults(null);
      return undefined;
    }
    let current = true;
    void searchAll(session, wanted).then((found) => current && setResults(found));
    return () => {
      current = false;
    };
  }, [session, wanted]);
  return results;
};
