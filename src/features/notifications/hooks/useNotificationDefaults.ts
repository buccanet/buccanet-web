import { useEffect, useState } from 'react';

import type { NotificationDefaults } from '@/sdk/roomTypes';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { notificationDefaults, setNotificationDefaults } from '../api/defaults';

/**
 * The person's notification defaults, read again when the rooms change, since another device of the person may
 * have changed them, and the way to change them.
 */
export const useNotificationDefaults = () => {
  const session = useSession();
  const { rooms } = useBuccanet();
  const [defaults, setDefaults] = useState<NotificationDefaults | null>(null);
  useEffect(() => {
    void notificationDefaults(session).then(setDefaults);
  }, [session, rooms]);
  const change = (patch: Partial<NotificationDefaults>) => {
    if (!defaults) {
      return;
    }
    const next = { ...defaults, ...patch };
    setDefaults(next);
    void setNotificationDefaults(session, next).catch((cause: unknown) => session.showNotice(String(cause)));
  };
  return { defaults, change };
};
