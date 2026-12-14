import { useEffect } from 'react';

import { Toast } from '@/components/ui/toastHost';
import { useBuccanet, useSession } from '@/sdk/useBuccanet';

/** How long a notice stays before it leaves on its own. */
const SHOWN_MS = 6000;

const BOX = 'enter-overlay max-w-lg';
const NOTE = 'w-full rounded-menu bg-fg px-4 py-3 text-start text-label text-canvas shadow-overlay active:opacity-90';

/**
 * The device's notice above the message field, where it takes its own space, or at the foot of the screen without
 * a room open. A tap or six seconds dismiss it, and screen readers announce it.
 */
export const Notice = () => {
  const { notice } = useBuccanet();
  const session = useSession();
  useEffect(() => {
    if (!notice) {
      return undefined;
    }
    const timer = window.setTimeout(session.dismissNotice, SHOWN_MS);
    return () => window.clearTimeout(timer);
  }, [notice, session]);
  return notice ? (
    <Toast role="status" className={BOX}>
      <button type="button" className={NOTE} onClick={session.dismissNotice}>{notice}</button>
    </Toast>
  ) : null;
};
