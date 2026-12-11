import { useEffect } from 'react';
import { createPortal } from 'react-dom';

import { useBuccanet, useSession } from '@/sdk/useBuccanet';

/** How long a notice stays before it leaves on its own. */
const SHOWN_MS = 6000;

const NOTE = 'enter-overlay fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-lg rounded-menu bg-fg px-4 py-3 text-start '
  + 'text-label text-canvas shadow-overlay active:opacity-90';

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
