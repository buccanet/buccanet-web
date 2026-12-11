import type { MouseEvent } from 'react';
import { RotateCw, X } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { AttachmentView } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';

/** How the person stops or resumes sending an attachment of theirs. */
export interface UploadControl {
  cancel: (attachmentId: string) => void;
  resume: (attachmentId: string) => void;
}

const RADIUS = 18;
const CIRCLE = 2 * Math.PI * RADIUS;
const ROUND = 'relative grid size-11 place-items-center rounded-full bg-media-scrim text-media-fg';

/** A press on the ring acts on the transfer and never opens what the ring covers. */
const only = (action: () => void) => (event: MouseEvent) => {
  event.stopPropagation();
  event.preventDefault();
  action();
};

const Ring = ({ share }: { share: number }) => (
  <svg viewBox="0 0 44 44" className="absolute inset-0 size-11 -rotate-90" aria-hidden>
    <circle cx="22" cy="22" r={RADIUS} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth="3" />
    <circle
      cx="22" cy="22" r={RADIUS} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"
      strokeDasharray={CIRCLE} strokeDashoffset={CIRCLE * (1 - share)} className="transition-[stroke-dashoffset]"
    />
  </svg>
);

/** A stopped or failed transfer: Resume for the person's own, else the words that it failed. */
const Stopped = ({ attachment, control }: { attachment: AttachmentView; control?: UploadControl }) => (control ? (
  <button
    type="button" className={ROUND} aria-label={t.resumeUpload} title={t.failed}
    onClick={only(() => control.resume(attachment.id))}
  >
    <Icon icon={RotateCw} />
  </button>
) : <span className="rounded-full bg-media-scrim px-2 py-1 text-caption text-media-fg">{t.failed}</span>);

/**
 * How far an attachment's bytes got, as a ring that fills, sending or receiving. The person stops sending their own
 * with the cross in the ring and resumes it from where it stopped.
 */
export const ProgressRing = ({ attachment, control }: { attachment: AttachmentView; control?: UploadControl }) => {
  if (attachment.state === 'failed') {
    return <Stopped attachment={attachment} control={control} />;
  }
  if (attachment.state === 'ready') {
    return null;
  }
  const share = attachment.total > 0 ? attachment.done / attachment.total : 0;
  const percent = Math.round(share * 100);
  const sending = attachment.state === 'uploading';
  const label = sending ? t.uploading(percent) : t.downloading(percent);
  return (
    <span role="progressbar" aria-label={label} aria-valuenow={percent} className={ROUND}>
      <Ring share={share} />
      {sending && control ? (
        <button
          type="button" aria-label={t.cancelUpload} className="relative grid size-9 place-items-center rounded-full"
          onClick={only(() => control.cancel(attachment.id))}
        >
          <Icon icon={X} size="1rem" />
        </button>
      ) : null}
    </span>
  );
};
