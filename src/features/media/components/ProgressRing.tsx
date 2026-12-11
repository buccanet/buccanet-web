import { RotateCw } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { AttachmentView } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';

const RADIUS = 18;
const CIRCLE = 2 * Math.PI * RADIUS;

/**
 * How far an attachment's bytes got, as a ring that fills, sending or receiving. A failed transfer offers Retry
 * when the person can retry it.
 */
export const ProgressRing = ({ attachment, onRetry }: { attachment: AttachmentView; onRetry?: () => void }) => {
  if (attachment.state === 'failed') {
    return onRetry ? (
      <button
        type="button" onClick={(event) => {
          event.stopPropagation();
          onRetry();
        }}
        className="grid size-11 place-items-center rounded-full bg-media-scrim text-media-fg" aria-label={t.retry}
        title={t.failed}
      >
        <Icon icon={RotateCw} />
      </button>
    ) : <span className="rounded-full bg-media-scrim px-2 py-1 text-caption text-media-fg">{t.failed}</span>;
  }
  if (attachment.state === 'ready') {
    return null;
  }
  const share = attachment.total > 0 ? attachment.done / attachment.total : 0;
  const percent = Math.round(share * 100);
  const label = attachment.state === 'uploading' ? t.uploading(percent) : t.downloading(percent);
  return (
    <span
      role="progressbar" aria-label={label} aria-valuenow={percent}
      className="grid size-11 place-items-center rounded-full bg-media-scrim text-media-fg"
    >
      <svg viewBox="0 0 44 44" className="size-11 -rotate-90" aria-hidden>
        <circle cx="22" cy="22" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth="3" />
        <circle
          cx="22" cy="22" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
          strokeDasharray={CIRCLE} strokeDashoffset={CIRCLE * (1 - share)} className="transition-[stroke-dashoffset]"
        />
      </svg>
    </span>
  );
};
