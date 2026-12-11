import { useDeferredValue, useEffect, useState } from 'react';

import type { SearchHit } from '@/sdk/messageTypes';
import { useSession } from '@/sdk/useBuccanet';

import { searchRoom } from '../api/search';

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
    let current = true;
    const found = wanted ? searchRoom(session, roomId, wanted) : Promise.resolve([]);
    void found.then((next) => {
      if (current) {
        setHits(next);
        setIndex(next.length - 1);
        const newest = next.at(-1);
        if (newest) {
          jumpTo(newest.message.id);
        }
      }
    });
    return () => {
      current = false;
    };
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
