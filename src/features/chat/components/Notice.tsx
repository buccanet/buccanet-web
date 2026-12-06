import { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useBuccanet, useSession } from '@/sdk/useBuccanet';

/** How long a notice stays before it leaves on its own. */
const SHOWN_MS = 6000;

const NOTE = 'fixed bottom-24 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-[520px] -translate-x-1/2 rounded-2xl '
  + 'bg-chalk px-4 py-3 text-left text-sm text-ink shadow-2xl';

/**
 * The device's notice at the foot of the screen, above the message field and over any open dialog. A tap or six
 * seconds dismiss it, and screen readers announce it.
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
  return createPortal(
    <div role="status" aria-live="polite">
      {notice ? <button type="button" className={NOTE} onClick={session.dismissNotice}>{notice}</button> : null}
    </div>,
    document.body,
  );
};
