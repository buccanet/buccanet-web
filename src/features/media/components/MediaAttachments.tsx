import { FileText, Music, Play } from 'lucide-react';

import { Icon } from '@/components/ui/Icon';
import type { AttachmentView, ChatMessage } from '@/sdk/types';

import { mediaStrings as t } from '../constants/mediaStrings';
import { useMediaUrl } from '../hooks/useMediaUrl';
import { formatDuration, formatSize } from '../utils/format';
import { ProgressRing } from './ProgressRing';
import { VoicePlayer } from './VoicePlayer';

interface MediaAttachmentsProps {
  message: ChatMessage;
  /** Opens a photo or video full screen. */
  onOpen?: (attachment: AttachmentView) => void;
  /** Sends a failed message of the person again. */
  onRetry?: () => void;
}

/** The most tiles an album shows; the last says how many more there are. */
const ALBUM_TILES = 4;
const MAX_WIDTH = 280;
const MAX_HEIGHT = 360;

const MORE_OVERLAY = 'absolute inset-0 grid place-items-center bg-media-scrim text-title font-semibold text-media-fg';

const isVisual = (attachment: AttachmentView): boolean => attachment.kind === 'image' || attachment.kind === 'video';

/** A single photo or video keeps its own shape within the bubble, reserved before any byte arrives. */
const boxOf = (attachment: AttachmentView): { width: number; height: number } => {
  const width = attachment.width || 4;
  const height = attachment.height || 3;
  const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height);
  return { width: Math.round(width * ratio), height: Math.round(height * ratio) };
};

interface TileProps {
  attachment: AttachmentView;
  onOpen?: () => void;
  onRetry?: () => void;
  /** Shown over the tile, such as the count of the album's other items. */
  more?: number;
  square?: boolean;
}

/** A photo or video: its thumbnail blurred at once, then the whole picture once it is here, and its progress. */
const VisualTile = ({ attachment, onOpen, onRetry, more = 0, square = false }: TileProps) => {
  const thumb = useMediaUrl(attachment, false);
  const whole = useMediaUrl(attachment, attachment.kind === 'image');
  const style = square ? { aspectRatio: '1' } : boxOf(attachment);
  return (
    <button
      type="button" onClick={onOpen} style={style} aria-label={t.open(attachment.name ?? attachment.kind)}
      data-attachment-id={attachment.id}
      className="relative block w-full max-w-full overflow-hidden rounded-small bg-raised"
    >
      {thumb ? <img src={thumb} alt="" className="absolute inset-0 size-full scale-110 object-cover blur-md" /> : null}
      {whole ? <img src={whole} alt="" className="absolute inset-0 size-full object-cover" /> : null}
      <span className="absolute inset-0 grid place-items-center">
        {attachment.state === 'ready' && attachment.kind === 'video' ? (
          <span className="grid size-12 place-items-center rounded-full bg-media-scrim text-media-fg">
            <Icon icon={Play} />
          </span>
        ) : <ProgressRing attachment={attachment} onRetry={onRetry} />}
      </span>
      {attachment.kind === 'video' && attachment.durationMs ? (
        <span className="absolute start-2 bottom-2 rounded-full bg-media-scrim px-2 text-caption text-media-fg">
          {formatDuration(attachment.durationMs)}
        </span>
      ) : null}
      {more > 0 ? (
        <span className={MORE_OVERLAY}>
          +{more}
        </span>
      ) : null}
    </button>
  );
};

/** Several photos and videos in a grid of up to four, the last counting the rest. */
const Album = ({ items, onOpen, onRetry }: { items: AttachmentView[] } & Omit<MediaAttachmentsProps, 'message'>) => {
  const shown = items.slice(0, ALBUM_TILES);
  return (
    <div className="grid w-[17.5rem] max-w-full grid-cols-2 gap-1">
      {shown.map((attachment, index) => (
        <VisualTile
          key={attachment.id} attachment={attachment} square onRetry={onRetry} onOpen={() => onOpen?.(attachment)}
          more={index === shown.length - 1 ? items.length - shown.length : 0}
        />
      ))}
    </div>
  );
};

/** A file: its icon, name and size, opened once it is here. */
const FileRow = ({ attachment, onRetry }: { attachment: AttachmentView; onRetry?: () => void }) => {
  const url = useMediaUrl(attachment, attachment.state === 'ready');
  const name = attachment.name ?? attachment.kind;
  return (
    <a
      href={url ?? undefined} download={name} aria-label={t.open(name)}
      className="flex items-center gap-3 rounded-small bg-canvas/40 p-2 text-start hover:bg-canvas/60"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-small bg-raised text-accent-fg">
        {attachment.state === 'ready' ? <Icon icon={attachment.kind === 'audio' ? Music : FileText} /> : (
          <ProgressRing attachment={attachment} onRetry={onRetry} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-label font-medium">{name}</span>
        <span className="block text-caption text-muted">{formatSize(attachment.size)}</span>
      </span>
    </a>
  );
};

/** What a message carries: photos and videos as a picture or an album, voice messages as a player, files as rows. */
export const MediaAttachments = ({ message, onOpen, onRetry }: MediaAttachmentsProps) => {
  const all = message.attachments ?? [];
  const visual = all.filter(isVisual);
  const retry = message.own && message.delivery === 'failed' ? onRetry : undefined;
  return (
    <div className="-mx-1 mb-1 space-y-1">
      {visual.length === 1 && visual[0] ? (
        <VisualTile attachment={visual[0]} onRetry={retry} onOpen={() => visual[0] && onOpen?.(visual[0])} />
      ) : null}
      {visual.length > 1 ? <Album items={visual} onOpen={onOpen} onRetry={retry} /> : null}
      {all.filter((attachment) => attachment.kind === 'voice').map((attachment) => (
        <VoicePlayer key={attachment.id} attachment={attachment} author={message.authorName} />
      ))}
      {all.filter((attachment) => attachment.kind === 'file' || attachment.kind === 'audio').map((attachment) => (
        <FileRow key={attachment.id} attachment={attachment} onRetry={retry} />
      ))}
    </div>
  );
};
