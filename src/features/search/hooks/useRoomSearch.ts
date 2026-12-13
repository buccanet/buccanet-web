import { useDeferredValue, useEffect, useState } from 'react';

import type { SearchHit } from '@/sdk/messageTypes';
import { abandoned, latestOnly } from '@/sdk/scheduling';
import { useSession } from '@/sdk/useBuccanet';

import { searchRoom } from '../api/search';

/** One room search runs at a time; a query typed over before its turn never runs. */
const searches = latestOnly();

/**
 * Searching one room: its matches oldest first, and the one shown, from the newest back. Each step jumps to its
 * message.
 */
export const useRoomSearch = (roomId: string, jumpTo: (messageId: string) => void) => {
  const session = useSession();
  const [query, setQuery] = useState('');
  const wanted = useDeferredValue(query.trim());
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [index, setIndex] = useState(-1);
  useEffect(() => {
    const left = new AbortController();
    const find = () => (wanted ? searchRoom(session, roomId, wanted) : Promise.resolve([]));
    searches(find, left.signal).then((next) => {
      setHits(next);
      setIndex(next.length - 1);
      const newest = next.at(-1);
      if (newest) {
        jumpTo(newest.message.id);
      }
    }, (cause: unknown) => {
      if (!abandoned(cause)) {
        throw cause;
      }
    });
    return () => left.abort();
  }, [session, roomId, wanted, jumpTo]);
  const step = (by: number) => {
    const next = index + by;
    const hit = hits[next];
    if (hit) {
      setIndex(next);
      jumpTo(hit.message.id);
    }
  };
  return { query, setQuery, hits, index, older: () => step(-1), newer: () => step(1) };
};
