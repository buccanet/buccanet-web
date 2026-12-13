import { useDeferredValue, useEffect, useState } from 'react';

import type { SearchResults } from '@/sdk/messageTypes';
import type { SharedKind } from '@/sdk/roomTypes';
import { abandoned, latestOnly } from '@/sdk/scheduling';
import type { DeviceSession } from '@/sdk/session';
import { useSession } from '@/sdk/useBuccanet';

import { searchAll, searchKind } from '../api/search';

/** The results of a search narrowed to a kind of content: its messages only. */
const kindResults = async (session: DeviceSession, query: string, kind: SharedKind): Promise<SearchResults> =>
  ({ rooms: [], contacts: [], messages: await searchKind(session, query, kind) });

/** One search runs at a time; a query typed over before its turn never runs, and a left one's answer is dropped. */
const searches = latestOnly();

/**
 * What the device holds for a query, or for a kind of content with or without one, read again as the person types;
 * an older answer never replaces a newer one. Null while there is nothing to search for.
 */
export const useSearch = (query: string, kind: SharedKind | null): SearchResults | null => {
  const session = useSession();
  const wanted = useDeferredValue(query.trim());
  const [results, setResults] = useState<SearchResults | null>(null);
  useEffect(() => {
    if (!wanted && !kind) {
      setResults(null);
      return undefined;
    }
    const left = new AbortController();
    const find = () => (kind ? kindResults(session, wanted, kind) : searchAll(session, wanted));
    searches(find, left.signal).then(setResults, (cause: unknown) => {
      if (!abandoned(cause)) {
        throw cause;
      }
    });
    return () => left.abort();
  }, [session, wanted, kind]);
  return results;
};
