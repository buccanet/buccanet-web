import { useState } from 'react';
import { createPortal } from 'react-dom';

import { useBuccanet, useSession } from '@/sdk/useBuccanet';

import { conversationStrings as t } from '../constants/conversationStrings';

const BAR = 'enter-overlay fixed inset-x-4 top-4 z-[60] mx-auto flex max-w-lg flex-wrap items-center gap-2 '
  + 'rounded-menu bg-fg py-2 ps-4 pe-2 text-label text-canvas shadow-overlay';
const ACTION = 'h-9 shrink-0 rounded-small px-3 font-semibold text-canvas underline underline-offset-2 transition '
  + 'hover:bg-canvas/10 active:bg-canvas/20';

/**
 * A room this device left or lost with texts it never sent there: how many, with Copy, which puts them on the
 * clipboard one per line, and Dismiss. It stays until the person dismisses it, so no text goes without a word.
 */
export const UnsentNotice = () => {
  const { unsent } = useBuccanet();
  const session = useSession();
  const [copied, setCopied] = useState<string | null>(null);
  const first = unsent[0];
  if (!first) {
    return null;
  }
  const copy = () => void navigator.clipboard.writeText(first.texts.join('\n')).then(() => setCopied(first.roomId));
  return createPortal(
    <div role="alert" className={BAR}>
      <span className="min-w-0 flex-1">{t.unsentLeft(first.title, first.texts.length)}</span>
      <button type="button" className={ACTION} onClick={copy}>
        {copied === first.roomId ? t.unsentCopied : t.unsentCopy}
      </button>
      <button type="button" className={ACTION} onClick={() => session.dismissUnsent(first.roomId)}>
        {t.unsentDismiss}
      </button>
    </div>,
    document.body,
  );
};
