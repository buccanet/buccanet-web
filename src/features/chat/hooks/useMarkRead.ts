import { useEffect } from 'react';

import { useSession } from '@/sdk/useBuccanet';

import { markRead } from '../actions';

/** Marks the open room read up to its newest message while the page is in sight. */
export const useMarkRead = (roomId: string, newest: number | undefined, read: number): void => {
  const session = useSession();
  useEffect(() => {
    if (newest === undefined || newest <= read) {
      return undefined;
    }
    const mark = () => {
      if (!document.hidden) {
        void markRead(session, roomId, newest);
      }
    };
    mark();
    document.addEventListener('visibilitychange', mark);
    return () => document.removeEventListener('visibilitychange', mark);
  }, [session, roomId, newest, read]);
};
